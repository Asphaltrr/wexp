# Contributing to Wexp

Thanks for helping out!

## Getting started

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # parser tests
npm run lint
```

## Guidelines

- **Keep it simple.** Wexp does one thing: show an exported chat like WhatsApp Web. Please open an issue before adding a larger feature.
- **Stay local.** No server code, analytics or network calls. Chats are private and must never leave the browser.
- **Never commit real chats.** Use made-up names and messages in tests and issues. `*.zip` and `_chat.txt` are git-ignored.
- **Parser changes need a test.** Add a few lines of the format you are fixing to `src/lib/parser.test.ts`.
- Run `npm test`, `npm run lint` and `npm run build` before opening a pull request.

## Adding a language

Translations live in `src/lib/i18n.ts`. Add the language to `LANGS` and `LOCALES`, then copy the `en` dictionary and translate it. TypeScript will tell you if a key is missing.

## Reporting a format that doesn't parse

Open an issue with:

- the platform (iOS / Android) and WhatsApp language,
- 3–5 lines of the `.txt` file, **with names and content replaced**.
