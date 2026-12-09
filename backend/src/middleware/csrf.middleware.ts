import crypto from "crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { SESSION_COOKIE_NAME } from "../config/session";

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function getOriginFromUrl(urlStr: string): string | null {
  try {
    return new URL(urlStr).origin;
  } catch {
    return null;
  }
}

function getAllowedOrigins(req: Request): Set<string> {
  const allowed = new Set<string>();
  const frontendOrigin = getOriginFromUrl(env.FRONTEND_URL);
  if (frontendOrigin) {
    allowed.add(frontendOrigin);
  }

  const host = req.headers.host;
  if (host) {
    allowed.add(`${req.protocol}://${host}`);
  }

  return allowed;
}

/**
 * Protects cookie-authenticated state-changing requests against Cross-Site Request Forgery:
 * 1. Rejects browser-marked cross-site requests (`Sec-Fetch-Site: cross-site`).
 * 2. Validates `Origin` (or `Referer` origin) against allowed same-origin / FRONTEND_URL hosts.
 * 3. Validates `X-CSRF-Token` against the session token whenever provided.
 */
export function csrfProtection(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const hasSessionCookie = Boolean(
    req.headers.cookie?.includes(`${SESSION_COOKIE_NAME}=`)
  );

  // Check Fetch Metadata header if sent by modern browsers
  const secFetchSite = req.headers["sec-fetch-site"];
  if (secFetchSite === "cross-site" && hasSessionCookie) {
    res.status(403).json({
      success: false,
      message: "Cross-site state-changing requests are forbidden (CSRF protection)",
      errors: {},
    });
    return;
  }

  // Validate Origin / Referer when present on cookie-authenticated requests
  if (hasSessionCookie) {
    const allowedOrigins = getAllowedOrigins(req);
    const originHeader = req.headers.origin;
    const refererHeader = req.headers.referer;

    if (typeof originHeader === "string" && originHeader.length > 0) {
      if (!allowedOrigins.has(originHeader)) {
        res.status(403).json({
          success: false,
          message: "Request origin is not allowed (CSRF protection)",
          errors: {},
        });
        return;
      }
    } else if (typeof refererHeader === "string" && refererHeader.length > 0) {
      const refererOrigin = getOriginFromUrl(refererHeader);
      if (!refererOrigin || !allowedOrigins.has(refererOrigin)) {
        res.status(403).json({
          success: false,
          message: "Request referer origin is not allowed (CSRF protection)",
          errors: {},
        });
        return;
      }
    }

    // If client supplies X-CSRF-Token, verify it using constant-time comparison
    const providedToken = req.headers["x-csrf-token"];
    if (typeof providedToken === "string") {
      const sessionToken = req.session?.csrfToken;
      const valid =
        Boolean(sessionToken) &&
        providedToken.length === sessionToken!.length &&
        crypto.timingSafeEqual(
          Buffer.from(providedToken),
          Buffer.from(sessionToken!)
        );

      if (!valid) {
        res.status(403).json({
          success: false,
          message: "Invalid CSRF token",
          errors: {},
        });
        return;
      }
    }
  }

  next();
}
