import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const variants = cva("button", {
  variants: {
    variant: {
      primary: "button-primary",
      outline: "button-outline",
      ghost: "button-ghost",
    },
    size: { default: "", icon: "button-icon" },
  },
  defaultVariants: { variant: "outline", size: "default" },
});

export function Button({
  asChild,
  className,
  variant,
  size,
  // Autofill extensions can annotate native buttons before React hydrates them.
  suppressHydrationWarning = !asChild,
  ...props
}: ComponentProps<"button"> &
  VariantProps<typeof variants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      data-slot="button"
      className={cn(variants({ variant, size, className }))}
      suppressHydrationWarning={suppressHydrationWarning}
      {...props}
    />
  );
}
