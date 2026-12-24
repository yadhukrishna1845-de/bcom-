import React, { useState } from "react";
import { Send } from "lucide-react";

export default function ChatInput({ onSend, isLoading }) {
  const [text, setText] = useState("");

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setText("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex items-end gap-2 border-t border-[#080B35]/12 bg-white p-3 dark:border-white/15 dark:bg-[#111648]"
    >
      <textarea
        rows={1}
        value={text}
        maxLength={4000}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        aria-label="Ask SANTA AI a question"
        placeholder="Ask SANTA AI about accounting, tax, ratios, exams..."
        className="corp-input max-h-24 min-h-[38px] flex-1 resize-none px-3 py-2 text-[12px]"
      />
      <button
        type="submit"
        disabled={isLoading || !text.trim()}
        aria-label="Send message to SANTA AI"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[#1A7DF0] text-white transition hover:bg-[#7957F5] disabled:opacity-40"
      >
        <Send className="h-4 w-4" />
      </button>
    </form>
  );
}
