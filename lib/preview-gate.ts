import crypto from "crypto";

export const PREVIEW_TERMS_VERSION = "v1.0.0";
export const PREVIEW_COOKIE_MAX_AGE_SECONDS = 1728000; // 20 days (20 * 24 * 60 * 60)
export const PREVIEW_COOKIE_DOMAIN = ".midascreed.com";
export const PREVIEW_COOKIE_PREFIX = "mc_preview_";

const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const SUBDOMAIN_HOST_REGEX = /^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)\.midascreed\.com$/;

export interface ValidatedPreviewTarget {
  slug: string;
  projectName: string;
  hostname: string;
  targetUrl: string;
}

export interface PreviewCookiePayload {
  slug: string;
  termsVersion: string;
  issuedAt: number;
  expiresAt: number;
}

/**
 * Formats a subdomain slug (e.g. "lexcarhire" or "lex-car-hire") into a readable project title.
 */
export function formatProjectNameFromSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/**
 * Returns the cookie name scoped to a specific prototype slug.
 */
export function getPreviewCookieName(slug: string): string {
  return `${PREVIEW_COOKIE_PREFIX}${slug}`;
}

/**
 * Strictly validates that a slug or target URL belongs to `https://<slug>.midascreed.com`.
 * Rejects bare `midascreed.com`, embedded credentials, non-HTTPS schemes, non-standard ports,
 * and arbitrary external domains to prevent open-redirect vulnerabilities.
 */
export function validatePreviewTarget(params: {
  target?: string | null;
  slug?: string | null;
}): ValidatedPreviewTarget | null {
  const rawTarget = params.target?.trim();
  const rawSlug = params.slug?.trim().toLowerCase();

  if (rawTarget) {
    let parsed: URL;
    try {
      parsed = new URL(rawTarget);
    } catch {
      return null;
    }

    if (parsed.protocol !== "https:") {
      return null;
    }

    if (parsed.username || parsed.password || parsed.port) {
      return null;
    }

    const hostname = parsed.hostname.toLowerCase();
    const hostMatch = SUBDOMAIN_HOST_REGEX.exec(hostname);
    if (!hostMatch) {
      return null;
    }

    const derivedSlug = hostMatch[1];
    if (!SLUG_REGEX.test(derivedSlug) || derivedSlug === "www") {
      return null;
    }

    if (rawSlug && rawSlug !== derivedSlug) {
      return null;
    }

    return {
      slug: derivedSlug,
      projectName: formatProjectNameFromSlug(derivedSlug),
      hostname,
      targetUrl: parsed.toString(),
    };
  }

  if (rawSlug && SLUG_REGEX.test(rawSlug) && rawSlug !== "www") {
    const hostname = `${rawSlug}.midascreed.com`;
    return {
      slug: rawSlug,
      projectName: formatProjectNameFromSlug(rawSlug),
      hostname,
      targetUrl: `https://${hostname}/`,
    };
  }

  return null;
}

function getSigningSecret(): string {
  const secret =
    process.env.PREVIEW_GATE_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET;

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Missing PREVIEW_GATE_SECRET (or AUTH_SECRET) environment variable for signing preview gate cookies."
      );
    }
    return "dev-insecure-preview-gate-secret-change-me";
  }

  return secret;
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLength = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLength), "base64");
}

/**
 * Creates an HMAC-SHA256 signed token for the `mc_preview_<slug>` cookie.
 * Format: `<base64url(payload)>.<base64url(signature)>`
 */
export function signPreviewCookieToken(slug: string): string {
  const now = Date.now();
  const payload: PreviewCookiePayload = {
    slug,
    termsVersion: PREVIEW_TERMS_VERSION,
    issuedAt: now,
    expiresAt: now + PREVIEW_COOKIE_MAX_AGE_SECONDS * 1000,
  };

  const payloadB64 = toBase64Url(JSON.stringify(payload));
  const signature = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payloadB64)
    .digest();

  return `${payloadB64}.${toBase64Url(signature)}`;
}

/**
 * Verifies an HMAC-SHA256 signed `mc_preview_<slug>` token.
 */
export function verifyPreviewCookieToken(
  token: string | undefined,
  expectedSlug: string
): PreviewCookiePayload | null {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payloadB64)
    .digest();

  let providedSig: Buffer;
  try {
    providedSig = fromBase64Url(sigB64);
  } catch {
    return null;
  }

  if (
    providedSig.length !== expectedSig.length ||
    !crypto.timingSafeEqual(providedSig, expectedSig)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      fromBase64Url(payloadB64).toString("utf8")
    ) as PreviewCookiePayload;

    if (
      payload.slug !== expectedSlug ||
      typeof payload.expiresAt !== "number" ||
      payload.expiresAt <= Date.now()
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}
