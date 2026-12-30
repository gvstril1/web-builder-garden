import type { ReactNode } from "react";

import { BrandLogo } from "./BrandLogo";
import { EnergyInfrastructureBand, EnergyInfrastructureVisual } from "./EnergyInfrastructureVisual";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background md:grid md:grid-cols-2 lg:grid-cols-[42fr_58fr]">
      <main className="relative isolate flex min-h-dvh flex-col px-6 py-7 sm:px-10 lg:px-12 xl:px-16">
        <div className="tech-grid absolute inset-0 -z-10 hidden md:block" aria-hidden="true" />
        <EnergyInfrastructureBand className="absolute inset-x-0 top-0 -z-10 h-60 md:hidden" />

        <BrandLogo />

        <div className="animate-rise mx-auto mt-32 w-full max-w-md md:my-auto md:py-8">
          {children}
        </div>

        <footer className="mt-10 flex flex-wrap justify-between gap-x-6 gap-y-1 text-xs text-muted-foreground md:mt-0">
          <span>© 2026 ENERGYGRID</span>
          <span>Super Admin Portal</span>
        </footer>
      </main>

      <EnergyInfrastructureVisual className="hidden md:sticky md:top-0 md:block md:h-dvh" />
    </div>
  );
}
