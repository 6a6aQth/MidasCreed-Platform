import { NextRequest, NextResponse } from "next/server";
import {
  getPreviewCookieName,
  PREVIEW_COOKIE_DOMAIN,
  PREVIEW_COOKIE_MAX_AGE_SECONDS,
  PREVIEW_TERMS_VERSION,
  signPreviewCookieToken,
  validatePreviewTarget,
} from "@/lib/preview-gate";
import { recordPreviewAcceptance } from "@/lib/preview-audit";

function extractClientIp(req: NextRequest): string | null {
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  return (
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("cf-connecting-ip")?.trim() ||
    null
  );
}

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") || "";
  const isJsonRequest = contentType.includes("application/json");

  let accepted = false;
  let target: string | null = null;
  let slug: string | null = null;

  try {
    if (isJsonRequest) {
      const body = (await req.json()) as {
        accepted?: unknown;
        target?: unknown;
        slug?: unknown;
      };
      accepted = body.accepted === true;
      target = typeof body.target === "string" ? body.target : null;
      slug = typeof body.slug === "string" ? body.slug : null;
    } else {
      const formData = await req.formData();
      const acceptedValue = formData.get("accepted");
      accepted = acceptedValue === "true" || acceptedValue === "on";
      const targetValue = formData.get("target");
      const slugValue = formData.get("slug");
      target = typeof targetValue === "string" ? targetValue : null;
      slug = typeof slugValue === "string" ? slugValue : null;
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  if (!accepted) {
    return NextResponse.json(
      {
        error:
          "You must accept MidasCreed's Prototype Evaluation & Confidentiality Terms before continuing.",
      },
      { status: 400 }
    );
  }

  const validated = validatePreviewTarget({ target, slug });
  if (!validated) {
    return NextResponse.json(
      {
        error:
          "Invalid or unauthorized target. Only *.midascreed.com prototype subdomains are permitted.",
      },
      { status: 400 }
    );
  }

  const acceptedAt = new Date().toISOString();
  const ipAddress = extractClientIp(req);
  const userAgent = req.headers.get("user-agent")?.trim() || null;

  await recordPreviewAcceptance({
    slug: validated.slug,
    targetUrl: validated.targetUrl,
    termsVersion: PREVIEW_TERMS_VERSION,
    ipAddress,
    userAgent,
    acceptedAt,
  });

  const token = signPreviewCookieToken(validated.slug);
  const cookieName = getPreviewCookieName(validated.slug);

  const response = isJsonRequest
    ? NextResponse.json(
        {
          ok: true,
          slug: validated.slug,
          redirectUrl: validated.targetUrl,
        },
        { status: 200 }
      )
    : NextResponse.redirect(validated.targetUrl, { status: 303 });

  const hostname = req.nextUrl.hostname.toLowerCase();
  const shouldScopeToParentDomain =
    process.env.NODE_ENV === "production" ||
    hostname === "midascreed.com" ||
    hostname.endsWith(".midascreed.com");

  response.cookies.set({
    name: cookieName,
    value: token,
    httpOnly: true,
    secure:
      process.env.NODE_ENV === "production" ||
      req.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: PREVIEW_COOKIE_MAX_AGE_SECONDS,
    ...(shouldScopeToParentDomain ? { domain: PREVIEW_COOKIE_DOMAIN } : {}),
  });

  return response;
}
