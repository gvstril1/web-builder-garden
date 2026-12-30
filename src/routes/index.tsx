import { createFileRoute } from "@tanstack/react-router";

import { AdminLoginForm } from "@/components/auth/AdminLoginForm";
import { AuthLayout } from "@/components/auth/AuthLayout";

const NOTICES: Record<string, string> = {
  required: "Sign in to open the command center.",
  expired: "Your session ended. Sign in again to continue.",
  "signed-out": "You're signed out.",
};

const title = "Super Admin Sign In | ENERGYGRID";
const description =
  "Super administrator sign-in for ENERGYGRID, the energy intelligence platform for battery storage infrastructure.";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { notice?: string } =>
    typeof search["notice"] === "string" ? { notice: search["notice"] } : {},
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { notice } = Route.useSearch();
  return (
    <AuthLayout>
      <AdminLoginForm notice={notice ? NOTICES[notice] : undefined} />
    </AuthLayout>
  );
}
