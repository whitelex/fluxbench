import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import {
  generateResetToken,
  RESEND_COOLDOWN_MS,
  resolveAppBaseUrl,
  sendPasswordResetEmail,
} from "@/lib/server/mail";
import { getUsersCollection } from "@/lib/server/mongodb";
import { allowAttempt } from "@/lib/server/rateLimit";

const PUBLIC_DEMO_EMAIL = "demo@fluxbench.dev";
const GENERIC_OK_MSG =
  "If an account exists for that email, we sent a password reset link! Check your inbox (and spam folder).";

export async function POST(req: NextRequest) {
  try {
    if (!(await allowAttempt(req, "forgot_password", 6, 600))) {
      return NextResponse.json(
        { error: "Too many reset requests. Please try again in a few minutes." },
        { status: 429 }
      );
    }
    const body = await req.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    // Never allow resetting the shared public demo account password
    if (email === PUBLIC_DEMO_EMAIL) {
      return NextResponse.json(
        { error: "The public demo account password cannot be reset. Use the 'Use Demo Login' button instead!" },
        { status: 403 }
      );
    }

    const users = await getUsersCollection();
    const doc = await users.findOne({ email });

    if (!doc || !doc._id) {
      metric("auth.forgot_password", 1, { outcome: "unknown_email" });
      return NextResponse.json({ sent: true, message: GENERIC_OK_MSG });
    }

    const lastSent = doc.resetLastSentAt ? doc.resetLastSentAt.getTime() : 0;
    const elapsed = Date.now() - lastSent;
    if (elapsed < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
      return NextResponse.json(
        { error: `Please wait ${waitSec} seconds before requesting another reset link.` },
        { status: 429 }
      );
    }

    const now = new Date();
    const token = generateResetToken();
    await users.updateOne(
      { _id: doc._id },
      {
        $set: {
          resetTokenHash: token.hash,
          resetTokenExpiresAt: token.expiresAt,
          resetLastSentAt: now,
          updatedAt: now,
        },
      }
    );

    const baseUrl = resolveAppBaseUrl(req.nextUrl.origin);
    const resetUrl = `${baseUrl}/?resetToken=${encodeURIComponent(token.raw)}`;
    await sendPasswordResetEmail({ to: email, name: doc.name, resetUrl });

    metric("auth.forgot_password", 1, { outcome: "sent" });
    return NextResponse.json({ sent: true, message: GENERIC_OK_MSG });
  } catch (err) {
    console.error("[auth/forgot-password] failed:", err instanceof Error ? err.message : err);
    metric("auth.forgot_password", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Could not send reset email right now. Please try again." },
      { status: 500 }
    );
  }
}
