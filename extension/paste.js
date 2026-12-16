(() => {
  const parse = xMarkdownParser(markdownit)
  const mac = /Mac/.test(navigator.platform)
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  let notice, timer, bypass = false
  const pending = new WeakSet()
  function editorFor(target) {
    const node = target?.nodeType === 3 ? target.parentElement : target
    const el = node?.closest?.('[contenteditable="true"]')
    return el?.closest('[data-testid^="tweetTextarea_"]') ? el : null
  }
  function replaceable(editor) {
    if (!editor.textContent.trim()) return true
    const sel = document.getSelection()
    return !sel.isCollapsed && editor.contains(sel.anchorNode) && editor.contains(sel.focusNode) &&
      sel.toString().replace(/[\r\n]/g,'') === editor.textContent.replace(/[\r\n]/g,'')
  }
  window.addEventListener('focusin', e => {
    const el = editorFor(e.target)
    if (el && !pending.has(el)) status(el.textContent ? '已就绪，替换全文请先全选' : '已就绪，直接粘贴即可')
  }, true)

  function status(text, error = false) {
    notice?.remove()
    clearTimeout(timer)
    notice = document.createElement('div')
    notice.setAttribute('role', 'status')
    notice.textContent = 'Markdown · ' + text
    notice.style.cssText = 'position:fixed;bottom:36px;left:50%;transform:translateX(-50%);z-index:2147483647;border-radius:22px;padding:10px 18px;color:white;font:500 15px/1.5 system-ui;pointer-events:none;background:' + (error ? '#963705' : '#116a52')
    document.body.append(notice)
    timer = setTimeout(() => notice.remove(), error ? 9500 : 4300)
  }

  function blocks(editor) {
    return [...editor.querySelectorAll('[data-block="true"]')]
  }
  function point(block, offset, end) {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT)
    for (let node; (node = walker.nextNode());) {
      if (offset < node.length || (end && offset === node.length)) return [node, offset]
      offset -= node.length
    }
    throw Error('选区未匹配')
  }
  function styled(block, range) {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT)
    let n = 0
    for (let node; (node = walker.nextNode());) {
      const start = n
      n += node.length
      if (start >= range.end) break
      if (n <= range.start) continue
      const css = getComputedStyle(node.parentElement)
      const bolded = css.fontWeight === 'bold' || Number(css.fontWeight) >= 600
      if (range.style === 'b' ? !bolded : css.fontStyle === 'normal') return false
    }
    return n >= range.end
  }
  async function apply(editor, {text, ranges}) {
    const previous = editor.textContent
    if (previous || blocks(editor).length > 1) {
      const rows = blocks(editor)
      if (!previous.trim()) {
        document.getSelection().setBaseAndExtent(rows[0], 0, rows.at(-1), rows.at(-1).childNodes.length)
      }
      await frame()
      await frame()
      if (!replaceable(editor) || document.activeElement !== editor || editor.textContent !== previous) throw Error('选区已改变')
    }
    const data = new DataTransfer()
    data.setData('text/plain', text)
    editor.dispatchEvent(new ClipboardEvent('paste', {clipboardData:data, bubbles:true, cancelable:true}))
    for (let i=0; i<24 && editor.textContent === previous; i++) await frame()
    await frame()
    const read = () => {
      const rows = blocks(editor)
      if (document.activeElement !== editor || !editor.isConnected) throw Error('焦点已改变')
      if (rows.map(row => row.textContent).join('\n') !== text) throw Error('正文或换行未匹配')
      return rows
    }
    const sel = document.getSelection()
    for (const r of ranges) {
      const row = read()[r.line]
      if (styled(row,r)) continue
      sel.setBaseAndExtent(...point(row,r.start,false), ...point(row,r.end,true))
      await frame()
      await frame()
      const selected = row.textContent.slice(r.start, r.end)
      read()
      if (sel.toString() !== selected || !editor.contains(sel.anchorNode)) throw Error('选区已改变')
      const code = r.style.toUpperCase()
      editor.dispatchEvent(new KeyboardEvent('keydown', {
        key:r.style, code:'Key'+code, keyCode:code.charCodeAt(0), which:code.charCodeAt(0),
        metaKey:mac, ctrlKey:!mac, bubbles:true, cancelable:true
      }))
      await frame()
      await frame()
      if (!styled(read()[r.line],r)) throw Error(r.style === 'b' ? '粗体未生效' : '斜体未生效')
    }
    const rows = read()
    if (!ranges.every(r => styled(rows[r.line],r))) throw Error('部分格式未保留')
    if (ranges.length) {
      sel.selectAllChildren(rows.at(-1))
      sel.collapseToEnd()
    }
    status(ranges.length ? '已核对正文与 ' + ranges.length + ' 处格式' : '已核对正文')
  }
  window.addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'v') bypass = e.shiftKey && (e.ctrlKey || e.metaKey)
  }, true)
  window.addEventListener('keyup', () => { bypass = false }, true)
  window.addEventListener('blur', () => { bypass = false })
  window.addEventListener('paste', e => {
    if (!e.isTrusted || bypass || !e.clipboardData || e.clipboardData.files.length) return
    const editor = editorFor(e.target)
    if (!editor) return
    if (pending.has(editor)) {
      e.preventDefault()
      e.stopImmediatePropagation()
      status('上一份正在排版，已忽略重复粘贴')
      return
    }
    const source = e.clipboardData.getData('text/plain')
    if (!source || source.length > 100000) return
    const result = parse(source)
    if (!result.changed || !result.text.trim()) {
      if (source.includes('**')) status('未识别成对的加粗标记，已原样粘贴',true)
      return
    }
    if (!blocks(editor).length || !replaceable(editor)) {
      status('已按原文粘贴。要排版全文，请在空白框或全选后粘贴。',true)
      return
    }
    e.preventDefault()
    e.stopImmediatePropagation()
    pending.add(editor)
    status('正在排版，请稍候')
    apply(editor, result).catch(err => status(err.message + '，请检查草稿。原文仍在剪贴板。', true))
      .finally(() => pending.delete(editor))
  }, true)
})()
