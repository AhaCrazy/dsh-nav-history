import { COMMAND_IDS, LABEL_PREFIX, LEGACY_COMMAND_IDS } from '../constants.js';
import { navigateUserMessage } from '../conversation.js';
import { navigateWorkspaceSession } from '../session-navigation.js';
import { migrateLegacyCommandIds } from '../shortcut-migration.js';
import {
  installLocalShortcutKeys,
  installPageMessageNavigation,
  installRepeatNavigation,
  registerPluginShortcut,
  shortcutContextAllowsNavigation,
} from '../shortcuts.js';

/**
 * These commands belong to the whole bundle and stay registered across tool
 * toggles. Message navigation moved here from the navigation-history tool: the
 * basic toolset is always on, so the two commands keep working while the
 * history strip is switched off.
 *
 * The `prev-message` / `next-message` ids keep their `history.` segment on
 * purpose: the id keys DSH's stored bindings, and existing overrides must keep
 * applying after the move (the same approach the session commands use).
 */
function registerBasicShortcuts(ctx, composer, t, preferences) {
  const shortcuts = ctx.shortcuts;

  const previous = { code: 'ArrowUp', modifiers: ['control'] };
  const next = { code: 'ArrowDown', modifiers: ['control'] };
  const focus = { code: 'KeyI', modifiers: ['alt'] };
  // Web reserves all three defaults. Linux Desktop also reserves the arrows.
  // An omitted profile stays unbound in DSH and uses the local preference there.
  // The message commands ship with no registry default at all: PageUp/PageDown
  // cannot be registered, so their Ctrl+Page chord lives in the local layer.
  const commands = [
    {
      key: 'prevMessage',
      aliases: ['previous message', 'prev message', '上一条用户消息', '上一条消息', 'nav history previous message'],
      defaults: {},
      run: () => navigateUserMessage('up'),
    },
    {
      key: 'nextMessage',
      aliases: ['next message', '下一条用户消息', '下一条消息', 'nav history next message'],
      defaults: {},
      run: () => navigateUserMessage('down'),
    },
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
  // Message commands own the dedicated repeat-aware local layer below; adding
  // them here too would run each press twice.
  for (const command of commands) {
    if (command.key !== 'prevMessage' && command.key !== 'nextMessage') {
      actions[COMMAND_IDS[command.key]] = command.run;
    }
  }
  if (shortcuts && typeof shortcuts.register === 'function') {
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
      } catch (error) {
        console.warn(`[nav-history] basic shortcut ${id} registration failed:`, error);
      }
    }
  }
  disposers.push(installLocalShortcutKeys(preferences, actions));
  // Message navigation supplements the host catalog with PageUp/PageDown and
  // steps repeatedly while the chord is held.
  disposers.push(installPageMessageNavigation(preferences));
  disposers.push(installRepeatNavigation(ctx, preferences));
  /* One-time copy of overrides saved under the pre-tool-prefix message ids. */
  disposers.push(migrateLegacyCommandIds(shortcuts, [
    [LEGACY_COMMAND_IDS.prevMessage, COMMAND_IDS.prevMessage],
    [LEGACY_COMMAND_IDS.nextMessage, COMMAND_IDS.nextMessage],
  ]));
  return () => {
    for (const dispose of disposers.splice(0).reverse()) dispose();
  };
}

export { registerBasicShortcuts };
