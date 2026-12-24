import { useCallback, useState } from "react";
import { collectSantaContext } from "../services/aiContextService";
import { checkSantaHealth, sendSantaChatMessage } from "../services/aiChatService";
import { buildOfflineTutorReply } from "../services/offlineTutorService";
import labsData from "../data/labs.json";

export const QUICK_PROMPTS = [
  "Explain this topic",
  "Give me a practical example",
  "Help me solve this lab",
  "Explain this financial formula",
  "Prepare me for an exam",
  "Summarise this company report"
];

const WELCOME_MSG = {
  id: "santa-welcome",
  role: "assistant",
  text: "Hi! I'm SANTA AI (Smart Academic Navigator & Teaching Assistant), your learning assistant. What would you like help with today?",
  timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
};

function makeSessionId() {
  return `santa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function useSantaChat({ pathname }) {
  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [sessionId, setSessionId] = useState(() => makeSessionId());
  const [isLoading, setIsLoading] = useState(false);
  const [hintLevel, setHintLevel] = useState(1);
  const [lastError, setLastError] = useState(null);
  const [lastErrorMeta, setLastErrorMeta] = useState(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState("");
  const [remainingRequests, setRemainingRequests] = useState(null);
  const [backendStatus, setBackendStatus] = useState({ status: "idle", reason: "" });

  const refreshHealth = useCallback(async () => {
    setBackendStatus({ status: "checking", reason: "Checking Express backend..." });
    const h = await checkSantaHealth();
    setBackendStatus(h);
    return h;
  }, []);

  const sendMessage = useCallback(
    async (rawText, { isRetry = false } = {}) => {
      const trimmed = String(rawText || "").trim();
      if (!trimmed) {
        setLastError("Please enter a valid message and try again.");
        setLastErrorMeta({ code: "INVALID_INPUT", status: 0 });
        return false;
      }
      if (isLoading) return false;

      setLastError(null);
      setLastErrorMeta(null);
      setLastFailedPrompt("");

      const lower = trimmed.toLowerCase();
      let nextHint = hintLevel;
      if (
        lower.includes("full answer") ||
        lower.includes("full solution") ||
        lower.includes("complete solution") ||
        lower.includes("show solution") ||
        lower.includes("give me the answer")
      ) {
        nextHint = 3;
      } else if (lower.includes("another hint") || lower.includes("still confused") || lower.includes("explain step")) {
        nextHint = Math.min(3, hintLevel + 1);
      }

      const lastMsg = messages[messages.length - 1];
      const alreadyTrailingUser =
        isRetry && lastMsg?.role === "user" && lastMsg?.text === trimmed;

      const historySource = alreadyTrailingUser ? messages.slice(0, -1) : messages;
      const historySnapshot = historySource
        .filter((m) => m.id !== "santa-welcome" && !m.isError && !m.isOfflineFallback)
        .slice(-12)
        .map((m) => ({ role: m.role, text: m.text }));

      if (!alreadyTrailingUser) {
        const userMsg = {
          id: `u-${Date.now()}`,
          role: "user",
          text: trimmed,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        };
        setMessages((prev) => [...prev, userMsg]);
      }

      setIsLoading(true);
      setHintLevel(nextHint);

      const context = collectSantaContext({
        pathname,
        title: typeof document !== "undefined" ? document.title : "COMMERCIA",
        hintLevel: nextHint
      });

      const res = await sendSantaChatMessage({
        message: trimmed,
        sessionId,
        history: historySnapshot,
        context
      });

      setIsLoading(false);

      if (!res.ok) {
        // NEVER silently disguise a backend outage as a normal live response.
        // Surface exact diagnostic reason + code/status + Retry + optional Offline Academic Mode fallback.
        setLastError(res.errorMessage);
        setLastErrorMeta({
          code: res.code || "ERROR",
          status: res.status || 0,
          endpoint: res.endpoint || ""
        });
        setLastFailedPrompt(trimmed);
        if (res.code === "NETWORK_ERROR" || res.code === "INVALID_RESPONSE") {
          setBackendStatus({ status: "unreachable", reason: res.errorMessage });
        } else if (res.status === 503 || res.status === 401) {
          setBackendStatus({ status: "key-missing", reason: res.errorMessage });
        }
        return false;
      }

      setBackendStatus({ status: "live", reason: "Connected to live Gemini backend." });

      const aiMsg = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: res.reply,
        metadata: res.metadata || null,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      };

      setMessages((prev) => [...prev, aiMsg]);
      if (res.remainingRequests !== null) {
        setRemainingRequests(res.remainingRequests);
      }
      return true;
    },
    [isLoading, hintLevel, messages, pathname, sessionId]
  );

  const retryLast = useCallback(async () => {
    if (!lastFailedPrompt || isLoading) return;
    await sendMessage(lastFailedPrompt, { isRetry: true });
  }, [lastFailedPrompt, isLoading, sendMessage]);

  const useOfflineFallback = useCallback(() => {
    if (!lastFailedPrompt) return;
    const context = collectSantaContext({
      pathname,
      title: typeof document !== "undefined" ? document.title : "COMMERCIA",
      hintLevel
    });
    const fallbackText = buildOfflineTutorReply({
      message: lastFailedPrompt,
      context,
      labs: labsData
    });
    setMessages((prev) => [
      ...prev,
      {
        id: `offline-${Date.now()}`,
        role: "assistant",
        text: fallbackText,
        isOfflineFallback: true,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      }
    ]);
    // Keep lastError/lastFailedPrompt cleared after explicitly opting into offline hint
    setLastError(null);
    setLastErrorMeta(null);
  }, [lastFailedPrompt, pathname, hintLevel]);

  const clearConversation = useCallback(() => {
    setMessages([
      {
        ...WELCOME_MSG,
        id: `santa-welcome-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      }
    ]);
    setHintLevel(1);
    setLastError(null);
    setLastErrorMeta(null);
    setLastFailedPrompt("");
  }, []);

  const newChat = useCallback(() => {
    setSessionId(makeSessionId());
    clearConversation();
  }, [clearConversation]);

  return {
    messages,
    sessionId,
    isLoading,
    hintLevel,
    lastError,
    lastErrorMeta,
    lastFailedPrompt,
    remainingRequests,
    backendStatus,
    refreshHealth,
    sendMessage,
    retryLast,
    useOfflineFallback,
    clearConversation,
    newChat
  };
}
