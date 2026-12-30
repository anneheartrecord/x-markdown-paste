const parse = xMarkdownParser(markdownit)
const $ = selector => document.querySelector(selector)
const input = $('#source')
const output = $('#result')
const reset = $('#reset')
const copy = $('#copy')
const note = $('#note')
const mode = $('#mode')
const example = input.value
const mac = /Mac/.test(navigator.platform)
let rich = false, chosen = false, editor = 'local', revision = 0, timer
let parsed = parse(example)

// The editor and preview use the same per-line UTF-16 offsets, including nested styles.
function renderRich({text, ranges}) {
  const events = []
  const offsets = [0]
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\n') offsets.push(i + 1)
  }
  for (const {line, start, end, style} of ranges) {
    events.push([offsets[line] + start, style, 1], [offsets[line] + end, style, -1])
  }
  const on = {b:0, i:0}
  let last = 0
  const preview = document.createDocumentFragment()
  for (const [pos, style, change] of events.sort((a,b) => a[0] - b[0])) {
    if (pos > last) {
      let part = document.createTextNode(text.slice(last, pos))
      for (const tag of ['b','i']) {
        if (!on[tag]) continue
        const span = document.createElement(tag === 'b' ? 'strong' : 'em')
        span.append(part)
        part = span
      }
      preview.append(part)
    }
    on[style] += change
    last = pos
  }
  preview.append(text.slice(last))
  output.replaceChildren(preview)
}

function update() {
  revision++
  clearTimeout(timer)
  copy.classList.remove('done')
  $('#plain').setAttribute('aria-pressed', String(!rich))
  $('#rich').setAttribute('aria-pressed', String(rich))
  const text = input.value
  reset.textContent = !text ? '查看示例' : text === example ? '清空示例' : '清空'
  if (rich) renderRich(parsed)
  else output.textContent = parsed.text
  $('#count').textContent = [...parsed.text].length + ' 字符'
  copy.disabled = !parsed.text.trim()
  $('#copy span').textContent = rich ? '复制 Markdown' : '复制纯文本'
  if (text.length > 100000) note.textContent = '原文过长，请分段处理。'
  else if (editor === 'plain') note.textContent = rich ? '仅供预览，当前 X 发帖框不支持粗体和斜体。' : '当前 X 发帖框只保留文字和换行。'
  else if (rich) note.textContent = '在 X 富文本框中留空或全选，再粘贴 Markdown。'
  else note.textContent = '仅在本机处理，关闭弹窗后不保留草稿。'
}

function edit() {
  const raw = input.value
  if (raw.length > 100000) parsed = {text:'', ranges:[]}
  else {
    const result = parse(raw)
    parsed = result.changed && result.text.trim() ? result : {text:result.markdown, markdown:result.markdown, ranges:[]}
  }
  update()
  followSource()
}

function followSource() {
  const height = input.scrollHeight - input.clientHeight
  output.scrollTop = height > 0 ? (input.scrollTop / height) * (output.scrollHeight - output.clientHeight) : 0
}
input.addEventListener('scroll', followSource)
input.addEventListener('input', edit)
input.addEventListener('focus', () => {
  if (input.value === example) input.select()
})
input.addEventListener('paste', () => {
  if (input.value === example && input.selectionStart === input.selectionEnd) input.select()
})
reset.addEventListener('click', () => {
  input.value = input.value ? '' : example
  edit()
  input.focus()
})
for (const id of ['plain', 'rich']) {
  $('#' + id).addEventListener('click', () => {
    chosen = true
    rich = id === 'rich'
    update()
    followSource()
  })
}
copy.addEventListener('click', async () => {
  chosen = true
  const at = revision
  try {
    await navigator.clipboard.writeText(rich ? parsed.markdown : parsed.text)
    if (at !== revision) return
    copy.classList.add('done')
    $('#copy span').textContent = '已复制'
    note.textContent = rich
      ? '已复制 Markdown 正文，请粘贴到兼容的 X 富文本框。'
      : '已复制，按 ' + (mac ? '⌘⇧V' : 'Ctrl＋Shift＋V') + ' 可原样粘贴。'
    timer = setTimeout(update, 2200)
  } catch {
    if (at !== revision) return
    if (rich) {
      input.focus()
      input.setSelectionRange(input.value.length - parsed.markdown.length, input.value.length)
    }
    else {
      const range = document.createRange()
      range.selectNodeContents(output)
      const selection = document.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
    }
    note.textContent = '文字已选中，请按 ' + (mac ? '⌘C' : 'Ctrl＋C') + ' 复制。'
  }
})
update()

async function detect() {
  const [tab] = await chrome.tabs.query({active:true, currentWindow:true})
  return chrome.tabs.sendMessage(tab.id, {type:'editorMode'})
}
detect().then(value => {
  const labels = {plain:'X 纯文本框', rich:'X 富文本框', idle:'已连接 X'}
  if (!Object.hasOwn(labels, value)) return
  editor = value
  mode.textContent = labels[value]
  if (copy.classList.contains('done')) return
  if (!chosen) rich = value === 'rich'
  update()
}).catch(() => { /* Toolbar preview works independently of the active page. */ })
