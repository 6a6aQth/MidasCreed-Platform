import { promises as fs } from "fs";
import path from "path";
import { Resend } from "resend";

export interface PreviewAcceptanceEvent {
  slug: string;
  targetUrl: string;
  termsVersion: string;
  ipAddress: string | null;
  userAgent: string | null;
  acceptedAt: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Records prototype clickwrap acceptance by sending an audit receipt email via Resend
 * (using RESEND_API_KEY and PREVIEW_AUDIT_EMAIL, defaulting to info@midascreed.com),
 * and emits a structured log line. Falls back to local JSONL if Resend is not configured.
 */
export async function recordPreviewAcceptance(
  event: PreviewAcceptanceEvent
): Promise<{ storage: "resend" | "jsonl" | "stdout" }> {
  const logLine = JSON.stringify({
    type: "prototype_preview_acceptance",
    ...event,
  });

  if (process.env.RESEND_API_KEY) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const recipient = process.env.PREVIEW_AUDIT_EMAIL || "info@midascreed.com";

      const result = await resend.emails.send({
        from: "MidasCreed Prototype Gate <noreply@team.midascreed.com>",
        to: [recipient],
        subject: `[Prototype Accepted] ${event.slug}.midascreed.com (${event.termsVersion})`,
        html: `
          <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; color: #111;">
            <div style="background: linear-gradient(135deg, #0062ff, #00a3ff); padding: 20px 24px; border-radius: 8px 8px 0 0; color: #fff;">
              <h2 style="margin: 0; font-size: 18px;">Prototype Clickwrap Acceptance Receipt</h2>
              <p style="margin: 6px 0 0 0; font-size: 13px; opacity: 0.9;">Save this email in your client folder for Sprint 0 compliance records.</p>
            </div>
            <div style="border: 1px solid #e5e7eb; border-top: none; padding: 24px; border-radius: 0 0 8px 8px; background: #f9fafb;">
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr><td style="padding: 8px 0; color: #6b7280; width: 140px;"><strong>Prototype Slug</strong></td><td style="padding: 8px 0;">${escapeHtml(event.slug)}</td></tr>
                <tr><td style="padding: 8px 0; color: #6b7280;"><strong>Target URL</strong></td><td style="padding: 8px 0;">${escapeHtml(event.targetUrl)}</td></tr>
                <tr><td style="padding: 8px 0; color: #6b7280;"><strong>Terms Version</strong></td><td style="padding: 8px 0;">${escapeHtml(event.termsVersion)}</td></tr>
                <tr><td style="padding: 8px 0; color: #6b7280;"><strong>Accepted (UTC)</strong></td><td style="padding: 8px 0;">${escapeHtml(event.acceptedAt)}</td></tr>
                <tr><td style="padding: 8px 0; color: #6b7280;"><strong>Client IP</strong></td><td style="padding: 8px 0;">${escapeHtml(event.ipAddress || "Unavailable")}</td></tr>
                <tr><td style="padding: 8px 0; color: #6b7280; vertical-align: top;"><strong>User-Agent</strong></td><td style="padding: 8px 0; word-break: break-word;">${escapeHtml(event.userAgent || "Unavailable")}</td></tr>
              </table>
            </div>
          </div>
        `,
      });

      if (!result.error) {
        console.info(logLine);
        return { storage: "resend" };
      }

      console.warn("[preview-audit] Resend returned an error:", result.error);
    } catch (err) {
      console.warn(
        "[preview-audit] Resend send failed, falling back to file/stdout:",
        err instanceof Error ? err.message : err
      );
    }
  }

  try {
    const logDir = path.join(process.cwd(), "logs");
    await fs.mkdir(logDir, { recursive: true });
    await fs.appendFile(
      path.join(logDir, "preview-acceptances.jsonl"),
      `${logLine}\n`,
      "utf8"
    );
    return { storage: "jsonl" };
  } catch {
    console.info(logLine);
    return { storage: "stdout" };
  }
}
