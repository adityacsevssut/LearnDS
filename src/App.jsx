import { useEffect, useRef, useState } from "react";
import {
  ArrowUpIcon,
  CodeBracketIcon,
  NewChatIcon,
  SidebarIcon,
  StopIcon,
} from "./components/Icons";
import { MessageBubble, TypingBubble } from "./components/MessageBubble";
import { Sidebar } from "./components/Sidebar";
import { SUGGESTED_PROMPTS } from "./constants/instructorConfig";
import { askDsaInstructor } from "./services/geminiApi";

const CHATS_STORAGE_KEY = "dsa_instructor_chats_v1";
const SIDEBAR_WIDTH_STORAGE_KEY = "learnds_sidebar_width_v1";
const DEFAULT_SIDEBAR_WIDTH = 260;
const MIN_SIDEBAR_WIDTH = 200;
const MAX_SIDEBAR_WIDTH = 420;
const COLLAPSE_DRAG_THRESHOLD = 130;

function loadStoredChats() {
  try {
    const raw = localStorage.getItem(CHATS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredSidebarWidth() {
  try {
    const raw = Number(localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY));
    if (
      Number.isFinite(raw) &&
      raw >= MIN_SIDEBAR_WIDTH &&
      raw <= MAX_SIDEBAR_WIDTH
    ) {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_SIDEBAR_WIDTH;
}

function createChatTitle(text) {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= 42) return normalized;
  return `${normalized.slice(0, 42)}...`;
}

export default function App() {
  const [chats, setChats] = useState(loadStoredChats);
  const [activeChatId, setActiveChatId] = useState(null);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth > 768 : true
  );
  const [sidebarWidth, setSidebarWidth] = useState(loadStoredSidebarWidth);
  const [isResizing, setIsResizing] = useState(false);

  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const dragStateRef = useRef(null);

  const activeChat = chats.find((c) => c.id === activeChatId) || null;
  const messages = activeChat ? activeChat.messages : [];

  useEffect(() => {
    try {
      localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(chats));
    } catch {
      // Ignore storage quota errors
    }
  }, [chats]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(sidebarWidth));
    } catch {
      // Ignore storage quota errors
    }
  }, [sidebarWidth]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isLoading, errorMessage]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  useEffect(() => {
    function handleShortcut(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    if (!isResizing) return;

    function handlePointerMove(e) {
      const state = dragStateRef.current;
      if (!state) return;

      const delta = e.clientX - state.startX;
      const nextWidth = state.startWidth + delta;

      if (nextWidth < COLLAPSE_DRAG_THRESHOLD) {
        dragStateRef.current = null;
        setIsResizing(false);
        setSidebarOpen(false);
        return;
      }

      const clamped = Math.min(
        MAX_SIDEBAR_WIDTH,
        Math.max(MIN_SIDEBAR_WIDTH, nextWidth)
      );
      setSidebarWidth(clamped);
    }

    function stopResize() {
      dragStateRef.current = null;
      setIsResizing(false);
    }

    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", stopResize);
    window.addEventListener("pointercancel", stopResize);

    return () => {
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", stopResize);
      window.removeEventListener("pointercancel", stopResize);
    };
  }, [isResizing]);

  function handleResizeStart(e) {
    if (window.innerWidth <= 768) return;
    e.preventDefault();
    dragStateRef.current = {
      startX: e.clientX,
      startWidth: sidebarWidth,
    };
    setIsResizing(true);
  }

  function abortPendingRequest() {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }

  function handleNewChat() {
    abortPendingRequest();
    setIsLoading(false);
    setErrorMessage(null);
    setActiveChatId(null);
    if (window.innerWidth <= 768) {
      setSidebarOpen(false);
    }
    setTimeout(() => textareaRef.current?.focus(), 0);
  }

  function handleSelectChat(chatId) {
    if (chatId === activeChatId) {
      if (window.innerWidth <= 768) setSidebarOpen(false);
      return;
    }
    abortPendingRequest();
    setIsLoading(false);
    setErrorMessage(null);
    setActiveChatId(chatId);
    if (window.innerWidth <= 768) {
      setSidebarOpen(false);
    }
  }

  function handleDeleteChat(chatId) {
    if (chatId === activeChatId) {
      abortPendingRequest();
      setIsLoading(false);
      setErrorMessage(null);
      setActiveChatId(null);
    }
    setChats((prev) => prev.filter((c) => c.id !== chatId));
  }

  async function requestAssistantReply(targetChatId, conversationMessages) {
    abortPendingRequest();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const replyText = await askDsaInstructor({
        messages: conversationMessages,
        signal: controller.signal,
      });

      const assistantMsg = {
        id: crypto.randomUUID(),
        role: "assistant",
        text: replyText,
      };

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === targetChatId
            ? { ...chat, messages: [...chat.messages, assistantMsg] }
            : chat
        )
      );
    } catch (err) {
      if (err.name === "AbortError") {
        return;
      }
      setErrorMessage(
        err.message || "Something went wrong while contacting Gemini."
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsLoading(false);
    }
  }

  async function handleSend(promptText) {
    const trimmed = (promptText ?? input).trim();
    if (!trimmed || isLoading) return;

    const userMsg = {
      id: crypto.randomUUID(),
      role: "user",
      text: trimmed,
    };

    setInput("");
    setErrorMessage(null);

    let targetChatId = activeChatId;
    let nextMessages = [...messages, userMsg];

    if (!targetChatId) {
      targetChatId = crypto.randomUUID();
      const newChat = {
        id: targetChatId,
        title: createChatTitle(trimmed),
        createdAt: Date.now(),
        messages: [userMsg],
      };
      nextMessages = [userMsg];
      setChats((prev) => [newChat, ...prev]);
      setActiveChatId(targetChatId);
    } else {
      setChats((prev) =>
        prev.map((chat) =>
          chat.id === targetChatId
            ? { ...chat, messages: [...chat.messages, userMsg] }
            : chat
        )
      );
    }

    await requestAssistantReply(targetChatId, nextMessages);
  }

  function handleRetry() {
    if (!activeChat || activeChat.messages.length === 0 || isLoading) return;
    requestAssistantReply(activeChat.id, activeChat.messages);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        isOpen={sidebarOpen}
        width={sidebarWidth}
        isResizing={isResizing}
        chats={chats}
        activeChatId={activeChatId}
        onClose={() => setSidebarOpen(false)}
        onResizeStart={handleResizeStart}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
      />

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            {!sidebarOpen && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSidebarOpen(true)}
                title="Open sidebar (Ctrl+B)"
                aria-label="Open sidebar"
              >
                <SidebarIcon size={18} />
              </button>
            )}
            <div className="topbar-title-group">
              <span className="topbar-title">LearnDS</span>
            </div>
          </div>

          <div className="topbar-right">
            {!sidebarOpen && (
              <button
                type="button"
                className="icon-btn"
                onClick={handleNewChat}
                title="New chat"
                aria-label="New chat"
              >
                <NewChatIcon size={18} />
              </button>
            )}
          </div>
        </header>

        <div className="chat-scroll">
          <div className="chat-container">
            {messages.length === 0 ? (
              <section className="welcome-screen">
                <div className="welcome-badge" aria-hidden="true">
                  <CodeBracketIcon size={24} />
                </div>
                <h1>What DSA topic can I help with?</h1>
                <p>
                  Ask any Data Structures &amp; Algorithms question for a simple
                  explanation, code example, and clean table. Off-topic chat
                  will be turned away.
                </p>

                <div className="prompt-grid">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="prompt-chip"
                      onClick={() => handleSend(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </section>
            ) : (
              <div className="messages-list">
                {messages.map((msg) => (
                  <MessageBubble key={msg.id} message={msg} />
                ))}

                {isLoading && <TypingBubble />}

                {errorMessage && (
                  <div className="error-banner" role="alert">
                    <div className="error-text">{errorMessage}</div>
                    <div className="error-actions">
                      <button
                        type="button"
                        className="error-btn"
                        onClick={handleRetry}
                      >
                        Retry
                      </button>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </div>

        <footer className="composer-region">
          <div className="composer-wrap">
            <form
              className="composer-box"
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
            >
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a DSA question..."
                aria-label="Ask a DSA question"
              />

              {isLoading ? (
                <button
                  type="button"
                  className="send-btn stop"
                  onClick={abortPendingRequest}
                  title="Stop generating"
                  aria-label="Stop generating"
                >
                  <StopIcon size={13} />
                </button>
              ) : (
                <button
                  type="submit"
                  className="send-btn"
                  disabled={!input.trim()}
                  title="Send message"
                  aria-label="Send message"
                >
                  <ArrowUpIcon size={18} />
                </button>
              )}
            </form>

            <p className="composer-note">
              LearnDS answers Data Structures &amp; Algorithms queries only.
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}
