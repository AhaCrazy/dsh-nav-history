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
    currentSessionId,
    isMarked,
    toggle,
    clear,
    open,
    cycle,
    notify,
    getToast,
    subscribe,
    refresh,
    dispose,
  };
}

export { createSessionMarks };
