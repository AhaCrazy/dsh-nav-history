/**
 * Runtime controller for independent session marks. It owns the local mark
 * list, resolves titles and the visible session order from the host services,
 * and performs the actual session switch through `uiWorkspace.openSession`.
 */
import { SM_TOAST_MS } from './constants.js';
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
    const list = sessionList();
    const summary = list && list.byId ? list.byId[sessionId] : null;
    if (!summary) return '';
    if (typeof summary.displayTitle === 'string' && summary.displayTitle !== '') return summary.displayTitle;
    if (typeof summary.title === 'string' && summary.title !== '') return summary.title;
    return '';
  }

  function cwdOf(sessionId) {
    const list = sessionList();
    const summary = list && list.byId ? list.byId[sessionId] : null;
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
        return status && status.completionUnread === true;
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

  function getSnapshot() {
    return { version: 1, ids: state.ids.slice(), entries: entries() };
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

  function dispose() {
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
    open,
    cycle,
    cycleAttention,
    notify,
    getToast,
    subscribe,
    refresh,
    dispose,
  };
}

export { createSessionMarks };
