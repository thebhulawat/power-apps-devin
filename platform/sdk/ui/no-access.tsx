import { ShieldX } from "lucide-react";
import { Card } from "../components/ui/card";

export function NoAccess({ what, role }: { what: string; role: string }) {
  return (
    <Card className="mx-auto mt-16 max-w-md animate-in items-center gap-2 p-8 text-center fade-in zoom-in-95 duration-500">
      <ShieldX className="size-8 text-destructive" />
      <div className="font-semibold">You do not have access to {what}</div>
      <p className="text-sm text-muted-foreground">Your role ({role}) does not include it. Ask an admin to change your role in the identity provider.</p>
    </Card>
  );
}
