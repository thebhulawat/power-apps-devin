import { NextResponse } from "next/server";
import { verifyAppToken } from "@/lib/app-tokens";
import { auditEventSchema, recordHistory, writeAudit } from "@/lib/audit";

// Machine API for apps. Authenticated by the per-app token, not a user session.
// An app can only write and read events for itself.

export async function POST(req: Request) {
  const appId = verifyAppToken(req.headers.get("authorization"));
  if (!appId) return NextResponse.json({ error: "Invalid app token." }, { status: 401 });
  const parsed = auditEventSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid audit event." }, { status: 400 });
  if (parsed.data.app !== appId) {
    return NextResponse.json({ error: `Token for "${appId}" cannot write events for "${parsed.data.app}".` }, { status: 403 });
  }
  const row = await writeAudit(parsed.data); // time is stamped here, never taken from the app
  return NextResponse.json({ id: row.id }, { status: 201 });
}

export async function GET(req: Request) {
  const appId = verifyAppToken(req.headers.get("authorization"));
  if (!appId) return NextResponse.json({ error: "Invalid app token." }, { status: 401 });
  const url = new URL(req.url);
  const app = url.searchParams.get("app");
  const recordId = url.searchParams.get("recordId");
  if (!app || !recordId) return NextResponse.json({ error: "app and recordId are required." }, { status: 400 });
  if (app !== appId) return NextResponse.json({ error: "Not your app." }, { status: 403 });
  return NextResponse.json({ rows: await recordHistory(app, recordId) });
}
