"use client";

import { useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Icon, icons } from "./icons";

const fmt = (s: number) =>
  isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00";

export default function AudioPlayer({ src }: { src: string }) {
  const { t } = useI18n();
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) void a.play();
    else a.pause();
  };

  return (
    <div className="flex w-[260px] max-w-full items-center gap-3 pt-1 pr-1">
      <audio
        ref={ref}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setTime(0)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
      />
      <button onClick={toggle} className="text-wa-icon" aria-label={playing ? t.pause : t.play}>
        <Icon d={playing ? icons.pause : icons.play} className="size-8" />
      </button>
      <div className="flex-1 pt-3">
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={time}
          onChange={(e) => {
            if (ref.current) ref.current.currentTime = +e.target.value;
          }}
          className="wa-range w-full"
          style={{ "--p": `${duration ? (time / duration) * 100 : 0}%` } as React.CSSProperties}
          aria-label={t.position}
        />
        <div className="mt-0.5 text-[11px] text-wa-muted">{fmt(playing || time ? time : duration)}</div>
      </div>
    </div>
  );
}
