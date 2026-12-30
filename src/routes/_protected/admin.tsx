import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LogOut, TimerReset } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { BrandLogo } from "@/components/auth/BrandLogo";
import { PrototypeNotice } from "@/components/auth/PrototypeNotice";
import { Button } from "@/components/ui/button";
import { clearSession, extendSession } from "@/lib/mock-auth";

const title = "Administrator Session | ENERGYGRID";
const description = "Review, extend or end your ENERGYGRID administrator session.";

export const Route = createFileRoute("/_protected/admin")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminSessionPage,
});

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, "0");
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  return `${hours * 60 + minutes}:${seconds}`;
}

const timeFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

function AdminSessionPage() {
  const context = Route.useRouteContext();
  const navigate = useNavigate();
  const [session, setSession] = useState(context.session);
  const [now, setNow] = useState(() => Date.now());

  const leave = useCallback(
    (notice: string) => {
      clearSession();
      void navigate({ to: "/", search: { notice }, viewTransition: true });
    },
    [navigate],
  );

  useEffect(() => {
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= session.expiresAt) {
        clearInterval(timer);
        leave("expired");
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [session.expiresAt, leave]);

  const extend = () => {
    const current = Date.now();
    setNow(current);
    setSession(extendSession(session, current));
  };

  const remaining = session.expiresAt - now;
  const share = Math.min(1, remaining / (session.expiresAt - session.startedAt));

  const details = [
    ["Signed in as", session.email],
    ["Role", "Super Administrator"],
    ["Started", timeFormat.format(session.startedAt)],
    ["Ends", timeFormat.format(session.expiresAt)],
    ["Remember me", session.remembered ? "On" : "Off"],
  ] as const;

  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-background">
      <div className="tech-grid absolute inset-0 -z-10" aria-hidden="true" />
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-5 sm:px-10">
        <BrandLogo />
        <Button variant="outline" onClick={() => leave("signed-out")} className="h-10">
          <LogOut />
          Sign out
        </Button>
      </header>

      <main className="animate-rise mx-auto my-auto grid w-full max-w-5xl gap-12 px-6 py-12 sm:px-10 lg:grid-cols-2 lg:gap-20">
        <section>
          <h1 className="font-wide text-3xl font-medium leading-tight">Your admin session</h1>
          <p className="mt-3 text-muted-foreground">
            You'll be signed out automatically when the time runs out.
          </p>
          <p className="mt-10 text-sm text-muted-foreground">Time remaining</p>
          <p
            role="timer"
            className="mt-1 font-display text-6xl font-medium tabular-nums text-gold sm:text-7xl"
          >
            {formatRemaining(remaining)}
          </p>
          <div className="mt-6 h-1.5 overflow-hidden bg-card" aria-hidden="true">
            <div
              className="h-full origin-left bg-gold transition-transform duration-700"
              style={{ transform: `scaleX(${share})` }}
            />
          </div>
          <Button onClick={extend} className="mt-8 h-11 px-5">
            <TimerReset />
            Extend session
          </Button>
        </section>

        <section className="space-y-6">
          <h2 className="font-wide text-lg font-medium">Session details</h2>
          <dl className="divide-y divide-border border-y border-border">
            {details.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-6 py-3.5 text-sm">
                <dt className="shrink-0 text-muted-foreground">{label}</dt>
                <dd className="min-w-0 break-words text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <PrototypeNotice>
            Prototype session, stored only in this browser. It demonstrates the protected area and
            does not secure real data.
          </PrototypeNotice>
        </section>
      </main>
    </div>
  );
}
