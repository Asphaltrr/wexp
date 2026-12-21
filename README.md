# Wexp

Replay an exported WhatsApp chat in your browser, looking just like WhatsApp Web.

Drop the `.zip` you get from WhatsApp's **Export chat** and the conversation appears: messages, photos, videos, voice notes, stickers. Press ▶ to replay it message by message.

**Everything happens in your browser.** The file is never uploaded anywhere.

> 🇫🇷 Rejouez une discussion WhatsApp exportée, comme sur WhatsApp Web. Tout reste dans votre navigateur.

## Export a chat from WhatsApp

Open the chat → tap the contact or group name → **Export chat** → **Attach media**. You get a `.zip` file (a `.txt` without media also works).

## Run it locally

Requires Node.js 20.9 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Features

- iOS and Android exports, in any language and date format
- Text formatting (`*bold*`, `_italic_`, `~strike~`, ` ```mono``` `) and links
- Photos, videos, voice notes, stickers and documents
- Edited, deleted and omitted messages, system messages
- Group chats with coloured sender names
- Choose which participant you are (your messages go on the right)
- Replay mode with adjustable speed
- Several chats at once in the sidebar
- Fast with very long chats (virtualised list)
- Interface in English, French and Chinese (follows your browser by default)
- Light and dark themes (follows your system by default)

## Project structure

```
src/
  app/                  Next.js entry (layout, page, global styles)
  components/
    App.tsx             Sidebar, upload screen, drag and drop
    ChatView.tsx        Chat header, message list, replay
    MessageBubble.tsx   One message (text, media, system…)
    AudioPlayer.tsx     Voice note player
  lib/
    parser.ts           Parses the exported .txt  ← most contributions land here
    load.ts             Unzips the export in the browser
    format.tsx          Text formatting, dates, colours
    i18n.ts             Interface translations
    theme.ts            Light / dark theme
```

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md).

The most useful one: **an export format that isn't recognised**. Open an issue with a few anonymised lines of your `_chat.txt`, or add them as a test in `src/lib/parser.test.ts`.

## License

[MIT](LICENSE)
