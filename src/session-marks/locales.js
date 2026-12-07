/** Session-marks copy. Toolset list copy lives in toolset/locales.js. */
const marksZh = {
  'shortcut.toggle': '会话标记：标记 / 取消标记当前会话',
  'shortcut.attention': '关注：打开详情列表',

  'attn.title': '关注会话',
  'attn.summary': '关注会话：已标记 {marked}，进行中 {running}，已完成 {completed}',
  'attn.completed': '已完成（{count}）',
  'attn.marked': '已标记（{count}）',
  'attn.empty': '没有符合当前筛选的会话',
  'attn.open': '打开会话',

  'picker.title': '关注会话',
  'picker.hint': '↑↓ 选择 · Enter 或 1–9 打开 · S 切换标记 · Esc 关闭',
  'picker.emptyHint': 'Tab 移至筛选按钮 · Esc 关闭',
  'picker.completed': '有未读完成标记',
  'picker.marked': '已标记会话',
  'picker.running': '进行中',

  'filter.running': '包含进行中的会话',
  'filter.completed': '包含已完成的会话',
  'filter.runningShort': '进行中',
  'filter.completedShort': '已完成',
  'filter.marked': '已标记会话',

  'menu.mark': '标记会话',
  'menu.unmark': '取消标记',
  'row.mark': '标记会话',
  'row.unmark': '取消标记会话',
  'row.marked': '已标记会话',

  'config.general': '常规',
  'config.showRowButton': '悬停时显示标记按钮',
  'config.showRowButtonHint': '鼠标移到侧栏会话时，行尾会显示旗帜。也可以从会话右键菜单标记。',
  'config.anchor': '关注列表按钮位置',
  'config.anchorTop': '左上角',
  'config.anchorBottom': '左下角',
  'config.anchorHint': '列表从左上角向下展开，或从左下角向上展开。',
  'config.shortcuts': '快捷键',
  'config.shortcutHint': '以下两个全局快捷键可标记当前会话或打开关注列表。',

  'toast.none': '还没有标记的会话',
  'toast.noAttention': '没有待关注的会话',
  'toast.noCurrent': '没有打开的会话',
  'toast.marked': '已标记会话',
  'toast.unmarked': '已取消标记',
};

const marksEn = {
  'shortcut.toggle': 'Session marks: mark / unmark the current session',
  'shortcut.attention': 'Attention: open the details list',

  'attn.title': 'Sessions needing attention',
  'attn.summary': 'Attention: {marked} marked, {running} running, {completed} completed',
  'attn.completed': 'Completed ({count})',
  'attn.marked': 'Marked ({count})',
  'attn.empty': 'No sessions match these filters',
  'attn.open': 'Open session',

  'picker.title': 'Sessions needing attention',
  'picker.hint': '↑↓ select · Enter or 1–9 open · S toggle mark · Esc close',
  'picker.emptyHint': 'Tab to filters · Esc to close',
  'picker.completed': 'Has an unread completion',
  'picker.marked': 'Marked session',
  'picker.running': 'Running',

  'filter.running': 'Include running sessions',
  'filter.completed': 'Include completed sessions',
  'filter.runningShort': 'Running',
  'filter.completedShort': 'Completed',
  'filter.marked': 'Marked sessions',

  'menu.mark': 'Mark session',
  'menu.unmark': 'Unmark session',
  'row.mark': 'Mark session',
  'row.unmark': 'Unmark session',
  'row.marked': 'Marked session',

  'config.general': 'General',
  'config.showRowButton': 'Show the mark button on hover',
  'config.showRowButtonHint': 'Show a flag when the pointer is over a sidebar session. You can also mark a session from its context menu.',
  'config.anchor': 'Attention list button position',
  'config.anchorTop': 'Top left',
  'config.anchorBottom': 'Bottom left',
  'config.anchorHint': 'The list opens down from the top left or up from the bottom left.',
  'config.shortcuts': 'Shortcuts',
  'config.shortcutHint': 'These global shortcuts mark the current session or open the attention list.',

  'toast.none': 'No marked sessions yet',
  'toast.noAttention': 'Nothing needs attention right now',
  'toast.noCurrent': 'No session is open',
  'toast.marked': 'Session marked',
  'toast.unmarked': 'Session unmarked',
};

export { marksEn, marksZh };
