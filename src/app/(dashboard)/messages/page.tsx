"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  CheckCheck,
  ExternalLink,
  MessageSquare,
  Package,
  Search,
  Send,
  Shield,
} from "lucide-react";
import { cn, formatDateTime, formatRelative, formatRupiah } from "@/lib/utils";
import { UserAvatar } from "@/components/ui/user-avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonCard } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";

type Participant = {
  id: string;
  name: string;
  avatarUrl: string | null;
  status: string;
};

type ProductContext = {
  id: string;
  title: string;
  slug: string;
  pricePerDay: number;
  images: { url: string }[];
};

type ConversationListItem = {
  id: string;
  otherUser: Participant;
  lastProduct: ProductContext | null;
  lastMessage: {
    id: string;
    content: string;
    senderId: string;
    readAt: string | null;
    createdAt: string;
  } | null;
  lastMessageAt: string;
  unreadCount: number;
};

type ChatMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  product: { id: string; title: string; slug: string } | null;
  booking: { id: string; status: string } | null;
  readAt: string | null;
  createdAt: string;
};

type ActiveConversationDetail = {
  id: string;
  otherUser: Participant;
  lastProduct: ProductContext | null;
  lastMessageAt: string;
};

function MessagesContent() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const activeConversationId = searchParams.get("c");
  const contextProductId = searchParams.get("productId") ?? undefined;
  const contextBookingId = searchParams.get("bookingId") ?? undefined;

  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const [activeConv, setActiveConv] = useState<ActiveConversationDetail | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastMessageCountRef = useRef<number>(0);

  const loadConversations = useCallback(async (silent = false) => {
    if (!silent) setListLoading(true);
    try {
      const res = await fetch("/api/v1/messages");
      const json = await res.json();
      if (res.ok && json.data) {
        setConversations(json.data.conversations || []);
      }
    } catch {
      if (!silent) toast({ type: "error", title: "Gagal memuat daftar pesan." });
    } finally {
      if (!silent) setListLoading(false);
    }
  }, [toast]);

  const loadMessages = useCallback(async (conversationId: string, silent = false) => {
    if (!silent) setChatLoading(true);
    try {
      const res = await fetch(`/api/v1/messages/${conversationId}`);
      const json = await res.json();
      if (!res.ok) {
        if (!silent) {
          toast({
            type: "error",
            title: json.error?.message || "Percakapan tidak dapat dibuka.",
          });
          router.push("/messages");
        }
        return;
      }
      setActiveConv(json.data.conversation);
      setMessages(json.data.messages || []);
      // Clear unread badge on the active conversation locally
      setConversations((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
      );
    } catch {
      if (!silent) toast({ type: "error", title: "Gagal memuat isi percakapan." });
    } finally {
      if (!silent) setChatLoading(false);
    }
  }, [router, toast]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (activeConversationId) {
      loadMessages(activeConversationId);
    } else {
      setActiveConv(null);
      setMessages([]);
    }
  }, [activeConversationId, loadMessages]);

  // Poll for incoming messages while viewing messages
  useEffect(() => {
    const interval = setInterval(() => {
      loadConversations(true);
      if (activeConversationId) {
        loadMessages(activeConversationId, true);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [activeConversationId, loadConversations, loadMessages]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (messages.length !== lastMessageCountRef.current) {
      lastMessageCountRef.current = messages.length;
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length]);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.otherUser.name.toLowerCase().includes(q) ||
        c.lastProduct?.title.toLowerCase().includes(q) ||
        c.lastMessage?.content.toLowerCase().includes(q)
    );
  }, [conversations, searchQuery]);

  async function handleSend(e?: React.FormEvent) {
    e?.preventDefault();
    const content = draft.trim();
    if (!content || !activeConversationId || sending) return;

    setSending(true);
    try {
      const res = await fetch("/api/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConversationId,
          content,
          productId: contextProductId,
          bookingId: contextBookingId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          type: "error",
          title: "Gagal mengirim pesan",
          description: json.error?.message,
        });
        return;
      }

      setDraft("");
      setMessages((prev) => [...prev, json.data]);
      loadConversations(true);
    } catch {
      toast({ type: "error", title: "Terjadi kesalahan saat mengirim pesan." });
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-h2 text-text-primary">Pesan</h1>
        <p className="text-body text-text-secondary">
          Komunikasi langsung antara penyewa dan pemilik barang.
        </p>
      </div>

      <div className="card overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[560px]">
        {/* Left: Conversations List */}
        <div
          className={cn(
            "lg:col-span-4 border-b lg:border-b-0 lg:border-r border-border flex flex-col bg-white",
            activeConversationId ? "hidden lg:flex" : "flex"
          )}
        >
          <div className="p-3.5 border-b border-border">
            <div className="relative">
              <Search className="h-4 w-4 text-text-tertiary absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari pengguna atau produk..."
                className="input-field pl-9 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border">
            {listLoading ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="skeleton h-16 rounded-lg" />
                ))}
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-sm text-text-secondary">
                {conversations.length === 0
                  ? "Belum ada percakapan. Klik 'Chat Pemilik' pada produk atau 'Kirim Pesan' di halaman booking untuk memulai."
                  : "Tidak ada percakapan yang cocok dengan pencarian."}
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = conv.id === activeConversationId;
                const isMine = conv.lastMessage?.senderId === session?.user?.id;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => router.push(`/messages?c=${conv.id}`)}
                    className={cn(
                      "w-full p-3.5 text-left flex items-start gap-3 transition-colors",
                      isSelected ? "bg-brand-50/80" : "hover:bg-surface-secondary"
                    )}
                  >
                    <UserAvatar
                      src={conv.otherUser.avatarUrl}
                      name={conv.otherUser.name}
                      size="md"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-sm text-text-primary truncate">
                          {conv.otherUser.name}
                        </p>
                        {conv.lastMessage && (
                          <span className="text-[11px] text-text-tertiary shrink-0">
                            {formatRelative(conv.lastMessage.createdAt)}
                          </span>
                        )}
                      </div>

                      {conv.lastProduct && (
                        <p className="text-[11px] text-brand-700 font-medium truncate mt-0.5">
                          {conv.lastProduct.title}
                        </p>
                      )}

                      <div className="flex items-center justify-between gap-2 mt-1">
                        <p className="text-xs text-text-secondary truncate">
                          {conv.lastMessage
                            ? `${isMine ? "Anda: " : ""}${conv.lastMessage.content}`
                            : "Belum ada pesan"}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-brand-600 text-white text-[11px] font-semibold inline-flex items-center justify-center">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Chat Area */}
        <div
          className={cn(
            "lg:col-span-8 flex flex-col bg-surface-secondary/40",
            !activeConversationId ? "hidden lg:flex" : "flex"
          )}
        >
          {!activeConversationId ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <EmptyState
                icon={<MessageSquare className="h-12 w-12" strokeWidth={1.5} />}
                title="Pilih Percakapan"
                description="Pilih percakapan di sebelah kiri, atau mulai obrolan baru dari halaman produk maupun detail booking."
                action={{ label: "Jelajahi Marketplace", href: "/marketplace" }}
              />
            </div>
          ) : chatLoading ? (
            <div className="p-6 space-y-4">
              <SkeletonCard />
            </div>
          ) : activeConv ? (
            <>
              {/* Chat Header */}
              <div className="bg-white border-b border-border px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => router.push("/messages")}
                    className="lg:hidden p-1.5 rounded-lg hover:bg-surface-tertiary"
                    aria-label="Kembali ke daftar pesan"
                  >
                    <ArrowLeft className="h-5 w-5 text-text-secondary" />
                  </button>
                  <UserAvatar
                    src={activeConv.otherUser.avatarUrl}
                    name={activeConv.otherUser.name}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-text-primary truncate">
                        {activeConv.otherUser.name}
                      </p>
                      {activeConv.otherUser.status === "ACTIVE" && (
                        <span className="badge-success text-[11px]">
                          <Shield className="h-3 w-3 mr-1" />
                          Terverifikasi
                        </span>
                      )}
                    </div>
                    {activeConv.lastProduct && (
                      <Link
                        href={`/products/${activeConv.lastProduct.slug}`}
                        className="inline-flex items-center gap-1 text-xs text-brand-600 hover:underline truncate max-w-full"
                      >
                        <Package className="h-3 w-3 shrink-0" />
                        <span className="truncate">{activeConv.lastProduct.title}</span>
                        <span>· {formatRupiah(activeConv.lastProduct.pricePerDay)}/hari</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {/* Message List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[430px]">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-12 text-sm text-text-secondary">
                    <MessageSquare className="h-10 w-10 text-brand-300 mb-2" />
                    <p className="font-medium text-text-primary">Mulai obrolan</p>
                    <p className="text-xs text-text-tertiary mt-1 max-w-xs">
                      Tanyakan ketersediaan, kondisi barang, atau koordinasi serah terima langsung di sini.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === session?.user?.id;
                    return (
                      <div
                        key={msg.id}
                        className={cn("flex", isMine ? "justify-end" : "justify-start")}
                      >
                        <div
                          className={cn(
                            "max-w-[82%] sm:max-w-[72%] rounded-2xl px-4 py-2.5 shadow-sm",
                            isMine
                              ? "bg-brand-600 text-white rounded-br-sm"
                              : "bg-white border border-border text-text-primary rounded-bl-sm"
                          )}
                        >
                          {(msg.product || msg.booking) && (
                            <div
                              className={cn(
                                "mb-1.5 pb-1.5 border-b text-[11px] flex flex-wrap gap-2",
                                isMine ? "border-white/20 text-brand-50" : "border-border text-brand-700"
                              )}
                            >
                              {msg.product && (
                                <Link
                                  href={`/products/${msg.product.slug}`}
                                  className="inline-flex items-center gap-1 hover:underline"
                                >
                                  <Package className="h-3 w-3" />
                                  {msg.product.title}
                                </Link>
                              )}
                              {msg.booking && (
                                <Link
                                  href={`/bookings/${msg.booking.id}`}
                                  className="inline-flex items-center gap-1 hover:underline"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  Booking #{msg.booking.id.slice(0, 8)}
                                </Link>
                              )}
                            </div>
                          )}

                          <p className="text-sm whitespace-pre-wrap break-words">
                            {msg.content}
                          </p>

                          <div
                            className={cn(
                              "mt-1 flex items-center justify-end gap-1 text-[10px]",
                              isMine ? "text-brand-100" : "text-text-tertiary"
                            )}
                          >
                            <span>{formatDateTime(msg.createdAt)}</span>
                            {isMine && (
                              <CheckCheck
                                className={cn(
                                  "h-3 w-3",
                                  msg.readAt ? "text-white" : "text-brand-200/70"
                                )}
                                aria-label={msg.readAt ? "Dibaca" : "Terkirim"}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Box */}
              <form
                onSubmit={handleSend}
                className="bg-white border-t border-border p-3 flex items-end gap-2"
              >
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Tulis pesan... (Enter untuk kirim, Shift+Enter baris baru)"
                  rows={1}
                  maxLength={2000}
                  className="input-field resize-none py-2.5 min-h-[42px] max-h-32 flex-1"
                />
                <Button
                  type="submit"
                  loading={sending}
                  disabled={!draft.trim()}
                  className="shrink-0"
                  aria-label="Kirim pesan"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Kirim</span>
                </Button>
              </form>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="skeleton h-8 w-40" />
          <div className="skeleton h-[520px] rounded-card" />
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
