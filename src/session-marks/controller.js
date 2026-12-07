/**
 * Runtime controller for independent session marks. It owns the local mark
 * list, resolves titles and the visible session order from the host services,
 * and performs the actual session switch through `uiWorkspace.openSession`.
 */
import { SM_SHORTCUT_IDS, SM_TOAST_MS } from './constants.js';
import { describeShortcutEdit } from '../shortcuts.js';
import { workspaceSessionOrder } from '../session-navigation.js';
import { loadMarkState, saveMarkState } from './storage.js';
import {
  addMark,
  clearMarks,
  hasMark,
  nextMarkedId,
  orderMarkedSessions,
  pickerNumberIndex,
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

  /** Registry-global archived sessions; marks stay stored but are not shown. */
  function archivedSessionIds() {
    const workspaces = service('workspaces');
    if (!workspaces || !workspaces.list || typeof workspaces.list.getSnapshot !== 'function') {
      return new Set();
    }
    try {
      const snapshot = workspaces.list.getSnapshot();
      const ids = snapshot && Array.isArray(snapshot.archivedSessionIds) ? snapshot.archivedSessionIds : [];
      return new Set(ids);
    } catch (error) {
      return new Set();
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

  /** Pending interactions the native workspace row shows as its primary state. */
  const VISIBLE_PENDING_KINDS = new Set(['approval', 'plan-review', 'question']);

  function isRunningSession(sessionId, status) {
    if (status && typeof status.running === 'boolean') return status.running;
    return summaryOf(sessionId)?.running === true;
  }

  /**
   * Running direct child agents of one session, exactly as the native row
   * counts them: the loaded subagent catalog, each child's live status.
   */
  function runningSubagentCount(sessionId, statuses, list) {
    const catalog = list?.projectionsBySession?.[sessionId]?.values?.subagentCatalog;
    if (!Array.isArray(catalog)) return 0;
    let count = 0;
    for (const child of catalog) {
      if (!child || typeof child.id !== 'string') continue;
      const childStatus = statuses.get(child.id);
      if (isRunningSession(child.id, childStatus)) count += 1;
    }
    return count;
  }

  /**
   * One session's native row facts. The workspace row marks a session as done
   * only when nothing outranks that: a visible pending interaction, live
   * activity, or running subagents all win over the completion reminder.
   */
  function activityOf(sessionId, statuses, list) {
    const status = statuses.get(sessionId) || null;
    const kind = status?.pendingInteraction?.kind;
    return {
      status,
      running: isRunningSession(sessionId, status),
      subagents: runningSubagentCount(sessionId, statuses, list),
      pending: typeof kind === 'string' && VISIBLE_PENDING_KINDS.has(kind),
      completionUnread: status?.completionUnread === true,
    };
  }

  /**
   * Sessions whose native workspace row shows the green "done" reminder, in
   * sidebar order. Mirrors the row's precedence so goal / plan sessions that
   * are still active are never reported as completed.
   */
  function completedEntries() {
    const statuses = statusMap();
    if (statuses.size === 0) return [];
    const list = sessionList();
    const sessionIds = list && Array.isArray(list.ids) ? list.ids : [];
    return sessionIds
      .filter((sessionId) => {
        const activity = activityOf(sessionId, statuses, list);
        if (!activity.completionUnread || activity.running || activity.subagents > 0 || activity.pending) return false;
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

  /**
   * Sessions the native row shows as active right now — the session itself or
   * any of its subagents — in sidebar order. The official status wins over the
   * summary fallback.
   */
  function runningEntries() {
    const statuses = statusMap();
    const list = sessionList();
    const sessionIds = list && Array.isArray(list.ids) ? list.ids : [];
    return sessionIds
      .filter((sessionId) => {
        const activity = activityOf(sessionId, statuses, list);
        if (!activity.running && activity.subagents === 0) return false;
        const summary = summaryOf(sessionId);
        return !(summary && summary.origin === 'subagent');
      })
      .map((sessionId) => ({
        sessionId,
        title: titleOf(sessionId),
        cwd: cwdOf(sessionId),
        reason: 'running',
      }));
  }

  /**
   * Marked sessions plus optionally completed/running sessions, in the order
   * the workspace browser actually presents them. Each session appears once
   * with flags for every matching reason.
   */
  function attentionEntries() {
    const markedIds = new Set(state.ids);
    const completedIds = new Set(state.includeCompleted !== false
      ? completedEntries().map((entry) => entry.sessionId)
      : []);
    const runningIds = new Set(state.includeRunning === true
      ? runningEntries().map((entry) => entry.sessionId)
      : []);
    const candidates = new Set([...markedIds, ...completedIds, ...runningIds]);
    if (candidates.size === 0) return [];
    const archived = archivedSessionIds();
    const order = workspaceSessionOrder(ctx);
    const ordered = [];
    const seen = new Set();
    const add = (sessionId) => {
      if (!candidates.has(sessionId) || seen.has(sessionId) || archived.has(sessionId)) return;
      const summary = summaryOf(sessionId);
      if (summary && summary.origin === 'subagent') return;
      seen.add(sessionId);
      ordered.push({
        sessionId,
        title: titleOf(sessionId),
        cwd: cwdOf(sessionId),
        marked: markedIds.has(sessionId),
        completed: completedIds.has(sessionId),
        running: runningIds.has(sessionId),
      });
    };
    for (const sessionId of order) add(sessionId);
    // Marks or completion/running rows missing from the workspace projection
    // stay reachable at the end instead of silently disappearing.
    for (const sessionId of candidates) add(sessionId);
    return ordered;
  }

  function markPickerItems() {
    return attentionEntries();
  }

  function getMarkPicker() {
    if (markPicker === null) return null;
    const items = markPickerItems();
    const index = items.length === 0 ? 0 : Math.max(0, Math.min(markPicker.index, items.length - 1));
    return { index, items };
  }

  /** Open the unified attention detail list; no session opens until Enter. */
  function openMarkPicker() {
    markPicker = { index: 0 };
    publish();
    return true;
  }

  /** Toggle the list from the same shortcut that opens it. */
  function toggleMarkPicker() {
    if (markPicker !== null) return closeMarkPicker();
    return openMarkPicker();
  }

  /** Toggle the mark on the currently highlighted attention row, in place. */
  function toggleMarkPickerItem() {
    const picker = getMarkPicker();
    if (picker === null || picker.items.length === 0) return false;
    const index = Math.min(picker.index, picker.items.length - 1);
    const item = picker.items[index];
    if (!item) return false;
    toggle(item.sessionId);
    const nextItems = attentionEntries();
    const found = nextItems.findIndex((entry) => entry.sessionId === item.sessionId);
    markPicker = { index: found >= 0 ? found : Math.min(index, Math.max(0, nextItems.length - 1)) };
    publish();
    return true;
  }

  function moveMarkPicker(delta) {
    const picker = getMarkPicker();
    if (picker === null || picker.items.length === 0) return false;
    const length = picker.items.length;
    markPicker = {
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

  /** Open the row whose visible 1-based number was pressed, if it exists. */
  function confirmMarkPickerNumber(key) {
    const index = pickerNumberIndex(key);
    const picker = getMarkPicker();
    if (index === null || picker === null || index >= picker.items.length) return false;
    return confirmMarkPicker(index);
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
      showRowButton: state.showRowButton !== false,
      includeRunning: state.includeRunning === true,
      includeCompleted: state.includeCompleted !== false,
      anchor: state.anchor === 'top' ? 'top' : 'bottom',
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

  function setShowRowButton(value) {
    const enabled = value !== false;
    if (state.showRowButton === enabled) return false;
    state = { ...state, showRowButton: enabled };
    persist();
    publish();
    return true;
  }

  function setIncludeRunning(value) {
    const enabled = value === true;
    if (state.includeRunning === enabled) return false;
    state = { ...state, includeRunning: enabled };
    persist();
    publish();
    return true;
  }

  function setIncludeCompleted(value) {
    const enabled = value !== false;
    if (state.includeCompleted === enabled) return false;
    state = { ...state, includeCompleted: enabled };
    persist();
    publish();
    return true;
  }

  function setAnchor(value) {
    const anchor = value === 'top' ? 'top' : 'bottom';
    if (state.anchor === anchor) return false;
    state = { ...state, anchor };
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

  function describeShortcut(binding, commandId) {
    return describeShortcutEdit(shortcutsService(), binding, commandId);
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
    markPicker = null;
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
    setShowRowButton,
    showRowButton: () => state.showRowButton !== false,
    setIncludeRunning,
    includeRunning: () => state.includeRunning === true,
    setIncludeCompleted,
    includeCompleted: () => state.includeCompleted !== false,
    setAnchor,
    anchor: () => (state.anchor === 'top' ? 'top' : 'bottom'),
    open,
    cycle,
    openMarkPicker,
    toggleMarkPicker,
    getMarkPicker,
    moveMarkPicker,
    toggleMarkPickerItem,
    confirmMarkPicker,
    confirmMarkPickerNumber,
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
