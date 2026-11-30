import type { ComponentType, ReactNode } from "react";
import { can } from "./permissions";
import type { CurrentUser } from "./types";

export type Tone = "neutral" | "warning" | "success" | "danger" | "info";

export interface StatusDef {
  value: string;
  label: string;
  tone: Tone;
}

/** Everything the platform needs to know about an app. One manifest per app. */
export interface AppManifest {
  id: string;
  name: string;
  description: string;
  /** Icon for the home page tile (any lucide-react icon). */
  icon?: ComponentType<{ className?: string }>;
  /** Permission required to open the app. */
  viewPermission: string;
  statuses: StatusDef[];
  /** Sensitive fields: how to load the clear value for a record. */
  sensitiveFields: Record<string, { recordType: string; load: (recordId: string) => Promise<string | null> }>;
  ListPage: (p: { user: CurrentUser }) => Promise<ReactNode> | ReactNode;
  DetailPage: (p: { user: CurrentUser; recordId: string }) => Promise<ReactNode> | ReactNode;
}

const apps = new Map<string, AppManifest>();

export function registerApp(m: AppManifest) {
  apps.set(m.id, m);
}
export function getApp(id: string) {
  return apps.get(id);
}
export function appsFor(user: CurrentUser) {
  return [...apps.values()].filter((a) => can(user.role, a.viewPermission));
}
