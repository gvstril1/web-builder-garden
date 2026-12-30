import { CircleAlert, type LucideIcon } from "lucide-react";
import { forwardRef, type ComponentProps, type ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FormFieldProps extends ComponentProps<"input"> {
  id: string;
  label: string;
  icon: LucideIcon;
  error?: string | undefined;
  /** Control placed inside the right edge of the field. */
  trailing?: ReactNode;
}

export const FormField = forwardRef<HTMLInputElement, FormFieldProps>(
  ({ id, label, icon: Icon, error, trailing, className, ...props }, ref) => (
    <div>
      <Label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </Label>
      <div className="group relative mt-2">
        <Icon
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 size-[1.125rem] -translate-y-1/2 text-muted-foreground transition-colors duration-300 group-focus-within:text-gold"
        />
        <Input
          ref={ref}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(
            "h-12 bg-card pl-11 text-base transition-[border-color,box-shadow] duration-300 hover:border-sage/70 focus-visible:border-gold focus-visible:ring-3 focus-visible:ring-gold/25 md:text-base",
            trailing && "pr-12",
            error && "border-destructive",
            className,
          )}
          {...props}
        />
        {trailing}
      </div>
      {error && (
        <p
          id={`${id}-error`}
          className="animate-rise mt-2 flex items-center gap-1.5 text-sm text-destructive"
        >
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  ),
);
FormField.displayName = "FormField";
