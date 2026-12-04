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
 * All workspace sessions in the order the Workspace browser presents them:
 * Workspace groups in their saved order, pinned rows leading each group, then
 * the saved row order. Sessions without a workspace place follow the Host list.
 */
function workspaceSessionOrder(ctx) {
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
  for (const item of items) {
    if (!item || !Array.isArray(item.sessionIds)) continue;
    const members = new Set(item.sessionIds);
    for (const id of pinned) if (members.has(id)) add(id);
    for (const id of item.sessionIds) add(id);
  }
  for (const id of Array.isArray(list.ids) ? list.ids : []) add(id);
  return ordered;
}

/** Visible session ids in browser order for the workspace holding the current
 * session. Pinned rows lead their workspace, then saved order. Archived, blank
 * and subagent rows are skipped because they are not ordinary navigation targets.
 */
function sessionOrder(ctx, currentId) {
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
  const ordered = workspace
    ? [...pinned.filter((id) => memberSet.has(id)), ...members.filter((id) => !pinnedSet.has(id))]
    : [...members];
  const byId = list.byId || {};
  return ordered.filter((id) => {
    if (typeof id !== 'string' || id === '' || archived.has(id)) return false;
    const summary = byId[id];
    if (!summary || summary.blank === true) return false;
    if (summary.origin === 'subagent') return false;
    return true;
  });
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

export { navigateWorkspaceSession, sessionOrder, workspaceSessionOrder };
