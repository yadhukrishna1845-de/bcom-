import React, { useState } from "react";
import { Link, useInRouterContext } from "react-router-dom";
import { Check, Copy, ShieldCheck } from "lucide-react";

/**
 * Safe plain-React inline Markdown renderer (no raw HTML injection or script execution).
 */
function renderInlineTokens(text) {
  const parts = String(text || "").split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code key={idx} className="rounded bg-black/10 px-1 py-0.5 font-mono text-[11px] dark:bg-white/10">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function SafeMarkdown({ text }) {
  const lines = String(text || "").split(/\r?\n/);
  return (
    <div className="space-y-1.5 leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith("### ")) {
          return <h4 key={i} className="font-bold text-[#10122F] dark:text-white">{renderInlineTokens(trimmed.slice(4))}</h4>;
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={i} className="flex gap-1.5 pl-1">
              <span>•</span>
              <span>{renderInlineTokens(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineTokens(trimmed)}</p>;
      })}
    </div>
  );
}

export default function ChatMessage({ message }) {
  const [copied, setCopied] = useState(false);
  const inRouter = useInRouterContext();
  const isUser = message.role === "user";
  const meta = !isUser ? message.metadata : null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
      <div
        className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-[12.5px] ${
          isUser
            ? "rounded-tr-sm bg-[#1A7DF0] text-white shadow-sm"
            : "rounded-tl-sm border border-[#080B35]/12 bg-white text-[#10122F] shadow-card dark:border-white/15 dark:bg-[#111648] dark:text-white"
        }`}
      >
        {message.isOfflineFallback && (
          <div className="mb-2 inline-flex items-center gap-1 rounded-full border border-[#F4EC00]/70 bg-[#FFFEF0] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#080B35] dark:border-[#F4EC00]/50 dark:bg-[#23220E] dark:text-[#F4EC00]">
            Offline Academic Mode (Local Lab Hint)
          </div>
        )}
        {isUser ? <p className="whitespace-pre-wrap">{message.text}</p> : <SafeMarkdown text={message.text} />}

        {meta && (meta.toolUsed || meta.jurisdictionTag || (meta.citations && meta.citations.length > 0)) && (
          <div className="mt-2.5 space-y-1.5 border-t border-[#080B35]/10 pt-2 text-[10.5px] dark:border-white/10">
            <div className="flex flex-wrap items-center gap-1.5">
              {meta.toolUsed && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#7BF2C0]/45 px-2 py-0.5 font-bold text-[#080B35] dark:bg-[#0F9D8A]/30 dark:text-[#7BF2C0]">
                  <ShieldCheck className="h-3 w-3" /> Verified Math Tool
                </span>
              )}
              {meta.jurisdictionTag && (
                <span className="rounded-full bg-[#F3F4F8] px-2 py-0.5 font-semibold text-[#626879] dark:bg-[#171D58] dark:text-[#D4D7E5]">
                  {meta.jurisdictionTag}
                </span>
              )}
            </div>

            {meta.citations && meta.citations.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {meta.citations.slice(0, 3).map((cit) =>
                  inRouter && cit.route ? (
                    <Link
                      key={cit.sourceId}
                      to={cit.route}
                      title={cit.title}
                      className="rounded-full border border-[#15D4D9]/35 bg-[#15D4D9]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#080B35] hover:bg-[#15D4D9]/25 dark:text-[#15D4D9]"
                    >
                      [{cit.sourceId}]
                    </Link>
                  ) : (
                    <span
                      key={cit.sourceId}
                      className="rounded-full border border-[#15D4D9]/35 bg-[#15D4D9]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#080B35] dark:text-[#15D4D9]"
                    >
                      [{cit.sourceId}]
                    </span>
                  )
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-[#626879] dark:text-[#D4D7E5]">
        <span>{message.timestamp}</span>
        {!isUser && (
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy AI response"
            className="inline-flex items-center gap-0.5 transition hover:text-[#7957F5] dark:hover:text-[#FFFFFF]"
          >
            {copied ? <Check className="h-3 w-3 text-[#7957F5]" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
    </div>
  );
}
