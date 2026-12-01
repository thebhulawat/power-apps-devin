import { NoAccess } from "@platform/sdk/ui/no-access";
import { can } from "@platform/sdk/permissions";
import { getCurrentUser } from "@platform/sdk/session";
import { CaseList } from "@/kyc/pages";

export default async function Page() {
  const user = await getCurrentUser();
  if (!can(user, "kyc:view")) return <NoAccess what="KYC review" role={user.role} />;
  return <CaseList user={user} />;
}
