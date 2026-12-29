import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "border-input file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground flex h-9 w-full min-w-0 rounded-(--radius-control) border bg-transparent px-3 py-1 text-base shadow-xs transition-colors file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-transparent disabled:bg-button-disabled disabled:text-button-disabled-foreground disabled:shadow-none disabled:placeholder:text-button-disabled-foreground md:text-sm",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-button-ring aria-invalid:border-destructive-ring aria-invalid:focus-visible:outline-destructive-ring",
        className
      )}
      {...props}
    />
  )
}

export { Input }
