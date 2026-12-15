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
 * Rendered Workspace-browser rows in document order. Group headers let a
 * caller place a collapsed group's hidden sessions back inside that group
 * rather than appending them after every rendered row. Returns null when the
 * browser rows cannot be read.
 */
function domBrowserRows(doc = typeof document === 'undefined' ? null : document) {
  if (!doc || typeof doc.querySelectorAll !== 'function') return null;
  let nodes;
  try {
    nodes = Array.from(doc.querySelectorAll('[data-row-key]'));
  } catch (error) {
    return null;
  }
  if (nodes.length === 0) return null;
  const rows = [];
  for (const node of nodes) {
    if (!node || typeof node.getAttribute !== 'function') continue;
    const key = node.getAttribute('data-row-key');
    if (typeof key !== 'string') continue;
    if (key.startsWith('session:') && key.length > 'session:'.length) {
      rows.push({ kind: 'session', id: key.slice('session:'.length) });
    } else if (key.startsWith('workspace:') && key.length > 'workspace:'.length) {
      rows.push({ kind: 'workspace', id: key.slice('workspace:'.length) });
    }
  }
  return rows.length > 0 ? rows : null;
}

/**
 * All workspace sessions in the order the Workspace browser presents them.
 * Rendered rows keep their exact order; each group's not-yet-rendered members
 * follow the group's last rendered row (or its header when the group is
 * collapsed), so folding a group never moves its sessions past another group.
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

  const rows = domBrowserRows(doc);
  const rendered = rows === null
    ? domSessionOrder(doc)
    : rows.filter((row) => row.kind === 'session').map((row) => row.id);
  const grouped = rows !== null && rows.some((row) => row.kind === 'workspace');

  if (!grouped) {
    // Flat list, search results or an unreadable sidebar: rendered rows lead,
    // then the service projection supplies groups, pins and stored order.
    for (const id of rendered) add(id);
    for (const item of items) {
      if (!item || !Array.isArray(item.sessionIds)) continue;
      const members = new Set(item.sessionIds);
      for (const id of pinned) if (members.has(id)) add(id);
      for (const id of item.sessionIds) add(id);
    }
    for (const id of Array.isArray(list.ids) ? list.ids : []) add(id);
    return ordered;
  }

  const itemById = new Map();
  const groupBySession = new Map();
  for (const item of items) {
    if (!item || !Array.isArray(item.sessionIds)) continue;
    if (typeof item.workspaceId === 'string') itemById.set(item.workspaceId, item);
    for (const id of item.sessionIds) {
      if (typeof id === 'string' && id !== '' && !groupBySession.has(id)) groupBySession.set(id, item);
    }
  }

  const renderedCount = new Map();
  const lastRendered = new Map();
  for (const row of rows) {
    if (row.kind !== 'session') continue;
    const item = groupBySession.get(row.id);
    if (!item) continue;
    renderedCount.set(item.workspaceId, (renderedCount.get(item.workspaceId) || 0) + 1);
    lastRendered.set(item.workspaceId, row.id);
  }

  const inserted = new Set();
  const addGroup = (item) => {
    if (!item || inserted.has(item.workspaceId) || !Array.isArray(item.sessionIds)) return;
    inserted.add(item.workspaceId);
    const members = new Set(item.sessionIds);
    for (const id of pinned) if (members.has(id)) add(id);
    for (const id of item.sessionIds) add(id);
  };

  for (const row of rows) {
    if (row.kind === 'workspace') {
      const item = itemById.get(row.id);
      if (item && (renderedCount.get(item.workspaceId) || 0) === 0) addGroup(item);
      continue;
    }
    add(row.id);
    const item = groupBySession.get(row.id);
    if (item && lastRendered.get(item.workspaceId) === row.id) addGroup(item);
  }
  // Groups hidden with an ancestor group, plus any group without a rendered
  // header, stay reachable in Workspace order after the visible blocks.
  for (const item of items) addGroup(item);
  for (const id of rendered) add(id);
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

export { domSessionOrder, navigateWorkspaceSession, sessionOrder, workspaceSessionOrder };
