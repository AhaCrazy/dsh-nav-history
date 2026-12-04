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

  'config.title': '导航历史',
  'config.groupDisplay': '显示',
  'config.groupShortcuts': '快捷键',
  'config.reset': '恢复默认',
  'config.maxVisible': '最多显示条目数',
  'config.hint': '设为 1 时只显示当前页面；大于 1 时显示当前页面前后的页面，可直接点击跳转。可选范围 1–7。',
  'config.entryWidth': '每个页面的最大宽度',
  'config.widthValue': '{width} px',
  'config.widthHint': '限制每个页面记录在导航条中的最大宽度，超出部分省略。可选范围 64–320 像素。',
  'config.shortcuts': '「后退 / 前进 / 工作区会话切换」快捷键可在 设置 → 通用 → 快捷键 中查看和修改；上一条 / 下一条用户消息默认使用 Ctrl+PgUp / Ctrl+PgDn（桌面插件内置，Web 浏览器可能保留该组合键）。',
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

  'config.title': 'Navigation history',
  'config.groupDisplay': 'Display',
  'config.groupShortcuts': 'Shortcuts',
  'config.reset': 'Restore defaults',
  'config.maxVisible': 'Maximum visible entries',
  'config.hint': 'Set to 1 to show only the current page. Above 1 the strip also shows neighbouring pages you can click. Allowed range: 1–7.',
  'config.entryWidth': 'Maximum width per page',
  'config.widthValue': '{width} px',
  'config.widthHint': 'Caps how wide one page entry may grow in the strip; longer titles are truncated. Allowed range: 64–320 px.',
  'config.shortcuts': 'Back / Forward / workspace session switching can be viewed and rebound in Settings → General → Shortcuts; Previous/Next user message default to Ctrl+PgUp / Ctrl+PgDn (desktop plugin layer; web browsers may reserve that chord).',
};

export { zh, en };
