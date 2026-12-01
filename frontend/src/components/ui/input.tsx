import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, hasError, leftIcon, rightSlot, ...props }, ref) => {
    return (
      <div className="relative flex items-center">
        {leftIcon ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 flex items-center text-slate-400"
          >
            {leftIcon}
          </span>
        ) : null}
        <input
          type={type}
          ref={ref}
          aria-invalid={hasError || undefined}
          className={cn(
            "flex h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60",
            leftIcon && "pl-10",
            rightSlot && "pr-11",
            hasError
              ? "border-red-400 focus-visible:border-red-500 focus-visible:ring-red-500/20"
              : "border-slate-200 hover:border-slate-300 focus-visible:border-[#0B3B82] focus-visible:ring-[#0B3B82]/15",
            className
          )}
          {...props}
        />
        {rightSlot ? (
          <div className="absolute right-2.5 flex items-center">{rightSlot}</div>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
