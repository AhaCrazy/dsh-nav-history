/** Shortcut commands for session marks. Every command starts unbound. */
import { LABEL_PREFIX } from '../constants.js';
import { SM_ATTENTION_ID, SM_NEXT_ID, SM_PREV_ID, SM_REGIONS, SM_TOGGLE_ID } from './constants.js';

/** Desktop Ctrl+Alt+M (mark/unmark); the Web runtime needs a primary-modifier chord. */
function toggleBinding() {
  const desktop = { code: 'KeyM', modifiers: ['control', 'alt'] };
  const web = { code: 'KeyM', modifiers: ['primary', 'alt'] };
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

function registerSessionMarkShortcuts(shortcuts, controller, t) {
  if (!shortcuts || typeof shortcuts.register !== 'function') return () => {};
  const disposers = [];

  const add = (id, labelKey, aliases, run, defaults = {}) => {
    try {
      disposers.push(shortcuts.register({
        id,
        label: () => `${LABEL_PREFIX}${t(labelKey)}`,
        aliases,
        defaults,
        regions: SM_REGIONS,
        modals: [],
        resolve: () => ({ status: 'handled', run }),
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

  add(SM_NEXT_ID, 'shortcut.next', [
    'next marked session', 'next session mark', '下一个标记会话', '会话标记下一个', '标记会话下一个',
  ], () => { controller.openMarkPicker(1); });

  add(SM_PREV_ID, 'shortcut.prev', [
    'previous marked session', 'prev marked session', '上一个标记会话', '会话标记上一个', '标记会话上一个',
  ], () => { controller.openMarkPicker(-1); });

  add(SM_ATTENTION_ID, 'shortcut.attention', [
    'attention', 'next attention', 'next completed session', '关注', '下一个关注', '已完成会话', '待处理会话', '~',
  ], () => { controller.beginAttentionGesture(); }, attentionBinding());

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
