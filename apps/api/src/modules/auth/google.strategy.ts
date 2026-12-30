import { Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy, VerifyCallback } from "passport-google-oauth20";

export interface GoogleProfile {
  provider: string;
  subject: string;
  email: string;
  name: string;
  avatarUrl?: string;
  emailVerified: boolean;
}

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, "google") {
  constructor() {
    super({
      clientID: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      callbackURL: `${process.env.WEB_APP_URL ?? "http://localhost:3000"}/api/v1/auth/google/callback`,
      scope: ["openid", "email", "profile"],
      passReqToCallback: false,
    });
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: {
      id: string;
      displayName?: string;
      emails?: { value: string; verified?: boolean }[];
      photos?: { value: string }[];
    },
    done: VerifyCallback,
  ) {
    const email = profile.emails?.[0]?.value;
    if (!email) return done(new Error("Google account has no email"), undefined);
    const mapped: GoogleProfile = {
      provider: "google",
      subject: profile.id, // stable `sub` — DR-14
      email,
      name: profile.displayName ?? email.split("@")[0],
      avatarUrl: profile.photos?.[0]?.value,
      emailVerified: profile.emails?.[0]?.verified ?? true,
    };
    done(null, mapped);
  }
}
