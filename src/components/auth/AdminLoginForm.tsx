import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { CircleAlert, Info, Mail } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { MOCK_DENIED_EMAIL, mockSignIn } from "@/lib/mock-auth";
import { FormField } from "./FormField";
import { PasswordInput } from "./PasswordInput";
import { PrototypeNotice } from "./PrototypeNotice";
import { SecurityIndicator } from "./SecurityIndicator";
import { SubmitButton, type SubmitStatus } from "./SubmitButton";

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your administrator email.")
    .pipe(z.email("Enter a valid email address, such as name@company.com.")),
  password: z
    .string()
    .min(1, "Enter your password.")
    .min(8, "Your password needs at least 8 characters."),
  remember: z.boolean(),
});

type LoginValues = z.infer<typeof schema>;

export function AdminLoginForm({ notice }: { notice?: string | undefined }) {
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [failure, setFailure] = useState<string>();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", remember: false },
  });
  const remember = useWatch({ control, name: "remember" });
  const locked = status !== "idle";

  const onSubmit = handleSubmit(async (values) => {
    setFailure(undefined);
    setStatus("pending");
    const result = await mockSignIn(values);
    if (!result.ok) {
      setFailure(result.message);
      setStatus("idle");
      return;
    }
    setStatus("success");
    // Hold briefly so the granted state is seen before the screen changes.
    await new Promise((resolve) => setTimeout(resolve, 900));
    await navigate({ to: "/admin", viewTransition: true });
  });

  return (
    <div>
      <p className="text-xs font-semibold tracking-[0.08em] text-gold">
        SUPER ADMINISTRATOR ACCESS
      </p>
      <h1 className="font-wide mt-3 text-4xl font-medium leading-tight text-foreground">
        Welcome Back
      </h1>
      <p className="mt-2 text-muted-foreground">Access your ENERGYGRID command center.</p>

      <form method="post" noValidate onSubmit={onSubmit} className="mt-7 space-y-5">
        {notice && !failure && status === "idle" && (
          <p role="status" className="flex gap-2.5 text-sm text-sage">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {notice}
          </p>
        )}
        {failure && (
          <p
            role="alert"
            className="animate-rise flex gap-2.5 rounded-md border border-destructive/60 bg-destructive/10 p-3.5 text-sm text-destructive"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {failure}
          </p>
        )}

        <FormField
          id="email"
          type="email"
          label="Email Address"
          icon={Mail}
          placeholder="Enter administrator email"
          autoComplete="username"
          readOnly={locked}
          error={errors.email?.message}
          {...register("email")}
        />
        <PasswordInput
          id="password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          readOnly={locked}
          error={errors.password?.message}
          {...register("password")}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Label
            htmlFor="remember"
            className="flex cursor-pointer items-center gap-2.5 py-1 text-sm font-normal"
          >
            <Controller
              control={control}
              name="remember"
              render={({ field }) => (
                <Checkbox
                  id="remember"
                  ref={field.ref}
                  checked={field.value}
                  disabled={locked}
                  onBlur={field.onBlur}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
              )}
            />
            Remember me
          </Label>
          <Link
            to="/forgot-password"
            viewTransition
            className="rounded-sm py-1 text-sm font-medium text-gold underline-offset-4 transition-colors hover:text-ivory hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
          >
            Forgot password?
          </Link>
        </div>

        <SubmitButton
          status={status}
          ready={hydrated}
          labels={{
            idle: "SECURE SIGN IN",
            pending: "VERIFYING ACCESS",
            success: "ACCESS GRANTED",
          }}
        />
        <p className="sr-only" role="status">
          {status === "pending" && "Verifying access"}
          {status === "success" && "Access granted. Opening the command center."}
        </p>

        <SecurityIndicator sessionLength={remember ? "7 days" : "30 minutes"} />
        <PrototypeNotice>
          Prototype with mock sign-in. Any valid email and a made-up password of 8 or more
          characters will work. Use <span className="text-foreground">{MOCK_DENIED_EMAIL}</span> to
          see a refused sign-in.
        </PrototypeNotice>
      </form>
    </div>
  );
}
