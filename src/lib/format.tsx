import type { ReactNode } from "react";
import type { Dict } from "./i18n";
import type { Message } from "./parser";

// URLs, then WhatsApp formatting: *bold*, _italic_, ~strike~, ```mono```
const TOKENS =
  /(https?:\/\/[^\s<]+[^\s<.,:;!?)"'\]])|```([\s\S]+?)```|(?<![\w*])\*(?=\S)([^*\n]+?)\*(?![\w*])|(?<![\w_])_(?=\S)([^_\n]+?)_(?![\w_])|(?<![\w~])~(?=\S)([^~\n]+?)~(?![\w~])/g;

export function formatText(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKENS)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = m.index;
    if (m[1])
      out.push(
        <a key={k} href={m[1]} target="_blank" rel="noopener noreferrer" className="text-wa-link hover:underline">
          {m[1]}
        </a>,
      );
    else if (m[2])
      out.push(
        <code key={k} className="font-mono text-[13px]">
          {m[2]}
        </code>,
      );
    else if (m[3]) out.push(<strong key={k}>{formatText(m[3])}</strong>);
    else if (m[4]) out.push(<em key={k}>{formatText(m[4])}</em>);
    else if (m[5]) out.push(<del key={k}>{formatText(m[5])}</del>);
    last = k + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export const formatTime = (d: Date, locale: string) =>
  d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

export function formatDay(d: Date, t: Dict, locale: string) {
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return t.today;
  if (d.toDateString() === yesterday.toDateString()) return t.yesterday;
  return d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
}

const PREVIEW = { image: "photo", video: "video", audio: "audio", sticker: "sticker", document: "document" } as const;

export function preview(m: Message | undefined, t: Dict) {
  if (!m) return "";
  if (m.deleted) return t.deletedShort;
  if (m.attachment) return m.text || t[PREVIEW[m.attachment.type]];
  if (m.omitted) return t.omittedShort;
  return m.text;
}

const COLORS = [
  "#06cf9c",
  "#e542a3",
  "#1f7aec",
  "#fc6c6c",
  "#7e57c2",
  "#c78900",
  "#00a5f4",
  "#ff7043",
  "#5e8c00",
  "#d4396b",
];

export function authorColor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.codePointAt(0)!) | 0;
  return COLORS[Math.abs(h) % COLORS.length];
}
