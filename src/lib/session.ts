import { randomBytes, createHash } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

const IS_PRODUCTION = process.env.NODE_ENV === "production";

const COOKIE_NAME = IS_PRODUCTION
  ? "__Host-santa-session"
  : "santa-session";

const TRUSTED_ORIGINS = new Set(
  IS_PRODUCTION
    ? [
        "https://correspondencia-santa-62357664919.us-central1.run.app",
        "https://correspondencia-santa.cloud.run",
      ]
    : [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
      ]
);

// Generate a cryptographically secure 256-bit session token.
export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

// Validate the exact canonical Base64URL token format.
export function isValidSessionToken(token: unknown): token is string {
  if (typeof token !== "string") return false;
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return false;

  const decoded = Buffer.from(token, "base64url");

  return (
    decoded.length === 32 &&
    decoded.toString("base64url") === token
  );
}

// Derive the document owner's identifier.
export function deriveUserId(token: string): string | null {
  if (!isValidSessionToken(token)) return null;

  return createHash("sha256")
    .update(Buffer.from(token, "base64url"))
    .digest("hex");
}

// Read only the cookie corresponding to this environment.
export function readSessionToken(request: NextRequest): string | null {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  return isValidSessionToken(token) ? token : null;
}

// Set a secure, host-only session cookie.
export function setSessionCookie(response: NextResponse, token: string): void {
  if (!isValidSessionToken(token)) {
    throw new Error("Invalid session token");
  }

  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: "lax",
    path: "/",
  });
}

// Validate the Origin against explicitly trusted origins.
export function isTrustedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && TRUSTED_ORIGINS.has(origin);
}
