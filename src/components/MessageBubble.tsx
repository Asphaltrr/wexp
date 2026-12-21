import { memo } from "react";
import type { Message } from "@/lib/parser";
import { authorColor, formatText, formatTime } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import AudioPlayer from "./AudioPlayer";
import { Icon, icons } from "./icons";

interface Props {
  msg: Message;
  out: boolean;
  /** First message of a run by the same author: gets the tail. */
  first: boolean;
  showAuthor: boolean;
}

const SHADOW = "shadow-[0_1px_0.5px_rgba(11,20,26,.13)]";

function MetaContent({ msg, out, overlay }: { msg: Message; out: boolean; overlay?: boolean }) {
  const { t, locale } = useI18n();
  return (
    <>
      {msg.edited && <span>{t.edited}</span>}
      {formatTime(msg.date, locale)}
      {out && <Icon d={icons.ticks} className={`size-4 ${overlay ? "" : "text-[#53bdeb]"}`} />}
    </>
  );
}

/** Time (and ticks) in the bottom right corner of the bubble. */
function Meta({ msg, out, overlay }: { msg: Message; out: boolean; overlay?: boolean }) {
  return (
    <span
      className={`absolute right-[7px] bottom-[3px] flex items-center gap-[3px] text-[11px] leading-[15px] whitespace-nowrap ${
        overlay ? "rounded-full bg-black/30 px-1.5 py-px text-white" : "text-wa-muted"
      }`}
    >
      <MetaContent msg={msg} out={out} overlay={overlay} />
    </span>
  );
}

/** Invisible copy of the time at the end of the text, so the last line never runs under it. */
function Spacer({ msg, out }: { msg: Message; out: boolean }) {
  return (
    <span
      aria-hidden
      className="invisible ml-2 inline-flex items-center gap-[3px] align-bottom text-[11px] leading-[15px]"
    >
      <MetaContent msg={msg} out={out} />
    </span>
  );
}

function Tail({ out }: { out: boolean }) {
  return (
    <svg
      viewBox="0 0 8 13"
      width="8"
      height="13"
      className={`absolute top-0 ${out ? "-right-2 text-wa-out" : "-left-2 text-wa-in"}`}
      aria-hidden
    >
      <path
        fill="currentColor"
        d={out ? "M6.5 0H0v13l7.4-10.6C8.2 1.3 7.7 0 6.5 0z" : "M1.5 0H8v13L.6 2.4C-.2 1.3.3 0 1.5 0z"}
      />
    </svg>
  );
}

function Media({ msg, out }: { msg: Message; out: boolean }) {
  const { t } = useI18n();
  const a = msg.attachment!;
  if (!a.url)
    return (
      <div className="flex items-center gap-2 rounded-md bg-wa-press p-3 text-[13px] text-wa-icon">
        <Icon d={icons.doc} className="size-6 shrink-0" />
        <span className="break-all">
          {a.name} {t.notIncluded}
        </span>
      </div>
    );
  switch (a.type) {
    case "image":
    case "sticker":
      return (
        <a href={a.url} target="_blank" rel="noopener noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={a.url}
            alt=""
            loading="lazy"
            className={
              a.type === "sticker"
                ? "size-[150px] object-contain"
                : "max-h-[400px] w-[330px] max-w-full rounded-md object-cover"
            }
          />
        </a>
      );
    case "video":
      return (
        <video
          src={a.url}
          controls
          preload="metadata"
          className="max-h-[400px] w-[330px] max-w-full rounded-md bg-black"
        />
      );
    case "audio":
      return <AudioPlayer src={a.url} />;
    default:
      return (
        <a
          href={a.url}
          download={a.name}
          className={`flex items-center gap-2 rounded-md p-3 text-[14px] text-wa-text ${out ? "bg-wa-doc-out" : "bg-wa-doc-in"}`}
        >
          <Icon d={icons.doc} className="size-8 shrink-0 text-wa-faint" />
          <span className="break-all">{a.name}</span>
        </a>
      );
  }
}

function MessageBubble({ msg, out, first, showAuthor }: Props) {
  const { t } = useI18n();
  const a = msg.attachment;
  const wrap = `flex ${out ? "justify-end" : "justify-start"} ${first ? "pt-3" : "pt-0.5"}`;

  if (msg.system)
    return (
      <div className="flex justify-center py-1.5">
        <div
          className={`max-w-[85%] rounded-lg bg-wa-system px-3 py-1.5 text-center text-[12.5px] text-wa-system-text ${SHADOW}`}
        >
          {msg.text}
        </div>
      </div>
    );

  // A sticker alone is shown without a bubble, like in WhatsApp.
  if (a?.type === "sticker" && a.url && !msg.text)
    return (
      <div className={wrap}>
        <div className="relative pb-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={a.url} alt="Sticker" loading="lazy" className="size-[150px] object-contain md:size-[190px]" />
          <Meta msg={msg} out={out} overlay />
        </div>
      </div>
    );

  const padded = a && a.type !== "audio"; // media bubbles have a thin frame
  const mediaOnly = a?.url && (a.type === "image" || a.type === "video") && !msg.text;

  return (
    <div className={wrap}>
      <div
        className={`relative max-w-[85%] rounded-[7.5px] md:max-w-[65%] ${SHADOW} ${out ? "bg-wa-out" : "bg-wa-in"} ${
          first ? (out ? "rounded-tr-none" : "rounded-tl-none") : ""
        } ${padded ? "p-[3px]" : "px-[9px] pt-[6px] pb-[8px]"}`}
      >
        {first && <Tail out={out} />}
        {showAuthor && msg.author && (
          <div
            className={`text-[12.8px] leading-[22px] font-medium ${padded ? "px-[6px]" : ""}`}
            style={{ color: authorColor(msg.author) }}
          >
            {msg.author}
          </div>
        )}
        {a && <Media msg={msg} out={out} />}
        {msg.deleted ? (
          <div className="flex items-center gap-1 text-[14.2px] leading-[19px] text-wa-faint italic">
            <Icon d={icons.block} className="size-4" />
            {t.deleted}
            <Spacer msg={msg} out={out} />
          </div>
        ) : msg.omitted ? (
          <div className="text-[14.2px] leading-[19px] text-wa-faint italic">
            {t.omitted}
            <Spacer msg={msg} out={out} />
          </div>
        ) : (
          (msg.text || (padded && !mediaOnly)) && (
            <div
              className={`text-[14.2px] leading-[19px] break-words whitespace-pre-wrap text-wa-text ${
                padded ? "px-[6px] pt-1 pb-[5px]" : ""
              }`}
            >
              {formatText(msg.text)}
              <Spacer msg={msg} out={out} />
            </div>
          )
        )}
        <Meta msg={msg} out={out} overlay={!!mediaOnly} />
      </div>
    </div>
  );
}

export default memo(MessageBubble);
