import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useHydrated } from "@tanstack/react-router";
import { ArrowLeft, Mail, MailCheck } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { mockRequestReset } from "@/lib/mock-auth";
import { FormField } from "./FormField";
import { PrototypeNotice } from "./PrototypeNotice";
import { SubmitButton } from "./SubmitButton";

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your registered email.")
    .pipe(z.email("Enter a valid email address, such as name@company.com.")),
});

export function ForgotPasswordForm() {
  const hydrated = useHydrated();
  const [sentTo, setSentTo] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    await mockRequestReset();
    setSentTo(email);
  });

  return (
    <div className="space-y-7">
      {sentTo ? (
        <div role="status" className="animate-rise">
          <MailCheck className="size-10 text-gold" strokeWidth={1.5} aria-hidden="true" />
          <h1 className="font-wide mt-5 text-3xl font-medium leading-tight">Check your email</h1>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            If <span className="break-all text-foreground">{sentTo}</span> belongs to an
            administrator, a reset link will arrive there shortly.
          </p>
          <Button variant="link" className="mt-3 px-0" onClick={() => setSentTo(undefined)}>
            Use a different email
          </Button>
        </div>
      ) : (
        <>
          <div>
            <p className="text-xs font-semibold tracking-[0.08em] text-gold">
              SUPER ADMINISTRATOR ACCESS
            </p>
            <h1 className="font-wide mt-3 text-3xl font-medium leading-tight xl:text-4xl">
              Forgot Password
            </h1>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Enter your registered email and we'll send a link to set a new password.
            </p>
          </div>
          <form method="post" noValidate onSubmit={onSubmit} className="space-y-6">
            <FormField
              id="email"
              type="email"
              label="Registered Email"
              icon={Mail}
              placeholder="Enter administrator email"
              autoComplete="username"
              readOnly={isSubmitting}
              error={errors.email?.message}
              {...register("email")}
            />
            <SubmitButton
              status={isSubmitting ? "pending" : "idle"}
              ready={hydrated}
              labels={{ idle: "SEND RESET LINK", pending: "SENDING LINK", success: "LINK SENT" }}
            />
          </form>
        </>
      )}

      <PrototypeNotice>Prototype with mock recovery. No email is actually sent.</PrototypeNotice>

      <Link
        to="/"
        viewTransition
        className="group inline-flex items-center gap-2 rounded-sm text-sm font-medium text-gold transition-colors hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
      >
        <ArrowLeft
          className="size-4 transition-transform duration-300 group-hover:-translate-x-1"
          aria-hidden="true"
        />
        Return to Login
      </Link>
    </div>
  );
}
