"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import type { ActionResult } from "../types";

export interface PanelAction {
  id: string;
  label: string;
  tone?: "primary" | "danger";
}

/** Buttons + required note. The server re-checks everything; this is only UI. */
export function ActionPanel(p: { actions: PanelAction[]; hint?: string; run: (actionId: string, note: string) => Promise<ActionResult> }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Actions</CardTitle>
        {p.hint && <CardDescription>{p.hint}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-3">
        {p.actions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No actions available for your role on this record.</p>
        ) : (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="action-note">Note (required)</Label>
              <Textarea
                id="action-note"
                aria-label="Note"
                rows={3}
                maxLength={2000}
                placeholder="Why are you making this decision?"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {p.actions.map((a) => (
                <Button
                  key={a.id}
                  size="lg"
                  variant={a.tone === "danger" ? "destructive" : "default"}
                  disabled={pending}
                  className="px-4 transition-transform hover:-translate-y-px"
                  onClick={() => {
                    setRunning(a.id);
                    start(async () => {
                      const res = await p.run(a.id, note);
                      if (res.ok) {
                        setNote("");
                        setError(null);
                        toast.success(`${a.label}: recorded`, { description: "Saved to the record history and the audit log." });
                        router.refresh();
                      } else {
                        setError(res.error);
                      }
                      setRunning(null);
                    });
                  }}
                >
                  {pending && running === a.id && <Loader2 className="animate-spin" />}
                  {a.label}
                </Button>
              ))}
            </div>
          </>
        )}
        {error && (
          <p key={error} role="alert" className="animate-in fade-in slide-in-from-top-1 flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive duration-300">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
