import type { SupabaseClient, RealtimeChannel } from "@supabase/supabase-js";
import type {
  Database,
  ConversationWithDetails,
  Message,
  SendMessagePayload,
  ChatProposal,
  CurrencyCode,
  PaymentMode,
  MilestonePlanInput,
} from "@freelance/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapChatProposal(p: any): ChatProposal | null {
  if (!p) return null;
  return {
    id: p.id,
    conversationId: p.conversation_id,
    messageId: p.message_id,
    senderId: p.sender_id,
    clientId: p.client_id,
    freelancerId: p.freelancer_id,
    serviceId: p.service_id,
    title: p.title,
    description: p.description,
    currency: (p.currency || "BOB") as CurrencyCode,
    subtotal: Number(p.subtotal) || 0,
    deliveryDays: Number(p.delivery_days) || 1,
    revisionsIncluded: Number(p.revisions_included) || 2,
    paymentMode: (p.payment_mode || "single") as PaymentMode,
    deliverables: Array.isArray(p.deliverables) ? p.deliverables : [],
    milestones: Array.isArray(p.milestones) ? p.milestones : [],
    status: p.status,
    resultingOrderId: p.resulting_order_id,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapMessage(row: any): Message {
  const sender = Array.isArray(row.sender) ? row.sender[0] : row.sender;
  const proposal = Array.isArray(row.proposal) ? row.proposal[0] : row.proposal;
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    content: row.content,
    messageType: row.message_type || "text",
    proposalId: row.proposal_id || null,
    proposal: mapChatProposal(proposal),
    flaggedEvasion: Boolean(row.flagged_evasion),
    attachments: Array.isArray(row.attachments)
      ? (row.attachments as unknown as Message["attachments"])
      : [],
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
    sender: sender
      ? {
          id: sender.id,
          fullName: sender.full_name,
          avatarUrl: sender.avatar_url,
        }
      : null,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapConversation(row: any, unreadCount = 0): ConversationWithDetails {
  const client = Array.isArray(row.client) ? row.client[0] : row.client;
  const freelancer = Array.isArray(row.freelancer) ? row.freelancer[0] : row.freelancer;
  const order = Array.isArray(row.order) ? row.order[0] : row.order;

  return {
    id: row.id,
    clientId: row.client_id,
    freelancerId: row.freelancer_id,
    orderId: row.order_id,
    lastMessage: row.last_message,
    lastMessageAt: row.last_message_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    unreadCount,
    client: client
      ? {
          id: client.id,
          fullName: client.full_name,
          avatarUrl: client.avatar_url,
        }
      : null,
    freelancer: freelancer
      ? {
          id: freelancer.id,
          fullName: freelancer.full_name,
          avatarUrl: freelancer.avatar_url,
          headline: freelancer.headline,
        }
      : null,
    order: order
      ? {
          id: order.id,
          title: order.title,
          status: order.status,
          price: order.price !== null ? Number(order.price) : null,
          currency: (order.currency || "BOB") as CurrencyCode,
        }
      : null,
  };
}

const CONVERSATION_SELECT = `
  id,
  client_id,
  freelancer_id,
  order_id,
  last_message,
  last_message_at,
  created_at,
  updated_at,
  client:profiles!conversations_client_id_fkey(id, full_name, avatar_url),
  freelancer:profiles!conversations_freelancer_id_fkey(id, full_name, avatar_url, headline),
  order:orders!conversations_order_id_fkey(id, title, status, price, currency)
`;

const MESSAGE_SELECT = `
  id,
  conversation_id,
  sender_id,
  content,
  message_type,
  proposal_id,
  flagged_evasion,
  attachments,
  is_read,
  created_at,
  sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url),
  proposal:chat_proposals!messages_proposal_id_fkey(*)
`;

export async function getOrCreateConversation(
  supabase: SupabaseClient<Database>,
  clientId: string,
  freelancerId: string,
  orderId?: string | null
): Promise<{ data: ConversationWithDetails | null; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any).from("conversations").select(CONVERSATION_SELECT);

    if (orderId) {
      query = query.eq("order_id", orderId);
    } else {
      query = query.is("order_id", null);
    }

    const { data: existingList, error: searchErr } = await query;
    if (searchErr) throw searchErr;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const matched = (existingList || []).find((c: any) =>
      (c.client_id === clientId && c.freelancer_id === freelancerId) ||
      (c.client_id === freelancerId && c.freelancer_id === clientId)
    );

    if (matched) {
      return { data: mapConversation(matched), error: null };
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: created, error: insertErr } = await (supabase as any)
      .from("conversations")
      .insert({
        client_id: clientId,
        freelancer_id: freelancerId,
        order_id: orderId || null,
        last_message_at: new Date().toISOString(),
      })
      .select(CONVERSATION_SELECT)
      .single();

    if (insertErr) throw insertErr;
    return { data: mapConversation(created), error: null };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Error al obtener o crear conversación"),
    };
  }
}

export async function getConversationsByUser(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<{ data: ConversationWithDetails[]; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const client = supabase as any;
    const [{ data, error }, { data: unreadRows }] = await Promise.all([
      client
        .from("conversations")
        .select(CONVERSATION_SELECT)
        .or(`client_id.eq.${userId},freelancer_id.eq.${userId}`)
        .order("last_message_at", { ascending: false }),
      client
        .from("messages")
        .select("conversation_id")
        .neq("sender_id", userId)
        .eq("is_read", false),
    ]);

    if (error) throw error;

    const unreadByConv = new Map<string, number>();
    for (const row of unreadRows || []) {
      const cid = row.conversation_id as string;
      unreadByConv.set(cid, (unreadByConv.get(cid) || 0) + 1);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const formatted = (data || []).map((row: any) =>
      mapConversation(row, unreadByConv.get(row.id) || 0)
    );
    return { data: formatted, error: null };
  } catch (err: unknown) {
    return {
      data: [],
      error: err instanceof Error ? err : new Error("Error al obtener conversaciones"),
    };
  }
}

export async function getConversationById(
  supabase: SupabaseClient<Database>,
  conversationId: string
): Promise<{ data: ConversationWithDetails | null; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("conversations")
      .select(CONVERSATION_SELECT)
      .eq("id", conversationId)
      .single();

    if (error) throw error;
    if (!data) return { data: null, error: null };

    return { data: mapConversation(data), error: null };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Error al obtener conversación"),
    };
  }
}

export async function getMessagesByConversation(
  supabase: SupabaseClient<Database>,
  conversationId: string
): Promise<{ data: Message[]; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("messages")
      .select(MESSAGE_SELECT)
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return { data: (data || []).map(mapMessage), error: null };
  } catch (err: unknown) {
    return {
      data: [],
      error: err instanceof Error ? err : new Error("Error al obtener mensajes"),
    };
  }
}

export async function sendMessage(
  supabase: SupabaseClient<Database>,
  payload: SendMessagePayload
): Promise<{ data: Message | null; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("messages")
      .insert({
        conversation_id: payload.conversationId,
        sender_id: payload.senderId,
        content: payload.content.trim(),
        message_type: payload.messageType || "text",
        proposal_id: payload.proposalId || null,
        flagged_evasion: Boolean(payload.flaggedEvasion),
        attachments: payload.attachments || [],
      })
      .select(MESSAGE_SELECT)
      .single();

    if (error) throw error;
    return { data: mapMessage(data), error: null };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Error al enviar mensaje"),
    };
  }
}

export interface CreateChatProposalPayload {
  conversationId: string;
  senderId: string;
  clientId: string;
  freelancerId: string;
  serviceId?: string | null;
  title: string;
  description: string;
  currency: CurrencyCode;
  subtotal: number;
  deliveryDays: number;
  revisionsIncluded: number;
  paymentMode: PaymentMode;
  deliverables: string[];
  milestones: MilestonePlanInput[];
}

export async function createChatProposal(
  supabase: SupabaseClient<Database>,
  payload: CreateChatProposalPayload
): Promise<{ data: Message | null; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const client = supabase as any;
    const { data: proposalRow, error: propErr } = await client
      .from("chat_proposals")
      .insert({
        conversation_id: payload.conversationId,
        sender_id: payload.senderId,
        client_id: payload.clientId,
        freelancer_id: payload.freelancerId,
        service_id: payload.serviceId || null,
        title: payload.title.trim(),
        description: payload.description.trim(),
        currency: payload.currency,
        subtotal: payload.subtotal,
        delivery_days: payload.deliveryDays,
        revisions_included: payload.revisionsIncluded,
        payment_mode: payload.paymentMode,
        deliverables: payload.deliverables,
        milestones: payload.milestones,
      })
      .select("*")
      .single();

    if (propErr || !proposalRow) throw propErr || new Error("Error al crear propuesta");

    const { data: msgRow, error: msgErr } = await client
      .from("messages")
      .insert({
        conversation_id: payload.conversationId,
        sender_id: payload.senderId,
        content: `📄 Propuesta Formal: ${payload.title.trim()} (${payload.currency} ${payload.subtotal.toFixed(2)})`,
        message_type: "proposal",
        proposal_id: proposalRow.id,
        attachments: [],
      })
      .select(MESSAGE_SELECT)
      .single();

    if (msgErr) throw msgErr;

    return { data: mapMessage(msgRow), error: null };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Error al enviar propuesta formal"),
    };
  }
}

export async function updateChatProposalStatus(
  supabase: SupabaseClient<Database>,
  proposalId: string,
  status: "rejected" | "withdrawn"
): Promise<{ success: boolean; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("chat_proposals")
      .update({ status })
      .eq("id", proposalId);
    if (error) throw error;
    return { success: true, error: null };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err : new Error("Error al actualizar estado de propuesta"),
    };
  }
}

export async function markMessagesAsRead(
  supabase: SupabaseClient<Database>,
  conversationId: string,
  currentUserId: string
): Promise<{ success: boolean; error: Error | null }> {
  try {
    const { error } = await supabase
      .from("messages")
      .update({ is_read: true })
      .eq("conversation_id", conversationId)
      .neq("sender_id", currentUserId)
      .eq("is_read", false);

    if (error) throw error;
    return { success: true, error: null };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err : new Error("Error al marcar mensajes como leídos"),
    };
  }
}

export function subscribeToConversationMessages(
  supabase: SupabaseClient<Database>,
  conversationId: string,
  onNewMessage: (msg: Message) => void
): () => void {
  const channel: RealtimeChannel = supabase
    .channel(`chat_${conversationId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      },
      async (payload) => {
        const insertedId = (payload.new as { id?: string })?.id;
        if (!insertedId) return;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: fullRow } = await (supabase as any)
          .from("messages")
          .select(MESSAGE_SELECT)
          .eq("id", insertedId)
          .single();

        if (fullRow) {
          onNewMessage(mapMessage(fullRow));
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
