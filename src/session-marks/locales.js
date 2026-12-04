/** Session-marks copy. Toolset list copy lives in toolset/locales.js. */
const marksZh = {
  'shortcut.toggle': '会话标记：标记 / 取消标记当前会话',
  'shortcut.next': '会话标记：跳到下一个标记会话',
  'shortcut.prev': '会话标记：跳到上一个标记会话',
  'shortcut.attention': '关注：跳到下一个（已完成优先）',

  'attn.title': '关注会话',
  'attn.completed': '已完成（{count}）',
  'attn.marked': '已标记（{count}）',
  'attn.empty': '没有待关注的会话',
  'attn.open': '打开会话',

  'menu.mark': '标记会话',
  'menu.unmark': '取消标记',
  'row.mark': '标记会话',
  'row.unmark': '取消标记会话',
  'row.marked': '已标记会话',

  'config.hint': '在侧栏会话行的「…」菜单或悬停旗帜上标记会话；后台跑完的会话会出现在左下角关注角标里。默认 Alt+~（即 Alt+Shift+`）会先跳未读完成、再跳标记会话；标记快捷键默认未绑定，可在「设置 → 通用 → 快捷键」中搜索「会话标记」后自行绑定。',
  'config.empty': '还没有标记任何会话。',
  'config.markCurrent': '标记当前会话',
  'config.unmarkCurrent': '取消标记当前会话',
  'config.clear': '清空标记',
  'config.clearConfirm': '再次点击清空全部',
  'config.remove': '取消标记',
  'config.open': '打开会话',
  'config.count': '已标记 {count} 个会话',

  'toast.none': '还没有标记的会话',
  'toast.noAttention': '没有待关注的会话',
  'toast.noCurrent': '没有打开的会话',
  'toast.marked': '已标记会话',
  'toast.unmarked': '已取消标记',
  'toast.cleared': '已清空会话标记',
};

const marksEn = {
  'shortcut.toggle': 'Session marks: mark / unmark the current session',
  'shortcut.next': 'Session marks: jump to the next marked session',
  'shortcut.prev': 'Session marks: jump to the previous marked session',
  'shortcut.attention': 'Attention: jump to the next (completed first)',

  'attn.title': 'Sessions needing attention',
  'attn.completed': 'Completed ({count})',
  'attn.marked': 'Marked ({count})',
  'attn.empty': 'Nothing needs attention',
  'attn.open': 'Open session',

  'menu.mark': 'Mark session',
  'menu.unmark': 'Unmark session',
  'row.mark': 'Mark session',
  'row.unmark': 'Unmark session',
  'row.marked': 'Marked session',

  'config.hint': 'Mark sessions from the sidebar row menu or hover flag; completed background sessions appear in the lower-left attention dock. Alt+~ (Alt+Shift+`) jumps to unread completions first, then marks; the three mark shortcuts are unbound by default and can be assigned under Settings → General → Shortcuts by searching “Session marks”.',
  'config.empty': 'No marked sessions yet.',
  'config.markCurrent': 'Mark current session',
  'config.unmarkCurrent': 'Unmark current session',
  'config.clear': 'Clear marks',
  'config.clearConfirm': 'Click again to clear all',
  'config.remove': 'Unmark',
  'config.open': 'Open session',
  'config.count': '{count} marked sessions',

  'toast.none': 'No marked sessions yet',
  'toast.noAttention': 'Nothing needs attention right now',
  'toast.noCurrent': 'No session is open',
  'toast.marked': 'Session marked',
  'toast.unmarked': 'Session unmarked',
  'toast.cleared': 'Session marks cleared',
};

export { marksEn, marksZh };
