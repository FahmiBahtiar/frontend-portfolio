import * as React from "react";

import { cn } from "./utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "resize-none border border-[#0c282d]/15 bg-white text-[#0c282d] placeholder:text-[#476f77] focus-visible:border-[#0891b2] focus-visible:ring-2 focus-visible:ring-[#0891b2]/25 flex field-sizing-content min-h-16 w-full rounded-lg px-3 py-2 text-sm transition-[border-color,box-shadow] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
