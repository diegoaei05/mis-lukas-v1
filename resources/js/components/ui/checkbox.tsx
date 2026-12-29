import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { CheckIcon } from "lucide-react"
import * as React from "react"

import { cn } from "@/lib/utils"

function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer border-input data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=checked]:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-button-ring aria-invalid:border-destructive-ring aria-invalid:focus-visible:outline-destructive-ring size-4 shrink-0 rounded-[4px] border shadow-xs transition-colors disabled:cursor-not-allowed disabled:border-button-border disabled:bg-button-disabled disabled:text-button-disabled-foreground disabled:shadow-none disabled:data-[state=checked]:border-button-border disabled:data-[state=checked]:bg-button-disabled disabled:data-[state=checked]:text-button-disabled-foreground",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="flex items-center justify-center text-current transition-none"
      >
        <CheckIcon className="size-3.5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
