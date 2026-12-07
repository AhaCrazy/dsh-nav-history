/**
 * Bilingual copy for the navigation tool and its settings page.
 *
 * DSH's locale contract is a flat `Record<key, template>` map — `lookup()` does
 * `dict[key]`, there is no nested-object flattening. Nested groups such as
 * `config: { title }` therefore translate to the key itself, which is exactly
 * how this card once displayed raw `config.*` strings. Keep every key flat.
 */
const zh = {
  back: '后退',
  forward: '前进',
  empty: '暂无历史',
  bar: '页面历史导航',
  count: '{index}/{total}',
  prevMessage: '上一条用户消息',
  nextMessage: '下一条用户消息',
  prevSession: '工作区上一个会话',
  nextSession: '工作区下一个会话',
  focusInput: '聚焦会话输入框',

  'config.title': '导航历史',
  'config.groupDisplay': '显示',
  'config.groupShortcuts': '快捷键',
  'config.reset': '恢复默认',
  'config.maxVisible': '最多显示条目数',
  'config.hint': '选 1 只显示当前页。增加条数后可点击相邻页面跳转。',
  'config.entryWidth': '条目最大宽度',
  'config.widthValue': '{width} px',
  'config.widthHint': '范围为 {min}–{max} 像素，超长标题以省略号显示。',
  'config.messageHint': '点击按键即可修改。部分浏览器会用 Ctrl+PgUp/PgDn 切换标签页，可在这里为消息定位换键。',
};

const en = {
  back: 'Back',
  forward: 'Forward',
  empty: 'No history',
  bar: 'Navigation history',
  count: '{index}/{total}',
  prevMessage: 'Previous user message',
  nextMessage: 'Next user message',
  prevSession: 'Previous workspace session',
  nextSession: 'Next workspace session',
  focusInput: 'Focus the session message box',

  'config.title': 'Navigation history',
  'config.groupDisplay': 'Display',
  'config.groupShortcuts': 'Shortcuts',
  'config.reset': 'Restore defaults',
  'config.maxVisible': 'Maximum visible entries',
  'config.hint': 'Choose 1 to show only the current page. Higher values include nearby pages you can click.',
  'config.entryWidth': 'Maximum entry width',
  'config.widthValue': '{width} px',
  'config.widthHint': 'Choose {min}–{max} px. Longer titles end in an ellipsis.',
  'config.messageHint': 'Select a shortcut to change it. If your browser uses Ctrl+PgUp/PgDn to switch tabs, choose other keys for message navigation here.',
};

export { zh, en };
