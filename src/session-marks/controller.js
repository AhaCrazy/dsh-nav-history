/**
 * Runtime controller for independent session marks. It owns the local mark
 * list, resolves titles and the visible session order from the host services,
 * and performs the actual session switch through `uiWorkspace.openSession`.
 */
import { SM_PAGE_SIZE, SM_SHORTCUT_IDS, SM_TOAST_MS } from './constants.js';
import { describeShortcutEdit } from '../shortcuts.js';
import { workspaceSessionOrder } from '../session-navigation.js';
import { loadMarkState, saveMarkState } from './storage.js';
import {
  addMark,
  clearMarks,
  hasMark,
  movePickerPageIndex,
  nextMarkedId,
  orderMarkedSessions,
  pickerNumberIndex,
  pickerPageBounds,
  pickerPageCount,
  pickerPageIndexForKey,
  pickerPageOf,
  removeMark,
  selectPickerPageIndex,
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

  /** Workspace that owns a session, or null when it is ungrouped/unknown. */
  function workspaceIdOf(sessionId) {
    if (typeof sessionId !== 'string' || sessionId === '') return null;
    const workspaces = service('workspaces');
    if (!workspaces || !workspaces.list || typeof workspaces.list.getSnapshot !== 'function') return null;
    try {
      const snapshot = workspaces.list.getSnapshot();
      const items = snapshot && Array.isArray(snapshot.items) ? snapshot.items : [];
      for (const item of items) {
        if (!item || !Array.isArray(item.sessionIds) || !item.sessionIds.includes(sessionId)) continue;
        return typeof item.workspaceId === 'string' ? item.workspaceId : null;
      }
    } catch (error) {
      return null;
    }
    return null;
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

  /**
   * Whether the client session catalog finished its first Host pull. Until that
   * edge, `ids`/`byId` are empty, so an id without a summary means "not loaded
   * yet" rather than "deleted" and marks must not be treated as gone.
   */
  function catalogReady() {
    const list = sessionList();
    return Boolean(list) && list.phase === 'ready';
  }

  function cwdOf(sessionId) {
    const summary = summaryOf(sessionId);
    return summary && typeof summary.cwd === 'string' ? summary.cwd : '';
  }

  /** Marked sessions in sidebar order, with titles and ids for the UI. */
  function entries() {
    const list = sessionList();
    const sessionIds = list && Array.isArray(list.ids) ? list.ids : [];
    const ready = catalogReady();
    return orderMarkedSessions(state.ids, sessionIds)
      // A mark whose session the Host catalog no longer knows belongs to a
      // deleted session: keep the id stored, but do not surface it.
      .filter((sessionId) => !ready || summaryOf(sessionId) !== null)
      .map((sessionId) => ({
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
    const pendingKind = typeof kind === 'string' && VISIBLE_PENDING_KINDS.has(kind) ? kind : null;
    return {
      status,
      running: isRunningSession(sessionId, status),
      subagents: runningSubagentCount(sessionId, statuses, list),
      pendingKind,
      pending: pendingKind !== null,
      completionUnread: status?.completionUnread === true,
    };
  }

  /**
   * Sessions awaiting user action (question, approval, or plan review), in
   * sidebar order. Pending interactions outrank running activity so a blocked
   * session is never misreported as still running in the background.
   */
  function pendingEntries() {
    const statuses = statusMap();
    if (statuses.size === 0) return [];
    const list = sessionList();
    const sessionIds = list && Array.isArray(list.ids) ? list.ids : [];
    const result = [];
    for (const sessionId of sessionIds) {
      const activity = activityOf(sessionId, statuses, list);
      if (!activity.pending) continue;
      const summary = summaryOf(sessionId);
      if (summary && summary.origin === 'subagent') continue;
      result.push({
        sessionId,
        title: titleOf(sessionId),
        cwd: cwdOf(sessionId),
        reason: 'pending',
        pending: activity.pendingKind,
      });
    }
    return result;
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
   * any of its subagents — excluding sessions blocked on a pending interaction.
   */
  function runningEntries() {
    const statuses = statusMap();
    const list = sessionList();
    const sessionIds = list && Array.isArray(list.ids) ? list.ids : [];
    return sessionIds
      .filter((sessionId) => {
        const activity = activityOf(sessionId, statuses, list);
        if (activity.pending || (!activity.running && activity.subagents === 0)) return false;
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
   * Unified attention projection: resolves every active non-archived main
   * session once in workspace order, filters visible items by the three filter
   * pills (Marked / Running+Pending / Completed), and derives dock counts so
   * the dock and detail list always agree.
   */
  function collectAttentionData() {
    const statuses = statusMap();
    const list = sessionList();
    const sessionIds = list && Array.isArray(list.ids) ? list.ids : [];
    const catalogComplete = Boolean(list) && list.phase === 'ready';
    const markedIds = new Set(state.ids);
    const pendingById = new Map();
    const runningIds = new Set();
    const completedIds = new Set();
    for (const sessionId of sessionIds) {
      const summary = summaryOf(sessionId);
      if (summary && summary.origin === 'subagent') continue;
      const activity = activityOf(sessionId, statuses, list);
      if (activity.pending) {
        pendingById.set(sessionId, activity.pendingKind);
      } else if (activity.running || activity.subagents > 0) {
        runningIds.add(sessionId);
      } else if (activity.completionUnread) {
        completedIds.add(sessionId);
      }
    }

    const candidates = new Set([...markedIds, ...pendingById.keys(), ...runningIds, ...completedIds]);
    if (candidates.size === 0) {
      return {
        items: [],
        counts: { marked: 0, pending: 0, completed: 0, running: 0 },
        totalCount: 0,
        hiddenCount: 0,
      };
    }

    const archived = archivedSessionIds();
    const order = workspaceSessionOrder(ctx);
    const allOrdered = [];
    const seen = new Set();
    const add = (sessionId) => {
      if (!candidates.has(sessionId) || seen.has(sessionId) || archived.has(sessionId)) return;
      const summary = summaryOf(sessionId);
      if (summary && summary.origin === 'subagent') return;
      // The Host catalog no longer knows this session: it was deleted (the Host
      // forwards exactly that through `api-session/removed`, which drops the row
      // from the client catalog). Listing it would show a raw id whose click
      // cannot open anything, and the dock chips would keep counting it.
      if (!summary && catalogComplete) return;
      seen.add(sessionId);
      allOrdered.push({
        sessionId,
        title: titleOf(sessionId),
        cwd: cwdOf(sessionId),
        unresolved: !summary,
        marked: markedIds.has(sessionId),
        pending: pendingById.get(sessionId) || null,
        completed: completedIds.has(sessionId),
        running: runningIds.has(sessionId),
      });
    };
    for (const sessionId of order) add(sessionId);
    // Marks or status rows missing from the workspace projection stay reachable
    // at the end instead of silently disappearing; only sessions the catalog has
    // already confirmed are excluded above.
    for (const sessionId of candidates) add(sessionId);

    const showMarked = state.includeMarked !== false;
    const showRunning = state.includeRunning === true;
    const showCompleted = state.includeCompleted !== false;

    const items = [];
    const counts = { marked: 0, pending: 0, completed: 0, running: 0 };
    for (const entry of allOrdered) {
      const visible = (showMarked && entry.marked)
        || (showRunning && (entry.pending !== null || entry.running))
        || (showCompleted && entry.completed);
      if (visible) items.push(entry);
      if (showMarked && entry.marked) counts.marked += 1;
      if (showRunning && entry.pending !== null) counts.pending += 1;
      if (showCompleted && entry.completed) counts.completed += 1;
      if (showRunning && entry.running) counts.running += 1;
    }

    return {
      items,
      counts,
      totalCount: allOrdered.length,
      hiddenCount: Math.max(0, allOrdered.length - items.length),
    };
  }

  /**
   * Filtered attention entries in workspace browser order. Each session appears
   * once with its live mark / pending / completed / running flags.
   */
  function attentionEntries() {
    return collectAttentionData().items;
  }

  function attentionSummary() {
    return collectAttentionData();
  }

  function markPickerItems() {
    return attentionEntries();
  }

  function getMarkPicker() {
    if (markPicker === null) return null;
    const items = markPickerItems();
    const index = items.length === 0 ? 0 : Math.max(0, Math.min(markPicker.index, items.length - 1));
    const pageCount = pickerPageCount(items.length, SM_PAGE_SIZE);
    const page = items.length === 0 ? 0 : pickerPageOf(index, SM_PAGE_SIZE);
    return { index, page, pageCount, pageSize: SM_PAGE_SIZE, items };
  }

  function currentSessionIndex(items) {
    const currentId = currentSessionId();
    if (!currentId || !Array.isArray(items) || items.length === 0) return -1;
    return items.findIndex((entry) => entry.sessionId === currentId);
  }

  function syncPickerToCurrent(fallbackToFirst = true) {
    if (markPicker === null) return;
    const found = currentSessionIndex(markPickerItems());
    if (found >= 0) markPicker = { index: found };
    else if (fallbackToFirst) markPicker = { index: 0 };
  }

  /** Open the unified attention detail list, auto-locating the active session when listed. */
  function openMarkPicker() {
    const index = Math.max(0, currentSessionIndex(markPickerItems()));
    markPicker = { index };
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

  /** Move the selected column/page left or right, keeping row offset when possible. */
  function moveMarkPickerPage(delta) {
    const picker = getMarkPicker();
    if (picker === null || picker.pageCount <= 1) return false;
    markPicker = {
      index: movePickerPageIndex(picker.items.length, picker.index, delta, SM_PAGE_SIZE),
    };
    publish();
    return true;
  }

  /** Select a specific 0-based page directly (e.g. clicking a column header or pager tab). */
  function selectMarkPickerPage(page) {
    const picker = getMarkPicker();
    if (picker === null || picker.items.length === 0) return false;
    const nextIndex = selectPickerPageIndex(picker.items.length, picker.index, page, SM_PAGE_SIZE);
    if (nextIndex === picker.index) return true;
    markPicker = { index: nextIndex };
    publish();
    return true;
  }

  /** Jump directly to the page bound to Q/W/E/R… when multiple pages are shown. */
  function selectMarkPickerPageKey(key) {
    const picker = getMarkPicker();
    if (picker === null || picker.pageCount <= 1) return false;
    const page = pickerPageIndexForKey(key);
    if (page === null || page >= picker.pageCount) return false;
    return selectMarkPickerPage(page);
  }

  function confirmMarkPicker(index) {
    const picker = getMarkPicker();
    if (picker === null) return false;
    const chosen = Number.isInteger(index)
      ? picker.items[Math.max(0, Math.min(index, picker.items.length - 1))]
      : picker.items[picker.index];
    if (!chosen) {
      markPicker = null;
      publish();
      return false;
    }
    // Re-check at click time: a deletion that landed after this list was built
    // must not turn into a silent no-op on an id the Host no longer knows.
    if (catalogReady()
      && !summaryOf(chosen.sessionId)
      && !archivedSessionIds().has(chosen.sessionId)) {
      notify(t('toast.missing'));
      return false;
    }
    markPicker = null;
    publish();
    if (!open(chosen.sessionId)) {
      notify(t('toast.openFailed'));
      return false;
    }
    return true;
  }

  /** Open the row on the currently selected page whose 1–9 / 0 key was pressed. */
  function confirmMarkPickerNumber(key) {
    const offset = pickerNumberIndex(key);
    const picker = getMarkPicker();
    if (offset === null || picker === null || picker.items.length === 0) return false;
    const { start, end } = pickerPageBounds(picker.items.length, picker.page, SM_PAGE_SIZE);
    const target = start + offset;
    if (target >= end) return false;
    return confirmMarkPicker(target);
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
      includeMarked: state.includeMarked !== false,
      includeRunning: state.includeRunning === true,
      includeCompleted: state.includeCompleted !== false,
      sidebarLocate: state.sidebarLocate !== false,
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

  function setIncludeMarked(value) {
    const enabled = value !== false;
    if (state.includeMarked === enabled) return false;
    state = { ...state, includeMarked: enabled };
    syncPickerToCurrent(true);
    persist();
    publish();
    return true;
  }

  function setIncludeRunning(value) {
    const enabled = value === true;
    if (state.includeRunning === enabled) return false;
    state = { ...state, includeRunning: enabled };
    syncPickerToCurrent(true);
    persist();
    publish();
    return true;
  }

  function setIncludeCompleted(value) {
    const enabled = value !== false;
    if (state.includeCompleted === enabled) return false;
    state = { ...state, includeCompleted: enabled };
    syncPickerToCurrent(true);
    persist();
    publish();
    return true;
  }

  /** Enable only one filter pill and turn the others off atomically. */
  function soloFilter(filter) {
    if (filter !== 'marked' && filter !== 'completed' && filter !== 'running') return false;
    const includeMarked = filter === 'marked';
    const includeCompleted = filter === 'completed';
    const includeRunning = filter === 'running';
    if (state.includeMarked === includeMarked
      && state.includeCompleted === includeCompleted
      && state.includeRunning === includeRunning) return false;
    state = { ...state, includeMarked, includeCompleted, includeRunning };
    syncPickerToCurrent(true);
    persist();
    publish();
    return true;
  }

  function setSidebarLocate(value) {
    const enabled = value !== false;
    if (state.sidebarLocate === enabled) return false;
    state = { ...state, sidebarLocate: enabled };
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
    pendingEntries,
    completedEntries,
    attentionEntries,
    attentionSummary,
    currentSessionId,
    workspaceIdOf,
    isMarked,
    toggle,
    clear,
    setShowRowButton,
    showRowButton: () => state.showRowButton !== false,
    setIncludeMarked,
    includeMarked: () => state.includeMarked !== false,
    setIncludeRunning,
    includeRunning: () => state.includeRunning === true,
    setIncludeCompleted,
    includeCompleted: () => state.includeCompleted !== false,
    soloFilter,
    setSidebarLocate,
    sidebarLocate: () => state.sidebarLocate !== false,
    setAnchor,
    anchor: () => (state.anchor === 'top' ? 'top' : 'bottom'),
    open,
    cycle,
    openMarkPicker,
    toggleMarkPicker,
    getMarkPicker,
    moveMarkPicker,
    moveMarkPickerPage,
    selectMarkPickerPage,
    selectMarkPickerPageKey,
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
