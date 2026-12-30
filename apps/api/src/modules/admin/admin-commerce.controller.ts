import { BadRequestException, Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../common/prisma.service";
import { CurrentUser, RequirePermissions, RequestUser } from "../../common/decorators";
import { isEntitlementActive } from "../../common/lib/domain";

/** FR-ADMIN-002 + FR-ENR-005 + reporting (basic MVP). */
@Controller("api/v1/admin")
export class AdminCommerceController {
  constructor(private prisma: PrismaService) {}

  private async audit(actor: RequestUser, action: string, entityType: string, entityId: string | null, after: unknown) {
    await this.prisma.auditLog.create({
      data: { actorId: actor.id, action, entityType, entityId, after: after as Prisma.InputJsonValue },
    });
  }

  @Get("orders")
  @RequirePermissions("order.read")
  async orders(@Query("status") status?: string) {
    return this.prisma.order.findMany({
      where: status ? { status: status as Prisma.EnumOrderStatusFilter["equals"] } : {},
      include: {
        user: { select: { name: true, email: true } },
        items: { include: { class: { select: { name: true } } } },
        payments: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  }

  @Get("payments")
  @RequirePermissions("order.read")
  async payments() {
    return this.prisma.payment.findMany({
      include: { order: { select: { orderNumber: true, user: { select: { email: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  }

  @Get("webhook-events")
  @RequirePermissions("order.read")
  async webhookEvents() {
    return this.prisma.webhookEvent.findMany({
      orderBy: { receivedAt: "desc" },
      take: 100,
    });
  }

  @Get("enrollments")
  @RequirePermissions("enrollment.manage")
  async enrollments(@Query("classId") classId?: string) {
    return this.prisma.enrollment.findMany({
      where: classId ? { classId } : {},
      include: {
        user: { select: { name: true, email: true } },
        class: { select: { name: true, slug: true } },
        entitlements: true,
      },
      orderBy: { enrolledAt: "desc" },
      take: 200,
    });
  }

  /** FR-ENR-005 / BR-013: controlled revocation with audit. */
  @Post("enrollments/:id/revoke")
  @RequirePermissions("enrollment.manage")
  async revokeEnrollment(@CurrentUser() actor: RequestUser, @Param("id") id: string, @Body() body: { reason?: string }) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
      include: { entitlements: true },
    });
    if (!enrollment) throw new BadRequestException({ code: "NOT_FOUND", message: "Enrollment tidak ditemukan" });
    if (enrollment.status === "CANCELLED") {
      throw new BadRequestException({ code: "ALREADY_REVOKED", message: "Enrollment sudah dicabut" });
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.enrollment.update({ where: { id }, data: { status: "CANCELLED" } });
      for (const ent of enrollment.entitlements) {
        if (isEntitlementActive(ent)) {
          await tx.entitlement.update({
            where: { id: ent.id },
            data: { status: "REVOKED", revokedAt: new Date() },
          });
        }
      }
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "enrollment.revoked",
          entityType: "enrollment",
          entityId: id,
          after: { reason: body.reason ?? null } as Prisma.InputJsonValue,
        },
      });
    });
    return { ok: true };
  }

  /** Manual access grant (FR-ENR-005 Should) with audit. */
  @Post("enrollments/grant")
  @RequirePermissions("enrollment.manage")
  async grantAccess(@CurrentUser() actor: RequestUser, @Body() body: { userId?: string; classId?: string; reason?: string }) {
    if (!body.userId || !body.classId) throw new BadRequestException({ code: "VALIDATION", message: "userId & classId wajib" });
    const cls = await this.prisma.class.findUnique({ where: { id: body.classId } });
    if (!cls) throw new BadRequestException({ code: "NOT_FOUND", message: "Kelas tidak ditemukan" });
    const enrollment = await this.prisma.enrollment.upsert({
      where: { userId_classId: { userId: body.userId, classId: body.classId } },
      create: { userId: body.userId, classId: body.classId, status: "ACTIVE" },
      update: { status: "ACTIVE" },
    });
    const ent = await this.prisma.entitlement.findFirst({ where: { userId: body.userId, classId: body.classId } });
    if (ent) {
      await this.prisma.entitlement.update({
        where: { id: ent.id },
        data: { status: "ACTIVE", revokedAt: null, startsAt: new Date(), grantedById: actor.id, enrollmentId: enrollment.id },
      });
    } else {
      await this.prisma.entitlement.create({
        data: {
          userId: body.userId,
          resourceType: "CLASS",
          classId: body.classId,
          enrollmentId: enrollment.id,
          status: "ACTIVE",
          grantedById: actor.id,
        },
      });
    }
    await this.audit(actor, "enrollment.granted", "enrollment", enrollment.id, {
      userId: body.userId, classId: body.classId, reason: body.reason ?? null,
    });
    return { ok: true, enrollmentId: enrollment.id };
  }

  @Get("reports/summary")
  @RequirePermissions("report.view")
  async summary() {
    const [users, publishedClasses, paidOrders, revenueAgg, activeEnrollments, pendingOrders] =
      await this.prisma.$transaction([
        this.prisma.user.count(),
        this.prisma.class.count({ where: { publicationStatus: "PUBLISHED" } }),
        this.prisma.order.count({ where: { status: "PAID", totalAmount: { gt: 0 } } }),
        this.prisma.order.aggregate({ where: { status: "PAID" }, _sum: { totalAmount: true } }),
        this.prisma.enrollment.count({ where: { status: "ACTIVE" } }),
        this.prisma.order.count({ where: { status: "PENDING" } }),
      ]);
    return {
      users,
      publishedClasses,
      paidOrders,
      revenue: revenueAgg._sum.totalAmount ?? 0,
      activeEnrollments,
      pendingOrders,
    };
  }
}
