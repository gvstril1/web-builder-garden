import { FlaskConical } from "lucide-react";
import type { ReactNode } from "react";

/** Marks every screen that relies on mock authentication. */
export function PrototypeNotice({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-md bg-card/70 p-3.5 text-sm leading-relaxed text-muted-foreground">
      <FlaskConical className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}
