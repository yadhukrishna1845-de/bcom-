import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Maximize2, Minimize2, Minus, PlusCircle, RefreshCw, Trash2, X } from "lucide-react";
import { collectSantaContext, setSantaPageContext } from "../../services/aiContextService";
import { QUICK_PROMPTS, useSantaChat } from "../../hooks/useSantaChat";
import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";
import TypingIndicator from "./TypingIndicator";

export default function ChatWidget() {
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const {
    messages,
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
  } = useSantaChat({ pathname });

  const scrollRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      refreshHealth();
    }
  }, [isOpen, refreshHealth]);

  useEffect(() => {
    if (scrollRef.current && isOpen && !isMinimized) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, isOpen, isMinimized]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && isOpen) setIsOpen(false);
    };
    const onAskTopic = (e) => {
      const { topic, prompt } = e.detail || {};
      setIsOpen(true);
      setIsMinimized(false);
      if (topic) setSantaPageContext({ task: `Revising weak topic: ${topic}` });
      if (prompt) sendMessage(prompt);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("santa:ask-topic", onAskTopic);
    window.addEventListener("commercia:open-santa", onAskTopic);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("santa:ask-topic", onAskTopic);
      window.removeEventListener("commercia:open-santa", onAskTopic);
    };
  }, [isOpen, sendMessage]);

  const currentCtx = isOpen
    ? collectSantaContext({ pathname, hintLevel })
    : { page: pathname, pageType: "general", examMode: "none" };

  const contextLabel = currentCtx.labName || currentCtx.companyName || currentCtx.task || `Route: ${pathname}`;

  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-40 sm:bottom-5 sm:right-5 no-print">
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setIsMinimized(false);
          }}
          title="Ask SANTA AI"
          aria-label="Open SANTA AI Assistant"
          className="group flex min-h-[44px] items-center gap-2.5 rounded-full border border-white/30 bg-[#1A7DF0] px-4 py-2.5 text-[12px] font-bold text-white shadow-[0_12px_28px_rgba(26,125,240,0.34)] transition hover:-translate-y-0.5 hover:bg-[#7957F5] focus:outline-none focus:ring-2 focus:ring-[#15D4D9]"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#7BF2C0] opacity-85" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#7BF2C0]" />
          </span>
          <span>Ask SANTA AI</span>
        </button>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="SANTA AI Learning Assistant"
      className={`fixed z-50 flex flex-col overflow-hidden bg-white shadow-2xl dark:bg-[#111648] no-print ${
        isMinimized
          ? "bottom-5 right-5 w-72 rounded-2xl border border-[#080B35]/12 dark:border-white/15"
          : isExpanded
          ? "inset-0 sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[640px] sm:w-[560px] sm:rounded-2xl sm:border sm:border-[#080B35]/12 dark:sm:border-white/15"
          : "inset-0 sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[540px] sm:w-[410px] sm:rounded-2xl sm:border sm:border-[#080B35]/12 dark:sm:border-white/15"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 bg-[#080B35] px-4 py-3 text-white dark:bg-[#080B35]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-display text-[13px] font-bold tracking-wide text-white">SANTA AI</p>
            <span
              title={backendStatus?.reason || ""}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${
                backendStatus?.status === "live"
                  ? "bg-[#7BF2C0]/25 text-[#7BF2C0]"
                  : backendStatus?.status === "key-missing"
                  ? "bg-[#F4EC00]/25 text-[#F4EC00]"
                  : backendStatus?.status === "unreachable"
                  ? "bg-rose-500/30 text-rose-200"
                  : "bg-white/15 text-white/80"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  backendStatus?.status === "live"
                    ? "bg-[#7BF2C0]"
                    : backendStatus?.status === "key-missing"
                    ? "bg-[#F4EC00]"
                    : backendStatus?.status === "unreachable"
                    ? "bg-rose-400"
                    : "bg-white/70"
                }`}
              />
              {backendStatus?.status === "live"
                ? backendStatus?.aiProvider === "openai"
                  ? "Live AI (Fast)"
                  : "Live Gemini"
                : backendStatus?.status === "key-missing"
                ? "Key Missing"
                : backendStatus?.status === "unreachable"
                ? "Offline"
                : "Checking..."}
            </span>
          </div>
          <p className="truncate text-[11px] text-[#7BF2C0]">
            {isLoading ? "Analysing question..." : `Academic Tutor • Hint Level ${hintLevel}`}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button type="button" onClick={newChat} title="New chat" aria-label="Start new chat" className="rounded-lg p-1.5 text-[#E8E8ED] transition hover:bg-[#1A7DF0] hover:text-white">
            <PlusCircle className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={clearConversation} title="Clear conversation" aria-label="Clear conversation" className="rounded-lg p-1.5 text-[#E8E8ED] transition hover:bg-[#1A7DF0] hover:text-white">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setIsExpanded((e) => !e)} title="Expand panel" aria-label="Toggle expand chat" className="hidden rounded-lg p-1.5 text-[#E8E8ED] transition hover:bg-[#1A7DF0] hover:text-white sm:inline-flex">
            {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
          <button type="button" onClick={() => setIsMinimized((m) => !m)} title="Minimise panel" aria-label="Minimise chat" className="hidden rounded-lg p-1.5 text-[#E8E8ED] transition hover:bg-[#1A7DF0] hover:text-white sm:inline-flex">
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setIsOpen(false)} title="Close chat" aria-label="Close SANTA AI" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#E8E8ED] transition hover:bg-rose-600 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Context & Disclaimer Strip */}
          <div className="border-b border-[#080B35]/12 bg-[#F7F8FC] px-3.5 py-2 text-[11px] dark:border-white/15 dark:bg-[#171D58]">
            <p className="truncate font-semibold text-[#10122F] dark:text-white">
              Context: {contextLabel}
              {currentCtx.examMode === "timed" ? " [Exam Mode Locked]" : ""}
            </p>
            <p className="mt-0.5 text-[10px] text-[#626879] dark:text-[#D4D7E5]">
              Academic hint-first guidance. Verify tax, legal, banking, company &amp; exam rules with official sources.
              {remainingRequests !== null ? ` (${remainingRequests} req left/min)` : ""}
            </p>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-[#F7F8FC] p-3.5 dark:bg-[#080B35]">
            {messages.map((m) => (
              <ChatMessage key={m.id} message={m} />
            ))}

            {messages.length <= 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => sendMessage(qp)}
                    className="rounded-full border border-[#15D4D9]/25 bg-white px-3 py-1 text-[11px] font-semibold text-[#10122F] transition hover:border-[#15D4D9] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white dark:hover:bg-[#171D58]"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            )}

            {isLoading && <TypingIndicator />}

            {lastError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-300 bg-rose-50/90 p-3 text-[12px] text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-100"
              >
                <div className="flex flex-wrap items-center gap-1.5 font-extrabold">
                  <span>Live Gemini Error</span>
                  {lastErrorMeta?.status > 0 && (
                    <span className="rounded bg-rose-200/80 px-1.5 py-0.5 font-mono text-[10px] text-rose-950 dark:bg-rose-900 dark:text-rose-100">
                      HTTP {lastErrorMeta.status}
                    </span>
                  )}
                  {lastErrorMeta?.code && (
                    <span className="rounded bg-rose-200/60 px-1.5 py-0.5 font-mono text-[10px] text-rose-950 dark:bg-rose-900/70 dark:text-rose-100">
                      {lastErrorMeta.code}
                    </span>
                  )}
                </div>
                <p className="mt-1 leading-relaxed">{lastError}</p>
                {lastFailedPrompt && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={retryLast}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1A7DF0] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#7957F5]"
                    >
                      <RefreshCw className="h-3 w-3" /> Retry Live AI
                    </button>
                    <button
                      type="button"
                      onClick={useOfflineFallback}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#080B35]/15 bg-white px-2.5 py-1 text-[11px] font-bold text-[#080B35] hover:bg-[#F3F4F8] dark:border-white/20 dark:bg-[#111648] dark:text-white"
                    >
                      Use Offline Lab Hint
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <ChatInput onSend={sendMessage} isLoading={isLoading} />
        </>
      )}
    </div>
  );
}
