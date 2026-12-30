(() => {
  const parse = xMarkdownParser(markdownit)
  const mac = /Mac/.test(navigator.platform)
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  let notice, timer, bypass = false
  const pending = new WeakMap()
  const plain = el => el?.tagName === 'TEXTAREA'
  const plainHint = 'X 纯文本框 · 可清理标记，不支持原生粗体和斜体'
  const seen = new WeakSet()
  function editorFor(target) {
    const node = target?.nodeType === 3 ? target.parentElement : target
    if (plain(node)) {
      const label = node.getAttribute('aria-label') || node.placeholder
      if (node.readOnly || node.disabled) return null
      if (node.matches('[data-testid^="tweetTextarea_"]') ||
          (/^\/(?:home|compose\/(?:post|tweet))\/?$/.test(location.pathname) &&
           /^(what['’]s happening|有什么新鲜事|发生了什么|有什麼新鮮事|正在發生什麼)[?？…]*$/i.test(label))) return node
      return null
    }
    const el = node?.closest?.('[contenteditable="true"]')
    return el?.closest('[data-testid^="tweetTextarea_"]') && blocks(el).length ? el : null
  }
  function replaceable(editor) {
    if (plain(editor)) return editor.selectionStart === 0 && editor.selectionEnd === editor.value.length
    const rows = blocks(editor)
    if (!rows.length) return false
    if (!editor.textContent && rows.length === 1) return true
    const sel = document.getSelection()
    if (sel.isCollapsed || sel.rangeCount !== 1 || !editor.contains(sel.anchorNode) || !editor.contains(sel.focusNode)) return false
    const range = sel.getRangeAt(0)
    return range.intersectsNode(rows[0]) && range.intersectsNode(rows.at(-1)) &&
      sel.toString().replace(/[\r\n]/g,'') === editor.textContent.replace(/[\r\n]/g,'')
  }
  function hint(el) {
    if (!el) return '插件已连接，请点进 X 发帖框。'
    if (plain(el)) return plainHint
    return el.textContent ? 'X 富文本框 · 替换全文请先全选' : 'X 富文本框 · 可直接粘贴 Markdown'
  }
  chrome.runtime.onMessage.addListener((msg, sender, respond) => {
    if (msg.type !== 'editorStatus' && msg.type !== 'editorMode') return
    const scope = document.querySelector('[role="dialog"]') || document
    const el = editorFor(document.activeElement) ||
      [...scope.querySelectorAll('textarea, [contenteditable="true"]')].find(n => n.getClientRects().length && editorFor(n))
    if (msg.type === 'editorMode') respond(!el ? 'idle' : plain(el) ? 'plain' : 'rich')
    else respond(hint(el))
  })
  function ready(e) {
    const el = editorFor(e.target)
    if (!el || pending.has(el) || seen.has(el)) return
    seen.add(el)
    if (!plain(el)) status(hint(el))
  }
  window.addEventListener('focusin', ready, true)

  function status(text, error = false) {
    notice?.remove()
    clearTimeout(timer)
    notice = document.createElement('div')
    notice.setAttribute('role', 'status')
    notice.textContent = 'FengX · ' + text
    notice.style.cssText = 'position:fixed;bottom:28px;left:50%;transform:translateX(-50%);z-index:2147483647;max-width:80vw;width:max-content;border-radius:12px;padding:9px 15px;color:white;font:500 14px/1.5 system-ui;pointer-events:none;box-shadow:0 4px 18px #0002;background:' + (error ? '#873d21' : '#193154')
    document.body.append(notice)
    timer = setTimeout(() => notice.remove(), error ? 5500 : 2600)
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
  async function apply(editor, {text, ranges}, job) {
    const previous = editor.textContent
    if (previous || blocks(editor).length > 1) {
      await frame()
      await frame()
      if (pending.get(editor) !== job) return
      if (!editor.isConnected || !replaceable(editor) || document.activeElement !== editor || editor.textContent !== previous) throw Error('选区已改变')
    }
    const data = new DataTransfer()
    data.setData('text/plain', text)
    editor.dispatchEvent(new ClipboardEvent('paste', {clipboardData:data, bubbles:true, cancelable:true}))
    for (let i=0; i<24 && editor.textContent === previous; i++) await frame()
    await frame()
    const read = () => {
      if (pending.get(editor) !== job) throw Error('排版已取消')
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
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && /^[bi]$/i.test(e.key) &&
        plain(editorFor(e.target))) status('X 纯文本框不支持原生粗体和斜体')
    if (e.key.toLowerCase() === 'v') bypass = e.shiftKey && (e.ctrlKey || e.metaKey)
  }, true)
  window.addEventListener('keyup', () => { bypass = false }, true)
  window.addEventListener('blur', () => { bypass = false })
  window.addEventListener('paste', e => {
    if (!e.isTrusted) return
    const editor = editorFor(e.target)
    if (!editor) return
    if (pending.delete(editor)) notice?.remove()
    if (bypass || !e.clipboardData || e.clipboardData.files.length) return
    const source = e.clipboardData.getData('text/plain')
    if (!source || source.length > 100000) return
    if (!replaceable(editor) || document.activeElement !== editor || !editor.isConnected) return
    const result = parse(source)
    if (!result.changed || !result.text.trim()) {
      if (source.includes('**')) status('未识别成对的加粗标记，已原样粘贴',true)
      return
    }
    if (plain(editor)) {
      if (result.text === source || (editor.maxLength >= 0 && result.text.length > editor.maxLength)) return
      const before = editor.value
      if (!document.execCommand('insertText', false, result.text) && editor.value === before) return
      e.preventDefault()
      e.stopImmediatePropagation()
      if (editor.value !== result.text) return status('请核对粘贴结果，原文仍在剪贴板', true)
      status(result.ranges.length ? '已清理标记，X 纯文本框不保留粗斜体' : '已整理为纯文本')
      return
    }
    e.preventDefault()
    e.stopImmediatePropagation()
    const job = {}
    pending.set(editor, job)
    status('正在排版，请稍候')
    apply(editor, result, job).catch(err => {
      if (pending.get(editor) === job) status(err.message + '，请检查草稿。原文仍在剪贴板。', true)
    }).finally(() => {
      if (pending.get(editor) === job) pending.delete(editor)
    })
  }, true)
})()
