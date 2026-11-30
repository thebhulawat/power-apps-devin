import { notFound } from "next/navigation";
import "@/apps";
import { can } from "@/platform/permissions";
import { getApp } from "@/platform/registry";
import { getCurrentUser } from "@/platform/session";

export default async function AppDetailPage({ params }: { params: Promise<{ appId: string; recordId: string }> }) {
  const { appId, recordId } = await params;
  const app = getApp(appId);
  if (!app) notFound();
  const user = await getCurrentUser();
  if (!can(user.role, app.viewPermission)) return <p>Your role cannot open this app.</p>;
  return <>{await app.DetailPage({ user, recordId })}</>;
}
