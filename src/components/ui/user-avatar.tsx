"use client";

import { useEffect, useState } from "react";
import { User } from "lucide-react";
import { cn } from "@/lib/utils";

type AvatarSize = "sm" | "md" | "lg" | "xl";

const SIZE_CLASSES: Record<AvatarSize, { container: string; icon: string }> = {
  sm: { container: "w-8 h-8", icon: "h-4 w-4" },
  md: { container: "w-10 h-10", icon: "h-5 w-5" },
  lg: { container: "w-12 h-12", icon: "h-6 w-6" },
  xl: { container: "w-20 h-20 sm:w-24 sm:h-24", icon: "h-9 w-9" },
};

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  size?: AvatarSize;
  className?: string;
}

export function UserAvatar({
  src,
  name,
  size = "sm",
  className,
}: UserAvatarProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const dims = SIZE_CLASSES[size];

  return (
    <div
      className={cn(
        "rounded-full bg-brand-100 flex items-center justify-center overflow-hidden shrink-0",
        dims.container,
        className
      )}
    >
      {src && !hasError ? (
        <img
          src={src}
          alt={name ? `Foto profil ${name}` : "Foto profil"}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-center"
          onError={() => setHasError(true)}
        />
      ) : (
        <User className={cn("text-brand-600", dims.icon)} aria-hidden="true" />
      )}
    </div>
  );
}
