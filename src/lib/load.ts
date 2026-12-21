import { unzip } from "fflate";
import { chatNameFromFile, parseChat, type Chat } from "./parser";

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  mp4: "video/mp4",
  mov: "video/quicktime",
  "3gp": "video/3gpp",
  webm: "video/webm",
  opus: "audio/ogg",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
  mp3: "audio/mpeg",
  aac: "audio/aac",
  wav: "audio/wav",
  pdf: "application/pdf",
};

const basename = (path: string) => path.split("/").pop() ?? path;

function unzipAsync(data: Uint8Array) {
  return new Promise<Record<string, Uint8Array>>((resolve, reject) =>
    unzip(data, (err, files) => (err ? reject(err) : resolve(files))),
  );
}

/** Load a WhatsApp export (.zip with media, or bare .txt). Everything stays in the browser. */
export async function loadExport(file: File): Promise<Chat> {
  const name = chatNameFromFile(file.name);

  if (file.name.toLowerCase().endsWith(".txt")) {
    return parseChat(await file.text(), new Map(), name);
  }

  const entries = await unzipAsync(new Uint8Array(await file.arrayBuffer()));
  const paths = Object.keys(entries).filter((p) => !p.startsWith("__MACOSX/") && !p.endsWith("/"));

  // iOS names it _chat.txt, Android "WhatsApp Chat with X.txt".
  const txt =
    paths.find((p) => basename(p) === "_chat.txt") ??
    paths.filter((p) => p.toLowerCase().endsWith(".txt")).sort((a, b) => entries[b].length - entries[a].length)[0];
  if (!txt) throw new Error("NO_TXT");

  const files = new Map<string, string>();
  for (const p of paths) {
    if (p === txt) continue;
    const ext = p.split(".").pop()?.toLowerCase() ?? "";
    const blob = new Blob([entries[p] as BlobPart], { type: MIME[ext] ?? "application/octet-stream" });
    files.set(basename(p), URL.createObjectURL(blob));
  }

  return parseChat(new TextDecoder().decode(entries[txt]), files, name);
}
