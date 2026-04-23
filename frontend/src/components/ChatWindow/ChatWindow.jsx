import React, { useEffect, useRef } from 'react';
import MessageBubble from '../MessageBubble/MessageBubble';
import './ChatWindow.css';

const SUGGESTIONS = [
  '✨ Write a poem about the stars',
  '💻 Explain async/await in JavaScript',
  '🌍 What are the latest AI breakthroughs?',
  '🧮 Solve this integral: ∫x²dx',
];

const ChatWindow = ({
  messages,
  isStreaming,
  onRegenerate,
  onEdit,
  onDelete,
  onSuggestion,   // ← separate handler for welcome screen chips
  sidebarOpen,
}) => {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const isEmpty = messages.length === 0;

  return (
    <main className={`chat-window ${sidebarOpen ? 'chat-window--sidebar-open' : ''}`}>
      {isEmpty ? (
        <div className="chat-window__empty">
          <h1 className="chat-window__empty-title">Ahmed's Ai platform Chat</h1>
          <p className="chat-window__empty-sub">
            Powered by OpenAI · GPT-4o · Vision · DALL·E · Whisper
          </p>
          <div className="chat-window__suggestions">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                className="chat-window__suggestion"
                onClick={() => onSuggestion && onSuggestion(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="chat-window__messages">
          {messages.map((msg, idx) => {
            const isLastMsg = idx === messages.length - 1;
            // Find the last user message index for edit/delete actions
            const lastUserIdx = messages.reduceRight(
              (acc, m, i) => (acc === -1 && m.role === 'user' ? i : acc),
              -1
            );
            return (
              <MessageBubble
                key={msg._id || idx}
                message={msg}
                isLast={isLastMsg}
                isLastUser={msg.role === 'user' && idx === lastUserIdx}
                isStreaming={isStreaming && isLastMsg && msg.role === 'assistant'}
                onRegenerate={onRegenerate}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            );
          })}
          <div ref={bottomRef} />
        </div>
      )}
    </main>
  );
};

export default ChatWindow;
