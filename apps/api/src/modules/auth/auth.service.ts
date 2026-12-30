import { Injectable, Logger } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../../common/prisma.service";
import { GoogleProfile } from "./google.strategy";
import { effectivePermissions } from "../../common/lib/domain";

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  /** FR-AUTH-002: one internal identity per verified Google subject (DR-14). Login never grants paid access (FR-AUTH-004). */
  async resolveGoogleUser(profile: GoogleProfile) {
    const identity = await this.prisma.externalIdentity.findUnique({
      where: {
        provider_providerSubject: {
          provider: profile.provider,
          providerSubject: profile.subject,
        },
      },
      include: { user: true },
    });

    if (identity) {
      if (identity.user.status === "SUSPENDED") {
        return { suspended: true as const };
      }
      return { user: identity.user };
    }

    // first login: create user + identity + default LEARNER role
    const learnerRole = await this.prisma.role.findUnique({ where: { code: "LEARNER" } });
    const user = await this.prisma.user.create({
      data: {
        email: profile.email,
        name: profile.name,
        avatarUrl: profile.avatarUrl,
        identities: {
          create: {
            provider: profile.provider,
            providerSubject: profile.subject,
            providerEmail: profile.email,
          },
        },
        ...(learnerRole ? { roles: { create: { roleId: learnerRole.id } } } : {}),
      },
    });
    this.logger.log(`new user provisioned: ${user.id}`);
    return { user };
  }

  async issueSession(userId: string): Promise<string> {
    return this.jwt.signAsync({ sub: userId });
  }

  /** Dev-only identity login (NODE_ENV=development). Never enabled in production builds. */
  async devLogin(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) return null;
    if (user.status === "SUSPENDED") return { suspended: true as const };
    return { user };
  }

  async userContext(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { roles: { include: { role: true } } },
    });
    if (!user) return null;
    const roles = user.roles.map((r) => r.role.code);
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      status: user.status,
      roles,
      permissions: effectivePermissions(roles),
    };
  }
}
