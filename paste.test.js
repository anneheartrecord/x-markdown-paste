const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')

function composer(value = '') {
  const handlers = {}
  const notices = []
  const frames = []
  const editor = {
    tagName: 'TEXTAREA', value, selectionStart: 0, selectionEnd: value.length,
    maxLength: -1, isConnected: true, getAttribute: () => "What's happening?", matches: () => false
  }
  const document = {
    activeElement: editor, querySelector: () => null,
    createElement: () => ({style: {}, setAttribute() {}, remove() {}}),
    body: {append(n) { notices.push(n.textContent) }},
    execCommand(cmd, ui, text) {
      assert.equal(cmd, 'insertText')
      editor.value = text
      return true
    }
  }
  const location = {pathname: '/compose/post'}
  vm.runInNewContext(fs.readFileSync('extension/paste.js', 'utf8'), {
    document, location, requestAnimationFrame: fn => frames.push(fn), navigator: {platform: 'MacIntel'}, clearTimeout() {}, setTimeout() {},
    window: {addEventListener(type, h) { handlers[type] = h }},
    chrome: {runtime: {onMessage: {addListener(h) { handlers.msg = h }}}},
    xMarkdownParser: require('./extension/format.js'), markdownit: require('./extension/markdown-it.js')
  })
  function paste(source, extra = {}) {
    let prevented = false
    handlers.paste({target: editor, isTrusted: true, clipboardData: {files: [], getData: () => source},
      preventDefault() { prevented = true }, stopImmediatePropagation() {}, ...extra})
    return prevented
  }
  return {editor, document, location, handlers, notices, paste, frames}
}

test('纯文本框清理标题、列表和粗体，提示样式限制', () => {
  const {editor, paste, notices} = composer()
  assert.equal(paste('# 记录\n\n- **重点**'), true)
  assert.equal(editor.value, '记录\n\n• 重点')
  assert.match(notices.at(-1), /不保留/)
})
test('点击或反复聚焦不弹出纯文本警告，主动查询只返回状态', () => {
  const {editor, handlers, notices} = composer('私密草稿')
  for (let i=0; i<3; i++) handlers.focusin({target:editor})
  assert.equal(handlers.click, undefined)
  assert.deepEqual(notices, [])
  handlers.msg({type:'editorStatus'}, {}, response => {
    assert.match(response,/纯文本框/)
    assert.doesNotMatch(response,/私密草稿/)
  })
  handlers.keydown({target:editor, key:'b', metaKey:true})
  assert.equal(notices.length, 1)
})
test('已有正文仅在全选时替换，局部和末尾粘贴保持默认行为', () => {
  const {editor, paste} = composer('原始')
  editor.selectionStart = 1
  assert.equal(paste('**测试**'), false)
  editor.selectionStart = 2
  assert.equal(paste('**测试**'), false)
  assert.equal(editor.value, '原始')
  editor.selectionStart = 0
  assert.equal(paste('**测试**'), true)
  assert.equal(editor.value, '测试')
})
test('私信、搜索和只读框不处理', () => {
  const {editor, paste, location} = composer()
  location.pathname = '/messages'
  assert.equal(paste('**测试**'), false)
  location.pathname = '/home'
  editor.disabled = true
  assert.equal(paste('**测试**'), false)
  editor.disabled = false
  editor.getAttribute = () => 'Search'
  assert.equal(paste('**测试**'), false)
})
test('粘贴文件、原样粘贴、非用户事件和普通文本均不拦截', () => {
  const {editor, paste, handlers} = composer()
  assert.equal(paste('正文'), false)
  assert.equal(paste('**重点**', {isTrusted:false}), false)
  assert.equal(paste('**重点**', {clipboardData:{files:[{}]}}), false)
  handlers.keydown({target:editor, key:'v', metaKey:true, shiftKey:true})
  assert.equal(paste('**重点**'), false)
  handlers.keyup()
  assert.equal(paste('**重点**'), true)
})
test('焦点变化、超长输入和插入失败时保留浏览器默认粘贴', () => {
  const {editor, paste, document} = composer()
  document.activeElement = null
  assert.equal(paste('**重点**'), false)
  document.activeElement = editor
  editor.maxLength = 1
  assert.equal(paste('**重点**'), false)
  editor.maxLength = -1
  document.execCommand = () => false
  assert.equal(paste('**重点**'), false)
  assert.equal(editor.value, '')
})

function richComposer() {
  const fixture = composer()
  const {editor, document} = fixture
  const rows = [{}, {}, {}]
  const selection = {
    isCollapsed: false, rangeCount: 1, toString: () => editor.textContent,
    getRangeAt: () => ({intersectsNode: n => n === rows[1]})
  }
  Object.assign(editor, {
    tagName: 'DIV', textContent: '原始', closest: () => editor,
    contains: () => true, querySelectorAll: () => rows
  })
  document.getSelection = () => selection
  return {...fixture, selection, rows}
}

test('富文本首尾有空行时不把局部选区误判为全选', () => {
  const {editor, selection, paste} = richComposer()
  assert.equal(paste('**测试**'), false)
  editor.textContent = ''
  selection.isCollapsed = true
  assert.equal(paste('**测试**'), false)
})
test('富文本排版中再次粘贴会取消上次任务，不吞掉普通粘贴', async () => {
  const {editor, selection, notices, paste, frames} = richComposer()
  selection.getRangeAt = () => ({intersectsNode: () => true})
  assert.equal(paste('**第一段**'), true)
  assert.equal(frames.length, 1)
  selection.isCollapsed = true
  assert.equal(paste('普通粘贴'), false)
  editor.textContent += '普通粘贴'
  while (frames.length) {
    frames.shift()()
    await Promise.resolve()
  }
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(notices, ['FengX · 正在排版，请稍候'])
  assert.equal(editor.textContent, '原始普通粘贴')
})

test('工具栏只获取编辑器类型，不能获取草稿', () => {
  const request = ({handlers}) => {
    let mode
    handlers.msg({type:'editorMode'}, {}, value => { mode = value })
    return mode
  }
  assert.equal(request(composer('私人草稿')), 'plain')
  assert.equal(request(richComposer()), 'rich')
  const idle = composer('其他页面')
  idle.location.pathname = '/messages'
  idle.document.querySelectorAll = () => []
  assert.equal(request(idle), 'idle')
  const unknown = richComposer()
  unknown.rows.length = 0
  unknown.document.querySelectorAll = () => []
  assert.equal(request(unknown), 'idle')
  assert.equal(unknown.paste('**测试**'), false)
})
