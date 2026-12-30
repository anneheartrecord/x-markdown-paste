const test = require('node:test')
const assert = require('node:assert/strict')
const parse = require('./extension/format.js')(require('./extension/markdown-it.js'))

function check(input, text, spans) {
  const result = parse(input)
  assert.equal(result.text, text)
  const rows = text.split('\n')
  assert.deepEqual(result.ranges.map(r => [r.line, r.style, rows[r.line].slice(r.start, r.end)]), spans)
}

test('七段中文，第四段的句号不加粗', () => {
  const sample = '第一段。\n\n第二段。\n\n第三段。\n\n段落中，**只强调这几个字**。\n\n第五段。\n\n第六段。\n\n第七段。'
  check(sample, sample.replaceAll('**',''), [[6,'b','只强调这几个字']])
})
test('表情、重复词和嵌套强调', () => {
  check('🥳例子**例子**。***交叠***。*最后*。', '🥳例子例子。交叠。最后。', [[0,'b','例子'],[0,'b','交叠'],[0,'i','交叠'],[0,'i','最后']])
})
test('换行与连续加粗', () => {
  check('**甲\r\n乙**，**丙**。','甲\n乙，丙。',[[0,'b','甲'],[1,'b','乙'],[1,'b','丙']])
})
test('标题、列表、链接、引用', () => {
  check('# 标题\n\n- **第一项**\n- [网站](https://example.com)\n\n> 引文', '标题\n\n• 第一项\n• 网站 https://example.com\n\n│ 引文',[[0,'b','标题'],[2,'b','第一项']])
})
test('代码中的星号保留', () => {
  check('`**原样**`，**正文**。\n\n```js\n**a**\n```','**原样**，正文。\n\n**a**',[[0,'b','正文']])
})
test('普通文字和不成对的星号原样粘贴', () => {
  for (const s of ['没有标记。','3 * 4 = 12','**没有结尾','https://example.com/a_b_c','#话题']) assert.equal(parse(s).changed, false)
})
test('去掉独立的笔记属性区', () => {
  check('---\ntags: test\n---\n\n正文**加粗**。','正文加粗。',[[0,'b','加粗']])
})
test('水平分隔线之间的正文不能误当作笔记属性删除', () => {
  for (const first of ['第一段', '正文中有：标点', 'title: test\n仍是正文']) {
    const result = parse('---\n' + first + '\n---\n第二段')
    assert.ok(result.text.includes(first) && result.text.includes('第二段'))
  }
})
