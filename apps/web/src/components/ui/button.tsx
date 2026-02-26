import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-xl text-sm font-bold tracking-wide ring-offset-background transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-95",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-white shadow-[0_0_15px_rgba(180,100,255,0.4)] hover:shadow-[0_0_25px_rgba(180,100,255,0.6)] hover:bg-primary/90 hover:-translate-y-0.5 border border-white/10",
        destructive:
          "bg-destructive text-white shadow-[0_0_15px_rgba(255,50,50,0.4)] hover:shadow-[0_0_25px_rgba(255,50,50,0.6)] hover:bg-destructive/90 border border-white/10",
        outline:
          "border border-white/10 bg-white/[0.02] backdrop-blur hover:bg-white/[0.05] hover:text-white hover:border-white/20 shadow-[0_4px_12px_rgba(0,0,0,0.1)]",
        secondary:
          "bg-cyan-500 text-black shadow-[0_0_15px_rgba(0,229,255,0.4)] hover:shadow-[0_0_25px_rgba(0,229,255,0.6)] hover:bg-cyan-400 border border-white/10 hover:-translate-y-0.5",
        ghost: "hover:bg-white/5 hover:text-white",
        link: "text-primary underline-offset-4 hover:underline neon-text-glow",
      },
      size: {
        default: "h-11 px-6 py-2",
        sm: "h-9 rounded-lg px-4",
        lg: "h-14 rounded-2xl px-10 text-lg",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
