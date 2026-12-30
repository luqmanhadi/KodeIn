import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../common/prisma.service";
import {
  CHECKOUT_BLOCKING_STATUSES,
  effectiveRegistration,
  entitlementExpiry,
  generateOrderNumber,
  isAmountMatch,
} from "../../common/lib/domain";

export interface CheckoutResult {
  orderId: string;
  orderNumber: string;
  paymentId?: string;
  paymentUrl?: string;
  freeEnrollment?: boolean;
}

/**
 * Commerce: checkout -> order + payment attempt; webhook -> verified fulfillment.
 * Rules: FR-ORDER-*, FR-PAY-*, FR-ENR-*, BR-004..BR-016, DR-09..DR-11.
 */
@Injectable()
export class CommerceService {
  private readonly logger = new Logger(CommerceService.name);

  constructor(private prisma: PrismaService) {}

  async checkout(userId: string, classSlug: string): Promise<CheckoutResult> {
    const cls = await this.prisma.class.findUnique({
      where: { slug: classSlug },
      include: {
        _count: { select: { enrollments: { where: { status: "ACTIVE" } } } },
      },
    });
    if (!cls || cls.publicationStatus !== "PUBLISHED") {
      throw new NotFoundException({ code: "CLASS_NOT_FOUND", message: "Kelas tidak ditemukan atau tidak dipublikasikan" });
    }

    // BR-009/BR-010, FR-ORDER-003: server-side eligibility
    const reg = effectiveRegistration({
      publicationStatus: cls.publicationStatus,
      registrationSetting: cls.registrationSetting,
      registrationStartAt: cls.registrationStartAt,
      registrationEndAt: cls.registrationEndAt,
      capacity: cls.capacity,
      activeEnrollmentCount: cls._count.enrollments,
    });
    const blocking = CHECKOUT_BLOCKING_STATUSES[reg];
    if (blocking) throw new BadRequestException({ code: blocking, message: "Pendaftaran kelas ini sedang ditutup atau penuh" });

    // TBD-08 working default: one active enrollment per user per class
    const existing = await this.prisma.enrollment.findFirst({
      where: { userId, classId: cls.id, status: "ACTIVE" },
    });
    if (existing) {
      throw new BadRequestException({ code: "ALREADY_ENROLLED", message: "Kamu sudah terdaftar di kelas ini" });
    }

    const price = cls.priceAmount; // server-derived price — DR-11

    // GAP-08 working default: free classes enroll through the same pipeline with a zero-amount order
    if (price === 0) {
      const order = await this.prisma.$transaction(async (tx) => {
        const created = await tx.order.create({
          data: {
            orderNumber: generateOrderNumber(),
            userId,
            status: "PAID",
            subtotalAmount: 0,
            totalAmount: 0,
            currency: cls.currency,
            paidAt: new Date(),
            items: {
              create: {
                itemType: "CLASS",
                classId: cls.id,
                itemName: cls.name,
                unitPrice: 0,
                totalAmount: 0,
              },
            },
          },
          include: { items: true },
        });
        await this.fulfill(tx, {
          userId,
          classId: cls.id,
          orderItemId: created.items[0].id,
          grantedById: userId,
        });
        return created;
      });
      return { orderId: order.id, orderNumber: order.orderNumber, freeEnrollment: true };
    }

    const order = await this.prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId,
        status: "PENDING",
        subtotalAmount: price,
        totalAmount: price,
        currency: cls.currency,
        items: {
          create: {
            itemType: "CLASS",
            classId: cls.id,
            itemName: cls.name,
            unitPrice: price,
            totalAmount: price,
          },
        },
      },
      include: { items: true },
    });

    const payment = await this.prisma.payment.create({
      data: {
        orderId: order.id,
        provider: "mock", // TBD-02: provider abstraction — swap to midtrans/xendit adapter
        providerRef: `MOCK-${order.orderNumber}-${Date.now()}`,
        amount: price,
        currency: cls.currency,
        status: "PENDING",
      },
    });

    const web = process.env.WEB_APP_URL ?? "http://localhost:3000";
    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      paymentId: payment.id,
      paymentUrl: `${web}/payment/mock/${payment.id}`,
    };
  }

  /**
   * Verified webhook fulfillment (UC-05). Idempotent:
   *  - WebhookEvent unique(provider, eventId) dedupes deliveries (BR-007)
   *  - Enrollment unique(userId, classId) + Entitlement per enrollment prevent duplicates (BR-008, FR-ENR-003)
   */
  async handleWebhook(provider: string, payload: {
    eventId: string;
    paymentRef: string;
    amount: number;
    currency: string;
    status: string;
    paidAt?: string;
  }) {
    // DR-09: persist event first; unique constraint rejects duplicates/replays
    try {
      await this.prisma.webhookEvent.create({
        data: { provider, eventId: payload.eventId, payload: payload as unknown as Prisma.InputJsonValue },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        this.logger.warn(`duplicate webhook suppressed: ${payload.eventId}`);
        return { deduplicated: true };
      }
      throw e;
    }

    const payment = await this.prisma.payment.findUnique({
      where: { providerRef: payload.paymentRef },
      include: { order: { include: { items: true } } },
    });
    if (!payment) {
      await this.markEvent(provider, payload.eventId, "REJECTED");
      throw new NotFoundException({ code: "PAYMENT_NOT_FOUND", message: "Payment reference tidak dikenal" });
    }
    if (payment.provider !== provider) {
      await this.markEvent(provider, payload.eventId, "REJECTED");
      throw new BadRequestException({ code: "PROVIDER_MISMATCH", message: "Provider tidak cocok" });
    }
    // DR-11: validate amount, currency, order association
    if (!isAmountMatch(payload.amount, payment.amount) || payload.currency !== payment.currency) {
      await this.markEvent(provider, payload.eventId, "REJECTED");
      throw new BadRequestException({ code: "AMOUNT_MISMATCH", message: "Nominal pembayaran tidak cocok" });
    }
    if (payment.order.status !== "PENDING") {
      // already reconciled (e.g., manual admin action) — acknowledge, no-op
      await this.markEvent(provider, payload.eventId, "PROCESSED");
      return { noChange: true };
    }

    if (payload.status === "SUCCEEDED") {
      const item = payment.order.items[0];
      await this.prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: "SUCCEEDED", paidAt: payload.paidAt ? new Date(payload.paidAt) : new Date() },
        });
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: "PAID", paidAt: new Date() },
        });
        // FR-PAY-004/005: fulfillment ONLY after verified success
        await this.fulfill(tx, {
          userId: payment.order.userId,
          classId: item.classId,
          orderItemId: item.id,
          grantedById: null,
        });
        await tx.auditLog.create({
          data: {
            action: "payment.succeeded",
            entityType: "payment",
            entityId: payment.id,
            after: { orderNumber: payment.order.orderNumber, amount: payment.amount } as Prisma.InputJsonValue,
          },
        });
      });
      await this.markEvent(provider, payload.eventId, "PROCESSED");
      return { fulfilled: true };
    }

    // FAILED / EXPIRED / CANCELLED — no entitlement (FR-PAY-005)
    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: payload.status === "FAILED" ? "FAILED" : "CANCELLED" },
      });
      await tx.auditLog.create({
        data: {
          action: `payment.${payload.status.toLowerCase()}`,
          entityType: "payment",
          entityId: payment.id,
          after: { orderNumber: payment.order.orderNumber } as Prisma.InputJsonValue,
        },
      });
    });
    await this.markEvent(provider, payload.eventId, "PROCESSED");
    return { rejected: true };
  }

  /** Idempotent enrollment + entitlement creation (safe to retry — DR-10). */
  private async fulfill(
    tx: Prisma.TransactionClient,
    input: { userId: string; classId: string; orderItemId: string; grantedById: string | null },
  ) {
    const cls = await tx.class.findUnique({ where: { id: input.classId } });
    if (!cls) throw new NotFoundException({ code: "CLASS_NOT_FOUND", message: "Kelas tidak ditemukan" });

    const enrollment = await tx.enrollment.upsert({
      where: { userId_classId: { userId: input.userId, classId: input.classId } },
      create: {
        userId: input.userId,
        classId: input.classId,
        orderItemId: input.orderItemId,
        status: "ACTIVE",
      },
      update: { status: "ACTIVE", orderItemId: input.orderItemId },
    });

    const expiresAt = entitlementExpiry(cls.contentAccessPolicy, cls.endsAt);
    const existing = await tx.entitlement.findFirst({
      where: { userId: input.userId, classId: input.classId },
    });
    if (existing) {
      await tx.entitlement.update({
        where: { id: existing.id },
        data: {
          status: "ACTIVE",
          enrollmentId: enrollment.id,
          expiresAt,
          revokedAt: null,
          grantedById: input.grantedById,
          startsAt: new Date(),
        },
      });
    } else {
      await tx.entitlement.create({
        data: {
          userId: input.userId,
          resourceType: "CLASS",
          classId: input.classId,
          enrollmentId: enrollment.id,
          status: "ACTIVE",
          startsAt: new Date(),
          expiresAt,
          grantedById: input.grantedById,
        },
      });
    }
    return enrollment;
  }

  private async markEvent(provider: string, eventId: string, status: string) {
    await this.prisma.webhookEvent.updateMany({
      where: { provider, eventId },
      data: { status, processedAt: new Date() },
    });
  }

  async listOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { items: { include: { class: { select: { name: true, slug: true } } } }, payments: true },
    });
  }

  async getOrder(userId: string, id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: { include: { class: true } }, payments: true },
    });
    if (!order || order.userId !== userId) {
      throw new NotFoundException({ code: "ORDER_NOT_FOUND", message: "Order tidak ditemukan" });
    }
    return order;
  }
}
