import { ArrowRight, Check, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

export type SubmitStatus = "idle" | "pending" | "success";

interface SubmitButtonProps {
  status: SubmitStatus;
  /** False until the page is interactive. */
  ready: boolean;
  labels: Record<SubmitStatus, string>;
}

export function SubmitButton({ status, ready, labels }: SubmitButtonProps) {
  return (
    <Button
      type="submit"
      disabled={!ready || status !== "idle"}
      aria-busy={status === "pending"}
      className="group font-wide relative h-13 w-full overflow-hidden text-sm font-semibold tracking-[0.06em] transition-[box-shadow,background-color] duration-300 hover:bg-primary hover:shadow-gold focus-visible:ring-3 focus-visible:ring-ivory disabled:opacity-75"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1/3 -translate-x-full -skew-x-12 bg-ivory/35 blur-md transition-transform duration-700 group-hover:translate-x-[320%]"
      />
      <span className="relative flex items-center gap-2.5">
        {labels[status]}
        {status === "pending" && <LoaderCircle className="animate-spin" />}
        {status === "success" && <Check />}
        {status === "idle" && (
          <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
        )}
      </span>
    </Button>
  );
}
