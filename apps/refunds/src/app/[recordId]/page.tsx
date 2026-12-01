import { NoAccess } from "@platform/sdk/ui/no-access";
import { can } from "@platform/sdk/permissions";
import { getCurrentUser } from "@platform/sdk/session";
import { RefundDetail } from "@/refunds/pages";

export default async function Page({ params }: { params: Promise<{ recordId: string }> }) {
  const { recordId } = await params;
  const user = await getCurrentUser();
  if (!can(user, "refunds:view")) return <NoAccess what="Refunds" role={user.role} />;
  return <RefundDetail user={user} recordId={recordId} />;
}
