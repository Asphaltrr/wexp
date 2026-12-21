"use client";

import { useEffect, useMemo, useState } from "react";
import { Virtuoso } from "react-virtuoso";
import type { Chat, Message } from "@/lib/parser";
import { formatDay } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import MessageBubble from "./MessageBubble";
import { Avatar, Icon, icons } from "./icons";

type Item = { kind: "day"; date: Date; key: string } | { kind: "msg"; msg: Message; first: boolean; key: string };

const SPEEDS = [1, 2, 5, 20];
const STEP_MS = 800;
const listParts = { Header: () => <div className="h-2" />, Footer: () => <div className="h-3" /> };

function buildItems(messages: Message[]): Item[] {
  const items: Item[] = [];
  let prev: Message | undefined;
  for (const msg of messages) {
    const newDay = !prev || prev.date.toDateString() !== msg.date.toDateString();
    if (newDay) items.push({ kind: "day", date: msg.date, key: `d${msg.id}` });
    const first = newDay || !prev || !!prev.system || prev.author !== msg.author;
    items.push({ kind: "msg", msg, first, key: `m${msg.id}` });
    prev = msg;
  }
  return items;
}

interface Props {
  chat: Chat;
  me: string | null;
  onMeChange: (me: string) => void;
  onBack: () => void;
}

export default function ChatView({ chat, me, onMeChange, onBack }: Props) {
  const { t, locale } = useI18n();
  const total = chat.messages.length;
  // null = whole chat shown; a number = replay in progress, that many messages shown.
  const [shown, setShown] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(0);

  const group = chat.participants.length > 2;
  const allItems = useMemo(() => buildItems(chat.messages), [chat]);
  const items = useMemo(
    () => (shown === null ? allItems : buildItems(chat.messages.slice(0, shown))),
    [allItems, chat, shown],
  );

  // Replay: reveal one more message per step; back to the full chat at the end.
  useEffect(() => {
    if (!playing || shown === null) return;
    const id = setTimeout(() => {
      if (shown >= total) {
        setPlaying(false);
        setShown(null);
      } else setShown(shown + 1);
    }, STEP_MS / SPEEDS[speed]);
    return () => clearTimeout(id);
  }, [playing, shown, speed, total]);

  const togglePlay = () => {
    if (!playing && shown === null) setShown(1);
    setPlaying(!playing);
  };
  const stop = () => {
    setPlaying(false);
    setShown(null);
  };

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col">
      <header className="flex h-[59px] shrink-0 items-center gap-3 border-l border-wa-divider bg-wa-panel px-4">
        <button onClick={onBack} className="-ml-2 text-wa-icon md:hidden" aria-label={t.back}>
          <Icon d={icons.back} />
        </button>
        <Avatar group={group} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[16px] text-wa-text">{chat.name}</div>
          <div className="truncate text-[13px] text-wa-muted">
            {group ? chat.participants.join(", ") : t.messages(total.toLocaleString(locale))}
          </div>
        </div>

        <div className="flex items-center gap-1 text-wa-icon">
          {shown !== null && (
            <span className="mr-1 hidden text-[12px] text-wa-muted tabular-nums sm:inline">
              {shown}/{total}
            </span>
          )}
          <button
            onClick={() => setSpeed((s) => (s + 1) % SPEEDS.length)}
            className="rounded-full px-2 py-1 text-[13px] font-medium hover:bg-wa-press"
            title={t.speed}
          >
            {SPEEDS[speed]}×
          </button>
          <button
            onClick={togglePlay}
            className="rounded-full p-2 hover:bg-wa-press"
            title={playing ? t.pause : t.replay}
            aria-label={playing ? t.pause : t.replay}
          >
            <Icon d={playing ? icons.pause : icons.play} />
          </button>
          {shown !== null && (
            <button
              onClick={stop}
              className="rounded-full p-2 hover:bg-wa-press"
              title={t.showAll}
              aria-label={t.showAll}
            >
              <Icon d={icons.stop} />
            </button>
          )}
          <select
            value={me ?? ""}
            onChange={(e) => onMeChange(e.target.value)}
            className="ml-1 max-w-[140px] truncate rounded-md bg-transparent px-1 py-1 text-[13px] hover:bg-wa-press"
            title={t.iAmHint}
            aria-label={t.iAmHint}
          >
            <option value="" disabled>
              {t.iAm}
            </option>
            {chat.participants.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="min-h-0 flex-1 bg-wa-chat">
        <Virtuoso
          key={shown === null ? "all" : "replay"}
          data={items}
          computeItemKey={(_, item) => item.key}
          initialTopMostItemIndex={shown === null ? items.length - 1 : 0}
          followOutput={() => (shown === null ? false : speed > 1 ? "auto" : "smooth")}
          increaseViewportBy={600}
          components={listParts}
          itemContent={(_, item) =>
            item.kind === "day" ? (
              <div className="flex justify-center px-4 pt-3 pb-1">
                <span className="rounded-[7.5px] bg-wa-chip px-3 py-[5px] text-[12.5px] text-wa-chip-text shadow-[0_1px_0.5px_rgba(11,20,26,.13)]">
                  {formatDay(item.date, t, locale)}
                </span>
              </div>
            ) : (
              <div className="px-[5%] md:px-[7%]">
                <MessageBubble
                  msg={item.msg}
                  out={me !== null && item.msg.author === me}
                  first={item.first}
                  showAuthor={group && item.first && item.msg.author !== me}
                />
              </div>
            )
          }
        />
      </div>
    </div>
  );
}
