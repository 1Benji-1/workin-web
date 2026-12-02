import React, { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useConversations } from "../../hooks/useConversations";
import { useChat } from "../../hooks/useChat";
import { ConversationList } from "./ConversationList";
import { ChatWindow } from "./ChatWindow";
import { DashboardLayout } from "../../shared/components/DashboardLayout";

export default function MessagesPage() {
  const { id: routeConversationId } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const { conversations, loading: loadingConversations } = useConversations();

  const activeConversationId =
    routeConversationId ||
    (conversations.length > 0 && window.innerWidth >= 768 ? conversations[0].id : undefined);

  useEffect(() => {
    if (!routeConversationId && conversations.length > 0 && window.innerWidth >= 768) {
      navigate(`/messages/${conversations[0].id}`, { replace: true });
    }
  }, [routeConversationId, conversations, navigate]);

  const {
    conversation,
    messages,
    hasActiveEscrow,
    loading: loadingChat,
    sending,
    sendMessage,
    sendProposal,
    acceptProposal,
    updateProposal,
    messagesEndRef,
  } = useChat(activeConversationId);

  const handleSelectConversation = (selectedId: string) => {
    navigate(`/messages/${selectedId}`);
  };

  const handleBackToList = () => {
    navigate("/messages");
  };

  return (
    <DashboardLayout
      title="Mensajes y Propuestas"
      subtitle="Coordina los detalles de tu proyecto, recibe propuestas formales y contrata con pago protegido."
    >
      <div className="min-h-[500px] h-[calc(100vh-9rem)] sm:h-[calc(100vh-13rem)] bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs flex">
        <div
          className={`w-full md:w-80 lg:w-96 flex-shrink-0 h-full ${
            routeConversationId ? "hidden md:flex" : "flex"
          }`}
        >
          <ConversationList
            conversations={conversations}
            activeId={activeConversationId}
            onSelectConversation={handleSelectConversation}
            loading={loadingConversations}
          />
        </div>

        <div
          className={`flex-1 h-full min-w-0 ${
            !routeConversationId ? "hidden md:flex" : "flex"
          }`}
        >
          <ChatWindow
            conversation={conversation}
            messages={messages}
            hasActiveEscrow={hasActiveEscrow}
            loading={loadingChat}
            sending={sending}
            onSendMessage={sendMessage}
            onSendProposal={sendProposal}
            onAcceptProposal={acceptProposal}
            onUpdateProposal={updateProposal}
            messagesEndRef={messagesEndRef}
            onBackToList={handleBackToList}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}
