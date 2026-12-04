/**
 * Toolset-level copy. Tool titles, descriptions and summaries live here instead
 * of in each tool's own dictionary so the list can render without asking every
 * tool for a translator. `{count}`, `{enabled}` and tool-specific placeholders
 * are replaced by the card.
 */
const toolZh = {
  'tools.title': '工具集',
  'tools.desc': '本插件的每项能力都可以单独开关与配置',
  'tools.count': '{count} 个工具 · {enabled} 个运行中',
  'tools.back': '工具集',
  'tools.open': '打开配置',
  'tools.switchNamed': '启用「{name}」',

  'tools.status.running': '运行中',
  'tools.status.disabled': '已停用',
  'tools.status.needsConfig': '待配置',
  'tools.status.unavailable': '不可用',

  'tool.nav.title': '导航历史',
  'tool.nav.desc': '底栏前进/后退与页面历史，Alt+↑/↓ 在用户消息之间定位',
  'tool.nav.summary': '显示 {count} 条 · 宽 {width} px',

  'tool.presets.title': '常用模型配置',
  'tool.presets.desc': '把「模型 + 思考档位」存成槽位，Alt+Shift+1…9 一键切换',
  'tool.presets.summary': '已存 {count} 个',
  'tool.presets.summaryEmpty': '尚未配置 · 在模型菜单里保存',

  'tool.marks.title': '会话标记',
  'tool.marks.desc': '给侧栏会话打标记，并在未读完成 / 标记会话之间用 Alt+~ 跳转',
  'tool.marks.summary': '已标记 {count} 个会话',
  'tool.marks.summaryEmpty': '尚未标记 · 从会话行菜单或悬停旗帜开始',
};

const toolEn = {
  'tools.title': 'Tools',
  'tools.desc': 'Every capability in this plugin can be configured and switched separately',
  'tools.count': '{count} tools · {enabled} running',
  'tools.back': 'Tools',
  'tools.open': 'Open settings',
  'tools.switchNamed': 'Enable “{name}”',

  'tools.status.running': 'Running',
  'tools.status.disabled': 'Off',
  'tools.status.needsConfig': 'Needs setup',
  'tools.status.unavailable': 'Unavailable',

  'tool.nav.title': 'Navigation history',
  'tool.nav.desc': 'Back/forward and page history in the bottom bar; Alt+↑/↓ jumps between user messages',
  'tool.nav.summary': 'Showing {count} · {width} px wide',

  'tool.presets.title': 'Model presets',
  'tool.presets.desc': 'Save model + thinking-effort pairs as slots and switch with Alt+Shift+1…9',
  'tool.presets.summary': '{count} saved',
  'tool.presets.summaryEmpty': 'Nothing saved — add one from the model menu',

  'tool.marks.title': 'Session marks',
  'tool.marks.desc': 'Mark sidebar sessions and jump between unread completions and marks with Alt+~',
  'tool.marks.summary': '{count} marked sessions',
  'tool.marks.summaryEmpty': 'No marks yet — start from a row menu or hover flag',
};

export { toolZh, toolEn };
