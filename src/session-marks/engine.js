/**
 * Pure mark-list logic. Mark order is not stored as a user-visible order:
 * sessions are visited in the sidebar's session-list order so jumps follow the
 * list the user actually sees. Mark ids absent from the current list are kept
 * at the end, preserving their mark order, so a temporarily missing session is
 * not silently forgotten.
 */
import { SM_MAX_MARKS, SM_PAGE_KEYS, SM_PAGE_SIZE, SM_VERSION } from './constants.js';

function markEmptyState() {
  return {
    version: SM_VERSION,
    ids: [],
    showRowButton: true,
    includeMarked: true,
    includeRunning: false,
    includeCompleted: true,
    sidebarLocate: true,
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
    showRowButton: raw.showRowButton !== false,
    includeMarked: raw.includeMarked !== false,
    includeRunning: raw.includeRunning === true,
    includeCompleted: raw.includeCompleted !== false,
    sidebarLocate: raw.sidebarLocate !== false,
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
 * Zero-based row offset within the selected page for a one-key shortcut:
 * 1–9 map to rows 1–9 (0–8) and 0 maps to row 10 (9).
 */
function pickerNumberIndex(key) {
  if (typeof key !== 'string' || !/^[0-9]$/u.test(key)) return null;
  return key === '0' ? 9 : Number(key) - 1;
}

/** Display badge label for a 0-based row offset inside one page (1–9, then 0). */
function pickerKeyForOffset(offset) {
  if (!Number.isInteger(offset) || offset < 0 || offset >= SM_PAGE_SIZE) return '';
  return offset === 9 ? '0' : String(offset + 1);
}

/** Page shortcut letter (Q, W, E, R...) for a 0-based page index, or '' beyond the key row. */
function pickerPageKey(page) {
  if (!Number.isInteger(page) || page < 0 || page >= SM_PAGE_KEYS.length) return '';
  return SM_PAGE_KEYS[page];
}

/** Zero-based page index for a page shortcut key (q..p), or null for other keys. */
function pickerPageIndexForKey(key) {
  if (typeof key !== 'string' || key.length !== 1) return null;
  const index = SM_PAGE_KEYS.indexOf(key.toUpperCase());
  return index >= 0 ? index : null;
}

/** Concise page-key range text for the footer hint, e.g. "Q/W" or "Q–R". */
function pickerPageKeyRange(totalPages) {
  const count = Math.max(0, Math.floor(Number(totalPages) || 0));
  if (count <= 1) return '';
  if (count === 2) return `${SM_PAGE_KEYS[0]}/${SM_PAGE_KEYS[1]}`;
  const last = SM_PAGE_KEYS[Math.min(count, SM_PAGE_KEYS.length) - 1];
  return `${SM_PAGE_KEYS[0]}–${last}`;
}

/** Total page count for `total` items at `pageSize` rows per page. */
function pickerPageCount(total, pageSize = SM_PAGE_SIZE) {
  const count = Math.max(0, Math.floor(Number(total) || 0));
  const size = Math.max(1, Math.floor(Number(pageSize) || SM_PAGE_SIZE));
  return count === 0 ? 0 : Math.ceil(count / size);
}

/** Zero-based page holding `index`. */
function pickerPageOf(index, pageSize = SM_PAGE_SIZE) {
  const size = Math.max(1, Math.floor(Number(pageSize) || SM_PAGE_SIZE));
  return Math.floor(Math.max(0, Math.floor(Number(index) || 0)) / size);
}

/** Inclusive start and exclusive end indices for `page`. */
function pickerPageBounds(total, page, pageSize = SM_PAGE_SIZE) {
  const count = Math.max(0, Math.floor(Number(total) || 0));
  const size = Math.max(1, Math.floor(Number(pageSize) || SM_PAGE_SIZE));
  const start = Math.max(0, Math.floor(Number(page) || 0)) * size;
  const clampedStart = Math.min(start, count);
  return { start: clampedStart, end: Math.min(clampedStart + size, count) };
}

/** Move selection horizontally to the next/previous page, keeping the row offset when possible. */
function movePickerPageIndex(total, currentIndex, delta, pageSize = SM_PAGE_SIZE) {
  const count = Math.max(0, Math.floor(Number(total) || 0));
  if (count === 0) return 0;
  const size = Math.max(1, Math.floor(Number(pageSize) || SM_PAGE_SIZE));
  const pages = pickerPageCount(count, size);
  const safeIndex = Math.max(0, Math.min(Math.floor(Number(currentIndex) || 0), count - 1));
  if (pages <= 1) return safeIndex;
  const currentPage = pickerPageOf(safeIndex, size);
  const rowInPage = safeIndex % size;
  const nextPage = (currentPage + (Number(delta) >= 0 ? 1 : -1) + pages) % pages;
  const { start, end } = pickerPageBounds(count, nextPage, size);
  return start + Math.min(rowInPage, Math.max(0, end - start - 1));
}

/** Jump selection directly to `targetPage`, keeping the row offset when possible. */
function selectPickerPageIndex(total, currentIndex, targetPage, pageSize = SM_PAGE_SIZE) {
  const count = Math.max(0, Math.floor(Number(total) || 0));
  if (count === 0) return 0;
  const size = Math.max(1, Math.floor(Number(pageSize) || SM_PAGE_SIZE));
  const pages = pickerPageCount(count, size);
  const safeIndex = Math.max(0, Math.min(Math.floor(Number(currentIndex) || 0), count - 1));
  const clampedPage = Math.max(0, Math.min(Math.floor(Number(targetPage) || 0), pages - 1));
  const rowInPage = safeIndex % size;
  const { start, end } = pickerPageBounds(count, clampedPage, size);
  return start + Math.min(rowInPage, Math.max(0, end - start - 1));
}

/**
 * Sticky visible-page window start: keeps the current window still while the
 * active page stays inside it, and slides only when the active page leaves.
 */
function clampPageWindowStart(currentStart, activePage, totalPages, maxColumns) {
  const pages = Math.max(0, Math.floor(Number(totalPages) || 0));
  const cols = Math.max(1, Math.floor(Number(maxColumns) || 1));
  if (pages <= cols) return 0;
  const maxStart = pages - cols;
  const active = Math.max(0, Math.min(Math.floor(Number(activePage) || 0), pages - 1));
  let start = Math.max(0, Math.min(Math.floor(Number(currentStart) || 0), maxStart));
  if (active < start) start = active;
  else if (active >= start + cols) start = active - cols + 1;
  return Math.max(0, Math.min(start, maxStart));
}

export {
  addMark,
  clampPageWindowStart,
  clearMarks,
  hasMark,
  markEmptyState,
  movePickerPageIndex,
  nextMarkedId,
  normalizeMarkState,
  orderMarkedSessions,
  pickerKeyForOffset,
  pickerNumberIndex,
  pickerPageBounds,
  pickerPageCount,
  pickerPageIndexForKey,
  pickerPageKey,
  pickerPageKeyRange,
  pickerPageOf,
  removeMark,
  selectPickerPageIndex,
  toggleMark,
};
