import { NoAccess } from "@platform/sdk/ui/no-access";
import { can } from "@platform/sdk/permissions";
import { getCurrentUser } from "@platform/sdk/session";
import { CaseDetail } from "@/kyc/pages";

export default async function Page({ params }: { params: Promise<{ recordId: string }> }) {
  const { recordId } = await params;
  const user = await getCurrentUser();
  if (!can(user, "kyc:view")) return <NoAccess what="KYC review" role={user.role} />;
  return <CaseDetail user={user} recordId={recordId} />;
}
