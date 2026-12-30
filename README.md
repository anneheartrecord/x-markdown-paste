中文 · [English](README_EN.md)

# FengX

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Language: JavaScript](https://img.shields.io/badge/Language-JavaScript-f7df1e.svg)](extension/paste.js)
[![Chrome 100+](https://img.shields.io/badge/Chrome-100%2B-2166de.svg)](extension/manifest.json)

**在 Obsidian 里写完 Markdown，直接粘贴到 X。** FengX 会去掉标题前的井号和加粗用的星号，排好列表，展开链接。遇到兼容的富文本框，还会尝试还原粗体和斜体。

[下载 FengX 0.4.0](<https://github.com/anneheartrecord/x-markdown-paste/releases/download/v0.4.0/FengX-0.4.0.zip>)　·　[安装到 Chrome](#安装到-chrome)　·　[富文本预览](docs/fengx-rich.png)　·　[山风的 X 主页](https://x.com/Charles77xixi)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/fengx-rich.png">
  <img src="docs/fengx-plain.png" width="720" alt="FengX 将左侧的 Markdown 周末清单整理为右侧的 X 帖文，可切换纯文本与富文本预览">
</picture>

## 安装到 Chrome

当前版本通过 Chrome 的开发者模式安装。安装包已包含解析器，无需安装 Node.js。

1. [下载并解压 FengX 安装包](<https://github.com/anneheartrecord/x-markdown-paste/releases/download/v0.4.0/FengX-0.4.0.zip>)。使用源码时也可以选择 **Code → Download ZIP** 并解压。

2. 在地址栏打开 `chrome://extensions/`，开启 **开发者模式**，点击 **加载已解压的扩展程序**。

3. 选择直接包含 `manifest.json` 的文件夹。使用独立安装包时选解压后的根目录，使用仓库源码时选 [extension](extension/)。

4. 新开 [X 发帖页](https://x.com/compose/post)，点进空白输入框，正常粘贴。已有草稿可以留在原标签页。

安装后请保留该文件夹。更新时替换目录里的文件，在扩展管理页重新加载 FengX，再新开发帖页。

## 试贴一段

复制下面的内容，粘贴到 X 空白发帖框，或点击工具栏的白帽头像，在弹窗左侧粘贴。

```markdown
# 周末清单

去吹吹**海风**。

- 骑车看日落
- [查看路线](https://example.com/ride)
```

纯文本框会得到这段文字。

```text
周末清单

去吹吹海风。

• 骑车看日落
• 查看路线 https://example.com/ride
```

如果 X 支持原生排版，FengX 还会尝试把 **周末清单** 和 **海风** 加粗。代码块中的星号会原样保留。

## 发帖时的几个细节

| 想做的事 | 操作 |
|---|---|
| 替换整篇草稿 | 在发帖框里先全选，再粘贴 |
| 只改一句话 | 只选中那句话，或把光标放在段落中间，按平常的方式粘贴 |
| 保留 Markdown 标记 | Mac 按 `⌘⇧V`，Windows 和 Linux 按 `Ctrl+Shift+V` |
| 确认能否加粗 | 点白帽头像，查看弹窗底部的编辑器类型。X 纯文本框不支持局部粗体和斜体 |

**弹窗里的两个复制按钮用途不同。** 复制纯文本会得到整理后的文字。复制 Markdown 会保留正文中的格式标记，去掉已识别的笔记属性。将它粘贴到兼容的 X 空白框或已全选的发帖框，才会应用原生格式。发布前请核对实际结果。

## 隐私与开发

FengX 只在 `https://x.com/*` 注入脚本。弹窗也可以独立使用，关闭后不保存输入。文字在本机处理，扩展不读取剪贴板历史，不向开发者上传草稿，也不会自动发帖。粘贴进 X 后，文字由 X 网页处理。[隐私政策](PRIVACY.md)

开发时在仓库根目录运行以下命令。构建步骤把本地的 `markdown-it` 浏览器包和许可证复制到扩展目录。

```sh
npm ci
npm test
npm run build
```

[使用说明](使用说明.md)　·　[反馈问题](https://github.com/anneheartrecord/x-markdown-paste/issues)　·　[MIT 许可证](LICENSE)　·　[山风](https://x.com/Charles77xixi)
