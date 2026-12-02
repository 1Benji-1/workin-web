import { useState, useEffect, useCallback, useRef } from "react";
import type { Message, ConversationWithDetails, MessageAttachment } from "@freelance/types";
import {
  getConversationById,
  getMessagesByConversation,
  sendMessage as apiSendMessage,
  createChatProposal,
  updateChatProposalStatus,
  acceptChatProposal,
  markMessagesAsRead,
  subscribeToConversationMessages,
} from "@freelance/api";
import { validateMessageInput, detectAndSanitizeEvasion } from "@freelance/core";
import { supabase } from "../shared/lib/supabaseClient";
import { useAuth } from "../shared/context/AuthContext";
import type { ChatProposalFormValues } from "../features/messaging/ChatProposalModal";

const FUNDED_ORDER_STATUSES = new Set(["en_progreso", "entregado", "aprobado", "cerrado"]);

export function useChat(conversationId?: string) {
  const { user } = useAuth();
  const [conversation, setConversation] = useState<ConversationWithDetails | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState<boolean>(Boolean(conversationId));
  const [sending, setSending] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const hasActiveEscrow = Boolean(
    conversation?.order && FUNDED_ORDER_STATUSES.has(conversation.order.status)
  );

  const scrollToBottom = useCallback((smooth = true) => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
    }
  }, []);

  const loadChat = useCallback(async () => {
    if (!conversationId) {
      setConversation(null);
      setMessages([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [convRes, msgRes] = await Promise.all([
        getConversationById(supabase, conversationId),
        getMessagesByConversation(supabase, conversationId),
      ]);

      if (convRes.error) throw convRes.error;
      if (msgRes.error) throw msgRes.error;

      setConversation(convRes.data);
      setMessages(msgRes.data);

      if (user) {
        await markMessagesAsRead(supabase, conversationId, user.id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al cargar el chat");
    } finally {
      setLoading(false);
      setTimeout(() => scrollToBottom(false), 50);
    }
  }, [conversationId, user, scrollToBottom]);

  useEffect(() => {
    loadChat();
  }, [loadChat]);

  useEffect(() => {
    if (!conversationId) return;

    const unsubscribe = subscribeToConversationMessages(
      supabase,
      conversationId,
      (newMessage) => {
        setMessages((prev) => {
          if (prev.some((m) => m.id === newMessage.id)) return prev;
          return [...prev, newMessage];
        });

        if (user && newMessage.senderId !== user.id) {
          markMessagesAsRead(supabase, conversationId, user.id);
        }

        setTimeout(() => scrollToBottom(true), 50);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [conversationId, user, scrollToBottom]);

  const sendMessage = async (
    content: string,
    attachments?: MessageAttachment[]
  ): Promise<{ success: boolean; error?: string; evasionFlagged?: boolean }> => {
    if (!conversationId || !user) {
      return { success: false, error: "Conversación o usuario no disponible" };
    }

    const rawText = content.trim() || (attachments && attachments.length > 0 ? "📎 Archivo adjunto" : "");
    const validation = validateMessageInput(rawText);
    if (!validation.isValid) {
      return { success: false, error: validation.error };
    }

    // Filtro Anti-Evasión pre-Escrow
    let finalContent = rawText;
    let flaggedEvasion = false;
    if (!hasActiveEscrow) {
      const check = detectAndSanitizeEvasion(rawText);
      if (check.hasViolation) {
        finalContent = check.sanitizedText;
        flaggedEvasion = true;
      }
    }

    setSending(true);
    try {
      const { data, error: sendErr } = await apiSendMessage(supabase, {
        conversationId,
        senderId: user.id,
        content: finalContent,
        flaggedEvasion,
        attachments,
      });

      if (sendErr) throw sendErr;

      if (data) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === data.id)) return prev;
          return [...prev, data];
        });
        setTimeout(() => scrollToBottom(true), 50);
      }

      return { success: true, evasionFlagged: flaggedEvasion };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al enviar mensaje";
      return { success: false, error: msg };
    } finally {
      setSending(false);
    }
  };

  const sendProposal = async (
    values: ChatProposalFormValues
  ): Promise<{ success: boolean; error?: string }> => {
    if (!conversation || !user) {
      return { success: false, error: "Conversación no activa" };
    }
    const { data, error: propErr } = await createChatProposal(supabase, {
      conversationId: conversation.id,
      senderId: user.id,
      clientId: conversation.clientId,
      freelancerId: conversation.freelancerId,
      ...values,
    });
    if (propErr) {
      return { success: false, error: propErr.message };
    }
    if (data) {
      setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
      setTimeout(() => scrollToBottom(true), 50);
    }
    return { success: true };
  };

  const acceptProposal = async (
    proposalId: string
  ): Promise<{ orderId?: string; error?: string }> => {
    const { data, error: accErr } = await acceptChatProposal(supabase, proposalId);
    if (accErr) return { error: accErr.message };
    await loadChat();
    const orderId = (data as { order_id?: string } | null)?.order_id;
    return { orderId };
  };

  const updateProposal = async (
    proposalId: string,
    nextStatus: "rejected" | "withdrawn"
  ): Promise<{ error?: string }> => {
    const { error: updErr } = await updateChatProposalStatus(supabase, proposalId, nextStatus);
    if (updErr) return { error: updErr.message };
    await loadChat();
    return {};
  };

  return {
    conversation,
    messages,
    hasActiveEscrow,
    loading,
    sending,
    error,
    messagesEndRef,
    sendMessage,
    sendProposal,
    acceptProposal,
    updateProposal,
    scrollToBottom,
    refetch: loadChat,
  };
}
