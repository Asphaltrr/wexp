import { test } from "node:test";
import assert from "node:assert/strict";
import { chatNameFromFile, parseChat } from "./parser.ts";

const LRM = "\u200e";

test("iOS export", () => {
  const text = [
    `[19/11/2026, 09:17:45] Bob: ${LRM}Messages and calls are end-to-end encrypted.`,
    `[12/12/2026, 23:39:43] Alice: Hello *world*`,
    `second line`,
    `${LRM}[13/12/2026, 17:25:15] Bob: ${LRM}<attached: 00000110-STICKER-2026-12-13-17-25-15.webp>`,
    `[13/12/2026, 17:26:00] Bob: Nice pic ${LRM}<attached: 00000111-PHOTO-2026-12-13-17-26-00.jpg>`,
    `[13/12/2026, 17:27:00] Alice: Fixed typo ${LRM}<This message was edited>`,
    `[13/12/2026, 17:28:00] Bob: ${LRM}This message was deleted.`,
    `[13/12/2026, 17:29:00] Bob: ${LRM}image omitted`,
  ].join("\r\n");
  const files = new Map([["00000110-STICKER-2026-12-13-17-25-15.webp", "blob:1"]]);
  const { messages, participants } = parseChat(text, files);

  assert.deepEqual(participants.sort(), ["Alice", "Bob"]);
  assert.equal(messages[0].system, true);
  assert.equal(messages[0].author, null);
  assert.equal(messages[1].text, "Hello *world*\nsecond line");
  assert.equal(messages[1].date.getMonth(), 11);
  assert.equal(messages[1].date.getDate(), 12);
  assert.deepEqual(messages[2].attachment, {
    name: "00000110-STICKER-2026-12-13-17-25-15.webp",
    type: "sticker",
    url: "blob:1",
  });
  assert.equal(messages[3].attachment?.type, "image");
  assert.equal(messages[3].attachment?.url, undefined);
  assert.equal(messages[3].text, "Nice pic");
  assert.equal(messages[4].edited, true);
  assert.equal(messages[4].text, "Fixed typo");
  assert.equal(messages[5].deleted, true);
  assert.equal(messages[6].omitted, true);
});

test("Android export, 12h clock, month first", () => {
  const text = [
    `12/31/26, 11:58 PM - Messages and calls are end-to-end encrypted.`,
    `12/31/26, 11:59 PM - Alice: Almost: midnight`,
    `1/1/27, 12:01 AM - Bob: IMG-20270101-WA0001.jpg (file attached)`,
    `Happy new year`,
    `1/1/27, 12:02 AM - Bob: <Media omitted>`,
  ].join("\n");
  const files = new Map([["IMG-20270101-WA0001.jpg", "blob:img"]]);
  const { messages } = parseChat(text, files);

  assert.equal(messages[0].system, true);
  assert.equal(messages[1].author, "Alice");
  assert.equal(messages[1].text, "Almost: midnight");
  assert.equal(messages[1].date.getHours(), 23);
  assert.equal(messages[2].date.getFullYear(), 2027);
  assert.equal(messages[2].date.getHours(), 0);
  assert.equal(messages[2].attachment?.url, "blob:img");
  assert.equal(messages[2].text, "Happy new year");
  assert.equal(messages[3].omitted, true);
});

test("Android: text that only looks like a file name stays text", () => {
  const { messages } = parseChat(`01/02/2026, 10:00 - Alice: notes.txt (draft)`);
  assert.equal(messages[0].attachment, undefined);
  assert.equal(messages[0].text, "notes.txt (draft)");
});

test("Android export, French, day first", () => {
  const { messages } = parseChat(`25/12/2026 à 10:05 - Alice: Joyeux Noël\n25/12/2026 à 10:06 - Bob: <Médias omis>`);
  assert.equal(messages[0].date.getDate(), 25);
  assert.equal(messages[0].text, "Joyeux Noël");
  assert.equal(messages[1].omitted, true);
});

test("chat name from file name", () => {
  assert.equal(chatNameFromFile("WhatsApp Chat - Alice 2.zip"), "Alice");
  assert.equal(chatNameFromFile("WhatsApp Chat with Team Rocket.zip"), "Team Rocket");
  assert.equal(chatNameFromFile("Discussion WhatsApp avec Maman.zip"), "Maman");
});
