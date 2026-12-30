import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { readSession } from "@/lib/mock-auth";

/** Every administrator page lives under this layout and needs a session. */
export const Route = createFileRoute("/_protected")({
  // The mock session is held in browser storage, which the server cannot read.
  ssr: false,
  beforeLoad: () => {
    const session = readSession();
    if (!session) throw redirect({ to: "/", search: { notice: "required" } });
    return { session };
  },
  component: Outlet,
});
