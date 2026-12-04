/** Select the previous/next visible session in the current workspace. */
import { readLocation } from './utils.js';

function service(ctx, name) {
  try {
    return ctx && typeof ctx.get === 'function' ? ctx.get(name) : undefined;
  } catch (error) {
    return undefined;
  }
}

function sessionList(ctx) {
  const sessions = service(ctx, 'sessions');
  if (!sessions || !sessions.list || typeof sessions.list.getSnapshot !== 'function') return null;
  try {
    return sessions.list.getSnapshot() || null;
  } catch (error) {
    return null;
  }
}

function workspaceList(ctx) {
  const workspaces = service(ctx, 'workspaces');
  if (!workspaces || !workspaces.list || typeof workspaces.list.getSnapshot !== 'function') return null;
  try {
    return workspaces.list.getSnapshot() || null;
  } catch (error) {
    return null;
  }
}

/**
 * The browser's actual rendered row order, read from the session row keys DSH
 * puts in the sidebar. This is authoritative for the selected sort mode,
 * pinned placement, grouping and search mode; collapsed sections simply have
 * no rows and are filled from the service fallback.
 */
function domSessionOrder(doc = typeof document === 'undefined' ? null : document) {
  if (!doc || typeof doc.querySelectorAll !== 'function') return [];
  let nodes;
  try {
    nodes = Array.from(doc.querySelectorAll('[data-row-key^="session:"]'));
  } catch (error) {
    return [];
  }
  const ids = [];
  for (const node of nodes) {
    if (!node || typeof node.getAttribute !== 'function') continue;
    const key = node.getAttribute('data-row-key');
    if (typeof key === 'string' && key.startsWith('session:') && key.length > 'session:'.length) {
      ids.push(key.slice('session:'.length));
    }
  }
  return ids;
}

/**
 * All workspace sessions in the order the Workspace browser presents them.
 * Visible rendered rows lead; collapsed/not-yet-rendered members follow from
 * the service projection (Workspace groups, pinned rows, saved order, Host list).
 */
function workspaceSessionOrder(ctx, doc) {
  const list = sessionList(ctx);
  if (!list) return [];
  const workspaces = workspaceList(ctx);
  const items = workspaces && Array.isArray(workspaces.items) ? workspaces.items : [];
  const pinned = workspaces && Array.isArray(workspaces.pinnedSessionIds) ? workspaces.pinnedSessionIds : [];
  const ordered = [];
  const seen = new Set();
  const add = (id) => {
    if (typeof id !== 'string' || id === '' || seen.has(id)) return;
    seen.add(id);
    ordered.push(id);
  };
  for (const id of domSessionOrder(doc)) add(id);
  for (const item of items) {
    if (!item || !Array.isArray(item.sessionIds)) continue;
    const members = new Set(item.sessionIds);
    for (const id of pinned) if (members.has(id)) add(id);
    for (const id of item.sessionIds) add(id);
  }
  for (const id of Array.isArray(list.ids) ? list.ids : []) add(id);
  return ordered;
}

/**
 * Visible session ids in browser order for the workspace holding the current
 * session. Rendered sidebar order leads; collapsed/not-yet-rendered members
 * follow the same workspace projection. Archived, blank and subagent rows are
 * skipped because they are not ordinary navigation targets.
 */
function sessionOrder(ctx, currentId, doc) {
  const list = sessionList(ctx);
  if (!list) return [];
  const workspaces = workspaceList(ctx);
  const items = workspaces && Array.isArray(workspaces.items) ? workspaces.items : [];
  const currentWorkspace = currentId === null || currentId === undefined
    ? null
    : items.find((item) => item && Array.isArray(item.sessionIds) && item.sessionIds.includes(currentId));
  const workspace = currentWorkspace || items.find((item) => item && Array.isArray(item.sessionIds) && item.sessionIds.length > 0) || null;
  const members = workspace ? workspace.sessionIds : (Array.isArray(list.ids) ? list.ids : []);
  const memberSet = new Set(members);
  const pinned = workspaces && Array.isArray(workspaces.pinnedSessionIds) ? workspaces.pinnedSessionIds : [];
  const pinnedSet = new Set(pinned);
  const archived = new Set(workspaces && Array.isArray(workspaces.archivedSessionIds) ? workspaces.archivedSessionIds : []);
  const byId = list.byId || {};
  const fallback = workspace
    ? [...pinned.filter((id) => memberSet.has(id)), ...members.filter((id) => !pinnedSet.has(id))]
    : [...members];
  const ordered = [];
  const seen = new Set();
  const add = (id) => {
    if (!memberSet.has(id) || seen.has(id) || archived.has(id)) return;
    const summary = byId[id];
    if (!summary || summary.blank === true) return;
    if (summary.origin === 'subagent') return;
    seen.add(id);
    ordered.push(id);
  };
  for (const id of domSessionOrder(doc)) add(id);
  for (const id of fallback) add(id);
  return ordered;
}

/** Whether the workspace sidebar is currently mounted in the document. */
function sidebarMounted(doc = typeof document === 'undefined' ? null : document) {
  if (!doc || typeof doc.querySelector !== 'function') return false;
  try {
    return doc.querySelector('[data-sidebar-scrollport]') !== null;
  } catch (error) {
    return false;
  }
}

/**
 * The sessions the current workspace actually shows: rendered sidebar rows
 * intersected with the Workspace membership. When the sidebar is not mounted,
 * fall back to the visible Workspace members so navigation still works outside
 * the browser surface.
 */
function visibleCurrentSessionIds(ctx) {
  const list = sessionList(ctx);
  if (!list) return [];
  const currentId = readLocation(ctx).sessionId;
  if (currentId === null || currentId === undefined) return [];
  const workspaces = workspaceList(ctx);
  const items = workspaces && Array.isArray(workspaces.items) ? workspaces.items : [];
  const workspace = items.find((item) => item && Array.isArray(item.sessionIds) && item.sessionIds.includes(currentId));
  if (!workspace) return [];
  const byId = list.byId || {};
  const archived = new Set(workspaces && Array.isArray(workspaces.archivedSessionIds) ? workspaces.archivedSessionIds : []);
  const members = workspace.sessionIds.filter((id) => {
    const summary = byId[id];
    if (!summary || summary.blank === true || summary.origin === 'subagent') return false;
    return true;
  });
  const memberSet = new Set(members);
  const rendered = domSessionOrder().filter((id) => memberSet.has(id));
  if (rendered.length > 0) return rendered;
  if (sidebarMounted()) return [];
  return members.filter((id) => !archived.has(id));
}

/** Open the previous/next workspace session; returns whether a target was opened. */
function navigateWorkspaceSession(ctx, direction) {
  const currentId = readLocation(ctx).sessionId;
  const order = sessionOrder(ctx, currentId);
  if (order.length === 0) return false;
  const at = currentId === null ? -1 : order.indexOf(currentId);
  let index;
  if (at < 0) index = direction > 0 ? 0 : order.length - 1;
  else index = (at + direction + order.length) % order.length;
  const target = order[index];
  if (target === currentId && order.length === 1) return false;
  if (ctx.uiWorkspace && typeof ctx.uiWorkspace.openSession === 'function') {
    ctx.uiWorkspace.openSession(target);
    return true;
  }
  return false;
}

export { domSessionOrder, navigateWorkspaceSession, sessionOrder, sidebarMounted, visibleCurrentSessionIds, workspaceSessionOrder };
