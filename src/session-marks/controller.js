/**
 * Runtime controller for independent session marks. It owns the local mark
 * list, resolves titles and the visible session order from the host services,
 * and performs the actual session switch through `uiWorkspace.openSession`.
 */
import { SM_ATTENTION_HOLD_MS, SM_SHORTCUT_IDS, SM_TOAST_MS } from './constants.js';
import { loadMarkState, saveMarkState } from './storage.js';
import {
  addMark,
  clearMarks,
  hasMark,
  nextMarkedId,
  orderMarkedSessions,
  removeMark,
} from './engine.js';

/** Build the marks controller once per plugin instance. */
function createSessionMarks(options) {
  const ctx = options.ctx;
  const t = options.t;
  let state = loadMarkState();
  const listeners = new Set();
  let toast = null;
  let toastTimer = null;
  let toastSeq = 0;
  let stopStatus = null;
  let attentionOpen = false;
  let attentionTimer = null;
  let attentionKeyUp = null;
  let attentionKeyWindow = null;
  let markPicker = null;

  const uiSession = (() => {
    try {
      return ctx && typeof ctx.get === 'function' ? ctx.get('uiSession') : undefined;
    } catch (error) {
      return undefined;
    }
  })();
  if (uiSession && uiSession.sessionStatus && typeof uiSession.sessionStatus.subscribe === 'function') {
    try {
      stopStatus = uiSession.sessionStatus.subscribe(() => publish());
    } catch (error) {
      stopStatus = null;
    }
  }

  function service(name) {
    try {
      return ctx && typeof ctx.get === 'function' ? ctx.get(name) : undefined;
    } catch (error) {
      return undefined;
    }
  }

  function sessionList() {
    const sessions = service('sessions');
    if (!sessions || !sessions.list || typeof sessions.list.getSnapshot !== 'function') return null;
    try {
      return sessions.list.getSnapshot() || null;
    } catch (error) {
      return null;
    }
  }

  function currentSessionId() {
    const workspace = service('uiWorkspace');
    if (!workspace || !workspace.selection || typeof workspace.selection.getSnapshot !== 'function') return null;
    try {
      const selection = workspace.selection.getSnapshot();
      return selection && typeof selection.sessionId === 'string' ? selection.sessionId : null;
    } catch (error) {
      return null;
    }
  }

  function titleOf(sessionId) {
    const summary = summaryOf(sessionId);
    if (!summary) return '';
    if (typeof summary.displayTitle === 'string' && summary.displayTitle !== '') return summary.displayTitle;
    if (typeof summary.title === 'string' && summary.title !== '') return summary.title;
    return '';
  }

  function summaryOf(sessionId) {
    const list = sessionList();
    return list && list.byId ? list.byId[sessionId] : null;
  }

  function cwdOf(sessionId) {
    const summary = summaryOf(sessionId);
    return summary && typeof summary.cwd === 'string' ? summary.cwd : '';
  }

  /** Marked sessions in sidebar order, with titles and ids for the UI. */
  function entries() {
    const list = sessionList();
    const sessionIds = list && Array.isArray(list.ids) ? list.ids : [];
    return orderMarkedSessions(state.ids, sessionIds).map((sessionId) => ({
      sessionId,
      title: titleOf(sessionId),
      cwd: cwdOf(sessionId),
    }));
  }

  function statusMap() {
    if (!uiSession || !uiSession.sessionStatus || typeof uiSession.sessionStatus.getSnapshot !== 'function') {
      return new Map();
    }
    try {
      return uiSession.sessionStatus.getSnapshot() || new Map();
    } catch (error) {
      return new Map();
    }
  }

  /**
   * Sessions DSH reports as "finished while you were elsewhere and not opened
   * yet" (the official green done dot), in sidebar order.
   */
  function completedEntries() {
    const statuses = statusMap();
    if (statuses.size === 0) return [];
    const list = sessionList();
    const sessionIds = list && Array.isArray(list.ids) ? list.ids : [];
    return sessionIds
      .filter((sessionId) => {
        const status = statuses.get(sessionId);
        if (!status || status.completionUnread !== true) return false;
        if (state.includeSubagents === true) return true;
        const summary = summaryOf(sessionId);
        return !(summary && summary.origin === 'subagent');
      })
      .map((sessionId) => ({
        sessionId,
        title: titleOf(sessionId),
        cwd: cwdOf(sessionId),
        reason: 'completed',
      }));
  }

  /** Completed first, then marked sessions; a marked session that is also completed appears once. */
  function attentionEntries() {
    const completed = completedEntries();
    const completedIds = new Set(completed.map((entry) => entry.sessionId));
    const marked = entries()
      .filter((entry) => !completedIds.has(entry.sessionId))
      .map((entry) => ({ ...entry, reason: 'marked' }));
    return [...completed, ...marked];
  }

  /** Jump to the next attention target: unread completions first, then marks. */
  function cycleAttention() {
    const order = attentionEntries().map((entry) => entry.sessionId);
    if (order.length === 0) {
      notify(t('toast.noAttention'));
      return false;
    }
    const target = nextMarkedId(order, currentSessionId(), 1);
    return target === null ? false : open(target);
  }

  function setAttentionOpen(next) {
    const value = next === true;
    if (attentionOpen === value) return false;
    attentionOpen = value;
    if (value) markPicker = null;
    publish();
    return true;
  }

  function getAttentionOpen() {
    return attentionOpen;
  }

  function openAttention() {
    if (attentionEntries().length === 0) {
      notify(t('toast.noAttention'));
      return false;
    }
    setAttentionOpen(true);
    return true;
  }

  function clearAttentionGesture() {
    if (attentionTimer !== null) {
      clearTimeout(attentionTimer);
      attentionTimer = null;
    }
    if (attentionKeyUp !== null && attentionKeyWindow !== null) {
      try {
        attentionKeyWindow.removeEventListener('keyup', attentionKeyUp, true);
      } catch (error) {
        /* ignore */
      }
    }
    attentionKeyUp = null;
    attentionKeyWindow = null;
  }

  /**
   * DSH dispatches shortcuts on keydown. Defer the jump to keyup and treat a
   * held chord as "open the attention list" after one second.
   */
  function beginAttentionGesture() {
    if (attentionTimer !== null) return;
    const win = typeof window !== 'undefined' ? window : null;
    if (!win || typeof win.addEventListener !== 'function') {
      cycleAttention();
      return;
    }
    attentionKeyWindow = win;
    attentionKeyUp = () => {
      const shortPress = attentionTimer !== null;
      clearAttentionGesture();
      if (shortPress) cycleAttention();
    };
    try {
      win.addEventListener('keyup', attentionKeyUp, true);
    } catch (error) {
      cycleAttention();
      return;
    }
    attentionTimer = setTimeout(() => {
      attentionTimer = null;
      openAttention();
    }, SM_ATTENTION_HOLD_MS);
  }

  function markPickerItems() {
    const completed = new Set(completedEntries().map((entry) => entry.sessionId));
    return entries().map((entry) => ({
      ...entry,
      completed: completed.has(entry.sessionId),
    }));
  }

  function getMarkPicker() {
    if (markPicker === null) return null;
    const items = markPickerItems();
    if (items.length === 0) {
      markPicker = null;
      return null;
    }
    const index = Math.max(0, Math.min(markPicker.index, items.length - 1));
    return { index, direction: markPicker.direction, items };
  }

  /** Open the manual chooser for marked sessions without opening any session. */
  function openMarkPicker(direction) {
    const items = markPickerItems();
    if (items.length === 0) {
      notify(t('toast.none'));
      return false;
    }
    const order = items.map((item) => item.sessionId);
    const target = nextMarkedId(order, currentSessionId(), direction);
    const index = Math.max(0, items.findIndex((item) => item.sessionId === target));
    markPicker = { index, direction };
    setAttentionOpen(false);
    publish();
    return true;
  }

  function moveMarkPicker(delta) {
    const picker = getMarkPicker();
    if (picker === null) return false;
    const length = picker.items.length;
    markPicker = {
      ...markPicker,
      index: (picker.index + (delta >= 0 ? 1 : -1) + length) % length,
    };
    publish();
    return true;
  }

  function confirmMarkPicker(index) {
    const picker = getMarkPicker();
    if (picker === null) return false;
    const chosen = Number.isInteger(index)
      ? picker.items[Math.max(0, Math.min(index, picker.items.length - 1))]
      : picker.items[picker.index];
    markPicker = null;
    publish();
    return chosen ? open(chosen.sessionId) : false;
  }

  function closeMarkPicker() {
    if (markPicker === null) return false;
    markPicker = null;
    publish();
    return true;
  }

  function getSnapshot() {
    return {
      version: 1,
      ids: state.ids.slice(),
      includeSubagents: state.includeSubagents === true,
      showRowButton: state.showRowButton !== false,
      entries: entries(),
    };
  }

  function isMarked(sessionId) {
    return sessionId !== null && sessionId !== undefined && hasMark(state, sessionId);
  }

  function publish() {
    for (const listener of Array.from(listeners)) {
      try {
        listener();
      } catch (error) {
        // one broken consumer must not stop the rest
      }
    }
  }

  function persist() {
    saveMarkState(state);
  }

  function toggle(sessionId) {
    if (typeof sessionId !== 'string' || sessionId === '') return false;
    const marked = !isMarked(sessionId);
    state = marked ? addMark(state, sessionId) : removeMark(state, sessionId);
    persist();
    publish();
    return marked;
  }

  function clear() {
    const next = clearMarks(state);
    if (next === state) return false;
    state = next;
    persist();
    publish();
    return true;
  }

  function setIncludeSubagents(value) {
    const enabled = value === true;
    if (state.includeSubagents === enabled) return false;
    state = { ...state, includeSubagents: enabled };
    persist();
    publish();
    return true;
  }

  function setShowRowButton(value) {
    const enabled = value !== false;
    if (state.showRowButton === enabled) return false;
    state = { ...state, showRowButton: enabled };
    persist();
    publish();
    return true;
  }

  function open(sessionId) {
    if (typeof sessionId !== 'string' || sessionId === '') return false;
    const workspace = service('uiWorkspace');
    if (!workspace || typeof workspace.openSession !== 'function') return false;
    try {
      workspace.openSession(sessionId);
      return true;
    } catch (error) {
      return false;
    }
  }

  /** Jump to the next/previous marked session, wrapping at either end. */
  function cycle(delta) {
    const order = entries().map((entry) => entry.sessionId);
    if (order.length === 0) {
      notify(t('toast.none'));
      return false;
    }
    const target = nextMarkedId(order, currentSessionId(), delta);
    if (target === null) {
      notify(t('toast.none'));
      return false;
    }
    return open(target);
  }

  function notify(text) {
    if (typeof text !== 'string' || text === '') return;
    toast = { text, seq: (toastSeq += 1) };
    if (toastTimer !== null) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastTimer = null;
      toast = null;
      publish();
    }, SM_TOAST_MS);
    publish();
  }

  function getToast() {
    return toast;
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  /** Re-read live titles/order after the session list changes. */
  function refresh() {
    publish();
  }

  function shortcutsService() {
    const shortcuts = service('shortcuts');
    return shortcuts && typeof shortcuts.edit === 'function' ? shortcuts : null;
  }

  function shortcutCatalogRows() {
    const shortcuts = shortcutsService();
    if (!shortcuts || !shortcuts.catalog || typeof shortcuts.catalog.getSnapshot !== 'function') return [];
    try {
      const rows = shortcuts.catalog.getSnapshot();
      return Array.isArray(rows) ? rows : [];
    } catch (error) {
      return [];
    }
  }

  /** Current effective binding of one marks command, with a stable placeholder. */
  function shortcutEntry(id) {
    const row = shortcutCatalogRows().find((item) => item && item.id === id);
    return {
      id,
      binding: row ? (row.binding === undefined ? null : row.binding) : null,
      keys: row && Array.isArray(row.keys) ? row.keys : [],
      modified: Boolean(row && row.modified),
    };
  }

  function shortcutEntries() {
    return SM_SHORTCUT_IDS.map((id) => shortcutEntry(id));
  }

  function subscribeShortcuts(listener) {
    const shortcuts = shortcutsService();
    if (!shortcuts || !shortcuts.catalog || typeof shortcuts.catalog.subscribe !== 'function') return () => {};
    try {
      return shortcuts.catalog.subscribe(listener);
    } catch (error) {
      return () => {};
    }
  }

  function describeShortcut(binding) {
    const shortcuts = shortcutsService();
    if (!shortcuts || typeof shortcuts.describeBinding !== 'function') return null;
    try {
      return shortcuts.describeBinding(binding);
    } catch (error) {
      return null;
    }
  }

  async function editShortcut(edit) {
    const shortcuts = shortcutsService();
    if (!shortcuts || typeof shortcuts.edit !== 'function') return { status: 'unavailable' };
    let revision = null;
    try {
      revision = shortcuts.config.getSnapshot().revision;
    } catch (error) {
      revision = null;
    }
    if (!revision) return { status: 'not-ready' };
    try {
      return await shortcuts.edit(edit, revision);
    } catch (error) {
      return { status: 'write-failed', error: String(error) };
    }
  }

  function setShortcut(id, binding) {
    if (!SM_SHORTCUT_IDS.includes(id)) return Promise.resolve({ status: 'unavailable' });
    return editShortcut({ type: 'set', id, binding });
  }

  function clearShortcut(id) {
    return setShortcut(id, null);
  }

  /** Drop the override so a command returns to its registered default. */
  function resetShortcut(id) {
    if (!SM_SHORTCUT_IDS.includes(id)) return Promise.resolve({ status: 'unavailable' });
    return editShortcut({ type: 'reset', id });
  }

  function beginShortcutRecording() {
    const shortcuts = shortcutsService();
    if (!shortcuts || typeof shortcuts.recording !== 'function') return;
    try {
      const task = shortcuts.recording(true);
      if (task && typeof task.catch === 'function') task.catch(() => {});
    } catch (error) {
      /* web builds and older hosts keep recording local-only */
    }
  }

  function endShortcutRecording() {
    const shortcuts = shortcutsService();
    if (!shortcuts || typeof shortcuts.recording !== 'function') return;
    try {
      const task = shortcuts.recording(false);
      if (task && typeof task.catch === 'function') task.catch(() => {});
    } catch (error) {
      /* ignore */
    }
  }

  function dispose() {
    clearAttentionGesture();
    markPicker = null;
    setAttentionOpen(false);
    if (stopStatus !== null) {
      try {
        stopStatus();
      } catch (error) {
        // ignore
      }
      stopStatus = null;
    }
    if (toastTimer !== null) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    toast = null;
    listeners.clear();
  }

  return {
    getSnapshot,
    entries,
    completedEntries,
    attentionEntries,
    currentSessionId,
    isMarked,
    toggle,
    clear,
    setIncludeSubagents,
    includeSubagents: () => state.includeSubagents === true,
    setShowRowButton,
    showRowButton: () => state.showRowButton !== false,
    open,
    cycle,
    cycleAttention,
    beginAttentionGesture,
    openAttention,
    getAttentionOpen,
    setAttentionOpen,
    openMarkPicker,
    getMarkPicker,
    moveMarkPicker,
    confirmMarkPicker,
    closeMarkPicker,
    notify,
    getToast,
    shortcutEntries,
    subscribeShortcuts,
    describeShortcut,
    setShortcut,
    clearShortcut,
    resetShortcut,
    beginShortcutRecording,
    endShortcutRecording,
    subscribe,
    refresh,
    dispose,
  };
}

export { createSessionMarks };
