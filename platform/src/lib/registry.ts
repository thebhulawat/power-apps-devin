import { readFileSync } from "node:fs";
import { can } from "@platform/sdk/permissions";
import type { CurrentUser } from "@platform/sdk/types";

/**
 * The app registry. Built by the deploy pipeline from every app's platform.yaml
 * plus the URL the app was deployed to (platform/deploy/build-registry.mjs).
 */
export interface RegisteredApp {
  id: string;
  name: string;
  description: string;
  owner: string;
  icon?: string;
  url: string;
  permissions: Record<string, string>;
  roles: Record<string, string[]>;
  sensitiveFields: string[];
  secrets: string[];
}

let cache: RegisteredApp[] | undefined;

export function allApps(): RegisteredApp[] {
  if (cache && process.env.NODE_ENV === "production") return cache;
  const apps = JSON.parse(readFileSync("registry.json", "utf8")) as RegisteredApp[];
  // Deployed URLs are only known at deploy time, so the pipeline passes them in.
  const urls = JSON.parse(process.env.APP_URLS ?? "{}") as Record<string, string>;
  cache = apps.map((a) => ({ ...a, url: urls[a.id] ?? a.url }));
  return cache;
}

/** Apps the user may open: those with a "<id>:view" permission in their session. */
export function appsFor(user: CurrentUser) {
  return allApps().filter((a) => a.id !== "platform" && can(user, `${a.id}:view`));
}
