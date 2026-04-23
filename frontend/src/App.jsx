import React, { useState, useCallback, useRef } from 'react';
import './index.css';

import Sidebar from './components/Sidebar/Sidebar';
import ChatWindow from './components/ChatWindow/ChatWindow';
import InputBar from './components/InputBar/InputBar';
import ImageGen from './components/ImageGen/ImageGen';
import ModelSelector from './components/ModelSelector/ModelSelector';

import { useChat } from './hooks/useChat';
import { useHistory } from './hooks/useHistory';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [inputMode, setInputMode] = useState('chat'); // 'chat' | 'image'

  // ── Stable ref to avoid stale closure in useHistory callback ──
  const loadConvRef = useRef(null);
  const resetChatRef = useRef(null);
  const setConvIdRef = useRef(null);

  // ── History hook ───────────────────────────────────────────────
  const onHistoryLoad = useCallback((conv) => {
    if (conv) {
      loadConvRef.current?.(conv);
      setConvIdRef.current?.(conv._id);
    } else {
      resetChatRef.current?.();
    }
  }, []);

  const {
    conversations,
    activeId,
    loading: historyLoading,
    newConversation,
    selectConversation,
    removeConversation,
    rename,
    refreshTitle,
  } = useHistory(onHistoryLoad);

  // ── Chat hook ──────────────────────────────────────────────────
  const onStreamDone = useCallback(
    (data) => {
      if (data?.conversationId && data?.title) {
        refreshTitle(data.conversationId, data.title);
      }
    },
    [refreshTitle]
  );

  const {
    messages,
    isStreaming,
    error,
    model,
    setModel,
    sendMessage,
    regenerate,
    editLast,
    deleteLast,
    loadConversation,
    resetChat,
    setConversationId,
    getConversationId,
  } = useChat(onStreamDone);

  // Wire refs so useHistory callback can call chat methods without stale closures
  loadConvRef.current = loadConversation;
  resetChatRef.current = resetChat;
  setConvIdRef.current = setConversationId;

  // ── Helpers ────────────────────────────────────────────────────
  const ensureConversation = async () => {
    if (!getConversationId()) {
      const conv = await newConversation(model);
      setConversationId(conv._id);
      return conv._id;
    }
    return getConversationId();
  };

  const handleNew = async () => {
    const conv = await newConversation(model);
    setConversationId(conv._id);
    resetChat();
    setConversationId(conv._id); // re-set after reset
  };

  const handleSend = async (text, imageBase64 = null) => {
    await ensureConversation();
    await sendMessage(text, imageBase64);
  };

  const handleSuggestion = async (text) => {
    await ensureConversation();
    await sendMessage(text);
  };

  // Called from InputBar when user switches between Chat / Image Gen tabs
  const handleModeChange = (newMode) => setInputMode(newMode);

  const activeTitle =
    conversations.find((c) => c._id === activeId)?.title || "Ahmed's Ai platform";

  return (
    <div className="app">
      {/* ── Sidebar ─────────────────────────── */}
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        loading={historyLoading}
        onNew={handleNew}
        onSelect={selectConversation}
        onDelete={removeConversation}
        onRename={rename}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((o) => !o)}
      />

      <div className="app__main">
        {/* ── Top bar ─────────────────────── */}
        <header className={`topbar ${sidebarOpen ? 'topbar--sidebar-open' : ''}`}>
          <span className="topbar__title">{activeTitle}</span>
          <div className="topbar__right">
            <ModelSelector model={model} onChange={setModel} />
          </div>
        </header>

        {/* ── Chat messages ────────────────── */}
        <ChatWindow
          messages={messages}
          isStreaming={isStreaming}
          sidebarOpen={sidebarOpen}
          onRegenerate={regenerate}
          onEdit={editLast}
          onDelete={deleteLast}
          onSuggestion={handleSuggestion}
        />

        {/* ── Image gen panel (shown when mode = image) ── */}
        {inputMode === 'image' && (
          <div className={`image-gen-panel ${sidebarOpen ? 'image-gen-panel--sidebar-open' : ''}`}>
            <ImageGen />
          </div>
        )}

        {/* ── Input bar ────────────────────── */}
        <InputBar
          onSend={handleSend}
          isStreaming={isStreaming}
          model={model}
          sidebarOpen={sidebarOpen}
          onModeChange={handleModeChange}
        />
      </div>

      {/* ── Error toast ──────────────────── */}
      {error && <div className="error-toast">⚠️ {error}</div>}
    </div>
  );
}

export default App;
