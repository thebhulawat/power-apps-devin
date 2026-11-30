"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { revealSensitive } from "../actions";

/** Shows the masked value. "Reveal" asks the server, which checks the role and logs it. */
export function SensitiveField(p: { appId: string; recordId: string; field: string; masked: string; canReveal: boolean }) {
  const [value, setValue] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <span className="inline-flex items-center gap-2">
      <span key={value ?? "masked"} className="animate-in fade-in font-mono text-[13px] duration-500">{value ?? p.masked}</span>
      {value === null && p.canReveal && (
        <Button
          size="xs"
          variant="outline"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await revealSensitive(p.appId, p.recordId, p.field);
              if (r.ok) {
                setValue(r.value ?? "");
                toast.info("Reveal logged", { description: "This reveal was written to the audit log." });
              } else setError(r.error);
            })
          }
        >
          {pending ? <Loader2 className="animate-spin" /> : <Eye />}
          Reveal
        </Button>
      )}
      {value === null && !p.canReveal && (
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <EyeOff className="size-3" />
          masked for your role
        </span>
      )}
      {error && <span className="text-xs text-destructive">{error}</span>}
    </span>
  );
}
