import React, { useState } from 'react';
import { useChat } from '../useChat';
import Sidebar from './Sidebar';
import ChatView from './ChatView';
import ChatInput from './ChatInput';
import './Chat.css';

interface ChatProps {
  onLock?: () => void;
  onChangePin?: (currentPin: string, newPin: string) => Promise<void>;
  onLogout?: () => void;
  userEmail?: string;
}

const Chat: React.FC<ChatProps> = ({
  onLock,
  onChangePin,
  onLogout,
  userEmail,
}) => {
  const {
    conversations,
    activeConversation,
    activeId,
    isStreaming,
    loading,
    selectConversation,
    newConversation,
    deleteConversation,
    sendMessage,
    stopStreaming,
  } = useChat();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const handleSelect = (id: string) => {
    selectConversation(id);
    setMobileSidebarOpen(false);
  };

  const handleNew = () => {
    newConversation();
    setMobileSidebarOpen(false);
  };

  if (loading) {
    return (
      <div className="chat-app chat-app--loading" role="status" aria-live="polite">
        Chats werden geladen…
      </div>
    );
  }

  return (
    <div className="chat-app">
      <div
        className={`chat-app__sidebar${
          mobileSidebarOpen ? ' chat-app__sidebar--open' : ''
        }`}
      >
        <Sidebar
          conversations={conversations}
          activeId={activeId}
          isStreaming={isStreaming}
          onSelect={handleSelect}
          onNew={handleNew}
          onDelete={deleteConversation}
          onLock={onLock}
          onChangePin={onChangePin}
          onLogout={onLogout}
          userEmail={userEmail}
        />
      </div>

      {mobileSidebarOpen && (
        <div
          className="chat-app__overlay"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden
        />
      )}

      <main className="chat-app__main">
        <header className="chat-app__topbar">
          <button
            type="button"
            className="chat-app__menu"
            onClick={() => setMobileSidebarOpen((v) => !v)}
            aria-label="Menü öffnen"
          >
            <span aria-hidden>☰</span>
          </button>
          <h2 className="chat-app__title">
            {activeConversation?.title ?? 'Neuer Chat'}
          </h2>
          <div className="chat-app__spacer" />
        </header>

        <ChatView
          conversation={activeConversation}
          isStreaming={isStreaming}
          onSuggestionClick={sendMessage}
        />

        <ChatInput
          onSend={sendMessage}
          onStop={stopStreaming}
          isStreaming={isStreaming}
        />
      </main>
    </div>
  );
};

export default Chat;
