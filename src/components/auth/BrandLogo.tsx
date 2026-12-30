import { cn } from "@/lib/utils";

/** Battery body crossed by a grid line that steps up through it. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("size-12 shrink-0", className)}
    >
      <path
        className="stroke-gold"
        d="M20 4.5h8M12 26V14a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v1M36 23v15a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4v-4"
      />
      <path className="stroke-ivory" d="M5 30h14l10-11h14" />
      <circle className="fill-ivory" cx="4" cy="30" r="2.8" />
      <circle className="fill-ivory" cx="44" cy="19" r="2.8" />
      <path className="stroke-gold/60" d="M18 36h12" />
    </svg>
  );
}

export function BrandLogo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3.5", className)}>
      <BrandMark />
      <div>
        <p className="font-wide text-xl font-semibold leading-none tracking-[0.08em] text-foreground">
          ENERGYGRID
        </p>
        <p className="mt-2 text-[0.6875rem] font-medium leading-none tracking-[0.1em] text-muted-foreground">
          ENERGY INTELLIGENCE PLATFORM
        </p>
      </div>
    </div>
  );
}
