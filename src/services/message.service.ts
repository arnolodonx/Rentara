import { prisma } from "@/lib/prisma";
import { createNotification } from "@/services/notification.service";

function sortParticipants(userA: string, userB: string): [string, string] {
  return userA < userB ? [userA, userB] : [userB, userA];
}

const PARTICIPANT_SELECT = {
  id: true,
  name: true,
  avatarUrl: true,
  status: true,
} as const;

const PRODUCT_CONTEXT_SELECT = {
  id: true,
  title: true,
  slug: true,
  pricePerDay: true,
  images: { orderBy: { sortOrder: "asc" as const }, take: 1, select: { url: true } },
} as const;

export async function getOrCreateConversation(
  currentUserId: string,
  recipientId: string,
  productId?: string
) {
  if (currentUserId === recipientId) {
    throw new Error("CANNOT_MESSAGE_SELF");
  }

  const recipient = await prisma.user.findUnique({
    where: { id: recipientId },
    select: PARTICIPANT_SELECT,
  });
  if (!recipient) {
    throw new Error("USER_NOT_FOUND");
  }

  if (productId) {
    const productExists = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (!productExists) {
      throw new Error("PRODUCT_NOT_FOUND");
    }
  }

  const [participantOneId, participantTwoId] = sortParticipants(currentUserId, recipientId);

  const existing = await prisma.conversation.findUnique({
    where: {
      participantOneId_participantTwoId: { participantOneId, participantTwoId },
    },
    include: {
      participantOne: { select: PARTICIPANT_SELECT },
      participantTwo: { select: PARTICIPANT_SELECT },
      lastProduct: { select: PRODUCT_CONTEXT_SELECT },
    },
  });

  if (existing) {
    if (productId && existing.lastProductId !== productId) {
      return prisma.conversation.update({
        where: { id: existing.id },
        data: { lastProductId: productId },
        include: {
          participantOne: { select: PARTICIPANT_SELECT },
          participantTwo: { select: PARTICIPANT_SELECT },
          lastProduct: { select: PRODUCT_CONTEXT_SELECT },
        },
      });
    }
    return existing;
  }

  return prisma.conversation.create({
    data: {
      participantOneId,
      participantTwoId,
      lastProductId: productId ?? null,
    },
    include: {
      participantOne: { select: PARTICIPANT_SELECT },
      participantTwo: { select: PARTICIPANT_SELECT },
      lastProduct: { select: PRODUCT_CONTEXT_SELECT },
    },
  });
}

export async function listUserConversations(userId: string) {
  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ participantOneId: userId }, { participantTwoId: userId }],
    },
    include: {
      participantOne: { select: PARTICIPANT_SELECT },
      participantTwo: { select: PARTICIPANT_SELECT },
      lastProduct: { select: PRODUCT_CONTEXT_SELECT },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          id: true,
          content: true,
          senderId: true,
          readAt: true,
          createdAt: true,
        },
      },
    },
    orderBy: { lastMessageAt: "desc" },
  });

  const unreadGroups = await prisma.message.groupBy({
    by: ["conversationId"],
    where: {
      conversation: {
        OR: [{ participantOneId: userId }, { participantTwoId: userId }],
      },
      senderId: { not: userId },
      readAt: null,
    },
    _count: { _all: true },
  });

  const unreadMap = new Map(
    unreadGroups.map((g) => [g.conversationId, g._count._all])
  );

  let totalUnread = 0;
  const items = conversations.map((c) => {
    const otherUser = c.participantOneId === userId ? c.participantTwo : c.participantOne;
    const unreadCount = unreadMap.get(c.id) ?? 0;
    totalUnread += unreadCount;
    return {
      id: c.id,
      otherUser,
      lastProduct: c.lastProduct,
      lastMessage: c.messages[0] ?? null,
      lastMessageAt: c.lastMessageAt.toISOString(),
      unreadCount,
    };
  });

  return { conversations: items, totalUnread };
}

export async function getConversationMessages(conversationId: string, userId: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      participantOne: { select: PARTICIPANT_SELECT },
      participantTwo: { select: PARTICIPANT_SELECT },
      lastProduct: { select: PRODUCT_CONTEXT_SELECT },
    },
  });

  if (!conversation) {
    throw new Error("CONVERSATION_NOT_FOUND");
  }
  if (conversation.participantOneId !== userId && conversation.participantTwoId !== userId) {
    throw new Error("FORBIDDEN");
  }

  await prisma.message.updateMany({
    where: {
      conversationId,
      senderId: { not: userId },
      readAt: null,
    },
    data: { readAt: new Date() },
  });

  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    include: {
      product: { select: { id: true, title: true, slug: true } },
      booking: { select: { id: true, status: true } },
    },
  });

  const otherUser =
    conversation.participantOneId === userId
      ? conversation.participantTwo
      : conversation.participantOne;

  return {
    conversation: {
      id: conversation.id,
      otherUser,
      lastProduct: conversation.lastProduct,
      lastMessageAt: conversation.lastMessageAt.toISOString(),
    },
    messages: messages.map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      senderId: m.senderId,
      content: m.content,
      product: m.product,
      booking: m.booking,
      readAt: m.readAt ? m.readAt.toISOString() : null,
      createdAt: m.createdAt.toISOString(),
    })),
  };
}

export async function sendMessage(
  senderId: string,
  params: {
    conversationId?: string;
    recipientId?: string;
    content: string;
    productId?: string;
    bookingId?: string;
  }
) {
  let targetConversationId = params.conversationId;
  let resolvedRecipientId = params.recipientId;
  let resolvedProductId = params.productId;

  if (params.bookingId) {
    const booking = await prisma.booking.findUnique({
      where: { id: params.bookingId },
      select: { id: true, renterId: true, ownerId: true, productId: true },
    });
    if (!booking) throw new Error("BOOKING_NOT_FOUND");
    if (booking.renterId !== senderId && booking.ownerId !== senderId) {
      throw new Error("FORBIDDEN");
    }
    if (!resolvedProductId) resolvedProductId = booking.productId;
    if (!resolvedRecipientId && !targetConversationId) {
      resolvedRecipientId = booking.renterId === senderId ? booking.ownerId : booking.renterId;
    }
  }

  if (targetConversationId) {
    const conv = await prisma.conversation.findUnique({
      where: { id: targetConversationId },
      select: { id: true, participantOneId: true, participantTwoId: true },
    });
    if (!conv) throw new Error("CONVERSATION_NOT_FOUND");
    if (conv.participantOneId !== senderId && conv.participantTwoId !== senderId) {
      throw new Error("FORBIDDEN");
    }
    resolvedRecipientId =
      conv.participantOneId === senderId ? conv.participantTwoId : conv.participantOneId;
  } else if (resolvedRecipientId) {
    const conv = await getOrCreateConversation(senderId, resolvedRecipientId, resolvedProductId);
    targetConversationId = conv.id;
  } else {
    throw new Error("INVALID_TARGET");
  }

  if (resolvedProductId) {
    const prod = await prisma.product.findUnique({
      where: { id: resolvedProductId },
      select: { id: true },
    });
    if (!prod) throw new Error("PRODUCT_NOT_FOUND");
  }

  const [message, sender] = await prisma.$transaction(async (tx) => {
    const created = await tx.message.create({
      data: {
        conversationId: targetConversationId!,
        senderId,
        content: params.content,
        productId: resolvedProductId ?? null,
        bookingId: params.bookingId ?? null,
      },
      include: {
        product: { select: { id: true, title: true, slug: true } },
        booking: { select: { id: true, status: true } },
      },
    });

    await tx.conversation.update({
      where: { id: targetConversationId! },
      data: {
        lastMessageAt: created.createdAt,
        ...(resolvedProductId ? { lastProductId: resolvedProductId } : {}),
      },
    });

    const senderRecord = await tx.user.findUnique({
      where: { id: senderId },
      select: { name: true },
    });

    return [created, senderRecord] as const;
  });

  if (resolvedRecipientId) {
    const preview =
      params.content.length > 100 ? `${params.content.slice(0, 100)}…` : params.content;
    await createNotification(
      resolvedRecipientId,
      "NEW_MESSAGE",
      `Pesan baru dari ${sender?.name ?? "Pengguna"}`,
      preview,
      `/messages?c=${targetConversationId}`
    ).catch((err) => {
      console.error("[sendMessage] Notification failed:", err);
    });
  }

  return {
    id: message.id,
    conversationId: message.conversationId,
    senderId: message.senderId,
    content: message.content,
    product: message.product,
    booking: message.booking,
    readAt: message.readAt ? message.readAt.toISOString() : null,
    createdAt: message.createdAt.toISOString(),
  };
}

export async function getUnreadMessageCount(userId: string) {
  return prisma.message.count({
    where: {
      conversation: {
        OR: [{ participantOneId: userId }, { participantTwoId: userId }],
      },
      senderId: { not: userId },
      readAt: null,
    },
  });
}
