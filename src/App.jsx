import { useState, useRef, useEffect } from "react";
import "./App.css";

const STORAGE_KEY = "chatbot_conversations_v1";
const THEME_KEY = "chatbot_theme_v1";

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function newConversation() {
  return {
    id: uid(),
    title: "New chat",
    messages: [],
  };
}

export default function App() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem(THEME_KEY) || "dark"
  );
  const [conversations, setConversations] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [newConversation()];
  });
  const [activeId, setActiveId] = useState(
    () => conversations[0]?.id || newConversation().id
  );
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem("chatbot_api_key") || ""
  );
  const [showSettings, setShowSettings] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
  }, [conversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversations, activeId]);

  const active =
    conversations.find((c) => c.id === activeId) || conversations[0];

  function updateConversation(id, updater) {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? updater(c) : c))
    );
  }

  function handleNewChat() {
    const conv = newConversation();
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
  }

  function handleDeleteChat(id) {
    setConversations((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      if (filtered.length === 0) {
        const conv = newConversation();
        setActiveId(conv.id);
        return [conv];
      }
      if (id === activeId) setActiveId(filtered[0].id);
      return filtered;
    });
  }

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading || !active) return;
    setInput("");

    const userMsg = { id: uid(), role: "user", content: text };
    let convId = active.id;

    updateConversation(convId, (c) => ({
      ...c,
      title:
        c.messages.length === 0
          ? text.slice(0, 30) + (text.length > 30 ? "…" : "")
          : c.title,
      messages: [...c.messages, userMsg],
    }));

    setLoading(true);

    try {
      const history = [...active.messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const reply = await getAssistantReply(history, apiKey);

      const botMsg = { id: uid(), role: "assistant", content: reply };
      updateConversation(convId, (c) => ({
        ...c,
        messages: [...c.messages, botMsg],
      }));
    } catch (err) {
      const botMsg = {
        id: uid(),
        role: "assistant",
        content:
          "⚠️ Error: " +
          (err?.message ||
            "Could not get a response. Check your API key/settings."),
      };
      updateConversation(convId, (c) => ({
        ...c,
        messages: [...c.messages, botMsg],
      }));
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <button className="new-chat-btn" onClick={handleNewChat}>
          + New chat
        </button>
        <div className="conversation-list">
          {conversations.map((c) => (
            <div
              key={c.id}
              className={`conversation-item ${
                c.id === activeId ? "active" : ""
              }`}
              onClick={() => setActiveId(c.id)}
            >
              <span className="conv-title">{c.title}</span>
              <button
                className="delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteChat(c.id);
                }}
                title="Delete chat"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <div className="sidebar-footer">
          <button
            className="settings-btn"
            onClick={() => setShowSettings((s) => !s)}
          >
            ⚙ Settings
          </button>
          <button
            className="theme-toggle"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          >
            {theme === "dark" ? "☀ Light mode" : "🌙 Dark mode"}
          </button>
        </div>
        {showSettings && (
          <div className="settings-panel">
            <label>Anthropic API Key</label>
            <input
              type="password"
              placeholder="sk-ant-..."
              value={apiKey}
              onChange={(e) => {
                setApiKey(e.target.value);
                localStorage.setItem("chatbot_api_key", e.target.value);
              }}
            />
            <p className="settings-hint">
              Stored only in your browser (localStorage). Required for real
              AI replies; otherwise a demo echo response is used.
            </p>
          </div>
        )}
      </aside>

      <main className="chat-main">
        <header className="chat-header">
          <h1>{active?.title || "New chat"}</h1>
        </header>

        <div className="messages">
          {active?.messages.length === 0 && (
            <div className="empty-state">
              <h2>How can I help you today?</h2>
              <p>Start typing below to begin a conversation.</p>
            </div>
          )}
          {active?.messages.map((m) => (
            <div key={m.id} className={`message ${m.role}`}>
              <div className="avatar">{m.role === "user" ? "🧑" : "🤖"}</div>
              <div className="bubble">{m.content}</div>
            </div>
          ))}
          {loading && (
            <div className="message assistant">
              <div className="avatar">🤖</div>
              <div className="bubble typing">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="input-area">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Send a message..."
            rows={1}
          />
          <button onClick={sendMessage} disabled={loading || !input.trim()}>
            ➤
          </button>
        </div>
      </main>
    </div>
  );
}

// Calls the Anthropic API directly if an API key is provided.
// NOTE: Calling the Anthropic API directly from a browser will hit CORS
// restrictions in production. For a real deployment, route this through
// your own backend proxy that holds the API key server-side.
async function getAssistantReply(history, apiKey) {
  if (!apiKey) {
    const lastUser = history[history.length - 1]?.content || "";
    return `(Demo mode — no API key set) You said: "${lastUser}"`;
  }

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      messages: history,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`API error ${response.status}: ${text}`);
  }

  const data = await response.json();
  const textBlock = data.content?.find((b) => b.type === "text");
  return textBlock?.text || "(no response)";
}
