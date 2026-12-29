import crypto from "crypto";

export const VERIFY_TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
export const RESET_TOKEN_TTL_MS = 1000 * 60 * 60; // 1 hour
export const RESEND_COOLDOWN_MS = 1000 * 60; // 60 seconds

export function generateVerificationToken(): { raw: string; hash: string; expiresAt: Date } {
  const raw = crypto.randomBytes(32).toString("hex");
  return {
    raw,
    hash: hashVerificationToken(raw),
    expiresAt: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
  };
}

export function generateResetToken(): { raw: string; hash: string; expiresAt: Date } {
  const raw = crypto.randomBytes(32).toString("hex");
  return {
    raw,
    hash: hashVerificationToken(raw),
    expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
  };
}

export function hashVerificationToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function resolveAppBaseUrl(requestOrigin?: string): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  if (requestOrigin && /^https?:\/\//.test(requestOrigin)) {
    return requestOrigin.replace(/\/+$/, "");
  }
  return "https://www.fluxbench.org";
}

function buildVerificationEmailHtml(name: string, confirmUrl: string): string {
  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(confirmUrl);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Confirm your FluxBench account</title>
</head>
<body style="margin:0;padding:0;background-color:#f0f9ff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f0f9ff;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:24px;overflow:hidden;border:2px solid #bae6fd;box-shadow:0 12px 32px rgba(14,116,144,0.12);">
          <!-- Cheerful Header Banner -->
          <tr>
            <td style="background:linear-gradient(135deg,#0891b2 0%,#0d9488 55%,#0284c7 100%);padding:32px 28px;text-align:center;">
              <img src="https://www.fluxbench.org/logo.png" width="58" height="58" alt="FluxBench" style="display:inline-block;border-radius:14px;margin-bottom:12px;box-shadow:0 6px 18px rgba(0,0,0,0.22);" />
              <h1 style="margin:0;font-size:26px;line-height:1.2;font-weight:900;color:#ffffff;letter-spacing:-0.02em;">
                Welcome to FluxBench! ⚡
              </h1>
              <p style="margin:8px 0 0;font-size:14px;color:#e0f2fe;font-weight:600;">
                Your kid-safe electronics &amp; circuit playground
              </p>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:30px 28px 24px;">
              <p style="margin:0 0 14px;font-size:18px;font-weight:800;color:#0f172a;">
                Hi ${safeName}! 👋
              </p>
              <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#334155;">
                One quick click to confirm your email and unlock cloud saves, Dark &amp; Light lab themes, <strong>21 hands-on Learning Academy labs</strong>, and your AI circuit builder!
              </p>

              <!-- Big Friendly CTA Button -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
                <tr>
                  <td align="center">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer"
                      style="display:inline-block;padding:16px 32px;border-radius:16px;background:linear-gradient(135deg,#06b6d4 0%,#14b8a6 100%);color:#022c22;font-size:16px;font-weight:900;text-decoration:none;box-shadow:0 6px 18px rgba(6,182,212,0.35);">
                      ⚡ Confirm My Email &amp; Start Building →
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Kid-Friendly Fun Tip Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f0fdfa;border:1.5px solid #99f6e4;border-radius:16px;margin:0 0 22px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <div style="font-size:12px;font-weight:800;color:#0f766e;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">
                      💧 First Circuit Tip (Remember the Water Rule!)
                    </div>
                    <p style="margin:0;font-size:13.5px;line-height:1.55;color:#134e4a;">
                      <strong>Battery</strong> = Water Pump &nbsp;•&nbsp;
                      <strong>Wires</strong> = Pipes &nbsp;•&nbsp;
                      <strong>Resistor</strong> = Narrow Valve &nbsp;•&nbsp;
                      <strong>LED</strong> = Water Wheel!<br />
                      Electricity only flows when wires make a <strong>complete circle</strong> back to the battery.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Plain Link Fallback -->
              <p style="margin:0 0 6px;font-size:12.5px;color:#64748b;">
                Button not working? Copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 18px;font-size:12px;word-break:break-all;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;color:#0284c7;">
                <a href="${safeUrl}" style="color:#0284c7;text-decoration:none;">${safeUrl}</a>
              </p>

              <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">
                This link expires in <strong>24 hours</strong>. Didn&apos;t sign up for FluxBench? Just ignore this email — no account will be activated.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#64748b;">
                Happy building! ⚡ <strong>FluxBench Lab</strong> • <a href="https://www.fluxbench.org" style="color:#0891b2;text-decoration:none;font-weight:700;">www.fluxbench.org</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildVerificationEmailText(name: string, confirmUrl: string): string {
  return [
    `Welcome to FluxBench, ${name}!`,
    "",
    "Click the link below to confirm your email address and start building real circuits:",
    confirmUrl,
    "",
    "First Circuit Tip (The Water Rule):",
    "Battery = Water Pump | Wires = Pipes | Resistor = Narrow Valve | LED = Water Wheel",
    "Electricity only flows in a complete circle back to the battery!",
    "",
    "This link expires in 24 hours.",
    "If you didn't sign up for FluxBench, you can safely ignore this email.",
    "",
    "Happy building! — FluxBench Lab (https://www.fluxbench.org)",
  ].join("\n");
}

export async function sendVerificationEmail(params: {
  to: string;
  name: string;
  confirmUrl: string;
}): Promise<void> {
  const apiKey = process.env.MAILGUN_API_KEY;
  const domain = process.env.MAILGUN_DOMAIN;
  if (!apiKey || !domain) {
    if (process.env.NODE_ENV !== "production") {
      console.log(
        `\n[FluxBench Local Dev] Mailgun not configured — email confirmation link for ${params.to}:\n  ${params.confirmUrl}\n`
      );
      return;
    }
    throw new Error("Mailgun is not configured (missing MAILGUN_API_KEY or MAILGUN_DOMAIN).");
  }

  const baseUrl = (process.env.MAILGUN_BASE_URL || "https://api.mailgun.net").replace(/\/+$/, "");
  const from = process.env.MAILGUN_FROM || `FluxBench Lab <hello@${domain}>`;

  const form = new FormData();
  form.append("from", from);
  form.append("to", params.to);
  form.append("subject", "Confirm your email & start building on FluxBench ⚡");
  form.append("text", buildVerificationEmailText(params.name, params.confirmUrl));
  form.append("html", buildVerificationEmailHtml(params.name, params.confirmUrl));

  const authHeader = "Basic " + Buffer.from(`api:${apiKey}`).toString("base64");
  const res = await fetch(`${baseUrl}/v3/${domain}/messages`, {
    method: "POST",
    headers: { Authorization: authHeader },
    body: form,
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("[mailgun] send failed:", res.status, detail.slice(0, 400));
    throw new Error(`Mailgun send failed (${res.status})`);
  }
}

function buildResetEmailHtml(name: string, resetUrl: string): string {
  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(resetUrl);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset your FluxBench password</title>
</head>
<body style="margin:0;padding:0;background-color:#f0f9ff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f0f9ff;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:24px;overflow:hidden;border:2px solid #bae6fd;box-shadow:0 12px 32px rgba(14,116,144,0.12);">
          <tr>
            <td style="background:linear-gradient(135deg,#0891b2 0%,#0d9488 55%,#0284c7 100%);padding:30px 28px;text-align:center;">
              <img src="https://www.fluxbench.org/logo.png" width="58" height="58" alt="FluxBench" style="display:inline-block;border-radius:14px;margin-bottom:12px;box-shadow:0 6px 18px rgba(0,0,0,0.22);" />
              <h1 style="margin:0;font-size:24px;line-height:1.2;font-weight:900;color:#ffffff;letter-spacing:-0.02em;">
                Password Reset Request 🔑
              </h1>
              <p style="margin:8px 0 0;font-size:14px;color:#e0f2fe;font-weight:600;">
                Let&apos;s get you back into the lab!
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 28px 24px;">
              <p style="margin:0 0 14px;font-size:18px;font-weight:800;color:#0f172a;">
                Hi ${safeName}! 👋
              </p>
              <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#334155;">
                Someone asked to reset the password for your FluxBench account. Click the button below to choose a new password and jump right back to your circuits!
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
                <tr>
                  <td align="center">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer"
                      style="display:inline-block;padding:16px 32px;border-radius:16px;background:linear-gradient(135deg,#f59e0b 0%,#f97316 100%);color:#0f172a;font-size:16px;font-weight:900;text-decoration:none;box-shadow:0 6px 18px rgba(245,158,11,0.35);">
                      🔑 Choose a New Password →
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 6px;font-size:12.5px;color:#64748b;">
                Button not working? Copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 18px;font-size:12px;word-break:break-all;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;color:#0284c7;">
                <a href="${safeUrl}" style="color:#0284c7;text-decoration:none;">${safeUrl}</a>
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#fffbeb;border:1.5px solid #fde68a;border-radius:14px;">
                <tr>
                  <td style="padding:13px 16px;font-size:12.5px;line-height:1.5;color:#78350f;">
                    This link expires in <strong>1 hour</strong>. Didn&apos;t ask to reset your password? Just ignore this email — your account is safe and nothing has changed!
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#64748b;">
                <strong>FluxBench Lab</strong> • <a href="https://www.fluxbench.org" style="color:#0891b2;text-decoration:none;font-weight:700;">www.fluxbench.org</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildResetEmailText(name: string, resetUrl: string): string {
  return [
    `Hi ${name}!`,
    "",
    "Someone requested a password reset for your FluxBench account.",
    "Click the link below to choose a new password (expires in 1 hour):",
    resetUrl,
    "",
    "If you didn't ask for this, you can safely ignore this email — your password hasn't changed.",
    "",
    "— FluxBench Lab (https://www.fluxbench.org)",
  ].join("\n");
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  resetUrl: string;
}): Promise<void> {
  const apiKey = process.env.MAILGUN_API_KEY;
  const domain = process.env.MAILGUN_DOMAIN;
  if (!apiKey || !domain) {
    if (process.env.NODE_ENV !== "production") {
      console.log(
        `\n[FluxBench Local Dev] Mailgun not configured — password reset link for ${params.to}:\n  ${params.resetUrl}\n`
      );
      return;
    }
    throw new Error("Mailgun is not configured (missing MAILGUN_API_KEY or MAILGUN_DOMAIN).");
  }

  const baseUrl = (process.env.MAILGUN_BASE_URL || "https://api.mailgun.net").replace(/\/+$/, "");
  const from = process.env.MAILGUN_FROM || `FluxBench Lab <hello@${domain}>`;

  const form = new FormData();
  form.append("from", from);
  form.append("to", params.to);
  form.append("subject", "Reset your FluxBench password 🔑");
  form.append("text", buildResetEmailText(params.name, params.resetUrl));
  form.append("html", buildResetEmailHtml(params.name, params.resetUrl));

  const authHeader = "Basic " + Buffer.from(`api:${apiKey}`).toString("base64");
  const res = await fetch(`${baseUrl}/v3/${domain}/messages`, {
    method: "POST",
    headers: { Authorization: authHeader },
    body: form,
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("[mailgun] reset send failed:", res.status, detail.slice(0, 400));
    throw new Error(`Mailgun send failed (${res.status})`);
  }
}
