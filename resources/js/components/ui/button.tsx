import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"

import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-(--radius-control) text-sm font-medium transition-colors disabled:pointer-events-none disabled:border-transparent disabled:bg-button-disabled disabled:text-button-disabled-foreground disabled:shadow-none motion-safe:not-disabled:active:transform-[translateY(1px)] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-button-ring aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover active:bg-primary-hover focus-visible:outline-primary-ring",
        destructive:
          "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive-hover active:bg-destructive-hover focus-visible:outline-destructive-ring",
        "destructive-soft":
          "bg-destructive-soft text-destructive-soft-foreground hover:bg-destructive-soft-hover active:bg-destructive-soft-active focus-visible:outline-destructive-ring",
        success:
          "bg-success text-success-foreground shadow-xs hover:bg-success-hover active:bg-success-hover focus-visible:outline-success-ring",
        outline:
          "border border-button-border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground active:bg-accent",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary-hover active:bg-secondary-active",
        ghost: "hover:bg-accent hover:text-accent-foreground active:bg-accent",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4",
        sm: "h-8 px-3",
        lg: "h-10 px-6",
        icon: "size-9 shrink-0",
        "icon-sm": "size-7 shrink-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

type PendingButtonProps = Omit<React.ComponentProps<typeof Button>, "asChild"> & {
  pending: boolean
  pendingLabel: string
}

function PendingButton({ pending, pendingLabel, disabled, size, children, ...props }: PendingButtonProps) {
  const iconOnly = size === "icon" || size === "icon-sm"

  return (
    <Button {...props} size={size} disabled={disabled || pending} aria-busy={pending || undefined}>
      <span className="inline-grid place-items-center">
        <span className={cn("col-start-1 row-start-1 inline-flex items-center gap-2", pending && "invisible")}>{children}</span>
        <span className={cn("col-start-1 row-start-1 inline-flex items-center gap-2", !pending && "invisible")}>
          {pending ? <Spinner aria-hidden="true" className="motion-reduce:animate-none" /> : <span aria-hidden="true" className="size-4 shrink-0" />}
          {!iconOnly && pendingLabel}
        </span>
      </span>
    </Button>
  )
}

export { Button, PendingButton, buttonVariants }
