"use client";

import { useEffect, useRef } from "react";
import { Bold, Italic, Underline, List, ListOrdered, Link2 } from "lucide-react";
import { sanitizeAnnouncementHtml } from "@/lib/sanitizeAnnouncementHtml";

type ToolbarCommand = "bold" | "italic" | "underline" | "insertUnorderedList" | "insertOrderedList";

const TOOLBAR: { command: ToolbarCommand; icon: typeof Bold; label: string }[] = [
  { command: "bold", icon: Bold, label: "Bold" },
  { command: "italic", icon: Italic, label: "Italic" },
  { command: "underline", icon: Underline, label: "Underline" },
  { command: "insertUnorderedList", icon: List, label: "Bullet list" },
  { command: "insertOrderedList", icon: ListOrdered, label: "Numbered list" },
];

export default function RichTextEditor({
  value,
  onChange,
  placeholder,
  minHeight = 140,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Track whether the last change came from typing in this editor vs. a
  // prop update, so we don't stomp the caret position on every keystroke.
  const isInternalChange = useRef(false);

  useEffect(() => {
    if (isInternalChange.current) {
      isInternalChange.current = false;
      return;
    }
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value;
    }
  }, [value]);

  function emitChange() {
    if (!ref.current) return;
    isInternalChange.current = true;
    onChange(sanitizeAnnouncementHtml(ref.current.innerHTML));
  }

  function runCommand(command: ToolbarCommand) {
    ref.current?.focus();
    document.execCommand(command, false);
    emitChange();
  }

  function insertLink() {
    const url = window.prompt("Link URL (https://…)");
    if (!url) return;
    const safe = /^(https?:|mailto:)/i.test(url) ? url : `https://${url}`;
    ref.current?.focus();
    document.execCommand("createLink", false, safe);
    emitChange();
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden focus-within:border-zinc-400 transition-colors">
      <div className="flex items-center gap-0.5 border-b border-zinc-100 bg-zinc-50/60 px-2 py-1.5">
        {TOOLBAR.map(({ command, icon: Icon, label }) => (
          <button
            key={command}
            type="button"
            title={label}
            aria-label={label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand(command)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:bg-white hover:text-[#1A1020] hover:shadow-sm transition-colors"
          >
            <Icon size={13} />
          </button>
        ))}
        <span className="mx-1 h-4 w-px bg-zinc-200" />
        <button
          type="button"
          title="Insert link"
          aria-label="Insert link"
          onMouseDown={(e) => e.preventDefault()}
          onClick={insertLink}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:bg-white hover:text-[#1A1020] hover:shadow-sm transition-colors"
        >
          <Link2 size={13} />
        </button>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        onPaste={(e) => {
          // Paste as plain text — pasted rich HTML from Word/Docs carries
          // styles and tags well outside our allowlist.
          e.preventDefault();
          const text = e.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
          emitChange();
        }}
        data-placeholder={placeholder}
        style={{ minHeight }}
        className="rich-text-editable w-full px-3 py-2.5 body-font text-sm text-zinc-700 outline-none [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-[#406AAF] [&_a]:underline"
      />
      <style jsx>{`
        .rich-text-editable:empty::before {
          content: attr(data-placeholder);
          color: #d4d4d8;
        }
      `}</style>
    </div>
  );
}
