import { BadRequestException, Body, Controller, Get, Module, Patch, Post } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { CurrentUser, Public, RequestUser } from "../../common/decorators";

@Controller("api/v1")
export class ProfileController {
  constructor(private prisma: PrismaService) {}

  @Patch("me")
  async updateMe(@CurrentUser() user: RequestUser, @Body() body: { name?: string }) {
    if (!body.name || typeof body.name !== "string" || body.name.trim().length < 2) {
      throw new BadRequestException({ code: "VALIDATION", message: "Nama minimal 2 karakter" });
    }
    await this.prisma.user.update({ where: { id: user.id }, data: { name: body.name.trim() } });
    return { ok: true };
  }
}

@Controller("api/v1")
export class HealthController {
  constructor(private prisma: PrismaService) {}

  @Get("health")
  @Public()
  async health() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: "ok", db: "up", time: new Date().toISOString() };
  }
}
