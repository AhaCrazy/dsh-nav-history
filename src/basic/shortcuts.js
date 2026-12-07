import { COMMAND_IDS, LABEL_PREFIX } from '../constants.js';
import { navigateWorkspaceSession } from '../session-navigation.js';
import { installLocalShortcutKeys, registerPluginShortcut, shortcutContextAllowsNavigation } from '../shortcuts.js';

/** These commands belong to the whole bundle and stay registered across tool toggles. */
function registerBasicShortcuts(ctx, composer, t, preferences) {
  const shortcuts = ctx.shortcuts;
  if (!shortcuts || typeof shortcuts.register !== 'function') return () => {};

  const previous = { code: 'ArrowUp', modifiers: ['control'] };
  const next = { code: 'ArrowDown', modifiers: ['control'] };
  const focus = { code: 'KeyI', modifiers: ['alt'] };
  // Web reserves all three defaults. Linux Desktop also reserves the arrows.
  // An omitted profile stays unbound in DSH and uses the local preference there.
  const commands = [
    {
      key: 'prevSession',
      aliases: ['previous session', 'prev session', '上一条会话', '上一个会话', '工作区上一个会话'],
      defaults: { 'desktop:windows': previous, 'desktop:macos': previous },
      run: () => navigateWorkspaceSession(ctx, -1),
    },
    {
      key: 'nextSession',
      aliases: ['next session', '下一条会话', '下一个会话', '工作区下一个会话'],
      defaults: { 'desktop:windows': next, 'desktop:macos': next },
      run: () => navigateWorkspaceSession(ctx, 1),
    },
    {
      key: 'focusInput',
      aliases: ['focus input', 'focus composer', 'focus draft', '聚焦输入框', '会话输入框'],
      defaults: { 'desktop:windows': focus, 'desktop:macos': focus, 'desktop:linux': focus },
      run: () => composer.focus(),
    },
  ];
  const actions = {};
  const disposers = [];
  for (const command of commands) {
    const id = COMMAND_IDS[command.key];
    try {
      disposers.push(registerPluginShortcut(shortcuts, {
        id,
        label: () => `${LABEL_PREFIX}${t(command.key)}`,
        aliases: command.aliases,
        defaults: command.defaults,
        regions: ['page', 'editable'],
        modals: [],
        resolve: (context) => shortcutContextAllowsNavigation(preferences, context)
          ? { status: 'handled', run: command.run }
          : { status: 'pass' },
      }));
      actions[id] = command.run;
    } catch (error) {
      console.warn(`[nav-history] basic shortcut ${id} registration failed:`, error);
    }
  }
  disposers.push(installLocalShortcutKeys(preferences, actions));
  return () => {
    for (const dispose of disposers.splice(0).reverse()) dispose();
  };
}

export { registerBasicShortcuts };
