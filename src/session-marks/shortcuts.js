/** Editable global shortcuts for marking the active session and opening its attention list. */
import { registerPluginShortcut } from '../shortcuts.js';
import { LABEL_PREFIX } from '../constants.js';
import { SM_ATTENTION_ID, SM_REGIONS, SM_TOGGLE_ID } from './constants.js';

/** Desktop Ctrl+Alt+S (mark/unmark); the Web runtime needs a primary-modifier chord. */
function toggleBinding() {
  const desktop = { code: 'KeyS', modifiers: ['control', 'alt'] };
  const web = { code: 'KeyS', modifiers: ['primary', 'alt'] };
  return {
    'desktop:windows': { ...desktop, modifiers: desktop.modifiers.slice() },
    'desktop:macos': { ...desktop, modifiers: desktop.modifiers.slice() },
    'web:windows': { ...web, modifiers: web.modifiers.slice() },
    'web:macos': { ...web, modifiers: web.modifiers.slice() },
  };
}

/** Alt+` (the ~ key, no Shift); Web needs a primary-modifier chord. */
function attentionBinding() {
  const desktop = { code: 'Backquote', modifiers: ['alt'] };
  const web = { code: 'Backquote', modifiers: ['primary', 'alt'] };
  return {
    'desktop:windows': { ...desktop, modifiers: desktop.modifiers.slice() },
    'desktop:macos': { ...desktop, modifiers: desktop.modifiers.slice() },
    'web:windows': { ...web, modifiers: web.modifiers.slice() },
    'web:macos': { ...web, modifiers: web.modifiers.slice() },
  };
}

function registerSessionMarkShortcuts(shortcuts, controller, t, preferences) {
  if (!shortcuts || typeof shortcuts.register !== 'function') return () => {};
  const disposers = [];

  const add = (id, labelKey, aliases, run, defaults = {}) => {
    try {
      disposers.push(registerPluginShortcut(shortcuts, {
        id,
        label: () => `${LABEL_PREFIX}${t(labelKey)}`,
        aliases,
        defaults,
        regions: SM_REGIONS,
        modals: id === SM_ATTENTION_ID ? [SM_ATTENTION_ID] : [],
        resolve: (context) => {
          if (preferences?.isRecording?.() || context?.region === 'terminal') return { status: 'pass' };
          if (context?.modal && !(id === SM_ATTENTION_ID && context.modal === SM_ATTENTION_ID)) return { status: 'pass' };
          return { status: 'handled', run };
        },
      }));
    } catch (error) {
      console.warn(`[nav-history] session-mark shortcut ${id} registration failed:`, error);
    }
  };

  add(SM_TOGGLE_ID, 'shortcut.toggle', [
    'mark session', 'unmark session', 'session mark', '会话标记', '标记会话', '取消标记',
  ], () => {
    const sessionId = controller.currentSessionId();
    if (sessionId === null) {
      controller.notify(t('toast.noCurrent'));
      return;
    }
    controller.toggle(sessionId);
  }, toggleBinding());

  add(SM_ATTENTION_ID, 'shortcut.attention', [
    'attention', 'next attention', 'next completed session', '关注', '下一个关注', '已完成会话', '待处理会话', '~',
  ], () => { controller.toggleMarkPicker(); }, attentionBinding());

  return () => {
    for (const dispose of disposers.splice(0)) {
      try {
        dispose();
      } catch (error) {
        // ignore
      }
    }
  };
}

export { registerSessionMarkShortcuts };
