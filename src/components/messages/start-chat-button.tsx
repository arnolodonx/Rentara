"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

interface StartChatButtonProps {
  recipientId: string;
  productId?: string;
  bookingId?: string;
  label?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "default" | "lg";
  className?: string;
}

export function StartChatButton({
  recipientId,
  productId,
  bookingId,
  label = "Kirim Pesan",
  variant = "secondary",
  size = "sm",
  className,
}: StartChatButtonProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  if (session?.user?.id === recipientId) {
    return null;
  }

  async function handleStartChat() {
    if (!session?.user) {
      router.push("/login");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/v1/messages/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId, productId }),
      });
      const json = await res.json();
      if (!res.ok || !json.data?.id) {
        toast({
          type: "error",
          title: "Gagal membuka obrolan",
          description: json.error?.message,
        });
        return;
      }

      const params = new URLSearchParams({ c: json.data.id });
      if (productId) params.set("productId", productId);
      if (bookingId) params.set("bookingId", bookingId);
      router.push(`/messages?${params.toString()}`);
    } catch {
      toast({ type: "error", title: "Terjadi kesalahan saat membuka obrolan." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleStartChat}
      loading={loading}
      className={className}
    >
      <MessageSquare className="h-4 w-4 text-brand-600" />
      {label}
    </Button>
  );
}
