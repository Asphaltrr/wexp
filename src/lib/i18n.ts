import { useSyncExternalStore } from "react";

/**
 * UI translations. To add a language: add it to LANGS and LOCALES,
 * then add a dictionary below (TypeScript checks no key is missing).
 */
export const LANGS = { en: "English", fr: "Français", zh: "中文" } as const;
export type Lang = keyof typeof LANGS;
export type Choice = Lang | "auto";

const LOCALES: Record<Lang, string> = { en: "en-US", fr: "fr-FR", zh: "zh-CN" };

const en = {
  title: "Replay your WhatsApp chats",
  dropHint: "Drop the .zip file exported from WhatsApp here, or click to choose it.",
  loading: "Loading…",
  howTo: "In WhatsApp: open the chat → contact or group name → Export chat → Attach media.",
  privacy: "Your files never leave your device.",
  privacyShort: "Everything stays in your browser",
  openChat: "Open an exported chat",
  dropHere: "Drop the file here",
  chooseZip: "Choose the .zip file exported from WhatsApp.",
  noTxt: "No chat file (.txt) found in the archive.",
  noMessages: (file: string) => `No messages found in “${file}”.`,
  readError: "Could not read this file.",
  back: "Back",
  messages: (n: string) => `${n} messages`,
  speed: "Playback speed",
  replay: "Replay the chat",
  play: "Play",
  pause: "Pause",
  showAll: "Show the whole chat",
  iAm: "I am…",
  iAmHint: "Who are you? Your messages appear on the right.",
  edited: "Edited",
  deleted: "This message was deleted",
  omitted: "Media not included in the export",
  notIncluded: "(not included)",
  position: "Position",
  today: "Today",
  yesterday: "Yesterday",
  photo: "📷 Photo",
  video: "🎥 Video",
  audio: "🎤 Audio",
  sticker: "Sticker",
  document: "📄 Document",
  deletedShort: "🚫 Message deleted",
  omittedShort: "Media not included",
  language: "Language",
  auto: "auto",
  darkMode: "Dark mode",
  lightMode: "Light mode",
};

export type Dict = typeof en;

const fr: Dict = {
  title: "Rejouez vos discussions WhatsApp",
  dropHint: "Déposez ici le fichier .zip exporté depuis WhatsApp, ou cliquez pour le choisir.",
  loading: "Chargement…",
  howTo:
    "Dans WhatsApp : ouvrez la discussion → nom du contact ou du groupe → Exporter la discussion → Joindre les médias.",
  privacy: "Vos fichiers ne quittent jamais votre appareil.",
  privacyShort: "Tout reste dans votre navigateur",
  openChat: "Ouvrir une discussion exportée",
  dropHere: "Déposez le fichier ici",
  chooseZip: "Choisissez le fichier .zip exporté depuis WhatsApp.",
  noTxt: "Aucun fichier de discussion (.txt) trouvé dans l’archive.",
  noMessages: (file) => `Aucun message reconnu dans « ${file} ».`,
  readError: "Impossible de lire ce fichier.",
  back: "Retour",
  messages: (n) => `${n} messages`,
  speed: "Vitesse de lecture",
  replay: "Rejouer la discussion",
  play: "Lecture",
  pause: "Pause",
  showAll: "Afficher toute la discussion",
  iAm: "Je suis…",
  iAmHint: "Qui êtes-vous ? Vos messages s’affichent à droite.",
  edited: "Modifié",
  deleted: "Ce message a été supprimé",
  omitted: "Média non inclus dans l’export",
  notIncluded: "(non inclus)",
  position: "Position",
  today: "Aujourd’hui",
  yesterday: "Hier",
  photo: "📷 Photo",
  video: "🎥 Vidéo",
  audio: "🎤 Audio",
  sticker: "Sticker",
  document: "📄 Document",
  deletedShort: "🚫 Message supprimé",
  omittedShort: "Média non inclus",
  language: "Langue",
  auto: "auto",
  darkMode: "Mode sombre",
  lightMode: "Mode clair",
};

const zh: Dict = {
  title: "重温你的 WhatsApp 聊天",
  dropHint: "将从 WhatsApp 导出的 .zip 文件拖到这里，或点击选择文件。",
  loading: "加载中…",
  howTo: "在 WhatsApp 中：打开聊天 → 点击联系人或群组名称 → 导出聊天 → 附带媒体。",
  privacy: "你的文件永远不会离开你的设备。",
  privacyShort: "所有内容都保留在你的浏览器中",
  openChat: "打开导出的聊天",
  dropHere: "将文件拖到这里",
  chooseZip: "请选择从 WhatsApp 导出的 .zip 文件。",
  noTxt: "压缩包中未找到聊天文件（.txt）。",
  noMessages: (file) => `“${file}”中未找到任何消息。`,
  readError: "无法读取此文件。",
  back: "返回",
  messages: (n) => `${n} 条消息`,
  speed: "播放速度",
  replay: "重播聊天",
  play: "播放",
  pause: "暂停",
  showAll: "显示完整聊天",
  iAm: "我是…",
  iAmHint: "你是谁？你的消息将显示在右侧。",
  edited: "已编辑",
  deleted: "此消息已删除",
  omitted: "导出中未包含此媒体",
  notIncluded: "（未包含）",
  position: "进度",
  today: "今天",
  yesterday: "昨天",
  photo: "📷 照片",
  video: "🎥 视频",
  audio: "🎤 语音",
  sticker: "贴纸",
  document: "📄 文件",
  deletedShort: "🚫 消息已删除",
  omittedShort: "未包含媒体",
  language: "语言",
  auto: "自动",
  darkMode: "深色模式",
  lightMode: "浅色模式",
};

const DICTS: Record<Lang, Dict> = { en, fr, zh };

// --- Language choice, stored in localStorage ("auto" = browser language) ---

const KEY = "wexp-lang";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("languagechange", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("languagechange", cb);
  };
}

const isLang = (v: string | null): v is Lang => !!v && v in LANGS;

function getChoice(): Choice {
  const v = localStorage.getItem(KEY);
  return isLang(v) ? v : "auto";
}

function browserLang(): Lang {
  for (const l of navigator.languages ?? [navigator.language]) {
    const code = l.slice(0, 2).toLowerCase();
    if (isLang(code)) return code;
  }
  return "en";
}

function getLang(): Lang {
  const c = getChoice();
  return c === "auto" ? browserLang() : c;
}

export function setLanguage(choice: Choice) {
  if (choice === "auto") localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, choice);
  listeners.forEach((l) => l());
}

export function useI18n() {
  const choice = useSyncExternalStore(subscribe, getChoice, () => "auto" as Choice);
  const lang = useSyncExternalStore(subscribe, getLang, () => "en" as Lang);
  return { choice, lang, t: DICTS[lang], locale: LOCALES[lang] };
}
