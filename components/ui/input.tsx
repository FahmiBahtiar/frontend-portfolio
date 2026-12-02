import * as React from "react"

import { cn } from "@/lib/utils"

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  ref?: React.Ref<HTMLInputElement>
}

function Input({ className, type, ref, ...props }: InputProps) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-lg border border-[#0c282d]/15 bg-white px-3 py-2 text-sm text-[#0c282d] placeholder:text-[#476f77] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2]/25 focus-visible:border-[#0891b2] disabled:cursor-not-allowed disabled:opacity-50 transition-[border-color,box-shadow] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
        className
      )}
      ref={ref}
      {...props}
    />
  )
}

export { Input }
