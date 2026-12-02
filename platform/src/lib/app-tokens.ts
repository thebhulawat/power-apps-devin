import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Per-app machine tokens: "<appId>.<HMAC(signing secret, appId)>".
 * The deploy pipeline mints one per app and injects it as PLATFORM_APP_TOKEN.
 * Stateless, so the platform needs no token table; rotating the signing secret
 * revokes all of them.
 */
const sign = (appId: string, secret: string) => createHmac("sha256", secret).update(`app:${appId}`).digest("base64url");

export function mintAppToken(appId: string, secret = process.env.PLATFORM_SIGNING_SECRET) {
  if (!secret) throw new Error("PLATFORM_SIGNING_SECRET is not set.");
  return `${appId}.${sign(appId, secret)}`;
}

/** Returns the app id the token belongs to, or null. */
export function verifyAppToken(header: string | null, secret = process.env.PLATFORM_SIGNING_SECRET): string | null {
  if (!secret || !header?.startsWith("Bearer ")) return null;
  const token = header.slice(7);
  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;
  const appId = token.slice(0, dot);
  const got = Buffer.from(token.slice(dot + 1));
  const want = Buffer.from(sign(appId, secret));
  return got.length === want.length && timingSafeEqual(got, want) ? appId : null;
}
