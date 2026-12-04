/**
 * Pure mark-list logic. Mark order is not stored as a user-visible order:
 * sessions are visited in the sidebar's session-list order so jumps follow the
 * list the user actually sees. Mark ids absent from the current list are kept
 * at the end, preserving their mark order, so a temporarily missing session is
 * not silently forgotten.
 */
import { SM_MAX_MARKS, SM_VERSION } from './constants.js';

function markEmptyState() {
  return {
    version: SM_VERSION,
    ids: [],
    includeSubagents: false,
    showRowButton: true,
    includeRunning: false,
    includeCompleted: true,
    anchor: 'bottom',
  };
}

function normalizeMarkState(raw) {
  if (!raw || typeof raw !== 'object') return markEmptyState();
  const source = Array.isArray(raw.ids) ? raw.ids : [];
  const ids = [];
  const seen = new Set();
  for (const value of source) {
    if (typeof value !== 'string' || value.trim() === '') continue;
    const id = value.trim();
    if (seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
    if (ids.length >= SM_MAX_MARKS) break;
  }
  return {
    version: SM_VERSION,
    ids,
    includeSubagents: raw.includeSubagents === true,
    showRowButton: raw.showRowButton !== false,
    includeRunning: raw.includeRunning === true,
    includeCompleted: raw.includeCompleted !== false,
    anchor: raw.anchor === 'top' ? 'top' : 'bottom',
  };
}

function hasMark(state, sessionId) {
  return Boolean(state && Array.isArray(state.ids) && state.ids.includes(String(sessionId)));
}

function addMark(state, sessionId) {
  const id = String(sessionId);
  if (hasMark(state, id)) return state;
  if (state.ids.length >= SM_MAX_MARKS) return state;
  return { ...state, ids: [...state.ids, id] };
}

function removeMark(state, sessionId) {
  const id = String(sessionId);
  if (!hasMark(state, id)) return state;
  return { ...state, ids: state.ids.filter((entry) => entry !== id) };
}

function toggleMark(state, sessionId) {
  return hasMark(state, sessionId) ? removeMark(state, sessionId) : addMark(state, sessionId);
}

function clearMarks(state) {
  return state.ids.length === 0 ? state : { ...state, ids: [] };
}

/**
 * Mark ids in the host session-list order, then unlisted marks in mark order.
 * Empty or malformed lists simply fall back to the mark order.
 */
function orderMarkedSessions(markIds, sessionIds) {
  const marks = Array.isArray(markIds) ? markIds : [];
  if (marks.length === 0) return [];
  const listed = Array.isArray(sessionIds) ? sessionIds : [];
  const position = new Map();
  listed.forEach((id, index) => position.set(String(id), index));
  const inList = [];
  const missing = [];
  for (const id of marks) {
    if (position.has(id)) inList.push(id);
    else missing.push(id);
  }
  inList.sort((left, right) => position.get(left) - position.get(right));
  return [...inList, ...missing];
}

/**
 * The next id in a wrap-around cycle. When the current session is not marked,
 * forward starts at the first mark and backward at the last.
 */
function nextMarkedId(order, currentId, delta) {
  const ids = Array.isArray(order) ? order.filter((id) => typeof id === 'string' && id !== '') : [];
  if (ids.length === 0) return null;
  const forward = !(Number(delta) < 0);
  const index = ids.indexOf(String(currentId));
  if (index < 0) return forward ? ids[0] : ids[ids.length - 1];
  const offset = forward ? 1 : -1;
  return ids[(index + offset + ids.length) % ids.length];
}

/**
 * Zero-based detail-list row for a one-key shortcut: 1–9 map to rows 1–9.
 * Other keys, including 0, are not quick-open shortcuts.
 */
function pickerNumberIndex(key) {
  if (typeof key !== 'string' || !/^[1-9]$/u.test(key)) return null;
  return Number(key) - 1;
}

export {
  addMark,
  clearMarks,
  hasMark,
  markEmptyState,
  nextMarkedId,
  normalizeMarkState,
  orderMarkedSessions,
  pickerNumberIndex,
  removeMark,
  toggleMark,
};
