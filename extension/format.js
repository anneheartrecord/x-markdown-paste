// Return one string and UTF-16 offsets per logical line, matching DOM Range.
function xMarkdownParser(MarkdownIt) {
  const md = new MarkdownIt({html: false}).disable(['table', 'strikethrough'])
  return function parse(raw) {
    const source = raw.replace(/\r\n?/g, '\n')
    // A horizontal rule can also be the first line of a regular post.
    const body = source.replace(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*\n(?=[\s\S]*\S)/, (all, header) => {
      const lines = header.split('\n').filter(s => s.trim() && !s.trimStart().startsWith('#'))
      const key = /^[\w.-]+:(?:[ \t]|$)/
      return lines.length && key.test(lines[0]) &&
        lines.every(s => key.test(s) || /^[ \t]+/.test(s) || /^- /.test(s)) ? '' : all
    })
    const lines = [''], ranges = [], lists = [], links = []
    let bold = 0, italic = 0, quote = 0, previousEnd = 0, changed = body !== source
    function append(value) {
      value.split('\n').forEach((part, i) => {
        if (i) lines.push('')
        const line = lines.length - 1, start = lines[line].length
        lines[line] += part
        if (!part) return
        for (const [style, on] of [['b', bold], ['i', italic]]) {
          if (!on) continue
          const prev = ranges.findLast(r => r.style === style)
          if (prev && prev.line === line && prev.end === start) prev.end += part.length
          else ranges.push({line, start, end:start + part.length, style})
        }
      })
    }
    function inline(tokens) {
      for (const t of tokens) {
        switch (t.type) {
          case 'strong_open': bold++; changed = true; break
          case 'strong_close': bold--; break
          case 'em_open': italic++; changed = true; break
          case 'em_close': italic--; break
          case 'softbreak': case 'hardbreak': append('\n'); break
          case 'code_inline': changed = true; append(t.content); break
          case 'link_open': links.push([t.attrGet('href'), lines.at(-1).length]); break
          case 'link_close': {
            const [url, offset] = links.pop()
            if (lines.at(-1).slice(offset) !== url) append(' ' + url)
            changed = true
            break
          }
          case 'image':
            append((t.content ? t.content + ' ' : '') + t.attrGet('src'))
            changed = true
            break
          default: append(t.content)
        }
      }
    }
    for (const t of md.parse(body, {})) {
      switch (t.type) {
        case 'heading_open': bold++; changed = true; break
        case 'heading_close': bold--; break
        case 'blockquote_open': quote++; changed = true; break
        case 'blockquote_close': quote--; break
        case 'ordered_list_open': case 'bullet_list_open':
          lists.push({next:t.type === 'ordered_list_open' ? Number(t.attrGet('start') ?? 1) : null})
          changed = true
          break
        case 'ordered_list_close': case 'bullet_list_close': lists.pop(); break
        case 'list_item_open': lists.at(-1).pending = true; break
        case 'inline': case 'fence': case 'code_block': case 'hr': {
          const [start, end] = t.map ?? [previousEnd, previousEnd + 1]
          if (previousEnd) append('\n'.repeat(1 + Math.max(0, start - previousEnd)))
          previousEnd = end
          if (quote) append('│ '.repeat(quote))
          const list = lists.at(-1)
          if (list?.pending) {
            append('  '.repeat(lists.length - 1) + (list.next === null ? '• ' : list.next++ + '、'))
            list.pending = false
          }
          if (t.type === 'inline') inline(t.children)
          else {
            changed = true
            append(t.type === 'hr' ? '——' : t.content.replace(/\n$/, ''))
          }
        }
      }
    }
    return {text:lines.join('\n'), ranges, changed, markdown:body}
  }
}
if (typeof module !== 'undefined') module.exports = xMarkdownParser
