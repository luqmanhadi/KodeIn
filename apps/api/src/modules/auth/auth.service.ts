import { ConflictException, Injectable, Logger, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../../common/prisma.service";
import { GoogleProfile } from "./google.strategy";
import { effectivePermissions } from "../../common/lib/domain";
import { promisify } from "util";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "crypto";

const scrypt = promisify(scryptCallback);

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

  private async hashPassword(password: string) {
    const salt = randomBytes(16).toString("hex");
    const derived = (await scrypt(password, salt, 64)) as Buffer;
    return `${salt}:${derived.toString("hex")}`;
  }

  private async verifyPassword(password: string, stored: string) {
    const [salt, hash] = stored.split(":");
    if (!salt || !hash) return false;
    const derived = (await scrypt(password, salt, 64)) as Buffer;
    const expected = Buffer.from(hash, "hex");
    return expected.length === derived.length && timingSafeEqual(expected, derived);
  }

  async register(email: string, name: string, password: string) {
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException({ code: "EMAIL_IN_USE", message: "Email sudah terdaftar" });
    const learnerRole = await this.prisma.role.findUnique({ where: { code: "LEARNER" } });
    if (!learnerRole) throw new Error("LEARNER role belum tersedia; jalankan seed database");
    return this.prisma.user.create({
      data: { email, name, passwordHash: await this.hashPassword(password), roles: { create: { roleId: learnerRole.id } } },
    });
  }

  async passwordLogin(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user?.passwordHash || !(await this.verifyPassword(password, user.passwordHash))) {
      throw new UnauthorizedException({ code: "INVALID_CREDENTIALS", message: "Email atau password salah" });
    }
    if (user.status === "SUSPENDED") return { suspended: true as const };
    return { user };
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
