"use client";

import React from "react";

/**
 * Clean, zero-dependency Markdown renderer styled specifically for
 * SentinelOps SRE diagnostic reports and runbooks.
 */
function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(<strong key={match.index}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(<code key={match.index}>{token.slice(1, -1)}</code>);
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function MarkdownView({ content }: { content: string }) {
  const lines = (content || "").split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let listType: "ul" | "ol" | null = null;
  let listItems: React.ReactNode[] = [];

  const flushList = (key: number) => {
    if (!listType || listItems.length === 0) return;
    if (listType === "ul") {
      elements.push(<ul key={`ul-${key}`}>{listItems}</ul>);
    } else {
      elements.push(<ol key={`ol-${key}`}>{listItems}</ol>);
    }
    listType = null;
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }

    if (line.startsWith("## ")) {
      flushList(idx);
      elements.push(<h2 key={idx}>{line.slice(3)}</h2>);
      return;
    }
    if (line.startsWith("# ")) {
      flushList(idx);
      elements.push(<h2 key={idx}>{line.slice(2)}</h2>);
      return;
    }
    if (line.startsWith("### ")) {
      flushList(idx);
      elements.push(<h3 key={idx}>{line.slice(4)}</h3>);
      return;
    }
    if (/^[-*]\s+/.test(line)) {
      if (listType !== "ul") {
        flushList(idx);
        listType = "ul";
      }
      listItems.push(<li key={idx}>{renderInline(line.replace(/^[-*]\s+/, ""))}</li>);
      return;
    }
    if (/^\d+\.\s+/.test(line)) {
      if (listType !== "ol") {
        flushList(idx);
        listType = "ol";
      }
      listItems.push(<li key={idx}>{renderInline(line.replace(/^\d+\.\s+/, ""))}</li>);
      return;
    }

    flushList(idx);
    elements.push(<p key={idx}>{renderInline(line)}</p>);
  });

  flushList(lines.length);

  return <div className="sre-markdown">{elements}</div>;
}
