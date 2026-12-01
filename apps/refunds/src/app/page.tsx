import { NoAccess } from "@platform/sdk/ui/no-access";
import { can } from "@platform/sdk/permissions";
import { getCurrentUser } from "@platform/sdk/session";
import { RefundList } from "@/refunds/pages";

export default async function Page() {
  const user = await getCurrentUser();
  if (!can(user, "refunds:view")) return <NoAccess what="Refunds" role={user.role} />;
  return <RefundList user={user} />;
}
