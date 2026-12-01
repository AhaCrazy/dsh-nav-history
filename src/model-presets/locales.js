/**
 * Bilingual copy. Keys are read through `ctx.locale.bind('model-presets')`;
 * `{slot}`, `{label}`, `{effort}` and `{message}` are replaced by the caller so
 * the dictionary never depends on the locale service's interpolation rules.
 */
const mpZh = {
  'presets.title': '常用配置',
  'presets.empty': '还没有常用配置',
  'presets.save': '保存当前设置为常用配置',
  'presets.savedAs': '已保存为 {slot}',
  'presets.current': '当前',
  'presets.defaultEffort': '默认',
  'presets.remember': '切换模型时恢复各自档位',

  'config.title': '模型常用配置',
  'config.desc': '把常用的「模型 + 思考档位」保存成槽位，在输入框的模型菜单里点一下即可切换；槽位对应的快捷键可在「设置 → 快捷键」里修改。',
  'config.namePlaceholder': '名称（可选）',
  'config.none': '暂无配置。先选好模型和档位，再在输入框的模型菜单里点「保存当前设置为常用配置」。',
  'config.clear': '清空全部配置',
  'config.clearConfirm': '再点一次确认清空',
  'config.delete': '删除',
  'config.remember': '切换模型时恢复该模型上次的档位',
  'config.rememberHint': '开启后，从一个模型切回来会恢复你上次为该模型显式选择的档位；关闭则一律使用模型的默认档位（DSH 原生行为）。',
  'config.toast': '快捷键切换后显示提示',
  'config.shortcutsHint': '快捷键默认 Alt+Shift+1…9 对应槽位 ①…⑨，Alt+Shift+↑/↓ 调整思考档位。全部可在「设置 → 快捷键」里搜索 Model Presets 重新绑定。',

  'shortcut.preset': '切换到常用配置 {slot}',
  'shortcut.effortUp': '提高思考档位',
  'shortcut.effortDown': '降低思考档位',

  'toast.preset': '已切换 · {slot} {label} · {effort}',
  'toast.effort': '思考档位 · {effort}',
  'toast.noSession': '请先打开一个会话',
  'toast.subagent': '子会话不能切换模型',
  'toast.unavailable': '该配置的模型当前不可用',
  'toast.emptySlot': '槽位 {slot} 还没有配置',
  'toast.full': '9 个槽位已满，请先在插件设置里删除一个',
  'toast.noSelection': '当前会话还没有选择模型',
  'toast.alreadySaved': '当前设置已经是常用配置 {slot}',
  'toast.noEfforts': '该模型不支持调整思考档位',
  'toast.effortMax': '已是最高档',
  'toast.effortMin': '已是最低档',
  'toast.removed': '已删除 {slot}',
  'toast.cleared': '已清空全部配置',
  'toast.busy': '会话正忙（另一个窗口正在写），稍后再试',
  'toast.failed': '切换失败：{message}',
  'toast.noDir': '读不到模型目录，请重试',
};

const mpEn = {
  'presets.title': 'Model presets',
  'presets.empty': 'No presets yet',
  'presets.save': 'Save current settings as a preset',
  'presets.savedAs': 'Saved as {slot}',
  'presets.current': 'Current',
  'presets.defaultEffort': 'Default',
  'presets.remember': 'Restore each model\'s effort',

  'config.title': 'Model presets',
  'config.desc': 'Save frequent model + thinking-effort pairs as slots and switch them from the composer model menu. Every slot shortcut is rebindable in Settings → Shortcuts.',
  'config.namePlaceholder': 'Name (optional)',
  'config.none': 'No presets yet. Pick a model and effort, then choose "Save current settings as a preset" in the composer model menu.',
  'config.clear': 'Clear all presets',
  'config.clearConfirm': 'Click again to clear',
  'config.delete': 'Delete',
  'config.remember': 'Restore the last effort of each model when switching',
  'config.rememberHint': 'When on, switching back to a model restores the effort you explicitly chose for it last time. When off, every switch uses the model default (native DSH behaviour).',
  'config.toast': 'Show a toast after a shortcut switch',
  'config.shortcutsHint': 'Defaults: Alt+Shift+1…9 for slots ①…⑨, Alt+Shift+↑/↓ for the thinking effort. Search "Model Presets" in Settings → Shortcuts to rebind any of them.',

  'shortcut.preset': 'Switch to preset {slot}',
  'shortcut.effortUp': 'Raise thinking effort',
  'shortcut.effortDown': 'Lower thinking effort',

  'toast.preset': 'Switched · {slot} {label} · {effort}',
  'toast.effort': 'Thinking effort · {effort}',
  'toast.noSession': 'Open a session first',
  'toast.subagent': 'Subagent sessions cannot switch models',
  'toast.unavailable': 'That preset\'s model is unavailable',
  'toast.emptySlot': 'Slot {slot} is empty',
  'toast.full': 'All nine slots are full — delete one in the plugin settings',
  'toast.noSelection': 'This session has no model selected yet',
  'toast.alreadySaved': 'These settings are already preset {slot}',
  'toast.noEfforts': 'This model has no reasoning levels',
  'toast.effortMax': 'Already at the highest effort',
  'toast.effortMin': 'Already at the lowest effort',
  'toast.removed': 'Removed {slot}',
  'toast.cleared': 'All presets cleared',
  'toast.busy': 'The session is busy in another window — try again',
  'toast.failed': 'Switch failed: {message}',
  'toast.noDir': 'The model catalog is unavailable — try again',
};

export { mpZh, mpEn };
