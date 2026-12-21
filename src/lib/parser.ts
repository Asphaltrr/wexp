/**
 * Parser for WhatsApp "Export chat" text files.
 *
 * Supports both export flavours:
 *   iOS:     [19/11/2026, 09:17:45] Alice: Hello
 *   Android: 19/11/2026, 09:17 - Alice: Hello
 *
 * Dates may be day-first, month-first or year-first, with 2 or 4 digit
 * years, and times may be 24h or 12h (AM/PM). The order is detected
 * from the whole file.
 */

export type AttachmentType = "image" | "video" | "audio" | "sticker" | "document";

export interface Attachment {
  name: string;
  type: AttachmentType;
  /** Object URL of the file, when it was found in the archive. */
  url?: string;
}

export interface Message {
  id: number;
  date: Date;
  /** null for system messages without author (Android). */
  author: string | null;
  text: string;
  system?: boolean;
  deleted?: boolean;
  edited?: boolean;
  /** Media that was not included in the export. */
  omitted?: boolean;
  attachment?: Attachment;
}

export interface Chat {
  name: string;
  messages: Message[];
  participants: string[];
}

const DATE = String.raw`(\d{1,4})[./-](\d{1,2})[./-](\d{1,4})`;
const TIME = String.raw`(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:\s*([AaPp])\.?\s*[Mm]\.?)?`;

const IOS_LINE = new RegExp(String.raw`^\[${DATE},?\s+${TIME}\]\s(.*)$`);
const ANDROID_LINE = new RegExp(String.raw`^${DATE},?\s+(?:à\s+|um\s+|a\s+las\s+)?${TIME}\s[-–]\s(.*)$`);

// Invisible direction marks WhatsApp sprinkles around system text.
const MARKS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

const IOS_ATTACHMENT = /<[^<>:]+:\s*([^<>]+?\.[A-Za-z0-9]{2,5})>/;
const ANDROID_ATTACHMENT = /^(\S+\.[A-Za-z0-9]{2,5}) \(([^()]+)\)$/;
// Used when the file is not in the archive (e.g. a bare .txt was opened).
const FILE_ATTACHED = /^(file attached|fichier joint|archivo adjunto|arquivo anexado|datei angehängt|file allegato)$/i;
const EDITED = /\s*<[^<>]*(edit|modifi|bearbeit)[^<>]*>\s*$/i;
const DELETED =
  /^(this message was deleted|you deleted this message|ce message a été supprimé|vous avez supprimé ce message|se eliminó este mensaje|eliminaste este mensaje|diese nachricht wurde gelöscht|du hast diese nachricht gelöscht)\.?$/i;
const OMITTED =
  /^<?(media omitted|médias omis|multimedia omitido|medien ausgeschlossen|(image|video|audio|sticker|gif|document|contact card) omitted|(image|vidéo|audio|autocollant|gif|document) (omis|omise|absente?))>?$/i;

interface RawLine {
  d: [number, number, number];
  t: [number, number, number, string | undefined];
  rest: string;
  ios: boolean;
}

function matchLine(line: string): RawLine | null {
  const clean = line.replace(/^[\u200e\u200f]+/, "");
  const m = IOS_LINE.exec(clean) ?? ANDROID_LINE.exec(clean);
  if (!m) return null;
  return {
    d: [+m[1], +m[2], +m[3]],
    t: [+m[4], +m[5], m[6] ? +m[6] : 0, m[7]?.toLowerCase()],
    rest: m[8],
    ios: clean.startsWith("["),
  };
}

type DateOrder = "dmy" | "mdy" | "ymd";

function detectOrder(lines: RawLine[]): DateOrder {
  if (lines.some((l) => l.d[0] > 31)) return "ymd";
  if (lines.some((l) => l.d[0] > 12)) return "dmy";
  if (lines.some((l) => l.d[1] > 12)) return "mdy";
  return "dmy";
}

function toDate({ d, t }: RawLine, order: DateOrder): Date {
  const [day, month, y] = order === "dmy" ? d : order === "mdy" ? [d[1], d[0], d[2]] : [d[2], d[1], d[0]];
  const [h, min, sec, ampm] = t;
  const hour = ampm === "p" && h < 12 ? h + 12 : ampm === "a" && h === 12 ? 0 : h;
  return new Date(y < 100 ? y + 2000 : y, month - 1, day, hour, min, sec);
}

export function attachmentType(name: string): AttachmentType {
  const n = name.toLowerCase();
  const ext = n.split(".").pop() ?? "";
  if (n.includes("sticker") || n.startsWith("stk-") || ext === "webp") return "sticker";
  if (["jpg", "jpeg", "png", "gif", "heic", "bmp"].includes(ext)) return "image";
  if (["mp4", "mov", "3gp", "mkv", "webm", "m4v"].includes(ext)) return "video";
  if (["opus", "ogg", "m4a", "mp3", "aac", "wav", "amr"].includes(ext)) return "audio";
  return "document";
}

/**
 * Parse the content of an exported chat.
 * @param files map of file name -> object URL, from the archive.
 */
export function parseChat(text: string, files: Map<string, string> = new Map(), name = "WhatsApp"): Chat {
  const raw: { line: RawLine; extra: string[] }[] = [];
  for (const line of text.replace(/^\ufeff/, "").split(/\r?\n|\r/)) {
    const m = matchLine(line);
    if (m) raw.push({ line: m, extra: [] });
    else if (raw.length) raw[raw.length - 1].extra.push(line);
  }

  const order = detectOrder(raw.map((r) => r.line));
  const participants = new Set<string>();
  const messages: Message[] = [];

  raw.forEach(({ line, extra }, id) => {
    const date = toDate(line, order);
    let sep = line.rest.indexOf(": ");
    if (sep < 0 && line.rest.endsWith(":")) sep = line.rest.length - 1;
    let author: string | null = null;
    let body = line.rest;
    if (sep > 0) {
      author = line.rest.slice(0, sep).replace(MARKS, "").trim();
      body = line.rest.slice(sep + 2);
    }
    if (extra.length) body += "\n" + extra.join("\n");

    const msg: Message = { id, date, author, text: "" };

    // iOS marks system text with a leading LRM even when it carries an author.
    const iosSystem = line.ios && body.startsWith("\u200e");

    if (EDITED.test(body)) {
      msg.edited = true;
      body = body.replace(EDITED, "");
    }

    const ios = IOS_ATTACHMENT.exec(body);
    const firstLine = body.split("\n")[0].replace(MARKS, "");
    const android = ANDROID_ATTACHMENT.exec(firstLine);
    const fileName =
      ios?.[1] ?? (android && (files.has(android[1]) || FILE_ATTACHED.test(android[2])) ? android[1] : undefined);

    if (fileName) {
      const caption = ios ? body.replace(ios[0], "") : body.split("\n").slice(1).join("\n");
      msg.attachment = { name: fileName, type: attachmentType(fileName), url: files.get(fileName) };
      body = caption;
    }

    body = body.replace(MARKS, "").trim();

    if (!msg.attachment) {
      if (DELETED.test(body)) msg.deleted = true;
      else if (OMITTED.test(body)) {
        msg.omitted = true;
        body = "";
      } else if (author === null || iosSystem) msg.system = true;
    }

    msg.text = body;
    // Nothing to show (e.g. view-once media): skip it.
    if (!body && !msg.attachment && !msg.deleted && !msg.omitted) return;
    if (msg.system) msg.author = null;
    else if (author) participants.add(author);
    messages.push(msg);
  });

  return { name, messages, participants: [...participants] };
}

/** "WhatsApp Chat - Alice.zip" -> "Alice" */
export function chatNameFromFile(fileName: string): string {
  return (
    fileName
      .replace(/\.(zip|txt)$/i, "")
      .replace(/\s\(\d+\)$|\s\d{1,2}$/, "")
      .replace(
        /^(whatsapp chat( with|\s*-)?|discussion whatsapp avec|chat de whatsapp con|whatsapp-chat mit|conversa do whatsapp com)\s*/i,
        "",
      )
      .trim() || "WhatsApp"
  );
}
