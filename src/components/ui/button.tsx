import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * One button pair for the whole app (the "solid" look): a filled primary for the
 * one main action in a view, an outlined secondary for everything else. `danger`
 * keeps the secondary's shape with the danger ink; `quiet` is a text link at the
 * button's height. 44px tall, 48 for `lg`; the look itself lives in globals.css.
 */
const buttonVariants = cva("btn", {
  variants: {
    variant: {
      primary: "btn-primary",
      secondary: "btn-secondary",
      danger: "btn-danger",
      quiet: "btn-quiet",
    },
    size: {
      md: "",
      lg: "btn-lg",
    },
    full: { true: "w-full" },
  },
  defaultVariants: { variant: "primary", size: "md" },
});

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, full, type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={cn(buttonVariants({ variant, size, full }), className)} {...props} />
  );
}

export { buttonVariants };
