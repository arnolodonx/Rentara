import { cn } from "@/lib/utils";
import {
  bookingStatusLabels,
  bookingStatusColors,
  paymentStatusLabels,
  depositStatusLabels,
  disputeStatusLabels,
} from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "success" | "warning" | "danger" | "info" | "neutral";
  className?: string;
}

export function Badge({
  children,
  variant = "neutral",
  className,
}: BadgeProps) {
  const variantClass = `badge-${variant}`;
  return <span className={cn("badge", variantClass, className)}>{children}</span>;
}

export function StatusBadge({
  status,
  type = "booking",
}: {
  status: string;
  type?: "booking" | "payment" | "deposit" | "dispute";
}) {
  let label = status;
  let colorClass = "badge-neutral";

  if (type === "booking") {
    label = bookingStatusLabels[status as keyof typeof bookingStatusLabels] || status;
    colorClass = bookingStatusColors[status as keyof typeof bookingStatusColors] || "badge-neutral";
  } else if (type === "payment") {
    label = paymentStatusLabels[status as keyof typeof paymentStatusLabels] || status;
    const paymentColors: Record<string, string> = {
      UNPAID: "badge-neutral",
      PENDING: "badge-warning",
      PAID: "badge-success",
      FAILED: "badge-danger",
      EXPIRED: "badge-neutral",
      REFUND_PENDING: "badge-warning",
      PARTIALLY_REFUNDED: "badge-warning",
      REFUNDED: "badge-info",
    };
    colorClass = paymentColors[status] || "badge-neutral";
  } else if (type === "deposit") {
    label = depositStatusLabels[status as keyof typeof depositStatusLabels] || status;
    const depositColors: Record<string, string> = {
      NOT_REQUIRED: "badge-neutral",
      PENDING: "badge-warning",
      HELD: "badge-info",
      RELEASE_PENDING: "badge-warning",
      PARTIALLY_DEDUCTED: "badge-warning",
      RELEASED: "badge-success",
      DISPUTED: "badge-danger",
    };
    colorClass = depositColors[status] || "badge-neutral";
  } else if (type === "dispute") {
    label = disputeStatusLabels[status as keyof typeof disputeStatusLabels] || status;
    const disputeColors: Record<string, string> = {
      OPEN: "badge-danger",
      UNDER_REVIEW: "badge-warning",
      RESOLVED_FAVOR_RENTER: "badge-success",
      RESOLVED_FAVOR_OWNER: "badge-success",
      RESOLVED_COMPROMISE: "badge-success",
      CLOSED: "badge-neutral",
    };
    colorClass = disputeColors[status] || "badge-neutral";
  }

  return <span className={cn("badge", colorClass)}>{label}</span>;
}
