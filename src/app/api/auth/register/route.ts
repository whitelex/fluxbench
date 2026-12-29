import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { hashPassword } from "@/lib/server/auth";
import {
  generateVerificationToken,
  resolveAppBaseUrl,
  sendVerificationEmail,
} from "@/lib/server/mail";
import { getUsersCollection } from "@/lib/server/mongodb";
import { allowAttempt } from "@/lib/server/rateLimit";

export async function POST(req: NextRequest) {
  const startedAt = performance.now();
  try {
    if (!(await allowAttempt(req, "register", 10, 600))) {
      return NextResponse.json(
        { error: "Too many sign-up attempts. Please try again in a few minutes." },
        { status: 429 }
      );
    }
    const body = await req.json();
    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if (!name || name.length < 2 || name.length > 60) {
      return NextResponse.json(
        { error: "Please enter a name between 2 and 60 characters." },
        { status: 400 }
      );
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const users = await getUsersCollection();
    const existing = await users.findOne({ email });
    if (existing) {
      metric("auth.register", 1, { outcome: "conflict" });
      if (existing.emailVerified === false) {
        return NextResponse.json(
          {
            error: "This email is already registered but not confirmed yet. Check your inbox or click Resend Confirmation.",
            needsVerification: true,
            email,
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "An account with this email already exists. Try signing in instead." },
        { status: 409 }
      );
    }

    const now = new Date();
    const token = generateVerificationToken();
    const insertRes = await users.insertOne({
      name,
      email,
      passwordHash: hashPassword(password),
      themePreference: null,
      emailVerified: false,
      verifyTokenHash: token.hash,
      verifyTokenExpiresAt: token.expiresAt,
      verifyLastSentAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const baseUrl = resolveAppBaseUrl(req.nextUrl.origin);
    const confirmUrl = `${baseUrl}/api/auth/verify?token=${encodeURIComponent(token.raw)}`;

    try {
      await sendVerificationEmail({ to: email, name, confirmUrl });
    } catch (mailErr) {
      // Roll back the unverified account so the user can retry cleanly
      await users.deleteOne({ _id: insertRes.insertedId }).catch(() => {});
      console.error("[auth/register] mail send failed:", mailErr instanceof Error ? mailErr.message : mailErr);
      metric("auth.register", 1, { outcome: "mail_error" });
      return NextResponse.json(
        { error: "We couldn't send the confirmation email right now. Please try again in a moment." },
        { status: 502 }
      );
    }

    metric("auth.register", 1, { outcome: "pending_verification" });
    return NextResponse.json(
      {
        pendingVerification: true,
        email,
        message: "We sent a confirmation link to your email! Click it to activate your account.",
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const code = (err as { code?: number })?.code;
    if (code === 11000) {
      metric("auth.register", 1, { outcome: "conflict" });
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }
    console.error("[auth/register] failed:", err instanceof Error ? err.message : err);
    metric("auth.register", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Could not register account. Please try again." },
      { status: 500 }
    );
  } finally {
    metric("auth.duration_ms", performance.now() - startedAt, { action: "register" });
  }
}
