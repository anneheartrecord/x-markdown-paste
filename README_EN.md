[中文](README.md) | English

# X Markdown Paste

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Language: JavaScript](https://img.shields.io/badge/Language-JavaScript-yellow.svg)](extension/paste.js)
[![Chrome Extension: Manifest V3](https://img.shields.io/badge/Manifest-V3-green.svg)](extension/manifest.json)

A lightweight Chrome extension that automatically converts Markdown into X (Twitter) native **bold** and *italic* formatting when pasting into an empty or select-all X post composer. Runs 100% locally with zero extra permissions and never publishes automatically.

## Features

- **Native Rich Text**: Parses Markdown with `markdown-it`, pastes clean text, selects each formatted span, and triggers X's native `⌘B` / `⌘I` shortcuts.
- **Clean Formatting**: Strips YAML frontmatter automatically; converts headings to bold, lists and blockquotes to clean plain-text layout, expands Markdown links into text + URL, and preserves code blocks as-is.
- **Safe & Local**: Runs only on `https://x.com/*`, never reads clipboard permissions or sends drafts anywhere. Press `⌘⇧V` anytime to paste raw Markdown source.

## Installation

1. Clone or download this repository.
2. Open `chrome://extensions/` in Chrome and enable **Developer mode** in the top right.
3. Click **Load unpacked** and select the `extension/` directory inside this repository.
4. Reload any open `x.com` tabs or open a new composer page.

## Usage

- **Empty composer**: Press `⌘V` (`Ctrl+V` on Windows/Linux) to paste Markdown. A green bottom status pill confirms the text and applied formatting count.
- **Replace existing draft**: Press `⌘A` inside the composer first, then `⌘V`.
- **Paste raw Markdown**: Press `⌘⇧V` to bypass conversion and keep raw asterisks.

## Development & Tests

```bash
npm install
npm test
npm run build
```

After editing files under `extension/`, reload the extension in `chrome://extensions/` and refresh the X tab.

## License

[MIT](LICENSE)
