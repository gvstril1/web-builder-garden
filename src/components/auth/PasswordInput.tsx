import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { forwardRef, useState, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "./FormField";

type PasswordInputProps = Omit<ComponentProps<typeof FormField>, "type" | "icon" | "trailing">;

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>((props, ref) => {
  const [visible, setVisible] = useState(false);

  return (
    <FormField
      {...props}
      ref={ref}
      type={visible ? "text" : "password"}
      icon={LockKeyhole}
      trailing={
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          disabled={props.disabled}
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-1 top-1 text-muted-foreground"
        >
          {visible ? <EyeOff /> : <Eye />}
        </Button>
      }
    />
  );
});
PasswordInput.displayName = "PasswordInput";
