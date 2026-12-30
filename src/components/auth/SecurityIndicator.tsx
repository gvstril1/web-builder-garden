import { ShieldCheck } from "lucide-react";

export function SecurityIndicator({ sessionLength }: { sessionLength: string }) {
  return (
    <div className="space-y-3 border-t border-border pt-5 text-sm">
      <p className="flex items-start gap-2.5 text-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
        Protected administrator access. Authorized personnel only.
      </p>
      <p className="pl-6.5 text-muted-foreground" aria-live="polite">
        This session will end after {sessionLength}.
      </p>
    </div>
  );
}
