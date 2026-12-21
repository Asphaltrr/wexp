"use client";

import { useEffect, useRef, useState } from "react";
import { loadExport } from "@/lib/load";
import type { Chat } from "@/lib/parser";
import { formatDay, preview } from "@/lib/format";
import { LANGS, setLanguage, useI18n, type Choice } from "@/lib/i18n";
import { toggleTheme, useTheme } from "@/lib/theme";
import ChatView from "./ChatView";
import { Avatar, Icon, icons } from "./icons";

interface Loaded {
  chat: Chat;
  me: string | null;
}

/** Guess which participant exported the chat: the one who is not the chat's name. */
function guessMe(chat: Chat) {
  return chat.participants.find((p) => p !== chat.name) ?? null;
}

/** Language picker and light/dark toggle. */
function Settings({ className = "" }: { className?: string }) {
  const { t, choice, lang } = useI18n();
  const theme = useTheme();
  return (
    <div className={`flex items-center gap-1 text-wa-icon ${className}`}>
      <label className="flex items-center gap-1 rounded-full px-2 py-1 hover:bg-wa-press" title={t.language}>
        <Icon d={icons.globe} className="size-5" />
        <select
          value={choice}
          onChange={(e) => setLanguage(e.target.value as Choice)}
          className="cursor-pointer bg-transparent text-[13px] outline-none"
          aria-label={t.language}
        >
          <option value="auto">
            {LANGS[lang]} ({t.auto})
          </option>
          {Object.entries(LANGS).map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <button
        onClick={toggleTheme}
        className="rounded-full p-2 hover:bg-wa-press"
        title={theme === "dark" ? t.lightMode : t.darkMode}
        aria-label={theme === "dark" ? t.lightMode : t.darkMode}
      >
        <Icon d={theme === "dark" ? icons.sun : icons.moon} className="size-5" />
      </button>
    </div>
  );
}

export default function App() {
  const { t, lang, locale } = useI18n();
  const [chats, setChats] = useState<Loaded[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  async function open(files: FileList | null) {
    if (loading) return;
    const list = [...(files ?? [])].filter((f) => /\.(zip|txt)$/i.test(f.name));
    if (!list.length) {
      setError(t.chooseZip);
      return;
    }
    setError(null);
    setLoading(true);
    const loaded: Loaded[] = [];
    for (const f of list) {
      try {
        const chat = await loadExport(f);
        if (chat.messages.length) loaded.push({ chat, me: guessMe(chat) });
        else setError(t.noMessages(f.name));
      } catch (e) {
        setError(e instanceof Error && e.message === "NO_TXT" ? t.noTxt : t.readError);
      }
    }
    if (loaded.length) {
      setActive(chats.length + loaded.length - 1);
      setChats([...chats, ...loaded]);
    }
    setLoading(false);
  }

  const current = active !== null ? chats[active] : null;
  // On mobile, show either the list or the chat (the landing when nothing is loaded).
  const showMain = current !== null || chats.length === 0;

  return (
    <div
      className="flex h-dvh overflow-hidden bg-wa-app"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void open(e.dataTransfer.files);
      }}
    >
      <input
        ref={input}
        type="file"
        accept=".zip,.txt"
        multiple
        hidden
        onChange={(e) => {
          void open(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Chat list */}
      <aside
        className={`${showMain ? "hidden md:flex" : "flex"} w-full flex-col bg-wa-side md:w-[30%] md:max-w-[420px] md:min-w-[320px]`}
      >
        <header className="flex h-[59px] shrink-0 items-center justify-between gap-2 pr-2 pl-4">
          <h1 className="text-[22px] font-bold text-[#00a884]">Wexp</h1>
          <div className="flex items-center">
            <Settings />
            <button
              onClick={() => input.current?.click()}
              className="rounded-full p-2 text-wa-icon hover:bg-wa-press"
              title={t.openChat}
              aria-label={t.openChat}
            >
              <Icon d={icons.add} />
            </button>
          </div>
        </header>
        <ul className="flex-1 overflow-y-auto">
          {chats.map(({ chat }, i) => {
            const last = chat.messages.at(-1);
            return (
              <li key={i}>
                <button
                  onClick={() => setActive(i)}
                  className={`flex w-full items-center gap-3 px-3 text-left hover:bg-wa-hover ${i === active ? "bg-wa-active" : ""}`}
                >
                  <Avatar group={chat.participants.length > 2} size={49} />
                  <div className="min-w-0 flex-1 border-b border-wa-border py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[17px] text-wa-text">{chat.name}</span>
                      <span className="shrink-0 text-[12px] text-wa-muted">
                        {last && formatDay(last.date, t, locale)}
                      </span>
                    </div>
                    <div className="truncate text-[14px] text-wa-muted">{preview(last, t)}</div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
        {error && chats.length > 0 && <p className="px-4 pt-3 text-[13px] text-wa-error">{error}</p>}
        <p className="flex items-center justify-center gap-1 p-4 text-[12px] text-wa-faint">
          <Icon d={icons.lock} className="size-3" />
          {t.privacyShort}
        </p>
      </aside>

      {/* Main panel */}
      <main className={`${showMain ? "flex" : "hidden md:flex"} relative min-w-0 flex-1`}>
        {current ? (
          <ChatView
            key={active}
            chat={current.chat}
            me={current.me}
            onMeChange={(me) => setChats((c) => c.map((x, i) => (i === active ? { ...x, me } : x)))}
            onBack={() => setActive(null)}
          />
        ) : (
          <section className="flex flex-1 flex-col items-center justify-center border-l border-wa-divider border-b-[6px] border-b-[#25d366] px-6 text-center">
            <Settings className="absolute top-3 right-3 md:hidden" />
            <button
              onClick={() => input.current?.click()}
              disabled={loading}
              className="flex w-full max-w-[460px] flex-col items-center gap-4 rounded-2xl border-2 border-dashed border-wa-dash px-8 py-12 transition hover:border-[#00a884] hover:bg-wa-press"
            >
              <span className="flex size-16 items-center justify-center rounded-full bg-[#00a884] text-white">
                <Icon d={icons.upload} className="size-8" />
              </span>
              <span className="text-[28px] font-light text-wa-title">{loading ? t.loading : t.title}</span>
              <span className="text-[14px] leading-5 text-wa-muted">{t.dropHint}</span>
            </button>
            {error && <p className="mt-4 text-[14px] text-wa-error">{error}</p>}
            <p className="mt-8 max-w-[460px] text-[13px] leading-5 text-wa-faint">{t.howTo}</p>
            <p className="absolute bottom-8 flex items-center gap-1 text-[13px] text-wa-faint">
              <Icon d={icons.lock} className="size-3" />
              {t.privacy}
            </p>
          </section>
        )}

        {dragging && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#00a884]/10 text-[20px] text-[#00a884] ring-4 ring-[#00a884] ring-inset">
            {t.dropHere}
          </div>
        )}
      </main>
    </div>
  );
}
