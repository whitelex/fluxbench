import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  verifyPassword,
} from "@/lib/server/auth";
import { getUsersCollection } from "@/lib/server/mongodb";
import { allowAttempt } from "@/lib/server/rateLimit";

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  try {
    if (!(await allowAttempt(req, "login", 20, 60))) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait a minute and try again." },
        { status: 429 }
      );
    }
    const body = await req.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const users = await getUsersCollection();
    const doc = await users.findOne({ email });
    if (!doc || !doc._id || !verifyPassword(password, doc.passwordHash)) {
      metric("auth.login", 1, { outcome: "invalid_credentials" });
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    // Legacy & demo accounts have emailVerified === undefined and remain allowed.
    if (doc.emailVerified === false) {
      metric("auth.login", 1, { outcome: "unverified" });
      return NextResponse.json(
        {
          error: "Please confirm your email address before signing in. Check your inbox for the FluxBench link!",
          needsVerification: true,
          email: doc.email,
        },
        { status: 403 }
      );
    }

    const user = {
      id: doc._id.toHexString(),
      name: doc.name,
      email: doc.email,
      themePreference: doc.themePreference ?? null,
    };
    const token = createSessionToken({ id: user.id, name: user.name, email: user.email });

    metric("auth.login", 1, { outcome: "success" });
    const res = NextResponse.json({ user });
    res.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
    return res;
  } catch (err) {
    console.error("[auth/login] failed:", err instanceof Error ? err.message : err);
    metric("auth.login", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Could not sign in right now. Please try again." },
      { status: 500 }
    );
  } finally {
    metric("auth.duration_ms", performance.now() - startedAt, { action: "login" });
  }
}
