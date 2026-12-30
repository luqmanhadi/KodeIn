import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "./prisma.service";
import { IS_PUBLIC_KEY, PERMISSIONS_KEY, RequestUser } from "./decorators";
import { effectivePermissions } from "./lib/domain";

/**
 * Authentication + authorization in one guard (FR-AUTH-006, NFR-001).
 * Route visibility is not a security boundary — every protected API enforces here.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private jwt: JwtService,
    private prisma: PrismaService,
    private reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);

    const req = ctx.switchToHttp().getRequest();
    const token = this.extractToken(req);
    let user: RequestUser | null = null;

    if (token) {
      user = await this.resolveUser(token);
    }

    if (isPublic) {
      // attach user if present (e.g., "buy" button state), but never block
      req.user = user ?? undefined;
      return true;
    }

    if (!user) throw new UnauthorizedException({ code: "UNAUTHENTICATED" });

    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]) ?? [];

    if (required.length > 0) {
      const owned = new Set(user.permissions);
      const ok = required.every((p) => owned.has(p));
      if (!ok) throw new ForbiddenException({ code: "FORBIDDEN" });
    }

    req.user = user;
    return true;
  }

  private extractToken(req: { cookies?: Record<string, string>; headers?: Record<string, unknown> }): string | undefined {
    const fromCookie = req.cookies?.["kodein_session"];
    if (fromCookie) return fromCookie;
    const auth = req.headers?.["authorization"];
    if (typeof auth === "string" && auth.startsWith("Bearer ")) return auth.slice(7);
    return undefined;
  }

  private async resolveUser(token: string): Promise<RequestUser | null> {
    let payload: { sub?: string };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      return null;
    }
    if (!payload?.sub) return null;
    const dbUser = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: { roles: { include: { role: true } } },
    });
    if (!dbUser || dbUser.status !== "ACTIVE") return null; // FR-AUTH-003
    const roles = dbUser.roles.map((r) => r.role.code);
    return {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      status: dbUser.status,
      roles,
      permissions: effectivePermissions(roles),
    };
  }
}
