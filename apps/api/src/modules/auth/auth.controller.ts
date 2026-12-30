import { Body, Controller, Get, Post, Res, UseGuards } from "@nestjs/common";
import { AuthGuard as PassportAuthGuard } from "@nestjs/passport";
import { Response } from "express";
import { AuthService } from "./auth.service";
import { Public, CurrentUser, RequestUser } from "../../common/decorators";
import { AuthGuard } from "../../common/auth.guard";

const COOKIE = "kodein_session";
const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 7 * 24 * 3600 * 1000,
};

@Controller("api/v1/auth")
export class AuthController {
  constructor(private auth: AuthService) {}

  private get webUrl() {
    return process.env.WEB_APP_URL ?? "http://localhost:3000";
  }

  @Get("google")
  @Public()
  googleStart(@Res() res: Response) {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(503).json({
        error: {
          code: "GOOGLE_OAUTH_NOT_CONFIGURED",
          message: "Google OAuth belum dikonfigurasi. Gunakan dev-login di lingkungan development (isi GOOGLE_CLIENT_ID di .env untuk mengaktifkan).",
        },
      });
    }
    return res.redirect("/api/v1/auth/google/start");
  }

  @Get("google/start")
  @Public()
  @UseGuards(PassportAuthGuard("google"))
  googleAuth() {
    // passport redirects to Google
  }

  @Get("google/callback")
  @Public()
  @UseGuards(PassportAuthGuard("google"))
  async googleCallback(@CurrentUser() profile: unknown, @Res() res: Response) {
    const web = this.webUrl;
    const result = await this.auth.resolveGoogleUser(
      profile as import("./google.strategy").GoogleProfile,
    );
    if ("suspended" in result) return res.redirect(`${web}/login?error=suspended`);
    const token = await this.auth.issueSession(result.user.id);
    res.cookie(COOKIE, token, COOKIE_OPTS);
    return res.redirect(`${web}/app`);
  }

  /** Passwordless demo/UAT login. Must be explicitly enabled by environment. */
  @Post("dev-login")
  @Public()
  async devLogin(@Body() body: { email?: string }, @Res() res: Response) {
    if (process.env.ENABLE_DEMO_LOGIN !== "true") {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "Not found" } });
    }
    const email = (body.email ?? "").trim().toLowerCase();
    if (!email) return res.status(400).json({ error: { code: "EMAIL_REQUIRED", message: "Email wajib diisi" } });
    let result: Awaited<ReturnType<AuthService["devLogin"]>>;
    try {
      result = await this.auth.devLogin(email);
    } catch (error) {
      console.error("[auth] dev-login failed", error);
      return res.status(503).json({ error: { code: "AUTH_DATABASE_ERROR", message: "Database login tidak bisa diakses" } });
    }
    if (!result) return res.status(401).json({ error: { code: "USER_NOT_FOUND", message: "User tidak ditemukan (seed dulu: npm run db:seed)" } });
    if ("suspended" in result) return res.status(403).json({ error: { code: "ACCOUNT_SUSPENDED", message: "Akun disuspend" } });
    const token = await this.auth.issueSession(result.user.id);
    res.cookie(COOKIE, token, COOKIE_OPTS);
    return res.json({ ok: true });
  }

  @Post("logout")
  @Public()
  logout(@Res() res: Response) {
    res.clearCookie(COOKIE, { path: "/" });
    return res.json({ ok: true });
  }

  @Get("me")
  @Public()
  me(@CurrentUser() user?: RequestUser) {
    return user ?? null;
  }
}

// re-export for module wiring
export { AuthGuard };
