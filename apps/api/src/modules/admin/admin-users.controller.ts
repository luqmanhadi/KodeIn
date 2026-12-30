import { BadRequestException, Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { CurrentUser, RequirePermissions, RequestUser } from "../../common/decorators";
import { ROLE_PERMISSIONS } from "../../common/lib/domain";
import { RoleCode } from "@prisma/client";

/** FR-ADMIN-001: user & role management with audit (FR-AUDIT-001). */
@Controller("api/v1/admin/users")
@RequirePermissions("user.manage")
export class AdminUsersController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async list(@Query("q") q?: string) {
    const users = await this.prisma.user.findMany({
      where: q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }] } : {},
      include: { roles: { include: { role: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      avatarUrl: u.avatarUrl,
      status: u.status,
      createdAt: u.createdAt,
      roles: u.roles.map((r) => r.role.code),
    }));
  }

  @Patch(":id/status")
  async setStatus(
    @CurrentUser() actor: RequestUser,
    @Param("id") id: string,
    @Body() body: { status?: "ACTIVE" | "SUSPENDED" },
  ) {
    if (!body.status || !["ACTIVE", "SUSPENDED"].includes(body.status)) {
      throw new BadRequestException({ code: "INVALID_STATUS", message: "status harus ACTIVE atau SUSPENDED" });
    }
    const before = await this.prisma.user.findUnique({ where: { id } });
    if (!before) throw new BadRequestException({ code: "NOT_FOUND", message: "User tidak ditemukan" });
    const user = await this.prisma.user.update({ where: { id }, data: { status: body.status } });
    await this.audit(actor, "user.status.change", "user", id, { status: before.status }, { status: user.status });
    return { ok: true, status: user.status };
  }

  @Post(":id/roles")
  async assignRole(
    @CurrentUser() actor: RequestUser,
    @Param("id") id: string,
    @Body() body: { roleCode?: string; action?: "ADD" | "REMOVE" },
  ) {
    const code = body.roleCode as RoleCode;
    if (!code || !Object.keys(ROLE_PERMISSIONS).includes(code)) {
      throw new BadRequestException({ code: "INVALID_ROLE", message: "roleCode tidak valid" });
    }
    // Rule: users cannot assign privileged roles to themselves
    if (actor.id === id) {
      throw new BadRequestException({ code: "SELF_ROLE_CHANGE_FORBIDDEN", message: "Tidak bisa mengubah role sendiri" });
    }
    const role = await this.prisma.role.findUnique({ where: { code } });
    if (!role) throw new BadRequestException({ code: "INVALID_ROLE", message: "Role tidak ditemukan" });
    const target = await this.prisma.user.findUnique({ where: { id }, include: { roles: true } });
    if (!target) throw new BadRequestException({ code: "NOT_FOUND", message: "User tidak ditemukan" });

    const before = target.roles.map((r) => r.roleId);
    if (body.action === "REMOVE") {
      await this.prisma.userRole.deleteMany({ where: { userId: id, roleId: role.id } });
    } else {
      await this.prisma.userRole.upsert({
        where: { userId_roleId: { userId: id, roleId: role.id } },
        create: { userId: id, roleId: role.id, assignedBy: actor.id },
        update: { assignedBy: actor.id },
      });
    }
    await this.audit(actor, `user.role.${body.action === "REMOVE" ? "removed" : "assigned"}`, "user", id, { roles: before }, { change: code });
    return { ok: true };
  }

  private async audit(actor: RequestUser, action: string, entityType: string, entityId: string, before: unknown, after: unknown) {
    await this.prisma.auditLog.create({
      data: {
        actorId: actor.id,
        action,
        entityType,
        entityId,
        before: before as object,
        after: after as object,
      },
    });
  }
}
