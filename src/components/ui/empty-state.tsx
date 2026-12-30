import { cn } from "@/lib/utils";
import { PackageOpen } from "lucide-react";
import { Button } from "./button";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-16 px-4 text-center",
        className
      )}
    >
      <div className="text-text-tertiary mb-4" aria-hidden="true">
        {icon || <PackageOpen className="h-12 w-12" strokeWidth={1.5} />}
      </div>
      <h3 className="text-h4 text-text-primary mb-1">{title}</h3>
      {description && (
        <p className="text-body text-text-secondary max-w-md">{description}</p>
      )}
      {action && (
        <div className="mt-4">
          {action.href ? (
            <a href={action.href} className="btn-primary text-sm px-4 py-2.5 inline-flex items-center gap-2 rounded-lg font-medium">
              {action.label}
            </a>
          ) : (
            <Button onClick={action.onClick}>{action.label}</Button>
          )}
        </div>
      )}
    </div>
  );
}
