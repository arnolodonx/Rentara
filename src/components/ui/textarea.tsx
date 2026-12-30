import React, { forwardRef, useId } from "react";
import { cn } from "@/lib/utils";

interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  showCount?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, showCount, maxLength, className, id, value, ...props }, ref) => {
    const generatedId = useId();
    const textareaId = id || props.name || generatedId;
    const currentLength = typeof value === "string" ? value.length : 0;
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={textareaId} className="label">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          value={value}
          maxLength={maxLength}
          rows={4}
          className={cn(
            "input-field resize-y min-h-[100px]",
            error && "input-error",
            className
          )}
          aria-invalid={!!error}
          aria-describedby={error ? `${textareaId}-error` : undefined}
          {...props}
        />
        <div className="flex justify-between mt-1">
          {error ? (
            <p id={`${textareaId}-error`} className="error-text" role="alert">
              {error}
            </p>
          ) : (
            <span />
          )}
          {showCount && maxLength && (
            <span className="text-caption text-text-tertiary">
              {currentLength}/{maxLength}
            </span>
          )}
        </div>
      </div>
    );
  }
);
Textarea.displayName = "Textarea";
