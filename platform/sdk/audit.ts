import type { CurrentUser } from "./types";

/**
 * Apps never own the audit log. They send events to the platform's audit API,
 * authenticated with a per-app token the deploy pipeline injects. The platform
 * stamps the time and refuses events for any app other than the token's.
 */
export interface AuditEvent {
  actor: Pick<CurrentUser, "id" | "name" | "role">;
  app: string;
  action: string;
  recordType: string;
  recordId: string;
  note?: string | null;
  before?: unknown;
  after?: unknown;
  /** Backdated time. The audit API ignores it; only the demo seed import honours it. */
  at?: Date;
}

export interface AuditRow {
  id: number;
  at: string | Date;
  actorId: string;
  actorName: string;
  actorRole: string;
  app: string;
  action: string;
  recordType: string;
  recordId: string;
  note: string | null;
  before: string | null;
  after: string | null;
}

export interface AuditSink {
  write(e: AuditEvent): Promise<void>;
  history(app: string, recordId: string): Promise<AuditRow[]>;
}

class PlatformAuditSink implements AuditSink {
  private async call(path: string, init?: RequestInit) {
    const base = process.env.PLATFORM_INTERNAL_URL ?? process.env.PLATFORM_URL;
    const token = process.env.PLATFORM_APP_TOKEN;
    if (!base || !token) throw new Error("PLATFORM_URL and PLATFORM_APP_TOKEN must be set.");
    const res = await fetch(`${base}${path}`, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`Audit service refused the request (${res.status}).`);
    return res.json();
  }
  async write(e: AuditEvent) {
    const { actor, at: _ignored, ...rest } = e;
    void _ignored;
    await this.call("/api/audit", {
      method: "POST",
      body: JSON.stringify({ ...rest, actor: { id: actor.id, name: actor.name, role: actor.role } }),
    });
  }
  async history(app: string, recordId: string) {
    const q = new URLSearchParams({ app, recordId });
    return (await this.call(`/api/audit?${q}`)).rows as AuditRow[];
  }
}

/** Keeps events in memory. Used by tests and by the seed, which exports them for import. */
export class MemoryAuditSink implements AuditSink {
  events: AuditEvent[] = [];
  async write(e: AuditEvent) {
    this.events.push(e);
  }
  async history(app: string, recordId: string) {
    return this.events
      .filter((e) => e.app === app && e.recordId === recordId)
      .map((e, i) => ({
        id: i + 1,
        at: e.at ?? new Date(),
        actorId: e.actor.id,
        actorName: e.actor.name,
        actorRole: e.actor.role,
        app: e.app,
        action: e.action,
        recordType: e.recordType,
        recordId: e.recordId,
        note: e.note ?? null,
        before: e.before === undefined ? null : JSON.stringify(e.before),
        after: e.after === undefined ? null : JSON.stringify(e.after),
      }));
  }
}

let sink: AuditSink = new PlatformAuditSink();
export const auditSink = () => sink;
export function setAuditSink(s: AuditSink) {
  sink = s;
}
