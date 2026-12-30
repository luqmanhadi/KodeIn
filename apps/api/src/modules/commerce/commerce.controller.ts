import { BadRequestException, Body, Controller, ForbiddenException, Get, NotFoundException, Param, Post, RawBodyRequest, Req } from "@nestjs/common";
import { Request } from "express";
import { CommerceService } from "./commerce.service";
import { CurrentUser, Public, RequestUser } from "../../common/decorators";
import { verifyWebhookSignature } from "../../common/lib/domain";

@Controller("api/v1")
export class CommerceController {
  constructor(private commerce: CommerceService) {}

  @Post("checkout")
  checkout(@CurrentUser() user: RequestUser, @Body() body: { classSlug?: string }) {
    const slug = (body.classSlug ?? "").trim();
    if (!slug) {
      throw new BadRequestException({ code: "CLASS_SLUG_REQUIRED", message: "classSlug wajib diisi" });
    }
    return this.commerce.checkout(user.id, slug);
  }

  @Get("orders")
  listOrders(@CurrentUser() user: RequestUser) {
    return this.commerce.listOrders(user.id);
  }

  @Get("orders/:id")
  getOrder(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.commerce.getOrder(user.id, id);
  }

  /**
   * Payment provider webhook (FR-PAY-001/002/003).
   * Signature verified over the RAW body; processing is idempotent.
   */
  @Post("webhooks/payments/:provider")
  @Public()
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Param("provider") provider: string,
  ) {
    if (provider !== "mock") {
      throw new NotFoundException({ code: "PROVIDER_NOT_FOUND", message: "Provider tidak dikenal" });
    }
    const raw = req.rawBody?.toString("utf8");
    if (!raw) throw new BadRequestException({ code: "EMPTY_BODY", message: "Body kosong" });
    const signature = req.headers["x-mock-signature"] as string | undefined;
    const secret = process.env.MOCK_WEBHOOK_SECRET ?? "";
    if (!secret || !verifyWebhookSignature(raw, signature, secret)) {
      throw new ForbiddenException({ code: "INVALID_SIGNATURE", message: "Signature webhook tidak valid" });
    }
    const payload = JSON.parse(raw);
    return this.commerce.handleWebhook(provider, payload);
  }
}
