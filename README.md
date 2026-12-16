[English](README_EN.md) | 中文

# X Markdown Paste

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Language: JavaScript](https://img.shields.io/badge/Language-JavaScript-yellow.svg)](extension/paste.js)
[![Chrome Extension: Manifest V3](https://img.shields.io/badge/Manifest-V3-green.svg)](extension/manifest.json)

一个极简的 Chrome 扩展，向空白或已全选的 X（Twitter）普通发帖框粘贴 Markdown 时，自动清理标记并应用 X 原生的粗体与斜体格式。纯本地运行，不申请剪贴板或账号权限，不自动发布。

## 特性

- **原生富文本**：基于 `markdown-it` 解析 Markdown，粘贴纯文本后自动选中对应区间并触发 X 编辑器的 `⌘B` / `⌘I` 快捷键，保留原生粗体和斜体。
- **格式降级清晰**：自动去除 YAML frontmatter；标题按粗体处理，无序/有序列表与引用转为整洁的纯文本排版，链接展开为文字加 URL，代码块保留原始内容。
- **安全可控**：仅在 `https://x.com/*` 生效，绝不向第三方发送草稿；支持 `⌘⇧V` 绕过排版直接粘贴源码，出错时原文仍保留在剪贴板。

## 安装

1. 克隆或下载本仓库。
2. 打开 Chrome，访问 `chrome://extensions/`，开启右上角的**开发者模式**。
3. 点击**加载已解压的扩展程序**，选择本仓库下的 `extension/` 目录。
4. 刷新已打开的 `x.com` 标签页，或新开一个发帖页面。

## 使用方法

- **空白发帖框**：直接按 `⌘V`（Windows/Linux 为 `Ctrl+V`）粘贴 Markdown 文本，底部出现绿色提示 `Markdown · 已核对正文与 N 处格式` 即完成。
- **替换已有草稿**：先在输入框内按 `⌘A` 全选，再按 `⌘V` 粘贴。
- **原样粘贴源码**：按 `⌘⇧V` 跳过扩展，保留 `**` 等原始标记。

## 开发与测试

```bash
npm install
npm test
npm run build
```

修改 `extension/` 后，前往 `chrome://extensions/` 点击扩展卡片上的重新加载按钮，并刷新 X 页面即可生效。

## License

[MIT](LICENSE)
