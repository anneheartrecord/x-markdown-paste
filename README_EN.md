[中文](README.md) · English

# FengX

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Language: JavaScript](https://img.shields.io/badge/Language-JavaScript-f7df1e.svg)](extension/paste.js)
[![Chrome 100+](https://img.shields.io/badge/Chrome-100%2B-2166de.svg)](extension/manifest.json)

**Write in Markdown and paste straight into X.** FengX removes heading markers and emphasis delimiters, formats lists, and expands links. In compatible rich text composers, it also tries to apply native bold and italic styles.

[Download FengX 0.4.0](<https://github.com/anneheartrecord/x-markdown-paste/releases/download/v0.4.0/FengX-0.4.0.zip>) · [Install in Chrome](#install-in-chrome) · [Rich text preview](docs/fengx-rich.png) · [Shanfeng on X](https://x.com/Charles77xixi)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/fengx-rich.png">
  <img src="docs/fengx-plain.png" width="720" alt="FengX showing a Markdown weekend checklist alongside the formatted post, with plain and rich text previews">
</picture>

## Install in Chrome

Use Chrome's developer mode to load this version. The parser is bundled, so you can install the extension without Node.js.

1. [Download the FengX ZIP](<https://github.com/anneheartrecord/x-markdown-paste/releases/download/v0.4.0/FengX-0.4.0.zip>) and extract it. For a source checkout, select **Code → Download ZIP** on GitHub and extract the archive.

2. Open `chrome://extensions/`, enable **Developer mode**, and select **Load unpacked**.

3. Select the folder containing `manifest.json`. For a standalone package, choose the extracted folder. For a repository checkout, choose [extension](extension/).

4. Open a [new X composer](https://x.com/compose/post) and paste into the empty box. Leave any existing draft open in its original tab.

Keep the folder in place. To update, replace its contents, reload FengX on the extensions page, and open a new composer.

## Try it

Paste this example into an empty X composer. You can also click the white cap icon in the toolbar and paste into the left pane.

```markdown
# Weekend plans

Catch the **sea breeze**.

- Ride at sunset
- [View route](https://example.com/ride)
```

A plain text composer will show the following text.

```text
Weekend plans

Catch the sea breeze.

• Ride at sunset
• View route https://example.com/ride
```

When the X editor supports native formatting, FengX also tries to bold **Weekend plans** and **sea breeze**. Asterisks inside code blocks stay intact.

## Posting tips

| Goal | Action |
|---|---|
| Replace a draft | Select the entire draft before pasting |
| Edit a sentence | Select just the sentence or put the cursor inside a paragraph to use normal paste |
| Keep Markdown markers | Use `⌘⇧V` on macOS or `Ctrl+Shift+V` on Windows and Linux |
| Check formatting support | Click the cap icon and check the editor type at the bottom of the popup. A plain text composer cannot apply bold or italic styles to a selection. |

**The two copy buttons produce different results.** Copy plain text gives you the cleaned text. Copy Markdown keeps formatting markers and removes recognized frontmatter. Paste that Markdown into an empty or fully selected compatible X composer to apply native formatting. Check the result before posting.

## Privacy and development

FengX injects scripts only on `https://x.com/*`. The standalone popup discards its input when closed. The extension processes text locally, never reads clipboard history, never uploads drafts to the developer, and never publishes posts. Text pasted into X is handled by X. [Privacy policy](PRIVACY.md)

Run these commands from the repository root for development. The build copies the bundled browser version of `markdown-it` and its license into the extension folder.

```sh
npm ci
npm test
npm run build
```

[Report an issue](https://github.com/anneheartrecord/x-markdown-paste/issues) · [MIT license](LICENSE) · [Shanfeng](https://x.com/Charles77xixi)
