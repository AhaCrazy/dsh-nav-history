/* Generated file - do not edit. Edit src/*.js and run `npm run build`. */
window.__ModuleLoader__.load({
  id: 'dsh-nav-history',
  factory(require) {
    const React = require('react');
  const NS = 'nav-history';
  const PKG = 'dsh-nav-history';
  const VERSION = '1.5.2';
  /** Prefix every shortcut title so the commands are easy to find in the shortcut list. */
  const LABEL_PREFIX = 'Nav History: ';
  const LIMIT = 100;
  const STORE_KEY = 'dsh.nav-history.v1';
  const SETTINGS_KEY = 'dsh.nav-history.settings.v1';
  const ENTRY_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  /** Bounded visible-entry count: at least the current page, at most a readable strip. */
  const MIN_VISIBLE = 1;
  const MAX_VISIBLE = 7;
  const DEFAULT_VISIBLE = 3;
  /** Bounded per-entry width in CSS pixels, so one long title cannot swallow the strip. */
  const MIN_ENTRY_WIDTH = 64;
  const MAX_ENTRY_WIDTH = 320;
  const WIDTH_STEP = 8;
  const DEFAULT_ENTRY_WIDTH = 160;

  // DSH 0.4 changed associated service keys; older hosts may omit the boot release.
  const SESSION_STATUS_KEY = typeof window !== 'undefined' && window.__DSH_BOOT__?.release?.version?.startsWith('0.4.')
    ? 'uiSession:sessionStatus'
    : 'uiSession.sessionStatus';
  const INJECT = ['slots', 'locale', 'layout', 'uiWorkspace', 'sessions', 'workspaces', 'shortcuts', 'contextMenus', 'uiSession', SESSION_STATUS_KEY];

  /**
   * Command ids follow `nav-history.<tool>.<action>`. The settings list sorts by
   * id, so the tool segment keeps every shortcut of one tool adjacent to the
   * others (navigation history first, then model presets).
   *
   * The two message commands keep their `history.*` segment even though the
   * always-on basic tool now owns and edits them: the id is the key for DSH's
   * stored bindings, so renaming would drop existing rebinds.
   */
  const COMMAND_IDS = {
    back: 'nav-history.history.back',
    forward: 'nav-history.history.forward',
    prevMessage: 'nav-history.history.prev-message',
    nextMessage: 'nav-history.history.next-message',
    // Keep the original session ids so existing device bindings keep applying.
    prevSession: 'nav-history.session.prev',
    nextSession: 'nav-history.session.next',
    focusInput: 'nav-history.basic.focus-input',
  };

  /** Ids used before the per-tool prefix: their stored overrides are migrated once. */
  const LEGACY_COMMAND_IDS = {
    back: 'nav-history.back',
    forward: 'nav-history.forward',
    prevMessage: 'nav-history.prev-message',
    nextMessage: 'nav-history.next-message',
  };

  /**
   * Bilingual copy for the navigation tool and its settings page.
   *
   * DSH's locale contract is a flat `Record<key, template>` map — `lookup()` does
   * `dict[key]`, there is no nested-object flattening. Nested groups such as
   * `config: { title }` therefore translate to the key itself, which is exactly
   * how this card once displayed raw `config.*` strings. Keep every key flat.
   */
  const zh = {
    back: '后退',
    forward: '前进',
    empty: '暂无历史',
    bar: '页面历史导航',
    count: '{index}/{total}',
    prevMessage: '上一条用户消息',
    nextMessage: '下一条用户消息',
    prevSession: '工作区上一个会话',
    nextSession: '工作区下一个会话',
    focusInput: '聚焦会话输入框',

    'config.title': '导航历史',
    'config.groupDisplay': '显示',
    'config.groupShortcuts': '快捷键',
    'config.reset': '恢复默认',
    'config.maxVisible': '最多显示条目数',
    'config.hint': '选 1 只显示当前页。增加条数后可点击相邻页面跳转。',
    'config.entryWidth': '条目最大宽度',
    'config.widthValue': '{width} px',
    'config.widthHint': '范围为 {min}–{max} 像素，超长标题以省略号显示。',
  };

  const en = {
    back: 'Back',
    forward: 'Forward',
    empty: 'No history',
    bar: 'Navigation history',
    count: '{index}/{total}',
    prevMessage: 'Previous user message',
    nextMessage: 'Next user message',
    prevSession: 'Previous workspace session',
    nextSession: 'Next workspace session',
    focusInput: 'Focus the session message box',

    'config.title': 'Navigation history',
    'config.groupDisplay': 'Display',
    'config.groupShortcuts': 'Shortcuts',
    'config.reset': 'Restore defaults',
    'config.maxVisible': 'Maximum visible entries',
    'config.hint': 'Choose 1 to show only the current page. Higher values include nearby pages you can click.',
    'config.entryWidth': 'Maximum entry width',
    'config.widthValue': '{width} px',
    'config.widthHint': 'Choose {min}–{max} px. Longer titles end in an ellipsis.',
  };

  const CSS = `
    .dnh-bar {
      box-sizing: border-box;
      display: flex;
      align-items: center;
      gap: 4px;
      height: 30px;
      padding: 0 10px;
      /* Fixed overlays can cover the shell's edges (ds-bot's portalled left
         column); src/insets.js measures the main column and pads in by that
         amount. Both variables fall back to 0, so a missing selector restores
         the plain bar. */
      padding-left: calc(10px + var(--dnh-inset-left, 0px));
      padding-right: calc(10px + var(--dnh-inset-right, 0px));
      font: inherit;
      font-size: 11.5px;
      line-height: 1;
      color: var(--dsw-alias-label-secondary);
      background: var(--dsw-alias-bg-base);
      border-top: 1px solid var(--dsw-alias-border-l1);
      overflow: hidden;
      user-select: none;
    }
    .dnh-btn {
      appearance: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
      width: 24px;
      height: 24px;
      padding: 0;
      border: 1px solid transparent;
      border-radius: 6px;
      background: transparent;
      color: var(--dsw-alias-label-secondary);
      cursor: pointer;
    }
    .dnh-btn:hover:not(:disabled) {
      background: var(--dsw-alias-bg-layer-2);
      color: var(--dsw-alias-label-primary);
    }
    .dnh-btn:active:not(:disabled) {
      transform: translateY(0.5px);
    }
    .dnh-btn:disabled {
      opacity: 0.32;
      cursor: default;
    }
    .dnh-btn:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
    }
    .dnh-sep {
      flex: none;
      width: 1px;
      height: 13px;
      margin: 0 3px;
      background: var(--dsw-alias-border-l1);
    }
    .dnh-loc {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--dsw-alias-label-primary);
      max-width: 46vw;
    }
    .dnh-loc-panel {
      color: var(--dsw-alias-label-secondary);
    }
    .dnh-item {
      appearance: none;
      flex: 0 1 auto;
      min-width: 0;
      max-width: 22ch;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      padding: 4px 8px;
      border: 1px solid transparent;
      border-radius: 6px;
      background: transparent;
      color: var(--dsw-alias-label-secondary);
      font: inherit;
      font-size: 11.5px;
      line-height: 1;
      cursor: pointer;
    }
    .dnh-item:hover {
      background: var(--dsw-alias-bg-layer-2);
      color: var(--dsw-alias-label-primary);
    }
    .dnh-item-active {
      border-color: var(--dsw-alias-border-l2);
      background: var(--dsw-alias-bg-layer-2);
      color: var(--dsw-alias-label-primary);
      font-weight: 600;
    }
    .dnh-item-panel {
      color: var(--dsw-alias-label-secondary);
    }
    .dnh-count {
      flex: none;
      margin-left: auto;
      padding-left: 10px;
      font-variant-numeric: tabular-nums;
      opacity: 0.6;
    }
    .dnh-cfg-width {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 8px;
      width: 14rem;
      max-width: 100%;
      min-width: 0;
    }
    .dnh-cfg-width input[type='range'] {
      width: 100%;
      min-width: 0;
      margin: 0;
      accent-color: var(--dsw-alias-brand-primary);
      cursor: pointer;
    }
    .dnh-cfg-value {
      min-width: 6ch;
      text-align: end;
      white-space: nowrap;
      font-size: 12px;
      font-variant-numeric: tabular-nums;
      color: var(--dsw-alias-label-secondary);
    }
  `;

  function isNonEmptyString(value) {
    return typeof value === 'string' && value !== '';
  }

  function entryKey(entry) {
    if (entry === null || entry === undefined) return '';
    const panel = entry.panelId === null || entry.panelId === undefined ? 'c' : `p:${entry.panelId}`;
    const session = entry.sessionId === null || entry.sessionId === undefined ? '' : entry.sessionId;
    return `${panel}|${session}`;
  }

  function shorten(value, limit) {
    if (typeof value !== 'string') return '';
    const max = typeof limit === 'number' ? limit : 42;
    return value.length > max ? `${value.slice(0, max - 1)}…` : value;
  }

  /** Current (panelId, sessionId). Panel is authoritative; the session is the retained main view. */
  function readLocation(ctx) {
    let panelId = null;
    try {
      const info = ctx.layout && ctx.layout.panelInfo && ctx.layout.panelInfo.getSnapshot
        ? ctx.layout.panelInfo.getSnapshot()
        : null;
      if (info && isNonEmptyString(info.activePanelId)) panelId = info.activePanelId;
    } catch (error) {
      panelId = null;
    }

    let sessionId = null;
    try {
      const selection = ctx.uiWorkspace && ctx.uiWorkspace.selection;
      const snapshot = selection && typeof selection.getSnapshot === 'function' ? selection.getSnapshot() : null;
      if (snapshot && isNonEmptyString(snapshot.sessionId)) sessionId = snapshot.sessionId;
    } catch (error) {
      sessionId = null;
    }

    if (sessionId === null) {
      // Documented fallback: the session currently retained by the main view.
      try {
        const list = ctx.sessions && ctx.sessions.list && ctx.sessions.list.getSnapshot
          ? ctx.sessions.list.getSnapshot()
          : null;
        const rows = list && list.byId ? Object.values(list.byId) : [];
        const retained = rows.filter((row) => row && row.retainedBy && (row.retainedBy.mainView || 0) > 0);
        if (retained.length > 0) {
          const last = retained[retained.length - 1];
          if (last && isNonEmptyString(last.id)) sessionId = last.id;
        }
      } catch (error) {
        sessionId = null;
      }
    }

    return { panelId, sessionId };
  }

  /** Localized label of a registered whole-page panel, or its id as a fallback. */
  function resolvePanelLabel(ctx, panelId) {
    try {
      const entries = ctx.slots && ctx.slots.entries ? ctx.slots.entries('sidebar.panellist') : [];
      for (const entry of entries || []) {
        const options = entry && entry.options;
        if (!options || options.id !== panelId) continue;
        const raw = options.label;
        const label = typeof raw === 'function' ? raw() : raw;
        if (isNonEmptyString(label)) return label;
      }
    } catch (error) {
      // fall through
    }
    return shorten(panelId);
  }

  /** Title of a session row; falls back to the raw id. */
  function resolveSessionLabel(ctx, sessionId) {
    try {
      const list = ctx.sessions && ctx.sessions.list && ctx.sessions.list.getSnapshot
        ? ctx.sessions.list.getSnapshot()
        : null;
      const row = list && list.byId ? list.byId[sessionId] : null;
      if (row) {
        const title = row.displayTitle || row.title;
        if (isNonEmptyString(title)) return title;
      }
    } catch (error) {
      // fall through
    }
    return shorten(sessionId);
  }

  /** Coerce a stored preference into the allowed 1..MAX_VISIBLE range. */
  function clampVisible(value) {
    if (value === null || value === undefined || value === '') return DEFAULT_VISIBLE;
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return DEFAULT_VISIBLE;
    return Math.min(MAX_VISIBLE, Math.max(MIN_VISIBLE, Math.round(numeric)));
  }

  /** Coerce a stored preference into the allowed MIN..MAX entry width, snapped to the slider step. */
  function clampEntryWidth(value) {
    if (value === null || value === undefined || value === '') return DEFAULT_ENTRY_WIDTH;
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return DEFAULT_ENTRY_WIDTH;
    const snapped = Math.round(numeric / WIDTH_STEP) * WIDTH_STEP;
    return Math.min(MAX_ENTRY_WIDTH, Math.max(MIN_ENTRY_WIDTH, snapped));
  }

  /** Select the previous/next visible session in the current workspace. */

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

  function loadHistory() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(STORE_KEY);
      if (raw === null) return null;
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  }

  function saveHistory(entries, index) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORE_KEY, JSON.stringify({ entries, index }));
    } catch (error) {
      // storage quota / privacy mode: history stays in memory only
    }
  }

  /** Persisted, range-checked preferences. */
  function loadSettings() {
    try {
      if (typeof localStorage === 'undefined') {
        return { maxVisible: DEFAULT_VISIBLE, entryWidth: DEFAULT_ENTRY_WIDTH };
      }
      const raw = localStorage.getItem(SETTINGS_KEY);
      const parsed = raw === null ? null : JSON.parse(raw);
      return {
        maxVisible: parsed === null ? DEFAULT_VISIBLE : clampVisible(parsed.maxVisible),
        entryWidth: parsed === null ? DEFAULT_ENTRY_WIDTH : clampEntryWidth(parsed.entryWidth),
      };
    } catch (error) {
      return { maxVisible: DEFAULT_VISIBLE, entryWidth: DEFAULT_ENTRY_WIDTH };
    }
  }

  function saveSettings(settings) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          maxVisible: clampVisible(settings && settings.maxVisible),
          entryWidth: clampEntryWidth(settings && settings.entryWidth),
        }),
      );
    } catch (error) {
      // storage quota / privacy mode: settings stay in memory only
    }
  }

  /** Stable ids of the tools this bundle exposes. Never reuse one for another feature. */
  const TOOL_BASIC = 'basic';
  const TOOL_NAV = 'nav-history';
  const TOOL_PRESETS = 'model-presets';
  const TOOL_MARKS = 'session-marks';

  /**
   * Persisted enable map. A missing entry means "enabled", so a tool added in a
   * later version shows up for users who already have a stored map.
   */
  const TOOLS_KEY = 'dsh.nav-history.tools.v1';

  /** Status vocabulary shared by the tool definitions and the toolset card. */
  const STATUS_RUNNING = 'running';
  const STATUS_DISABLED = 'disabled';
  const STATUS_NEEDS_CONFIG = 'needs-config';
  const STATUS_UNAVAILABLE = 'unavailable';

  /**
   * Toolset-level copy. Tool titles, descriptions and summaries live here instead
   * of in each tool's own dictionary so the list can render without asking every
   * tool for a translator. `{count}`, `{enabled}` and tool-specific placeholders
   * are replaced by the card.
   */
  const toolZh = {
    'tools.title': '工具集',
    'tools.desc': '点工具名称打开设置。基础工具集常驻开启，其余工具可独立开关。',
    'tools.alwaysOn': '「{name}」始终开启',
    'tools.count': '{count} 个工具 · {enabled} 个运行中',
    'tools.back': '工具集',
    'tools.open': '打开配置',
    'tools.switchNamed': '启用「{name}」',
    'tools.disabledShortcuts': '启用此工具后即可修改快捷键。',

    'tools.status.running': '运行中',
    'tools.status.disabled': '已停用',
    'tools.status.needsConfig': '待配置',
    'tools.status.unavailable': '不可用',

    'tool.basic.title': '基础工具集',
    'tool.basic.summary': '消息定位、会话切换与输入框聚焦 · 始终开启',
    'tool.basic.desc': '在会话中跳到上一条 / 下一条用户消息，在当前工作区上下选择会话，或将光标移回会话输入框。此工具始终开启。',
    'keys.hint': '点按键录制，按 Esc 取消。可清除绑定或恢复默认。',
    'keys.messageHint': '部分浏览器会用 Ctrl+PgUp/PgDn 切换标签页，可为「上一条 / 下一条用户消息」改用其他按键。',
    'keys.record': '录制快捷键',
    'keys.recording': '请按键…',
    'keys.preparing': '正在准备录制…',
    'keys.recordingHint': '按下新组合并松开，或按 Esc 取消',
    'keys.recordingFailed': '无法启动快捷键录制，请重试。',
    'keys.recordingReleaseFailed': '未能结束快捷键录制，请重试。',
    'keys.unbound': '未绑定',
    'keys.clear': '清除快捷键',
    'keys.reset': '恢复默认快捷键',
    'keys.needModifier': '请同时按下修饰键。',
    'keys.tooMany': '一次最多同时按两个普通键。',
    'keys.unavailable': '当前无法使用这个组合。',
    'keys.conflict': '该组合已用于「{names}」。',
    'keys.failed': '快捷键未保存，请重试。',
    'keys.issue.reserved': '该组合已由系统或控件占用。',
    'keys.issue.unsupported-browser': '当前浏览器不支持这个组合。',
    'keys.issue.modifier-required': '这个组合需要修饰键。',
    'keys.issue.unsupported-key': '当前环境不支持这组按键。',
    'tool.nav.title': '导航历史',
    'tool.nav.desc': '在底栏访问最近浏览的页面，用快捷键后退或前进。',
    'tool.nav.summary': '显示 {count} 条 · 宽 {width} px',

    'tool.presets.title': '常用模型配置',
    'tool.presets.desc': '保存常用的模型和思考档位，通过模型菜单或快捷键切换。',
    'tool.presets.summary': '已保存 {count} 个槽位',
    'tool.presets.summaryEmpty': '尚未添加槽位',

    'tool.marks.title': '会话标记',
    'tool.marks.desc': '标记侧栏会话，在关注列表中查看已标记、进行中或已完成待查看的会话。',
    'tool.marks.summary': '已标记 {count} 个会话',
    'tool.marks.summaryEmpty': '尚未标记 · 从会话行菜单或悬停旗帜开始',
  };

  const toolEn = {
    'tools.title': 'Tools',
    'tools.desc': 'Select a tool to open its settings. Basic tools are always on. Other tools have their own switches.',
    'tools.alwaysOn': '“{name}” is always on',
    'tools.count': '{count} tools · {enabled} running',
    'tools.back': 'Tools',
    'tools.open': 'Open settings',
    'tools.switchNamed': 'Enable “{name}”',
    'tools.disabledShortcuts': 'Turn this tool on to edit its shortcuts.',

    'tools.status.running': 'Running',
    'tools.status.disabled': 'Off',
    'tools.status.needsConfig': 'Needs setup',
    'tools.status.unavailable': 'Unavailable',

    'tool.basic.title': 'Basic tools',
    'tool.basic.summary': 'Message navigation, session switching and composer focus · Always on',
    'tool.basic.desc': 'Jump to the previous or next user message in a conversation, select an adjacent session in the current workspace, or focus the session’s message box. This tool is always on.',
    'keys.hint': 'Select a shortcut to record it. Esc cancels recording. Use the adjacent buttons to clear or restore a binding.',
    'keys.messageHint': 'Some browsers use Ctrl+PgUp/PgDn to switch tabs; you can choose other keys for Previous/Next user message.',
    'keys.record': 'Record shortcut',
    'keys.recording': 'Press keys…',
    'keys.preparing': 'Preparing recorder…',
    'keys.recordingHint': 'Press and release the new combination, or press Esc to cancel',
    'keys.recordingFailed': 'Could not start shortcut recording. Try again.',
    'keys.recordingReleaseFailed': 'Could not end shortcut recording. Try again.',
    'keys.unbound': 'Unbound',
    'keys.clear': 'Clear shortcut',
    'keys.reset': 'Restore default shortcut',
    'keys.needModifier': 'Include a modifier key.',
    'keys.tooMany': 'Hold at most two non-modifier keys at once.',
    'keys.unavailable': 'This shortcut is unavailable.',
    'keys.conflict': 'This combination is used by “{names}”.',
    'keys.failed': 'Could not save the shortcut. Try again.',
    'keys.issue.reserved': 'This combination is reserved by the system or control.',
    'keys.issue.unsupported-browser': 'This browser does not support that combination.',
    'keys.issue.modifier-required': 'This combination needs a modifier.',
    'keys.issue.unsupported-key': 'These keys are unsupported in this environment.',
    'tool.nav.title': 'Navigation history',
    'tool.nav.desc': 'Revisit recent pages from the bottom bar. Use shortcuts to go back or forward.',
    'tool.nav.summary': 'Showing {count} · {width} px wide',

    'tool.presets.title': 'Model presets',
    'tool.presets.desc': 'Save a model and its thinking effort together, then switch from the model menu or with a shortcut.',
    'tool.presets.summary': 'Saved slots · {count}',
    'tool.presets.summaryEmpty': 'No saved slots',

    'tool.marks.title': 'Session marks',
    'tool.marks.desc': 'Mark sidebar sessions and see marks, running sessions and unread completions in the attention list.',
    'tool.marks.summary': '{count} marked sessions',
    'tool.marks.summaryEmpty': 'No marks yet — start from a row menu or hover flag',
  };

  /**
   * Raw enable map, or null when nothing was stored yet / storage is unusable.
   * Shape validation happens in the store, which knows the tool ids.
   */
  function loadToolState() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(TOOLS_KEY);
      if (raw === null) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch (error) {
      return null;
    }
  }

  function saveToolState(state) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(TOOLS_KEY, JSON.stringify(state));
    } catch (error) {
      // storage quota / privacy mode: the toggle stays in memory for this session
    }
  }

  /**
   * Enable/disable state for every tool in the set.
   *
   * The map is normalised against the known ids: unknown keys are dropped and a
   * missing key means enabled. That keeps a stale stored map (a removed tool) and
   * a brand-new tool (no stored key) from producing an inconsistent card.
   *
   * A hand-edited `"false"` string counts as off too: the stored document is not
   * trusted to be schema-perfect, only to be ours.
   */
  function createToolStore(toolIds) {
    const ids = (Array.isArray(toolIds) ? toolIds : []).filter(
      (id) => typeof id === 'string' && id !== '',
    );

    function normalize(raw) {
      const next = {};
      for (const id of ids) {
        const stored = raw && Object.prototype.hasOwnProperty.call(raw, id) ? raw[id] : undefined;
        next[id] = id === TOOL_BASIC || (stored !== false && stored !== 'false');
      }
      return next;
    }

    let state = normalize(loadToolState());
    const listeners = new Set();

    function publish() {
      for (const listener of Array.from(listeners)) {
        try {
          listener();
        } catch (error) {
          // one failing listener must not stop the others
        }
      }
    }

    function has(id) {
      return ids.includes(id);
    }

    function getEnabled(id) {
      return state[id] !== false;
    }

    function setEnabled(id, value) {
      if (id === TOOL_BASIC || !has(id)) return;
      const next = Boolean(value);
      if (state[id] === next) return;
      state = { ...state, [id]: next };
      saveToolState(state);
      publish();
    }

    function enabledCount() {
      return ids.reduce((total, id) => total + (getEnabled(id) ? 1 : 0), 0);
    }

    /**
     * Another DSH window shares this localStorage. Adopt its write instead of
     * letting the next toggle here overwrite it with a stale map.
     */
    function attachExternalWrites() {
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
        return () => {};
      }
      const onStorage = (event) => {
        if (!event || event.key !== TOOLS_KEY) return;
        const next = normalize(loadToolState());
        if (JSON.stringify(next) === JSON.stringify(state)) return;
        state = next;
        publish();
      };
      window.addEventListener('storage', onStorage);
      return () => {
        try {
          window.removeEventListener('storage', onStorage);
        } catch (error) {
          // ignore
        }
      };
    }

    const detachExternalWrites = attachExternalWrites();

    return {
      ids: () => ids.slice(),
      snapshot: () => ({ ...state }),
      getEnabled,
      setEnabled,
      enabledCount,
      subscribe(listener) {
        if (typeof listener !== 'function') return () => {};
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      dispose() {
        try {
          detachExternalWrites();
        } catch (error) {
          // ignore
        }
        listeners.clear();
      },
    };
  }

  /** The card always opens on the toolset list; a tool page needs an explicit open. */
  const LIST_VIEW = Object.freeze({ kind: 'list' });

  /**
   * Pure navigation reducer for the toolset card. Keeping it here (instead of in
   * the component) makes the two-state UI testable without a React renderer.
   */
  function nextView(view, action) {
    if (!action || typeof action !== 'object') return view;
    if (action.type === 'back') return LIST_VIEW;
    if (action.type === 'open' && typeof action.id === 'string' && action.id !== '') {
      return { kind: 'tool', id: action.id };
    }
    return view;
  }

  function isToolView(view) {
    return Boolean(view && view.kind === 'tool' && typeof view.id === 'string');
  }

  /** Enabled state wins over the tool's own readiness: a disabled tool is just off. */
  function resolveStatus(tool, enabled) {
    if (!enabled) return STATUS_DISABLED;
    const status = tool && typeof tool.status === 'function' ? tool.status() : STATUS_RUNNING;
    return status || STATUS_RUNNING;
  }

  /** Locale key of a status label, so the card never hardcodes product copy. */
  function statusLabelKey(status) {
    if (status === STATUS_DISABLED) return 'tools.status.disabled';
    if (status === STATUS_NEEDS_CONFIG) return 'tools.status.needsConfig';
    if (status === STATUS_UNAVAILABLE) return 'tools.status.unavailable';
    return 'tools.status.running';
  }

  /** `{name}` placeholders are replaced by hand: no locale interpolation contract. */
  function formatText(t, key, values) {
    let text = '';
    try {
      text = typeof t === 'function' ? t(key) : String(key);
    } catch (error) {
      text = String(key);
    }
    const vars = values || {};
    for (const name of Object.keys(vars)) {
      text = text.split(`{${name}}`).join(String(vars[name]));
    }
    return text;
  }

  /** Shared settings surfaces and controls, using the host's active theme. */
  const TS_CSS = `
    /* The tool list already reports status. Keep the host's component list for diagnostics. */
    [data-plugin-detail="${PKG}"] [data-plugin-config]:has([data-dsh-nav-history="toolset"])
      + [data-plugin-rows]:has([data-plugin-row]:only-child [data-state="done"]):not(:has([role="status"], input[type="search"])) {
      display: none;
    }

    .dnt-card {
      container: dnt-toolset / inline-size;
      display: flex;
      flex-direction: column;
      gap: 16px;
      width: 100%;
      min-width: 0;
      color: var(--dsw-alias-label-primary);
      font: inherit;
      text-align: start;
    }
    .dnt-card, .dnt-card * { box-sizing: border-box; }
    .dnt-head, .dnt-tool-head, .dnt-aside, .dnt-tool-actions {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .dnt-head { justify-content: space-between; flex-wrap: wrap; }
    .dnt-tool-text, .dnt-text, .dnt-field-copy, .dnt-group-head {
      display: flex;
      min-width: 0;
      flex-direction: column;
      gap: 4px;
      overflow-wrap: anywhere;
    }
    .dnt-tool-text { flex: 1 1 12rem; }
    .dnt-title, .dnt-group-title, .dnt-desc, .dnt-hint, .dnt-error { margin: 0; }
    .dnt-title { font-size: 16px; font-weight: 600; line-height: 24px; }
    .dnt-desc, .dnt-summary, .dnt-hint {
      font-size: 12px;
      line-height: 1.55;
      color: var(--dsw-alias-label-secondary);
      overflow-wrap: anywhere;
    }
    .dnt-count, .dnt-status {
      font-size: 12px;
      line-height: 18px;
      color: var(--dsw-alias-label-tertiary);
    }
    .dnt-count { font-variant-numeric: tabular-nums; }
    .dnt-list, .dnt-group {
      margin: 0;
      min-width: 0;
      border: 1px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l2));
      border-radius: 12px;
      background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2));
    }
    .dnt-list { padding: 0; list-style: none; }
    .dnt-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      cursor: pointer;
    }
    .dnt-row:first-child { border-start-start-radius: inherit; border-start-end-radius: inherit; }
    .dnt-row:last-child { border-end-start-radius: inherit; border-end-end-radius: inherit; }
    .dnt-row + .dnt-row { border-top: 1px solid var(--dsw-alias-border-l1); }
    .dnt-row-main, .dnt-back {
      display: flex;
      align-items: center;
      appearance: none;
      min-width: 0;
      padding: 0;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: inherit;
      font: inherit;
      text-align: start;
      cursor: pointer;
    }
    .dnt-row-main { gap: 12px; align-self: stretch; }
    .dnt-text { gap: 2px; }
    .dnt-name, .dnt-group-title { font-size: 14px; font-weight: 600; line-height: 21px; }
    .dnt-icon {
      display: grid;
      place-items: center;
      flex: none;
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: var(--dsw-alias-bg-module-platform);
      color: var(--dsw-alias-menu-icon);
    }
    .dnt-status { display: inline-flex; align-items: center; gap: 6px; }
    .dnt-dot {
      width: 7px;
      height: 7px;
      flex: none;
      border-radius: 50%;
      background: var(--dsw-alias-state-idle-primary);
    }
    .dnt-status-running .dnt-dot { background: var(--dsw-alias-state-success-primary); }
    .dnt-status-needs-config .dnt-dot { background: var(--dsw-alias-state-warn-primary); }
    .dnt-status-unavailable .dnt-dot { background: var(--dsw-alias-state-error-primary); }
    .dnt-chev {
      display: inline-block;
      width: 7px;
      height: 7px;
      flex: none;
      border: solid var(--dsw-alias-label-tertiary);
      border-width: 1.5px 1.5px 0 0;
      transform: rotate(45deg);
    }
    .dnt-crumb { display: flex; }
    .dnt-back {
      min-height: 28px;
      gap: 7px;
      padding: 2px 8px;
      margin-inline-start: -6px;
      color: var(--dsw-alias-label-secondary);
      font-size: 12px;
      line-height: 18px;
    }
    .dnt-back .dnt-chev { transform: rotate(-135deg); }
    .dnt-tool-head { flex-wrap: wrap; }
    .dnt-body { min-width: 0; }
    .dnt-settings { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; width: 100%; }
    .dnt-group {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 12px;
      padding: 16px 18px;
    }
    .dnt-field {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 20px;
      min-width: 0;
      padding-top: 12px;
      border-top: 1px solid var(--dsw-alias-border-l1);
    }
    .dnt-field-copy { flex: 1 1 12rem; gap: 2px; }
    .dnt-label { font-size: 13px; font-weight: 500; line-height: 20px; }
    .dnt-field-control, .dnt-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      min-width: 0;
      max-width: 100%;
    }
    .dnt-field-control {
      color: var(--dsw-alias-label-secondary);
      font-size: 12px;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }
    .dnt-actions { gap: 8px 12px; }
    .dnt-switch {
      position: relative;
      appearance: none;
      flex: none;
      width: 32px;
      height: 18px;
      padding: 0;
      border: 0;
      border-radius: 999px;
      background: var(--dsw-alias-border-l4);
      cursor: pointer;
    }
    .dnt-switch::before { content: ''; position: absolute; inset: -6px -3px; }
    .dnt-knob {
      position: absolute;
      inset: 3px auto auto 3px;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: var(--dsw-alias-switch-thumb);
      transition: transform 150ms ease;
    }
    .dnt-switch[aria-checked='true'] { background: var(--dsw-alias-brand-primary); }
    .dnt-switch[aria-checked='true']:disabled { background: var(--dsw-alias-label-tertiary); }
    .dnt-switch[aria-checked='true'] .dnt-knob {
      transform: translateX(14px);
      background: var(--dsw-alias-label-primary-foreground);
    }
    .dnt-segments {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      max-width: 100%;
      gap: 2px;
      padding: 3px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 16px;
      background: var(--dsw-alias-bg-module-platform);
    }
    .dnt-segment, .dnt-button, .dnt-key, .dnt-icon-button {
      appearance: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      max-width: 100%;
      min-height: 28px;
      border: 1px solid transparent;
      border-radius: 7px;
      color: var(--dsw-alias-label-primary);
      font: inherit;
      font-size: 12px;
      line-height: 1.4;
      overflow-wrap: anywhere;
    }
    .dnt-card button { cursor: pointer; }
    .dnt-segment {
      min-width: 26px;
      min-height: 26px;
      padding: 2px 8px;
      border: 0;
      border-radius: 13px;
      background: transparent;
      font-variant-numeric: tabular-nums;
      color: var(--dsw-alias-label-secondary);
    }
    .dnt-segment[aria-checked='true'], .dnt-segment[aria-pressed='true'], .dnt-button.dnt-primary {
      background: var(--dsw-alias-brand-primary);
      color: var(--dsw-alias-label-primary-foreground);
    }
    .dnt-button, .dnt-key {
      padding: 3px 10px;
      border-color: var(--dsw-alias-border-l2);
      background: var(--dsw-alias-bg-base);
    }
    .dnt-key {
      min-height: 26px;
      padding: 2px 8px;
      font-variant-numeric: tabular-nums;
      color: var(--dsw-alias-label-secondary);
    }
    .dnt-key[aria-pressed='true'] {
      border-color: var(--dsw-alias-brand-primary);
      color: var(--dsw-alias-label-primary);
      background: var(--dsw-alias-interactive-bg-active);
    }
    .dnt-icon-button { width: 28px; padding: 0; background: transparent; color: var(--dsw-alias-label-secondary); }
    .dnt-danger, .dnt-error { color: var(--dsw-alias-state-error-primary); }
    .dnt-error { font-size: 12px; line-height: 1.5; }
    .dnt-card button:disabled { cursor: default; opacity: .5; }
    .dnt-card :where(button, input, select, [tabindex]):focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 2px;
    }
    @media (hover: hover) {
      .dnt-row:hover, .dnt-back:hover, .dnt-icon-button:hover:not(:disabled),
      button.dnt-key:hover:not(:disabled), .dnt-button:hover:not(:disabled),
      .dnt-segment:hover:not([aria-checked='true']):not([aria-pressed='true']) {
        background: var(--dsw-alias-interactive-bg-hover);
      }
      .dnt-button.dnt-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
      .dnt-button.dnt-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger); }
    }
    @container dnt-toolset (max-width: 440px) {
      .dnt-group { padding: 12px; }
      .dnt-row { padding: 10px 12px; gap: 8px; }
      .dnt-aside { display: grid; grid-template-columns: auto auto; justify-items: end; gap: 6px 8px; }
      .dnt-aside .dnt-switch { grid-area: 1 / 1; }
      .dnt-aside .dnt-chev { grid-area: 1 / 2; }
      .dnt-aside .dnt-status { grid-area: 2 / 1 / 3 / 3; }
      .dnt-tool-head { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 8px 10px; }
      .dnt-tool-actions { grid-column: 2; }
    }
    @media (prefers-reduced-motion: reduce) {
      .dnt-knob { transition: none; }
    }
  `;

  /** Common markup for the tool pages inside the plugin settings slot. */
  function settingsSection(h, key, title, description, ...children) {
    return h('section', { key, className: 'dnt-group' },
      h('header', { className: 'dnt-group-head' },
        h('h4', { className: 'dnt-group-title' }, title),
        description ? h('p', { className: 'dnt-hint' }, description) : null,
      ),
      ...children,
    );
  }

  function settingsField(h, key, label, description, control) {
    return h('div', { key, className: 'dnt-field' },
      h('div', { className: 'dnt-field-copy' },
        h('span', { className: 'dnt-label' }, label),
        description ? h('p', { className: 'dnt-hint' }, description) : null,
      ),
      h('div', { className: 'dnt-field-control' }, control),
    );
  }

  function createSettingsSwitch(React) {
    const h = React.createElement;
    return function SettingsSwitch({ checked, label, onChange, disabled }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': Boolean(checked),
        'aria-label': label,
        className: 'dnt-switch',
        disabled: Boolean(disabled),
        onClick: (event) => {
          // On the tools list the surrounding row opens the settings page.
          if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
          if (!disabled) onChange(!checked);
        },
      }, h('span', { className: 'dnt-knob', 'aria-hidden': 'true' }));
    };
  }

  const HIDDEN_SHORTCUT_SURFACE = 'dialog:not([open]), dialog:not([open]) *, [hidden], [hidden] *, '
    + '[aria-hidden="true"], [aria-hidden="true"] *, [inert], [inert] *';
  const SHORTCUT_OVERLAY = ':is(dialog[open], [role="dialog"], [role="alertdialog"], [aria-modal="true"], '
    + `[role="menu"], [data-shortcut-modal="shortcut-edit"]):not(${HIDDEN_SHORTCUT_SURFACE})`;

  /** A newly opened menu or dialog takes local input away from the surface beneath it. */
  function pageOwnsKeys(surface, event) {
    if (surface?.isConnected === false || surface?.matches?.(HIDDEN_SHORTCUT_SURFACE)) return false;
    const doc = surface?.ownerDocument ?? event?.target?.ownerDocument ?? globalThis.document;
    const layers = doc?.querySelectorAll?.(SHORTCUT_OVERLAY);
    const top = layers?.[layers.length - 1];
    if (!top) return true;
    const owner = surface?.closest?.(SHORTCUT_OVERLAY);
    const targetLayer = event?.target?.closest?.(SHORTCUT_OVERLAY);
    return owner === top && (!targetLayer || targetLayer === owner || targetLayer.contains?.(owner));
  }

  const REPEATABLE_PAGE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown']);
  const PAGE_LETTER_CODES = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'];

  /** The open model menu and attention list interpret these unmodified keys locally. */
  function fixedPageKey(event) {
    if (!event || event.defaultPrevented || event.cancelBubble || event.isComposing || event.keyCode === 229
        || event.key === 'Dead' || event.key === 'Process' || event.getModifierState?.('AltGraph')
        || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;

    const code = event.code === 'Unidentified' ? '' : event.code;
    // A keypad digit can act as a navigation key when Num Lock is off.
    const key = code?.startsWith('Numpad') && event.key && event.key !== 'Unidentified' ? event.key : code || event.key;
    if (REPEATABLE_PAGE_KEYS.has(key)) return key;
    if (event.repeat) return null;
    if (key === 'Enter' || key === 'NumpadEnter') return 'Enter';
    if (key === 'Escape' || key === 'Esc') return 'Escape';
    if (key === 'KeyS' || key === 's' || key === 'S') return 's';
    const pageLetter = /^(?:Key)?([QWERTYUIOP])$/iu.exec(key);
    if (pageLetter) return pageLetter[1].toLowerCase();
    return /^(?:Digit|Numpad)?([0-9])$/u.exec(key)?.[1] ?? null;
  }

  const FIXED_KEY_LABELS = {
    ArrowLeft: '←',
    ArrowRight: '→',
    PageUp: 'PgUp',
    PageDown: 'PgDn',
  };

  /** Windows and macOS intercept global bindings before DOM keydown. While this
   * surface is in front, let the DOM receive any of its keys bound by the user. */
  function useFixedPageKeys(React, shortcuts, scope, count, t, surfaceRef, extra) {
    const maxDigits = scope === 'attention' ? 10 : 9;
    const limit = Math.min(Math.max(0, count || 0), maxDigits);
    const pageCount = scope === 'attention' ? Math.max(0, Math.floor(Number(extra?.pages) || 0)) : 0;
    const paged = pageCount > 1;
    const pageLetterCount = paged ? Math.min(pageCount, PAGE_LETTER_CODES.length) : 0;
    const instance = React.useId();
    const useLayoutEffect = React.useLayoutEffect ?? React.useEffect;
    useLayoutEffect(() => {
      if (!limit || shortcuts?.runtime !== 'desktop' || !['windows', 'macos'].includes(shortcuts.platform)
          || !shortcuts.registerFixed || !shortcuts.catalog) return undefined;
      const surface = surfaceRef.current;
      if (!surface) return undefined;
      const pageCodes = Array.from({ length: Math.min(limit, 9) }, (_, index) => `Digit${index + 1}`);
      if (limit >= 10) pageCodes.push('Digit0');
      if (scope === 'attention') pageCodes.push('KeyS');
      if (paged) {
        for (let index = 0; index < pageLetterCount; index += 1) pageCodes.push(PAGE_LETTER_CODES[index]);
        pageCodes.push('ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown');
      }
      const id = `nav-history.${scope}.fixed-${instance.replace(/[^a-zA-Z0-9-]/gu, '')}`;
      const label = () => t(scope === 'attention' ? 'picker.title' : 'presets.title');
      let overlaps = [];
      let registered = '';
      let release;
      const update = () => {
        const wanted = overlaps.length && pageOwnsKeys(surface) ? overlaps.join(' ') : '';
        if (wanted === registered) return;
        // registerFixed and its disposer both publish a new shortcut catalog synchronously.
        registered = wanted;
        release?.();
        release = undefined;
        if (wanted) {
          release = shortcuts.registerFixed({
            id,
            label,
            group: 'menus',
            keys: overlaps.map((code) => FIXED_KEY_LABELS[code] || code.replace(/^(Digit|Key)/u, '')),
            bindings: overlaps.map((code) => ({ code, modifiers: [] })),
          });
        }
      };
      const observer = typeof MutationObserver === 'function' ? new MutationObserver(update) : null;
      const sync = () => {
        const used = new Set();
        for (const { binding, issue } of shortcuts.catalog.getSnapshot()) {
          if (!binding || binding.modifiers.length || issue) continue;
          used.add(binding.code);
          if (binding.secondCode) used.add(binding.secondCode);
        }
        const next = pageCodes.filter((code) => used.has(code));
        if (!overlaps.length && next.length && surface.ownerDocument?.documentElement) {
          observer?.observe(surface.ownerDocument.documentElement, { childList: true, subtree: true, attributes: true,
            attributeFilter: ['role', 'aria-modal', 'open', 'hidden', 'aria-hidden', 'inert', 'data-shortcut-modal'] });
        } else if (!next.length) observer?.disconnect();
        overlaps = next;
        update();
      };
      const off = shortcuts.catalog.subscribe(sync);
      sync();
      return () => { off(); observer?.disconnect(); release?.(); };
    }, [shortcuts, scope, limit, paged, pageLetterCount, t, surfaceRef, instance]);
  }

  const shortcutModifiers = ['control', 'alt', 'shift', 'meta'];
  const shortcutSymbols = { control: 'Ctrl', alt: 'Alt', shift: 'Shift', meta: 'Meta' };
  const macShortcutSymbols = { control: '⌃', alt: '⌥', shift: '⇧', meta: '⌘' };
  const shortcutCodeNames = {
    PageUp: 'PgUp', PageDown: 'PgDn', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
    Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\',
    Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Escape: 'Esc',
  };

  function keycapsFor(binding, platform) {
    if (!binding) return [];
    const symbols = platform === 'macos' ? macShortcutSymbols : shortcutSymbols;
    const name = (code) => shortcutCodeNames[code] || code.replace(/^(Key|Digit)/, '');
    const keys = [...binding.modifiers.map((modifier) => symbols[modifier]), name(binding.code)];
    const parts = platform === 'macos' ? keys : keys.flatMap((key, i) => i ? ['+', key] : [key]);
    if (binding.secondCode) parts.push(name(binding.secondCode));
    return parts;
  }

  function bindingsOverlap(left, right) {
    if (!left || !right || left.modifiers.length !== right.modifiers.length
        || !left.modifiers.every((modifier) => right.modifiers.includes(modifier))) return false;
    const common = (code) => code === right.code || code === right.secondCode;
    return left.secondCode && right.secondCode ? common(left.code) && common(left.secondCode)
      : common(left.code) || Boolean(left.secondCode && common(left.secondCode));
  }

  /** DSH owns global bindings. Supplement its catalog for physical keys it cannot register. */
  function createShortcutPreferences(shortcuts) {
    const platform = shortcuts?.platform || 'windows';
    const runtime = shortcuts?.runtime || 'desktop';
    const profile = `${runtime}:${platform}`;
    const prefix = `dsh.nav-history.shortcuts.v1.${profile}.`;
    const listeners = new Set();
    const pendingLocal = new Set();
    const cachedLocal = new Map();
    const fallbacks = new Map([
      [COMMAND_IDS.prevMessage, { code: 'PageUp', modifiers: ['control'] }],
      [COMMAND_IDS.nextMessage, { code: 'PageDown', modifiers: ['control'] }],
    ]);
    if (runtime === 'web' || platform === 'linux') {
      fallbacks.set(COMMAND_IDS.prevSession, { code: 'ArrowUp', modifiers: ['control'] });
      fallbacks.set(COMMAND_IDS.nextSession, { code: 'ArrowDown', modifiers: ['control'] });
    }
    if (runtime === 'web') fallbacks.set(COMMAND_IDS.focusInput, { code: 'KeyI', modifiers: ['alt'] });
    let recorders = 0;
    let nativeRecording = Promise.resolve();

    const hostRows = () => shortcuts?.catalog?.getSnapshot?.() || [];
    const hostConfig = () => shortcuts?.config?.getSnapshot?.();
    const ready = () => {
      const status = hostConfig()?.status;
      return !status || status === 'ready';
    };
    const publish = () => { for (const listener of [...listeners]) listener(); };

    function readStored(id) {
      try {
        const raw = localStorage.getItem(prefix + id);
        if (raw === null) return undefined;
        const binding = JSON.parse(raw);
        if (binding === null) return null;
        if (!binding || typeof binding.code !== 'string' || !Array.isArray(binding.modifiers)
            || !binding.modifiers.every((name) => shortcutModifiers.includes(name)) || binding.secondCode) return undefined;
        return binding;
      } catch { return undefined; }
    }

    function readLocal(id) {
      if (!cachedLocal.has(id)) cachedLocal.set(id, readStored(id));
      return cachedLocal.get(id);
    }

    function writeLocal(id, binding) {
      if (binding === undefined && readLocal(id) === undefined) return;
      if (binding === undefined) localStorage.removeItem(prefix + id);
      else localStorage.setItem(prefix + id, JSON.stringify(binding));
      cachedLocal.set(id, binding);
    }

    function current(id) {
      const row = hostRows().find((item) => item.id === id);
      if (!row) return { id, binding: null, modified: false, local: false, keys: [], available: false };
      // Explicit native overrides (including null) always supersede the plugin default.
      if (row.modified || row.binding || !fallbacks.has(id)) return { ...row, local: false, available: ready() };
      const override = readLocal(id);
      const binding = override === undefined ? fallbacks.get(id) : override;
      return { ...row, binding, keys: keycapsFor(binding, platform), modified: override !== undefined, local: true, available: ready() };
    }

    function conflictNames(id, binding) {
      if (!binding) return [];
      const names = new Set();
      for (const row of hostRows()) {
        if (row.id === id) continue;
        const effective = fallbacks.has(row.id) ? current(row.id) : row;
        if (bindingsOverlap(binding, effective.binding)) names.add(row.label || row.id);
      }
      for (const row of shortcuts?.fixedCatalog?.getSnapshot?.() || []) {
        if (row.bindings.some((reserved) => bindingsOverlap(binding, reserved))) names.add(row.label || row.id);
      }
      return [...names];
    }

    function entry(id) {
      const row = current(id);
      if (!row.binding || !row.available) return row;
      if (row.local) return { ...row, conflicts: conflictNames(id, row.binding) };
      if (!row.conflicts?.length) return row;
      const rows = [...hostRows(), ...(shortcuts.fixedCatalog?.getSnapshot?.() || [])];
      return { ...row, conflicts: row.conflicts.map((other) => rows.find((item) => item.id === other)?.label || other) };
    }

    function describe(id, candidate) {
      if (!candidate || typeof candidate.code !== 'string' || !Array.isArray(candidate.modifiers)) return null;
      const binding = { ...candidate, modifiers: shortcutModifiers.filter((name) => candidate.modifiers.includes(name)) };
      const pageKey = (id === COMMAND_IDS.prevMessage || id === COMMAND_IDS.nextMessage) && /^Page(?:Up|Down)$/.test(binding.code);
      const ownDefault = !binding.secondCode && bindingsOverlap(binding, fallbacks.get(id));
      if (pageKey || ownDefault) {
        return { binding, local: true, issue: binding.secondCode ? 'unsupported-key' : null, conflicts: conflictNames(id, binding) };
      }
      let result;
      try { result = shortcuts?.describeBinding?.(binding); } catch { return null; }
      if (!result?.binding) return null;
      return { binding: result.binding, local: false, issue: result.issue || null, conflicts: conflictNames(id, result.binding) };
    }

    async function hostEdit(edit) {
      const revision = hostConfig()?.revision;
      if (!revision || !shortcuts?.edit) return { status: 'not-ready' };
      return shortcuts.edit(edit, revision);
    }

    // Stage a supplemental value while a native override still masks it. If the
    // revision check fails, roll back only our own write, preserving later edits.
    async function localEdit(id, next, nativeEdit) {
      if (pendingLocal.has(id)) return { status: 'stale' };
      const previous = readLocal(id);
      pendingLocal.add(id);
      try {
        writeLocal(id, next);
        const result = nativeEdit ? await hostEdit(nativeEdit) : { status: 'saved' };
        if (result.status !== 'saved' && JSON.stringify(readStored(id)) === JSON.stringify(next)) writeLocal(id, previous);
        return result;
      } catch {
        if (JSON.stringify(readStored(id)) === JSON.stringify(next)) {
          try { writeLocal(id, previous); } catch { /* storage remains unavailable */ }
        }
        return { status: 'write-failed' };
      } finally {
        pendingLocal.delete(id);
        publish();
      }
    }

    async function set(id, candidate) {
      if (!current(id).available) return { status: 'not-ready' };
      const info = candidate && describe(id, candidate);
      if (candidate && (!info || info.issue || info.conflicts.length)) return { status: 'conflict', issue: info?.issue, conflicts: info?.conflicts || [] };
      const binding = info?.binding || null;
      if (info?.local) {
        const row = hostRows().find((item) => item.id === id);
        const next = bindingsOverlap(binding, fallbacks.get(id)) ? undefined : binding;
        return localEdit(id, next, row?.modified ? { type: 'reset', id } : null);
      }
      return localEdit(id, undefined, { type: 'set', id, binding });
    }

    function reset(id) {
      if (!current(id).available) return Promise.resolve({ status: 'not-ready' });
      const localDefault = fallbacks.get(id);
      if (localDefault) {
        const conflicts = conflictNames(id, localDefault);
        if (conflicts.length) return Promise.resolve({ status: 'conflict', conflicts });
      }
      const native = !localDefault || hostRows().find((row) => row.id === id)?.modified;
      return localEdit(id, undefined, native ? { type: 'reset', id } : null);
    }

    function hostChanged() {
      // A rebind/clear in DSH's own settings replaces an earlier Page-key override.
      for (const id of [COMMAND_IDS.prevMessage, COMMAND_IDS.nextMessage]) {
        if (!pendingLocal.has(id) && hostRows().some((row) => row.id === id && row.modified)) {
          try { writeLocal(id, undefined); } catch { /* the native binding still takes precedence */ }
        }
      }
      publish();
    }
    const unsubscribe = shortcuts?.catalog?.subscribe?.(hostChanged);
    const unsubscribeFixed = shortcuts?.fixedCatalog?.subscribe?.(publish);
    const storageChange = (event) => {
      if (event.key === null) {
        cachedLocal.clear();
      } else {
        if (!event.key?.startsWith(prefix)) return;
        const id = event.key.slice(prefix.length);
        if (!fallbacks.has(id)) return;
        cachedLocal.delete(id);
      }
      publish();
    };
    const win = typeof window === 'undefined' ? null : window;
    win?.addEventListener?.('storage', storageChange);
    hostChanged();
    function recording(active) {
      const previous = recorders;
      recorders = Math.max(0, recorders + (active ? 1 : -1));
      if (Boolean(previous) !== Boolean(recorders) && shortcuts?.recording) {
        const enable = recorders > 0;
        nativeRecording = nativeRecording.catch(() => {}).then(() => shortcuts.recording(enable));
      }
      return nativeRecording;
    }
    return {
      entry, candidate: current, describe, set, reset, recording,
      isRecording: () => recorders > 0,
      allowsPlain: () => runtime === 'desktop' && platform !== 'linux',
      subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
      dispose() {
        unsubscribe?.();
        unsubscribeFixed?.();
        win?.removeEventListener?.('storage', storageChange);
        if (recorders > 0) { recorders = 1; Promise.resolve(recording(false)).catch(() => {}); }
        listeners.clear();
      },
    };
  }

  /** Keep the host's key names and separators. Two ordinary keys are held together. */
  function shortcutKeyText(entry) {
    const binding = entry?.binding;
    const keys = entry?.keys;
    if (Array.isArray(keys) && keys.length) {
      const labels = binding?.secondCode && keys.length >= 2
        ? [...keys.slice(0, -2), keys.slice(-2).join(' ')] : keys;
      const compact = keys.includes('+') || keys.some((key) => /^[⌃⌥⇧⌘]$/u.test(key));
      return labels.join(compact ? '' : ' ');
    }
    if (!binding?.code) return '';
    const codes = [binding.code, binding.secondCode].filter(Boolean).map((code) => code.replace(/^(Key|Digit)(?=.$)/u, ''));
    const names = { control: 'Ctrl', alt: 'Alt', shift: 'Shift', meta: 'Meta', primary: 'Mod' };
    return [...(binding.modifiers || []).map((modifier) => names[modifier] || modifier), codes.join(' ')].join('+');
  }

  function shortcutProblem(info, t) {
    if (info?.issue) {
      const known = ['reserved', 'unsupported-browser', 'modifier-required', 'unsupported-key'];
      return t(known.includes(info.issue) ? `keys.issue.${info.issue}` : 'keys.unavailable');
    }
    if (info?.conflicts?.length) return formatText(t, 'keys.conflict', { names: info.conflicts.join(', ') });
    return '';
  }

  /** One recorder per tool page. Both render helpers return native buttons in the calling component's tree. */
  function useShortcutEditor(React, preferences, disabledHint, t) {
    const h = React.createElement;
    const instance = React.useId();
    const [, refresh] = React.useState(0);
    const [recordingId, setRecordingId] = React.useState(null);
    const [readyId, setReadyId] = React.useState(null);
    const [errors, setErrors] = React.useState({});
    const mounted = React.useRef(true);
    const writes = React.useRef(new Set());
    const buttons = React.useRef(new Map());
    const canEdit = (id) => {
      const entry = preferences?.entry(id);
      return !disabledHint && !!entry && entry.available !== false;
    };
    const canRecord = recordingId !== null && canEdit(recordingId);

    React.useEffect(() => {
      mounted.current = true;
      return () => { mounted.current = false; };
    }, []);
    React.useEffect(() => preferences?.subscribe(() => refresh((value) => value + 1)), [preferences]);

    function report(id, text) {
      if (mounted.current) setErrors((current) => ({ ...current, [id]: text }));
    }

    async function save(id, operation) {
      if (!canEdit(id) || writes.current.has(id)) return;
      writes.current.add(id);
      report(id, '');
      let result;
      try {
        result = await operation();
      } catch {
        // A rejected bridge request leaves the current shortcut in place.
      }
      writes.current.delete(id);
      if (result?.status === 'saved') {
        if (mounted.current) refresh((value) => value + 1);
      } else {
        report(id, shortcutProblem(result, t) || t('keys.failed'));
      }
    }

    function assign(id, binding) {
      let info;
      try {
        info = preferences.describe(id, binding);
      } catch {
        // Some host versions throw for unsupported physical codes.
      }
      const problem = shortcutProblem(info, t);
      if (problem || !info?.binding) {
        report(id, problem || t('keys.unavailable'));
        return false;
      }
      void save(id, () => preferences.set(id, info.binding));
      return true;
    }

    React.useEffect(() => {
      if (recordingId === null) return undefined;
      const doc = typeof document !== 'undefined' ? document : null;
      const win = typeof window !== 'undefined' ? window : null;
      if (!canRecord || !doc?.addEventListener) {
        setRecordingId(null);
        return undefined;
      }
      let active = true;
      let ready = false;
      let candidate = null;
      const held = new Set();
      let rejected = false;
      const cancel = () => {
        active = false;
        report(recordingId, '');
        setRecordingId(null);
      };
      const consume = (event) => {
        event.preventDefault?.();
        event.stopPropagation?.();
      };
      const modifierKey = /^(Control|Alt|Shift|Meta)(Left|Right)$/u;
      const composing = (event) => event.isComposing || event.keyCode === 229 || event.key === 'Process' || event.getModifierState?.('AltGraph');
      let deadKey = false;
      const discard = () => {
        candidate = null;
        held.clear();
        rejected = false;
        deadKey = false;
      };
      const onDown = (event) => {
        if (!active || !event || event.defaultPrevented) return;
        if (composing(event)) {
          discard();
          return;
        }
        const { code } = event;
        if ((event.key === 'Escape' || code === 'Escape') && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
          consume(event);
          cancel();
          return;
        }
        if (!code) return;
        const commandDeadKey = code === 'KeyN' && event.altKey && event.metaKey && !event.ctrlKey && !event.shiftKey;
        if (event.key === 'Dead' && !commandDeadKey) {
          discard();
          deadKey = true;
          return;
        }
        if (deadKey) {
          deadKey = false;
          return;
        }
        consume(event);
        if (!ready || event.repeat) return;
        if (modifierKey.test(code)) {
          discard();
          return;
        }
        held.add(code);
        if (rejected) return;
        const modifiers = [];
        if (event.ctrlKey) modifiers.push('control');
        if (event.altKey) modifiers.push('alt');
        if (event.shiftKey) modifiers.push('shift');
        if (event.metaKey) modifiers.push('meta');
        if (held.size > 2 || (!modifiers.length && !preferences.allowsPlain?.())) {
          rejected = true;
          candidate = null;
          report(recordingId, t(held.size > 2 ? 'keys.tooMany' : 'keys.needModifier'));
          return;
        }
        const [firstCode, secondCode] = held;
        candidate = secondCode ? { code: firstCode, secondCode, modifiers } : { code: firstCode, modifiers };
        report(recordingId, '');
      };
      const onUp = (event) => {
        if (!active || !event) return;
        if (event.defaultPrevented || composing(event)) {
          discard();
          return;
        }
        const { code } = event;
        const released = held.delete(code);
        const modifier = modifierKey.exec(code);
        if (!released && !modifier) return;
        consume(event);
        // On macOS the Command release may be the only keyup delivered for the chord.
        const releasedModifier = modifier?.[1].toLowerCase();
        if (candidate && (released || candidate.modifiers.includes(releasedModifier))) {
          const binding = candidate;
          candidate = null;
          rejected = true;
          if (assign(recordingId, binding)) {
            active = false;
            setRecordingId(null);
          }
        }
        if (!held.size || releasedModifier === 'meta') discard();
      };
      doc.addEventListener('keydown', onDown, true);
      doc.addEventListener('keyup', onUp, true);
      doc.addEventListener('compositionstart', discard, true);
      win?.addEventListener?.('blur', cancel);
      const confirmed = () => {
        if (!active) return;
        ready = true;
        setReadyId(recordingId);
      };
      const failed = () => {
        if (!active) return;
        active = false;
        report(recordingId, t('keys.recordingFailed'));
        setRecordingId(null);
      };
      try {
        const acknowledgment = preferences.recording(true);
        if (acknowledgment?.then) acknowledgment.then(confirmed, failed);
        else confirmed();
      } catch {
        queueMicrotask(failed);
      }
      return () => {
        active = false;
        doc.removeEventListener('keydown', onDown, true);
        doc.removeEventListener('keyup', onUp, true);
        doc.removeEventListener('compositionstart', discard, true);
        win?.removeEventListener?.('blur', cancel);
        // Release even while activation is in flight. Preferences orders the bridge calls.
        const releaseFailed = () => report(recordingId, t('keys.recordingReleaseFailed'));
        try { preferences.recording(false)?.catch(releaseFailed); }
        catch { queueMicrotask(releaseFailed); }
      };
    }, [recordingId, canRecord, preferences, t]);

    function control(id, label, options = {}) {
      const entry = preferences?.entry(id);
      const unavailable = !entry || entry.available === false;
      const reason = disabledHint || (unavailable ? t('keys.unavailable') : '');
      const disabled = Boolean(reason);
      const busy = writes.current.has(id);
      const recording = canRecord && recordingId === id;
      const keys = shortcutKeyText(entry);
      const recordText = readyId === id ? 'keys.recording' : 'keys.preparing';
      let text = keys || t('keys.unbound');
      if (recording) text = t(recordText);
      else if (!keys && unavailable) text = t(disabledHint ? 'tools.status.disabled' : 'keys.unavailable');
      const problem = errors[id] || (!recording && shortcutProblem(entry, t));
      const feedback = disabledHint ? '' : problem || (recording ? t('keys.recordingHint') : '');
      const messageId = `dnt-keys-${instance}-${id}`;
      const describedBy = [options.describedBy, feedback && messageId].filter(Boolean).join(' ') || undefined;
      const change = (action, title, glyph, run) => h('button', {
        key: action,
        type: 'button',
        className: 'dnt-icon-button',
        'data-shortcut-action': action,
        disabled: disabled || busy,
        title: reason || title,
        'aria-label': `${label} · ${title}`,
        'aria-describedby': describedBy,
        onClick: () => {
          if (disabled || writes.current.has(id)) return;
          // Clear, reset and assign may disappear as soon as their value changes.
          buttons.current.get(id)?.focus?.();
          run();
        },
      }, glyph);
      const suggested = options.assign?.binding;
      const binding = entry?.binding;
      const assigned = suggested && binding?.code === suggested.code && binding.secondCode === suggested.secondCode
        && binding.modifiers.length === suggested.modifiers.length && binding.modifiers.every((modifier) => suggested.modifiers.includes(modifier));
      return h('span', { key: id, className: options.className || 'dnt-field-control', role: 'group', 'aria-label': label, 'aria-busy': busy, 'data-shortcut-id': id },
        h('button', {
          type: 'button',
          className: 'dnt-key',
          'data-shortcut-action': 'record',
          ref: (node) => { if (node) buttons.current.set(id, node); else buttons.current.delete(id); },
          disabled,
          'aria-disabled': disabled || busy,
          title: reason || t(recording ? 'keys.recordingHint' : 'keys.record'),
          'aria-label': `${label} · ${text} · ${t(recording ? 'keys.recordingHint' : 'keys.record')}`,
          'aria-describedby': describedBy,
          'aria-pressed': recording,
          onClick: () => {
            if (disabled || writes.current.has(id)) return;
            report(id, '');
            setReadyId(null);
            setRecordingId(recording ? null : id);
          },
          onBlur: () => {
            if (recording) {
              report(id, '');
              setRecordingId(null);
            }
          },
        }, text),
        !recording && (keys || binding) ? change('clear', t('keys.clear'), '✕', () => save(id, () => preferences.set(id, null))) : null,
        !recording && entry?.modified ? change('reset', t('keys.reset'), '↺', () => save(id, () => preferences.reset(id))) : null,
        !recording && suggested && !assigned ? change('assign', options.assign.label, '#', () => assign(id, suggested)) : null,
        feedback ? h('span', { id: messageId, className: problem ? 'dnt-error' : 'dnt-hint', role: 'status' }, feedback) : null,
      );
    }

    function row(id, label, options = {}) {
      return settingsField(h, id, label, options.description, control(id, label, options));
    }
    return { control, row };
  }

  /**
   * Toolset card: the single configuration slot a bundle gets, rendered as a list
   * of tools plus one page per tool.
   *
   * The host keys `plugins.bundle.config` by package name, so a bundle cannot
   * register one card per capability. This card owns the extra level instead:
   * list ⇄ tool page, with every tool described by a definition object
   * (`{ id, titleKey, descKey, summaryKey, summaryVars, status, subscribe, Settings }`).
   */

  const ICON_PATHS = {
    basic: 'M2 4.5h12v7H2zM4.5 7h.8m1.8 0h.8m1.8 0h.8m-5 2.3h5',
    'nav-history': 'M8 3.2a4.8 4.8 0 1 1-4.6 3.4M3.2 3.6v3.2h3.2',
    'model-presets': 'M3 4.6h10M3 8h10M3 11.4h10M6 3.2v2.8M10.4 6.6v2.8M5.2 10v2.8',
    'session-marks': 'M4 2.6h8v10.8L8 10.7l-4 2.7V2.6Z',
  };

  /** One stroke icon per known tool id, with a neutral fallback. */
  function createToolIcon(React, id) {
    const h = React.createElement;
    const path = ICON_PATHS[id] || 'M8 4.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Z';
    return function ToolIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: 16,
          height: 16,
          'aria-hidden': 'true',
          focusable: 'false',
          style: { display: 'block' },
        },
        h('path', {
          d: path,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      );
    };
  }

  /**
   * Hide a surface while its tool is off, without unregistering the slot: the
   * shell keeps the seat warm and the surface returns when the tool is back on.
   */
  function createToolGate(React, Component, gate) {
    const h = React.createElement;
    return function GatedTool(props) {
      const [enabled, setEnabled] = React.useState(() => gate.enabled());
      React.useEffect(() => gate.subscribe(() => setEnabled(gate.enabled())), []);
      if (!enabled) return null;
      return h(Component, props);
    };
  }

  function sortTools(tools) {
    return (Array.isArray(tools) ? tools : [])
      .filter((tool) => tool && typeof tool.id === 'string' && tool.id !== '')
      .slice()
      .sort((left, right) => (left.order || 0) - (right.order || 0));
  }

  function statusClass(status) {
    if (status === 'disabled') return 'dnt-status-disabled';
    if (status === 'needs-config') return 'dnt-status-needs-config';
    if (status === 'unavailable') return 'dnt-status-unavailable';
    return 'dnt-status-running';
  }

  function toolSummary(t, tool) {
    if (!tool) return '';
    const key = typeof tool.summaryKey === 'function' ? tool.summaryKey() : tool.summaryKey;
    if (typeof key !== 'string' || key === '') return '';
    const vars = typeof tool.summaryVars === 'function' ? tool.summaryVars() : {};
    return formatText(t, key, vars);
  }

  function createToolsetCard(React, options) {
    const h = React.createElement;
    const opts = options || {};
    const tools = sortTools(opts.tools);
    const store = opts.store || null;
    const fallbackT = typeof opts.t === 'function' ? opts.t : (key) => key;
    const ToolSwitch = createSettingsSwitch(React);
    const defaultView = opts.initialView || LIST_VIEW;
    const useRef = typeof React.useRef === 'function' ? React.useRef : (value) => ({ current: value });

    return function ToolsetCard(props) {
      // The card binds its own translator: the host's `t` seat is not this
      // plugin's key domain, and these dictionaries are flat key -> string maps.
      const t = fallbackT;
      // `initialView` is both the deep-link seam and how the tests render one page
      // directly; the host passes no such prop today.
      const [view, setView] = React.useState((props && props.initialView) || defaultView);
      const [, bump] = React.useState(0);
      const backRef = useRef(null);
      const rowRefs = useRef(null);
      if (rowRefs.current === null || rowRefs.current === undefined) rowRefs.current = new Map();
      const lastToolRef = useRef(null);

      const refresh = () => bump((value) => value + 1);

      React.useEffect(() => {
        const offs = [];
        if (store) offs.push(store.subscribe(refresh));
        for (const tool of tools) {
          if (typeof tool.subscribe === 'function') offs.push(tool.subscribe(refresh));
        }
        return () => {
          for (const off of offs) {
            try {
              if (typeof off === 'function') off();
            } catch (error) {
              // ignore
            }
          }
        };
      }, []);

      const activeTool = isToolView(view)
        ? tools.find((item) => item.id === view.id) || null
        : null;
      const strayView = isToolView(view) && activeTool === null;

      // A stale deep link (or a tool removed by an upgrade) falls back to the list
      // so the card can never sit in a page that renders the list but swallows Esc.
      React.useEffect(() => {
        if (strayView) setView(LIST_VIEW);
      }, [strayView]);

      // Focus follows the view: the page's Back control on open, the row we came
      // from on return. Without this, keyboard users restart from the page top.
      React.useEffect(() => {
        if (activeTool !== null) {
          const node = backRef.current;
          if (node && typeof node.focus === 'function') node.focus();
          return;
        }
        const id = lastToolRef.current;
        if (id === null || id === undefined) return;
        lastToolRef.current = null;
        const node = rowRefs.current.get(id);
        if (node && typeof node.focus === 'function') node.focus();
      }, [view, activeTool]);

      // Bubble from the page so the model picker and shortcut recorder can use
      // the first Escape. A plain Escape elsewhere returns to the tools list.
      const backOnEscape = (event) => {
        if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.nativeEvent?.isComposing) return;
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        const target = event.target;
        if (target?.closest?.('input, textarea, [contenteditable="true"]')) target.blur();
        event.preventDefault();
        event.stopPropagation();
        setView(LIST_VIEW);
      };

      const openTool = (id) => {
        lastToolRef.current = id;
        setView((current) => nextView(current, { type: 'open', id }));
      };

      const isEnabled = (tool) => (store ? store.getEnabled(tool.id) : true);
      const toggle = (tool) => (value) => {
        if (store) store.setEnabled(tool.id, value);
      };

      const statusNode = (tool, enabled) => {
        const status = resolveStatus(tool, enabled);
        return h(
          'span',
          { className: `dnt-status ${statusClass(status)}` },
          h('span', { className: 'dnt-dot', 'aria-hidden': 'true' }),
          h('span', { className: 'dnt-status-text' }, formatText(t, statusLabelKey(status))),
        );
      };

      const switchFor = (tool) => h(ToolSwitch, {
        checked: isEnabled(tool),
        disabled: tool.alwaysOn === true,
        label: formatText(t, tool.alwaysOn ? 'tools.alwaysOn' : 'tools.switchNamed', { name: formatText(t, tool.titleKey) }),
        onChange: toggle(tool),
      });

      if (activeTool !== null) {
        const enabled = isEnabled(activeTool);
        const Icon = typeof activeTool.Icon === 'function'
          ? activeTool.Icon
          : createToolIcon(React, activeTool.id);
        const Settings = typeof activeTool.Settings === 'function' ? activeTool.Settings : null;
        const desc = typeof activeTool.descKey === 'string' ? formatText(t, activeTool.descKey) : '';
        return h(
          'section',
          {
            className: 'dnt-card',
            'data-dsh-nav-history': 'toolset',
            'data-view': 'tool',
            'aria-label': formatText(t, activeTool.titleKey),
            onKeyDown: backOnEscape,
          },
          h(
            'div',
            { className: 'dnt-crumb' },
            h(
              'button',
              {
                type: 'button',
                className: 'dnt-back',
                ref: (node) => {
                  backRef.current = node;
                },
                onClick: () => setView((current) => nextView(current, { type: 'back' })),
              },
              h('span', { className: 'dnt-chev', 'aria-hidden': 'true' }),
              formatText(t, 'tools.back'),
            ),
          ),
          h(
            'div',
            { className: 'dnt-tool-head' },
            h('span', { className: 'dnt-icon' }, h(Icon, null)),
            h(
              'div',
              { className: 'dnt-tool-text' },
              h('h3', { className: 'dnt-title' }, formatText(t, activeTool.titleKey)),
              desc === '' ? null : h('p', { className: 'dnt-desc' }, desc),
            ),
            h(
              'div',
              { className: 'dnt-tool-actions' },
              statusNode(activeTool, enabled),
              switchFor(activeTool),
            ),
          ),
          Settings
            ? h(
              'div',
              { className: 'dnt-body' },
              h(Settings, {
                store,
                toolId: activeTool.id,
                shortcutPreferences: opts.shortcutPreferences,
                shortcutT: t,
                shortcutDisabledHint: enabled ? undefined : formatText(t, 'tools.disabledShortcuts'),
              }),
            )
            : null,
        );
      }

      const count = tools.length;
      const runningCount = tools.reduce(
        (total, tool) => total + (resolveStatus(tool, isEnabled(tool)) === 'running' ? 1 : 0),
        0,
      );
      return h(
        'section',
        {
          className: 'dnt-card',
          'data-dsh-nav-history': 'toolset',
          'data-view': 'list',
          'aria-label': formatText(t, 'tools.title'),
        },
        h(
          'header',
          { className: 'dnt-head' },
          h('div', { className: 'dnt-tool-text' },
            h('h3', { className: 'dnt-title' }, formatText(t, 'tools.title')),
            h('p', { className: 'dnt-desc' }, formatText(t, 'tools.desc')),
          ),
          h(
            'span',
            { className: 'dnt-count' },
            formatText(t, 'tools.count', { count, enabled: runningCount }),
          ),
        ),
        h(
          'ul',
          { className: 'dnt-list' },
          ...tools.map((tool) => {
            const enabled = isEnabled(tool);
            const Icon = typeof tool.Icon === 'function' ? tool.Icon : createToolIcon(React, tool.id);
            const summary = toolSummary(t, tool);
            const title = formatText(t, tool.titleKey);
            return h(
              'li',
              {
                key: tool.id,
                className: 'dnt-row',
                onClick: () => openTool(tool.id),
              },
              h(
                'button',
                {
                  type: 'button',
                  className: 'dnt-row-main',
                  ref: (node) => {
                    if (node) rowRefs.current.set(tool.id, node);
                    else rowRefs.current.delete(tool.id);
                  },
                  'aria-label': [title, summary, formatText(t, 'tools.open')]
                    .filter((part) => part !== '')
                    .join(' · '),
                  onClick: (event) => {
                    if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
                    openTool(tool.id);
                  },
                },
                h('span', { className: 'dnt-icon' }, h(Icon, null)),
                h(
                  'span',
                  { className: 'dnt-text' },
                  h('span', { className: 'dnt-name' }, title),
                  summary === '' ? null : h('span', { className: 'dnt-summary' }, summary),
                ),
              ),
              h(
                'div',
                { className: 'dnt-aside' },
                statusNode(tool, enabled),
                switchFor(tool),
                h('span', { className: 'dnt-chev', 'aria-hidden': 'true' }),
              ),
            );
          }),
        ),
      );
    };
  }

  function createNavHistory(options) {
    const limit = typeof options.limit === 'number' && options.limit > 0 ? options.limit : LIMIT;
    const entries = [];
    let index = -1;
    let applying = null;
    let snapshot = null;
    let maxVisible = clampVisible(options.maxVisible);
    let entryWidth = clampEntryWidth(options.entryWidth);
    const listeners = new Set();

    function current() {
      const location = options.readLocation() || {};
      return {
        panelId: location.panelId === undefined ? null : location.panelId,
        sessionId: isNonEmptyString(location.sessionId) ? location.sessionId : null,
      };
    }

    function describe(entry) {
      if (entry === null || entry === undefined) return '';
      if (entry.panelId !== null) {
        try {
          return options.panelLabel(entry.panelId) || '';
        } catch (error) {
          return '';
        }
      }
      if (entry.sessionId !== null) {
        try {
          return options.sessionLabel(entry.sessionId) || '';
        } catch (error) {
          return '';
        }
      }
      return '';
    }

    /** Entries currently shown in the bar: the current page plus neighbours. */
    function windowItems() {
      if (entries.length === 0) return [];
      if (maxVisible <= 1) {
        const entry = entries[index];
        if (entry === undefined) return [];
        return [{ index, label: describe(entry), kind: entry.panelId !== null ? 'panel' : 'session', active: true }];
      }
      const half = Math.floor((maxVisible - 1) / 2);
      const start = Math.max(0, Math.min(index - half, entries.length - maxVisible));
      const end = Math.min(entries.length, start + maxVisible);
      const items = [];
      for (let cursor = start; cursor < end; cursor += 1) {
        const entry = entries[cursor];
        if (entry === undefined) continue;
        items.push({
          index: cursor,
          label: describe(entry),
          kind: entry.panelId !== null ? 'panel' : 'session',
          active: cursor === index,
        });
      }
      return items;
    }

    function publish(force) {
      const location = current();
      const top = entries[index];
      const items = windowItems();
      const next = {
        index,
        length: entries.length,
        canBack: index > 0,
        canForward: index >= 0 && index + 1 < entries.length,
        label: describe(top),
        kind: location.panelId !== null ? 'panel' : 'session',
        panelId: location.panelId,
        sessionId: location.sessionId,
        maxVisible,
        entryWidth,
        items,
      };
      const signature = items.map((item) => `${item.index}:${item.active ? 1 : 0}:${item.label}`).join('|');
      if (
        !force &&
        snapshot !== null &&
        snapshot.index === next.index &&
        snapshot.length === next.length &&
        snapshot.canBack === next.canBack &&
        snapshot.canForward === next.canForward &&
        snapshot.label === next.label &&
        snapshot.kind === next.kind &&
        snapshot.maxVisible === next.maxVisible &&
        snapshot.entryWidth === next.entryWidth &&
        snapshot.signature === signature
      ) {
        return;
      }
      next.signature = signature;
      snapshot = next;
      for (const listener of [...listeners]) {
        try {
          listener();
        } catch (error) {
          console.error('[nav-history] subscriber failed:', error);
        }
      }
    }

    function persist() {
      if (typeof options.persist !== 'function') return;
      try {
        options.persist(entries.map((entry) => ({ panelId: entry.panelId, sessionId: entry.sessionId, at: entry.at })), index);
      } catch (error) {
        console.warn('[nav-history] history persist failed:', error);
      }
    }

    function push(location) {
      if (location.sessionId === null && location.panelId === null) return false;
      const top = entries[index];
      if (top !== undefined && entryKey(top) === entryKey(location)) return false;
      if (index < entries.length - 1) entries.splice(index + 1);
      entries.push({ panelId: location.panelId, sessionId: location.sessionId, at: Date.now() });
      index = entries.length - 1;
      while (entries.length > limit) {
        entries.shift();
        index -= 1;
      }
      if (index < 0) index = 0;
      persist();
      return true;
    }

    /** Record the actual landing of a restore on its own entry, keeping the cursor. */
    function rewriteEntry(entry, landing) {
      const at = entries.indexOf(entry);
      if (at < 0) return;
      entries[at] = { panelId: landing.panelId, sessionId: landing.sessionId, at: entry.at };
      persist();
    }

    function onChange() {
      // Notifications fired synchronously during a restore are that restore's
      // own intermediate states (the session write precedes the panel write);
      // recording them would create phantom entries.
      if (applying !== null) return;
      const pushed = push(current());
      if (!pushed) publish();
      else publish(true);
    }

    function applyEntry(entry) {
      applying = entryKey(entry);
      let failure = null;

      try {
        const before = current();
        if (entry.sessionId !== null && before.sessionId !== entry.sessionId) {
          options.openSession(entry.sessionId);
        }
        if (entry.panelId !== null) {
          options.selectPanel(entry.panelId);
        } else if (before.panelId !== null) {
          // Back to a conversation entry while a whole-page panel is showing:
          // `selectPanel(null)` returns to the conversation view.
          options.selectPanel(null);
        }
      } catch (error) {
        failure = error;
      }

      const expected = entryKey(entry);
      const landing = current();
      applying = null;

      if (failure !== null) {
        console.warn('[nav-history] restore failed:', failure);
        const at = entries.indexOf(entry);
        if (at >= 0) {
          entries.splice(at, 1);
          if (index > at) index -= 1;
          else if (index === at) index = Math.max(0, at - 1);
          if (index >= entries.length) index = entries.length - 1;
          persist();
        }
        if (typeof options.onError === 'function') options.onError(failure);
        return;
      }

      if (entryKey(landing) !== expected) {
        // The restore landed on a nearby location (for example a panel entry
        // recorded before any session was selected). Keep the cursor on this
        // entry and store the real landing: appending a new entry here would
        // jump the cursor to the end and silently keep the forward branch.
        rewriteEntry(entry, landing);
      }
    }

    function back() {
      if (index <= 0) return false;
      index -= 1;
      const target = entries[index];
      applyEntry(target);
      publish(true);
      return true;
    }

    function forward() {
      if (index < 0 || index + 1 >= entries.length) return false;
      index += 1;
      applyEntry(entries[index]);
      publish(true);
      return true;
    }

    /** Jump directly to one history position (a bar chip, or a config-driven move). */
    function jumpTo(target) {
      if (!Number.isInteger(target) || target < 0 || target >= entries.length || target === index) return false;
      index = target;
      applyEntry(entries[index]);
      publish(true);
      return true;
    }

    /** Clamp and apply a new visible-entry preference; persisted by the caller. */
    function persistPreferences() {
      if (typeof options.persistSettings !== 'function') return;
      try {
        options.persistSettings({ maxVisible, entryWidth });
      } catch (error) {
        console.warn('[nav-history] settings persist failed:', error);
      }
    }

    function setMaxVisible(value) {
      const next = clampVisible(value);
      if (next === maxVisible) return false;
      maxVisible = next;
      publish(true);
      persistPreferences();
      return true;
    }

    function getMaxVisible() {
      return maxVisible;
    }

    /** Clamp and apply a new per-entry maximum width in pixels. */
    function setEntryWidth(value) {
      const next = clampEntryWidth(value);
      if (next === entryWidth) return false;
      entryWidth = next;
      publish(true);
      persistPreferences();
      return true;
    }

    function getEntryWidth() {
      return entryWidth;
    }

    function load() {
      if (typeof options.load !== 'function') return;
      try {
        const saved = options.load();
        if (!saved || !Array.isArray(saved.entries)) return;
        const now = Date.now();
        const restored = [];
        for (const raw of saved.entries) {
          if (!raw || typeof raw !== 'object') continue;
          const panelId = raw.panelId === undefined ? null : raw.panelId;
          const sessionId = isNonEmptyString(raw.sessionId) ? raw.sessionId : null;
          if (panelId !== null && !isNonEmptyString(panelId)) continue;
          if (panelId === null && sessionId === null) continue;
          if (typeof raw.at === 'number' && now - raw.at > ENTRY_TTL_MS) continue;
          restored.push({ panelId, sessionId, at: typeof raw.at === 'number' ? raw.at : now });
        }
        const kept = restored.slice(-limit);
        if (kept.length === 0) return;
        entries.length = 0;
        entries.push(...kept);
        const savedIndex = Number.isInteger(saved.index) ? saved.index : kept.length - 1;
        index = Math.min(Math.max(savedIndex, 0), entries.length - 1);
      } catch (error) {
        console.warn('[nav-history] history load failed:', error);
      }
    }

    function start() {
      load();
      const location = current();
      if (entries.length === 0) push(location);
      else {
        const top = entries[index];
        if (top === undefined || entryKey(top) !== entryKey(location)) push(location);
      }
      publish(true);
    }

    return {
      start,
      onChange,
      refresh: () => publish(),
      back,
      forward,
      jumpTo,
      setMaxVisible,
      getMaxVisible,
      setEntryWidth,
      getEntryWidth,
      getSnapshot: () => {
        if (snapshot === null) publish(true);
        return snapshot;
      },
      subscribe(listener) {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      // Exposed for diagnostics/tests.
      entries: () => entries.map((entry) => ({ ...entry })),
      index: () => index,
    };
  }

  /**
   * Conversation-level navigation between user messages (previous/next turn).
   *
   * Primary path: activate the neighbouring mark of DSH's own TurnNavigator rail.
   * Clicking a mark calls the chat package's internal viewport navigation, which
   * aligns precisely, updates the reading position and fetches older history for
   * unloaded turns. The rail hides itself in narrow layouts (its stylesheet uses
   * `@container (width<=900px) { .frame { display:none } }`), which is exactly
   * what happens when a sidebar is open, so a fallback is required.
   *
   * Fallback path: scroll the transcript itself. The chat list publishes one
   * `[data-chat-turn="N"]` row per turn inside `[data-conversation-scroll]`;
   * geometry tells us which turn crosses the viewport's top edge, and the next
   * row is aligned below it. It cannot fetch unloaded turns, but it keeps the
   * shortcut working when the rail is not painted.
   *
   * DOM contract used here (stable attributes, no private client service):
   *   nav > button[data-index]          turn rail marks, in turn order
   *   button[aria-current="true"]       mark of the turn currently in view
   *   [data-conversation-scroll]        transcript scrollport
   *   [data-chat-turn="N"]              one transcript row per turn
   */

  const NAV_SELECTOR = 'nav';
  const MARK_SELECTOR = 'button[data-index]';
  const ACTIVE_ATTRIBUTE = 'aria-current';
  const SCROLLPORT_SELECTOR = '[data-conversation-scroll]';
  const TURN_ROW_SELECTOR = '[data-chat-turn]';
  const ALIGN_OFFSET = 24;
  /**
   * DSH's TurnNavigator treats the turn crossing this line as active: 20% of the
   * viewport, capped at 96px. A short turn can therefore be finished at the top
   * edge while the rail already highlights the next turn.
   */
  const READING_LINE_RATIO = 0.2;
  const READING_LINE_MAX = 96;
  /** DSH pins the active turn to the latest one this close to the transcript floor. */
  const NEAR_BOTTOM_PX = 25;
  /** Sub-pixel geometry must not hide a turn start that is a hair above the edge. */
  const START_EPSILON = 2;

  /**
   * Host bridge filled by apply(): `loadOlder()` asks the session service for the
   * previous page, the same method the chat's own "load earlier" button calls.
   * Calling it directly is far less fragile than guessing at the button's DOM.
   */
  let navigationHost = null;
  let pagingInFlight = false;

  function setMessageNavigationHost(host) {
    navigationHost = host;
  }

  function requestEarlierPage(surface, doc) {
    if (navigationHost !== null && typeof navigationHost.loadOlder === 'function') {
      try {
        if (navigationHost.loadOlder() === true) {
          console.info('[nav-history] message navigation: request earlier via session service');
          return true;
        }
      } catch (error) {
        // fall through to the button
      }
    }
    let button = findLoadOlderButton(doc, surface.scrollport);
    if (button === null) button = findLoadOlderButton(doc);
    if (button === null) {
      console.info('[nav-history] message navigation: no load-older control found');
      return false;
    }
    if (button.disabled === true) {
      console.info('[nav-history] message navigation: load-older control is disabled');
      return false;
    }
    try {
      button.click();
      console.info('[nav-history] message navigation: request earlier via DOM button');
    } catch (error) {
      return false;
    }
    return true;
  }

  function rectOf(element) {
    try {
      return element.getBoundingClientRect();
    } catch (error) {
      return null;
    }
  }

  function isRendered(element) {
    const rect = element === null || element === undefined ? null : rectOf(element);
    return rect !== null && rect.width > 0 && rect.height > 0;
  }

  // ------------------------------------------------------------------ turn rail

  /** Index of the mark to activate for one direction, or null at the rail's ends. */
  function pickAdjacentMark(indices, active, direction) {
    if (!Array.isArray(indices) || indices.length === 0 || !Number.isSafeInteger(active)) return null;
    const wanted = direction === 'up' ? active - 1 : active + 1;
    return indices.includes(wanted) ? wanted : null;
  }

  /** Locate the painted turn navigator rail and its mark buttons. */
  function findTurnRail(doc = typeof document === 'undefined' ? null : document) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return null;
    let navs;
    try {
      navs = [...doc.querySelectorAll(NAV_SELECTOR)];
    } catch (error) {
      return null;
    }
    for (const nav of navs) {
      if (!isRendered(nav)) continue;
      let buttons;
      try {
        buttons = [...nav.querySelectorAll(MARK_SELECTOR)];
      } catch (error) {
        continue;
      }
      if (buttons.length === 0) continue;
      const marks = [];
      for (const button of buttons) {
        const index = Number(button.getAttribute('data-index'));
        if (!Number.isSafeInteger(index)) continue;
        marks.push({ index, button });
      }
      if (marks.length === 0) continue;
      marks.sort((left, right) => left.index - right.index);
      return { nav, marks };
    }
    return null;
  }

  /** Native path: click the neighbouring rail mark, like a mouse click on it. */
  function navigateViaRail(direction, doc) {
    const rail = findTurnRail(doc);
    if (rail === null) return false;
    const active = rail.marks.find((mark) => mark.button.getAttribute(ACTIVE_ATTRIBUTE) === 'true');
    if (active === undefined) return false;
    const target = pickAdjacentMark(
      rail.marks.map((mark) => mark.index),
      active.index,
      direction,
    );
    if (target === null) return false;
    const mark = rail.marks.find((candidate) => candidate.index === target);
    if (mark === undefined || typeof mark.button.click !== 'function') return false;
    mark.button.click();
    return true;
  }

  /** Click the rail mark DSH already treats as the current turn (native snap-up). */
  function clickActiveMark(doc) {
    const rail = findTurnRail(doc);
    if (rail === null) return false;
    const active = rail.marks.find((mark) => mark.button.getAttribute(ACTIVE_ATTRIBUTE) === 'true');
    if (active === undefined || typeof active.button.click !== 'function') return false;
    active.button.click();
    return true;
  }

  /** Align the adjacent loaded turn start without trusting the rail's active mark. */
  function navigateAdjacentLoaded(surface, direction) {
    const row = pickTurnRow(surface, direction);
    return row === null ? false : scrollToTurnRow(surface, row);
  }

  // -------------------------------------------------------------- scroll fallback

  /** Turn whose row crosses the viewport's top edge. */
  function turnAtAnchor(rows, anchorY) {
    if (!Array.isArray(rows) || rows.length === 0) return null;
    for (const row of rows) {
      if (row.bottom > anchorY) return row.turn;
    }
    return rows[rows.length - 1].turn;
  }

  /** Nearest turn above/below the current one; null when there is nowhere to go. */
  function adjacentTurn(turns, current, direction) {
    if (!Array.isArray(turns) || turns.length === 0 || !Number.isSafeInteger(current)) return null;
    let candidate = null;
    for (const turn of turns) {
      if (direction === 'up') {
        if (turn < current) candidate = turn;
        else break;
      } else if (turn > current) {
        return turn;
      }
    }
    return direction === 'up' ? candidate : null;
  }

  /** Area of a port that is actually inside the viewport; larger wins. */
  function visibleArea(element) {
    const rect = rectOf(element);
    if (rect === null) return 0;
    const viewportWidth = typeof window !== 'undefined' && window.innerWidth ? window.innerWidth : rect.right;
    const viewportHeight = typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : rect.bottom;
    const width = Math.max(0, Math.min(rect.right, viewportWidth) - Math.max(rect.left, 0));
    const height = Math.max(0, Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0));
    return width * height;
  }

  /** Locate the visible transcript scrollport and its rendered turn rows. */
  function findChatSurface(doc = typeof document === 'undefined' ? null : document) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return null;
    let ports;
    try {
      ports = [...doc.querySelectorAll(SCROLLPORT_SELECTOR)];
    } catch (error) {
      return null;
    }
    const candidates = [];
    for (const scrollport of ports) {
      if (!isRendered(scrollport)) continue;
      const seen = new Set();
      const rows = [];
      for (const row of scrollport.querySelectorAll(TURN_ROW_SELECTOR)) {
        if (!isRendered(row)) continue;
        const turn = Number(row.getAttribute('data-chat-turn'));
        if (!Number.isSafeInteger(turn) || seen.has(turn)) continue;
        seen.add(turn);
        rows.push({ turn, row });
      }
      if (rows.length === 0) continue;
      rows.sort((left, right) => left.turn - right.turn);
      candidates.push({ scrollport, rows, area: visibleArea(scrollport) });
    }
    if (candidates.length === 0) return null;
    // Sidebar/rightbar panels can mount a second transcript; navigate the one
    // that actually occupies the viewport instead of the first DOM match.
    candidates.sort((left, right) => right.area - left.area);
    const chosen = candidates[0];
    return { scrollport: chosen.scrollport, rows: chosen.rows };
  }

  /** Turn row currently at the top of the scrollport. */
  function currentTurnOf(surface) {
    if (surface === null || surface === undefined) return null;
    const portRect = rectOf(surface.scrollport);
    if (portRect === null) return null;
    const anchorY = portRect.top + Math.min(ALIGN_OFFSET, Math.max(1, portRect.height * 0.1));
    const rows = surface.rows.map(({ turn, row }) => {
      const rect = rectOf(row);
      return { turn, top: rect === null ? 0 : rect.top, bottom: rect === null ? 0 : rect.bottom };
    });
    return turnAtAnchor(rows, anchorY);
  }

  /** The turn row whose range crosses the viewport's top edge. */
  function currentTurnRow(surface) {
    const turn = currentTurnOf(surface);
    if (turn === null) return null;
    return surface.rows.find((item) => item.turn === turn) ?? null;
  }

  /**
   * The turn the native rail treats as active. Reproduces the chat client's
   * reading line so a short top turn can be distinguished from the rail's mark.
   */
  function readingTurnOf(surface) {
    if (surface === null || surface === undefined || !Array.isArray(surface.rows) || surface.rows.length === 0) {
      return null;
    }
    const portRect = rectOf(surface.scrollport);
    if (portRect === null) return null;
    const height = typeof surface.scrollport.clientHeight === 'number'
      ? surface.scrollport.clientHeight
      : portRect.height;
    const line = portRect.top + Math.min(READING_LINE_MAX, height * READING_LINE_RATIO);
    let reading = surface.rows[0].turn;
    for (const item of surface.rows) {
      const rect = rectOf(item.row);
      if (rect === null) continue;
      if (rect.top > line) break;
      reading = item.turn;
    }
    return reading;
  }

  /** Whether the scrollport is close enough to the floor for DSH to pin the latest turn. */
  function nearBottom(surface, portRect) {
    const scrollport = surface.scrollport;
    const scrollTop = typeof scrollport.scrollTop === 'number' ? scrollport.scrollTop : 0;
    const height = typeof scrollport.clientHeight === 'number' ? scrollport.clientHeight : portRect.height;
    const scrollHeight = typeof scrollport.scrollHeight === 'number' ? scrollport.scrollHeight : null;
    if (scrollHeight === null || !Number.isFinite(scrollHeight) || !Number.isFinite(height)) return false;
    return Math.abs(Math.max(0, scrollHeight - height) - scrollTop) <= NEAR_BOTTOM_PX;
  }

  /**
   * The turn DSH highlights in its rail: the latest turn while following the
   * tail, otherwise the turn on its reading line. Navigation must not assume the
   * highlighted mark is the turn at the top edge.
   */
  function activeTurnOf(surface) {
    const reading = readingTurnOf(surface);
    if (reading === null) return null;
    const portRect = rectOf(surface.scrollport);
    if (portRect === null) return reading;
    if (nearBottom(surface, portRect)) return surface.rows[surface.rows.length - 1].turn;
    return reading;
  }

  /** Whether the turn's start has already scrolled above the viewport's top edge. */
  function turnStartAboveTop(surface, row = currentTurnRow(surface)) {
    if (surface === null || surface === undefined || row === null || row === undefined) return false;
    const portRect = rectOf(surface.scrollport);
    const rowRect = rectOf(row.row);
    if (portRect === null || rowRect === null) return false;
    return rowRect.top < portRect.top - START_EPSILON;
  }

  /** The row to land on for one direction, or null when the transcript has no such turn. */
  function pickTurnRow(surface, direction) {
    if (surface === null || surface === undefined || !Array.isArray(surface.rows) || surface.rows.length === 0) {
      return null;
    }
    const current = currentTurnOf(surface);
    if (current === null) return null;
    const target = adjacentTurn(surface.rows.map((item) => item.turn), current, direction);
    if (target === null) return null;
    return surface.rows.find((item) => item.turn === target) ?? null;
  }

  /** Scroll offset that aligns one turn row below the scrollport's top edge. */
  function turnStartScrollTop(surface, target) {
    if (surface === null || surface === undefined || target === null || target === undefined) return null;
    const port = surface.scrollport;
    const portRect = rectOf(port);
    const rowRect = rectOf(target.row);
    if (portRect === null || rowRect === null || typeof port.scrollTop !== 'number') return null;
    return Math.max(0, port.scrollTop + rowRect.top - portRect.top - ALIGN_OFFSET);
  }

  /** Align one turn row below the scrollport's top edge. */
  function scrollToTurnRow(surface, target) {
    const top = turnStartScrollTop(surface, target);
    if (top === null) return false;
    const port = surface.scrollport;
    try {
      if (typeof port.scrollTo === 'function') port.scrollTo({ top, behavior: 'smooth' });
      else port.scrollTop = top;
    } catch (error) {
      try {
        port.scrollTop = top;
      } catch (ignored) {
        return false;
      }
    }
    return true;
  }

  /**
   * The chat's own "load earlier" control, present while more history exists.
   * Pass the surface's scrollport to stay inside the chat we are navigating;
   * other mounted transcripts (for example a side conversation) must not answer.
   */
  function findLoadOlderButton(doc = typeof document === 'undefined' ? null : document, scope = null) {
    const root = scope !== null && scope !== undefined && typeof scope.querySelectorAll === 'function' ? scope : doc;
    if (!root || typeof root.querySelectorAll !== 'function') return null;
    // The control's own CSS-module class is the most direct marker: the hashed
    // prefix changes between builds, the `_older` suffix does not.
    try {
      for (const button of root.querySelectorAll('[class*="_older"] button')) {
        if (button && button.tagName === 'BUTTON') return button;
      }
    } catch (error) {
      // fall through
    }
    let flows;
    try {
      flows = [...root.querySelectorAll('[data-chat-flow]')];
    } catch (error) {
      return null;
    }
    for (const flow of flows) {
      const children = flow && flow.children ? [...flow.children] : [];
      for (const child of children) {
        if (!child || child.tagName !== 'DIV') continue;
        // Turn rows and their wrappers live below the control; stop there.
        if (typeof child.hasAttribute === 'function' && child.hasAttribute('data-chat-turn')) break;
        const kids = child.children ? [...child.children] : [];
        if (kids.length !== 1) continue;
        const button = kids[0];
        if (button && button.tagName === 'BUTTON') return button;
      }
    }
    // Last resort: the localized label, which every shipped locale spells out.
    try {
      for (const button of root.querySelectorAll('button')) {
        const text = typeof button.textContent === 'string' ? button.textContent.trim() : '';
        if (/加载更早|Load earlier|Load older|earlier history/i.test(text)) return button;
      }
    } catch (error) {
      // fall through
    }
    return null;
  }

  /**
   * Keep focus where the user left it. A synthetic click can leave the clicked
   * "load earlier" control as the active element in some Electron builds, and
   * the composer then stops receiving its shortcuts until the page is clicked.
   */
  function restoreFocus(doc, previous) {
    if (!previous || previous === doc.body) return;
    try {
      if (previous.isConnected === false) return;
      if (typeof previous.focus !== 'function') return;
      if (doc.activeElement === previous) return;
      previous.focus({ preventScroll: true });
    } catch (error) {
      // focus restoration is best-effort
    }
  }

  /** Snapshot for the console diagnostics of a message-navigation attempt. */
  function messageNavState(doc = typeof document === 'undefined' ? null : document) {
    const active = doc === null || doc === undefined ? null : doc.activeElement;
    const loadOlder = doc === null || doc === undefined ? null : findLoadOlderButton(doc);
    const surface = doc === null || doc === undefined ? null : findChatSurface(doc);
    return {
      hasFocus: doc !== null && doc !== undefined && typeof doc.hasFocus === 'function' ? doc.hasFocus() : null,
      active: active === null || active === undefined ? null : `${active.tagName ?? '?'}${active.className ? `.${String(active.className).split(' ')[0]}` : ''}`,
      rail: findTurnRail(doc) !== null,
      loadOlder: loadOlder === null ? null : loadOlder.disabled === true ? 'disabled' : 'enabled',
      scrollTop: surface === null ? null : surface.scrollport.scrollTop,
      turns: surface === null ? [] : surface.rows.map((item) => item.turn),
      atTurn: surface === null ? null : currentTurnOf(surface),
      readingTurn: surface === null ? null : readingTurnOf(surface),
    };
  }

  /**
   * After "load earlier" prepends a page, land on the immediate predecessor of
   * the turn that was at the top before the load. MutationObserver is only used
   * in a real document; tests may omit it.
   */
  function watchForPrependedTurn(doc, beforeTurn, onLanded, scope = null) {
    if (typeof MutationObserver === 'undefined') return;
    let flow = null;
    try {
      const root = scope !== null && scope !== undefined && typeof scope.querySelectorAll === 'function' ? scope : doc;
      flow = root.querySelectorAll('[data-chat-flow]')[0] ?? null;
    } catch (error) {
      flow = null;
    }
    if (flow === null) return;
    let observer = null;
    let timer = null;
    const stop = () => {
      if (observer !== null) {
        try {
          observer.disconnect();
        } catch (error) {
          // ignore
        }
        observer = null;
      }
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    };
    observer = new MutationObserver(() => {
      const surface = findChatSurface(doc);
      if (surface === null) return;
      const earlier = surface.rows.filter((item) => item.turn < beforeTurn);
      if (earlier.length === 0) return;
      stop();
      scrollToTurnRow(surface, earlier[earlier.length - 1]);
      if (typeof onLanded === 'function') onLanded();
    });
    observer.observe(flow, { childList: true, subtree: true });
    timer = setTimeout(stop, 15000);
  }

  /** At the earliest loaded turn: ask the chat to load one more page, then step. */
  function loadOlderAndStep(surface, doc) {
    if (pagingInFlight) return false;
    const beforeTurn = surface.rows[0].turn;
    const previousFocus = doc.activeElement ?? null;
    const requested = requestEarlierPage(surface, doc);
    if (!requested) return false;
    if (typeof MutationObserver !== 'undefined') {
      pagingInFlight = true;
      setTimeout(() => {
        pagingInFlight = false;
      }, 15000);
    }
    try {
      console.info('[nav-history] message navigation: requesting earlier page', { beforeTurn });
    } catch (error) {
      // diagnostics are optional
    }
    restoreFocus(doc, previousFocus);
    watchForPrependedTurn(doc, beforeTurn, () => {
      pagingInFlight = false;
      restoreFocus(doc, previousFocus);
    }, surface.scrollport);
    return true;
  }

  /** Fallback path: scroll the transcript when the rail is not painted. */
  function navigateViaScroll(direction, doc) {
    const surface = findChatSurface(doc);
    if (surface === null) return false;
    // A zero scroll offset is the top of the transcript. Rows still rendered
    // above the viewport (or stale geometry after a history prepend) must not be
    // "scrolled to" — there is nowhere to go, so ask for the previous page.
    if (direction === 'up' && surface.scrollport.scrollTop <= 0) {
      try {
        console.info('[nav-history] message navigation: at transcript top, requesting earlier page');
      } catch (error) {
        // diagnostics are optional
      }
      return loadOlderAndStep(surface, doc);
    }
    const target = pickTurnRow(surface, direction);
    if (target !== null) {
      const current = currentTurnOf(surface);
      try {
        console.info('[nav-history] message navigation: scroll', {
          direction,
          current,
          target: target.turn,
          scrollTop: surface.scrollport.scrollTop,
          rows: surface.rows.map((item) => item.turn),
        });
      } catch (error) {
        // diagnostics are optional
      }
      return scrollToTurnRow(surface, target);
    }
    // No earlier loaded turn: page one more screen of history, then land on the
    // immediate predecessor once it arrives.
    return direction === 'up' ? loadOlderAndStep(surface, doc) : false;
  }

  /**
   * Shortcut action: move to the previous/next user message. The viewport's top
   * edge defines the starting point: Up first reveals the start of the turn
   * already in progress, then steps to earlier turn starts. The native rail is
   * preferred for the step itself, but its active mark is only trusted when it
   * belongs to the same turn; otherwise transcript rows are aligned directly
   * (also the fallback when the rail is hidden in narrow layouts).
   */
  function navigateUserMessage(direction, doc) {
    const step = direction === 'up' ? 'up' : 'down';
    const surface = findChatSurface(doc);
    if (surface !== null) {
      const currentRow = currentTurnRow(surface);
      if (currentRow !== null) {
        const active = activeTurnOf(surface);
        if (step === 'up' && turnStartAboveTop(surface, currentRow)) {
          // Reveal the start of the turn the viewport is already inside before
          // stepping to the previous one. The native mark is only safe when DSH
          // agrees that this turn is active; otherwise align the row ourselves.
          // Near the transcript top the start cannot be aligned any higher, so
          // treat that boundary as already reached and step/load normally.
          const startTop = turnStartScrollTop(surface, currentRow);
          const currentTop = surface.scrollport.scrollTop;
          if (startTop !== null && startTop < currentTop - 0.5) {
            if (active === currentRow.turn && clickActiveMark(doc)) return true;
            if (scrollToTurnRow(surface, currentRow)) return true;
          }
        } else if (active !== currentRow.turn) {
          // The highlighted mark is another turn, so its neighbouring mark would
          // skip or repeat the boundary we want; step through the transcript.
          if (navigateAdjacentLoaded(surface, step)) return true;
        }
      }
    }
    if (navigateViaRail(step, doc)) return true;
    const handled = navigateViaScroll(step, doc);
    if (!handled) {
      try {
        // Kept in the shipped bundle: one line per failed attempt is a cheap way
        // to tell a swallowed shortcut from a missing rail/transcript.
        console.info('[nav-history] message navigation unavailable', step, messageNavState(doc));
      } catch (error) {
        // diagnostics are optional
      }
    }
    return handled;
  }

  /**
   * Command-id migration.
   *
   * DSH persists keybinding overrides per command id, so renaming a command would
   * silently drop the user's rebind. On load we copy an override stored under a
   * legacy id onto its current id exactly once; a current-id override always wins.
   *
   * The migration is best effort: the shortcut configuration can still be loading
   * while the plugin applies, so it waits for the ready snapshot. A refused edit
   * leaves the legacy entry in place so the next load retries; leftovers are
   * dormant and invisible in the shortcuts list.
   */

  /**
   * Move stored overrides from legacy command ids onto their current ids.
   * @param shortcuts - `ctx.shortcuts` service (runtime, platform, config, edit).
   * @param mapping - legacy id → current id pairs.
   * @returns disposer that stops waiting for the configuration snapshot.
   */
  function migrateLegacyCommandIds(shortcuts, mapping) {
    const noop = () => {};
    const config = shortcuts && shortcuts.config;
    if (!shortcuts || typeof shortcuts.edit !== 'function'
      || !config || typeof config.getSnapshot !== 'function') return noop;
    const runtime = shortcuts.runtime;
    const platform = shortcuts.platform;
    if (typeof runtime !== 'string' || typeof platform !== 'string') return noop;
    const pairs = Array.isArray(mapping)
      ? mapping.filter((pair) => Array.isArray(pair)
        && typeof pair[0] === 'string' && typeof pair[1] === 'string' && pair[0] !== pair[1])
      : [];
    if (pairs.length === 0) return noop;

    const attempted = new Set();
    let stopped = false;
    let unsubscribe = null;
    const finish = () => {
      if (stopped) return;
      stopped = true;
      if (typeof unsubscribe === 'function') {
        try {
          unsubscribe();
        } catch (error) {
          /* ignore */
        }
        unsubscribe = null;
      }
    };

    const readOverrides = () => {
      let snapshot = null;
      try {
        snapshot = config.getSnapshot();
      } catch (error) {
        return null;
      }
      if (!snapshot || snapshot.status !== 'ready' || !snapshot.document) return null;
      const profiles = snapshot.document.profiles;
      const overrides = profiles && typeof profiles === 'object'
        ? profiles[`${runtime}:${platform}`]
        : null;
      if (!overrides || typeof overrides !== 'object') {
        return { overrides: {}, revision: snapshot.revision };
      }
      return { overrides, revision: snapshot.revision };
    };

    const apply = async (pending, revision) => {
      for (const entry of pending) {
        let expected = revision;
        for (let attempt = 0; attempt < 3; attempt += 1) {
          let result = null;
          try {
            result = await shortcuts.edit({ type: 'set', id: entry.id, binding: entry.binding }, expected);
          } catch (error) {
            result = null;
          }
          if (result && result.status === 'saved') break;
          if (!result || result.status !== 'stale') break;
          let latest = null;
          try {
            latest = config.getSnapshot();
          } catch (error) {
            latest = null;
          }
          expected = latest && latest.revision;
          if (expected === undefined) break;
        }
      }
    };

    const run = () => {
      if (stopped) return;
      const read = readOverrides();
      if (read === null) return;
      const pending = [];
      for (const [legacyId, currentId] of pairs) {
        if (attempted.has(currentId)) continue;
        if (!Object.prototype.hasOwnProperty.call(read.overrides, legacyId)) {
          attempted.add(currentId);
          continue;
        }
        if (Object.prototype.hasOwnProperty.call(read.overrides, currentId)) {
          attempted.add(currentId);
          continue;
        }
        pending.push({ id: currentId, binding: read.overrides[legacyId] });
      }
      finish();
      if (pending.length === 0) return;
      for (const entry of pending) attempted.add(entry.id);
      void apply(pending, read.revision);
    };

    run();
    if (!stopped && typeof config.subscribe === 'function') {
      try {
        unsubscribe = config.subscribe(run);
      } catch (error) {
        unsubscribe = null;
      }
    }
    return () => finish();
  }

  function installMouseButtons(controller) {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {};
    const onDown = (event) => {
      if (event.button === 3 || event.button === 4) {
        try {
          event.preventDefault();
        } catch (error) {
          // ignore
        }
      }
    };
    const onUp = (event) => {
      if (event.button === 3) {
        try {
          event.preventDefault();
        } catch (error) {
          // ignore
        }
        controller.back();
      } else if (event.button === 4) {
        try {
          event.preventDefault();
        } catch (error) {
          // ignore
        }
        controller.forward();
      }
    };
    window.addEventListener('mousedown', onDown, true);
    window.addEventListener('mouseup', onUp, true);
    return () => {
      window.removeEventListener('mousedown', onDown, true);
      window.removeEventListener('mouseup', onUp, true);
    };
  }

  /** Keep the command editable if a different extension already owns its default on one profile. */
  function registerPluginShortcut(shortcuts, definition) {
    const defaults = { ...definition.defaults };
    for (;;) {
      try {
        return shortcuts.register({ ...definition, defaults });
      } catch (error) {
        const profile = /^Conflicting shortcut defaults: .* \((desktop:(?:windows|macos|linux)|web:(?:windows|macos|linux))\)$/u.exec(error?.message)?.[1];
        if (!profile || !Object.hasOwn(defaults, profile)) throw error;
        delete defaults[profile];
      }
    }
  }

  function registerShortcuts(ctx, controller, t, preferences) {
    const shortcuts = ctx.shortcuts;
    if (!shortcuts || typeof shortcuts.register !== 'function') return () => {};
    const disposers = [];
    const bindings = [
      {
        id: COMMAND_IDS.back,
        labelKey: 'back',
        aliases: ['back', 'go back', 'previous page', 'nav history back'],
        win: { code: 'ArrowLeft', modifiers: ['alt'] },
        mac: { code: 'BracketLeft', modifiers: ['primary'] },
        run: () => controller.back(),
      },
      {
        id: COMMAND_IDS.forward,
        labelKey: 'forward',
        aliases: ['forward', 'go forward', 'next page', 'nav history forward'],
        win: { code: 'ArrowRight', modifiers: ['alt'] },
        mac: { code: 'BracketRight', modifiers: ['primary'] },
        run: () => controller.forward(),
      },
    ];
    for (const binding of bindings) {
      const defaults = binding.defaults || {
        'desktop:windows': binding.win,
        'desktop:macos': binding.mac,
      };
      try {
        disposers.push(
          registerPluginShortcut(shortcuts, {
            id: binding.id,
            label: () => `${LABEL_PREFIX}${t(binding.labelKey)}`,
            aliases: binding.aliases,
            defaults,
            regions: ['page', 'editable'],
            modals: [],
            resolve: (context) => shortcutContextAllowsNavigation(preferences, context)
              ? { status: 'handled', run: binding.run }
              : { status: 'pass' },
          }),
        );
      } catch (error) {
        console.warn(`[nav-history] shortcut ${binding.id} registration failed:`, error);
      }
    }
    /* One-time copy of overrides saved under the pre-tool-prefix ids. */
    disposers.push(migrateLegacyCommandIds(shortcuts, [
      [LEGACY_COMMAND_IDS.back, COMMAND_IDS.back],
      [LEGACY_COMMAND_IDS.forward, COMMAND_IDS.forward],
    ]));
    return () => {
      for (const dispose of disposers) {
        try {
          dispose();
        } catch (error) {
          // ignore
        }
      }
    };
  }

  const REPEAT_INTERVAL_MS = 90;
  const NAV_MESSAGE_DIRECTIONS = new Map([[COMMAND_IDS.prevMessage, 'up'], [COMMAND_IDS.nextMessage, 'down']]);
  const NAV_SHORTCUT_CAPTURE = { capture: true };
  const shortcutCompositions = new WeakMap();

  /** Native repeats have no isComposing flag. All listeners in a document share its composition state. */
  function observeShortcutComposition(doc) {
    if (!doc?.addEventListener) return () => {};
    let state = shortcutCompositions.get(doc);
    if (!state) {
      state = { active: false, users: 0 };
      const start = () => { state.active = true; };
      const end = () => { state.active = false; };
      doc.addEventListener('compositionstart', start, NAV_SHORTCUT_CAPTURE);
      doc.addEventListener('compositionend', end, NAV_SHORTCUT_CAPTURE);
      const view = doc.defaultView ?? window;
      view.addEventListener?.('blur', end);
      state.dispose = () => {
        doc.removeEventListener('compositionstart', start, NAV_SHORTCUT_CAPTURE);
        doc.removeEventListener('compositionend', end, NAV_SHORTCUT_CAPTURE);
        view.removeEventListener?.('blur', end);
        shortcutCompositions.delete(doc);
      };
      shortcutCompositions.set(doc, state);
    }
    state.users += 1;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      if (--state.users === 0) state.dispose();
    };
  }

  /** Desktop's priority bindings bypass their declared regions and modals before resolve(). */
  function shortcutContextAllowsNavigation(preferences, context = {}) {
    if (preferences?.isRecording?.() || context?.region === 'terminal' || context?.modal != null) return false;
    const doc = context?.target?.ownerDocument ?? (typeof document === 'undefined' ? null : document);
    if (shortcutCompositions.get(doc)?.active || context?.target?.closest?.('.xterm')) return false;
    for (let active = doc?.activeElement; active; active = active.shadowRoot?.activeElement) {
      if (active.closest?.('.xterm')) return false;
    }
    return !doc?.querySelector?.(SHORTCUT_OVERLAY);
  }

  function shortcutInputGuarded(input) {
    return !input || input.defaultPrevented || input.isComposing || input.composing || input.keyCode === 229
      || input.key === 'Dead' || input.key === 'Process' || input.getModifierState?.('AltGraph');
  }

  function bindingMatchesInput(binding, input) {
    if (!binding) return false;
    const sameKeys = binding.code === input.code && binding.secondCode === input.secondCode;
    const reversedPair = binding.secondCode !== undefined && binding.secondCode === input.code && binding.code === input.secondCode;
    if (!sameKeys && !reversedPair) return false;
    const modifiers = ['control', 'alt', 'shift', 'meta'].filter((name) => input[name]);
    const expected = binding.modifiers || [];
    return modifiers.length === expected.length && modifiers.every((name) => expected.includes(name));
  }

  function shortcutEntryMatches(entry, input) {
    return entry && entry.available !== false && !entry.issue && !entry.conflicts?.length
      && bindingMatchesInput(entry.binding, input);
  }

  function makeMessageRepeatGate() {
    let lastAt = -Infinity;
    return (repeat) => {
      const now = Date.now();
      if (repeat && now - lastAt < REPEAT_INTERVAL_MS) return false;
      lastAt = now;
      return true;
    };
  }

  /** Single physical keys which the host cannot register. Actions are keyed by command id. */
  function installLocalShortcutKeys(preferences, actions, { repeat = false } = {}) {
    if (typeof window === 'undefined' || !window.addEventListener || !preferences?.entry) return () => {};
    const view = window;
    const commands = Object.entries(actions);
    const allowRepeat = makeMessageRepeatGate();
    const offComposition = observeShortcutComposition(typeof document === 'undefined' ? null : document);
    let deadKey = false;
    const resetDeadKey = () => { deadKey = false; };
    const onKeyDown = (event) => {
      const afterDeadKey = deadKey;
      deadKey = event.key === 'Dead';
      if (afterDeadKey || shortcutInputGuarded(event)) return;
      const input = { code: event.code, control: event.ctrlKey, alt: event.altKey, shift: event.shiftKey, meta: event.metaKey };
      for (const [id, run] of commands) {
        if (preferences.candidate) {
          const candidate = preferences.candidate(id);
          if (candidate?.local === false || !bindingMatchesInput(candidate?.binding, input)) continue;
        }
        const entry = preferences.entry(id);
        if (!entry?.local || !shortcutEntryMatches(entry, input)) continue;
        const target = event.composedPath?.().find((node) => node?.closest) ?? event.target;
        if (!shortcutContextAllowsNavigation(preferences, { target })) return;
        event.preventDefault();
        event.stopPropagation();
        if ((!event.repeat || repeat) && allowRepeat(event.repeat)) run();
        return;
      }
    };
    view.addEventListener('keydown', onKeyDown, NAV_SHORTCUT_CAPTURE);
    view.addEventListener('blur', resetDeadKey);
    return () => {
      view.removeEventListener('keydown', onKeyDown, NAV_SHORTCUT_CAPTURE);
      view.removeEventListener('blur', resetDeadKey);
      offComposition();
    };
  }

  /** Pure classifier of the original defaults. Runtime dispatch reads the effective bindings. */
  function messagePageDirection(event) {
    if (shortcutInputGuarded(event) || !event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return null;
    if (event.code === 'PageUp') return 'up';
    if (event.code === 'PageDown') return 'down';
    return null;
  }

  /** PageUp/PageDown supplement installed by the always-on basic tool registration. */
  function installPageMessageNavigation(preferences) {
    return installLocalShortcutKeys(preferences, {
      [COMMAND_IDS.prevMessage]: () => navigateUserMessage('up'),
      [COMMAND_IDS.nextMessage]: () => navigateUserMessage('down'),
    }, { repeat: true });
  }

  /** Classify an exact, active host-managed message binding on repeated input. */
  function repeatDirection(rows, input) {
    if (input?.kind !== 'keyboard' || input.repeat !== true || shortcutInputGuarded(input)) return null;
    for (const row of Array.isArray(rows) ? rows : []) {
      const direction = NAV_MESSAGE_DIRECTIONS.get(row?.id);
      if (direction && !row.local && shortcutEntryMatches(row, input)) return direction;
    }
    return null;
  }

  /** DSH consumes repeated host bindings without running their command. Only one adapter owns each repeat. */
  function installRepeatNavigation(ctx, preferences) {
    if (typeof window === 'undefined' || !ctx?.shortcuts) return () => {};
    const shortcuts = ctx.shortcuts;
    const allowRepeat = makeMessageRepeatGate();
    const handle = (input, context, consume) => {
      if (input?.kind !== 'keyboard' || !input.repeat || shortcuts.config?.getSnapshot?.()?.status === 'loading') return;
      const rows = preferences?.entry
        ? Array.from(NAV_MESSAGE_DIRECTIONS.keys(), (id) => ({ ...preferences.entry(id), id }))
        : shortcuts.catalog?.getSnapshot?.();
      const direction = repeatDirection(rows, input);
      if (!direction || !shortcutContextAllowsNavigation(preferences, context)) return;
      consume?.();
      if (allowRepeat(true)) navigateUserMessage(direction);
    };
    const keyboard = window.dshDesktop?.keyboard;
    if (keyboard?.subscribe && shortcuts.runtime !== 'web' && shortcuts.platform !== 'linux') {
      const unsubscribe = keyboard.subscribe((input) => {
        if (input.revision === shortcuts.config?.getSnapshot?.()?.revision) handle(input);
      });
      const offComposition = observeShortcutComposition(typeof document === 'undefined' ? null : document);
      return () => { unsubscribe(); offComposition(); };
    }
    // Web and Linux deliver configurable shortcuts after the focused control has handled the DOM event.
    return shortcuts.observeFixedInput?.((input) => {
      if (input.type === 'keydown') handle({ ...input.gesture, kind: 'keyboard' }, input.context, input.consume);
    }) ?? (() => {});
  }

  /** Explain a binding in the editor using the same command names as DSH settings. */
  function describeShortcutEdit(shortcuts, binding, commandId) {
    if (!shortcuts || typeof shortcuts.describeBinding !== 'function') return null;
    try {
      const info = shortcuts.describeBinding(binding);
      if (!commandId || !info?.conflicts?.length) return info;
      const labels = new Map();
      for (const catalog of [shortcuts.catalog, shortcuts.fixedCatalog]) {
        for (const row of catalog?.getSnapshot?.() || []) labels.set(row.id, row.label);
      }
      const conflicts = info.conflicts.filter((id) => id !== commandId);
      return { ...info, conflicts: conflicts.map((id) => labels.get(id) || id) };
    } catch (error) {
      return null;
    }
  }

  // Bottom-bar insets: keep the bar's content clear of fixed overlays that cover
  // the shell's edges (currently ds-bot's portalled left column, which is
  // `position: fixed` over the frame and only shifts the main column).
  //
  // The host renders `shell.bottom` as a full-width row below the three columns,
  // so when something covers the viewport's left/right edge it covers our bar
  // too. We measure, do not guess: the bar keeps its full background, and its
  // content is padded in by the main column's inset. When no overlay covers the
  // bar (ds-bot absent, or the native sidebar, which is a column above the row),
  // both insets stay 0 and the bar looks exactly as before.
  //
  // ResizeObserver alone is not enough: ds-bot's Agent <-> Bot surface switch
  // inserts a fixed overlay without changing the size of the bar or the main
  // column, and it may even replace the column element. Mutations and a short
  // settle burst after them cover that path; the burst follows the slide
  // animation even when nothing mutates any more.

  // The main content column. It starts where the shell's sidebar ends, so its
  // edge is the visible edge of the content area, whatever overlay produced it.
  const BAR_INSET_SELECTOR = '[class*="_centerCol"]';
  // Leave at least this much bar for its own content; anything more than that
  // covered means a host mask (drawer) is over the whole row and we stay put.
  const BAR_INSET_MIN_CONTENT = 64;
  // How far from the bar's edge to probe for a covering element.
  const BAR_INSET_EDGE = 2;
  // After a mutation, keep re-measuring for this long so slide animations land.
  const BAR_INSET_SETTLE_MS = 450;
  // ...but never more than this many frames, so a stalled clock cannot spin.
  const BAR_INSET_SETTLE_FRAMES = 30;
  // Mutations are coalesced: one measurement per frame at most, and a trailing
  // measurement when a burst of mutations keeps the throttle closed.
  const BAR_INSET_MUTATION_GAP_MS = 120;
  // A mutation-driven settle burst is not restarted more often than this, so an
  // always-busy transcript does not keep the burst loop running forever.
  const BAR_INSET_BURST_GAP_MS = 800;
  // Attributes that signal a surface/overlay change without any size change.
  const BAR_INSET_ATTRIBUTE_FILTER = [
    'class',
    'data-left',
    'data-sidebar-collapsed',
    'data-sidebar-drawer',
    'data-animating',
  ];

  function barReadRect(element) {
    try {
      const rect = element && typeof element.getBoundingClientRect === 'function'
        ? element.getBoundingClientRect()
        : null;
      if (!rect || !(rect.width > 0) || !(rect.height > 0)) return null;
      return rect;
    } catch (error) {
      return null;
    }
  }

  function barOwnerDocument(bar) {
    if (bar && bar.ownerDocument) return bar.ownerDocument;
    return typeof document === 'undefined' ? null : document;
  }

  function barView(doc) {
    if (doc && doc.defaultView) return doc.defaultView;
    return typeof window === 'undefined' ? null : window;
  }

  /** Is the point at (x, y) painted by anything other than the bar? */
  function barPointCovered(bar, doc, x, y) {
    if (!doc || typeof doc.elementFromPoint !== 'function') return false;
    let hit = null;
    try {
      hit = doc.elementFromPoint(x, y);
    } catch (error) {
      return false;
    }
    if (!hit) return false;
    let node = hit;
    while (node) {
      if (node === bar) return false;
      node = node.parentNode || null;
    }
    return true;
  }

  /** The bottom row that owns `shell.bottom`; the bar sits inside it. */
  function barBottomRow(bar) {
    let node = bar && bar.parentElement ? bar.parentElement : null;
    for (let hop = 0; node && hop < 8; hop += 1) {
      if (typeof node.hasAttribute === 'function' && node.hasAttribute('data-shell-bottom')) return node;
      node = node.parentElement || null;
    }
    return null;
  }

  function barColumnInFrame(frame) {
    if (!frame || !frame.children) return null;
    try {
      for (const child of frame.children) {
        if (child && typeof child.className === 'string' && child.className.includes('_centerCol')) return child;
      }
    } catch (error) {
      // fall through to the document query
    }
    return null;
  }

  /**
   * Resolve the main column. Normally it is a sibling of the bar's bottom row
   * inside the shell frame, so this walk is short; the document query is the
   * fallback for a host layout we do not recognise.
   */
  function barColumn(doc, bar) {
    const bottomRow = barBottomRow(bar);
    const frame = bottomRow ? bottomRow.parentElement : null;
    const own = barColumnInFrame(frame);
    if (own) return own;
    if (!doc || typeof doc.querySelector !== 'function') return null;
    try {
      return doc.querySelector(BAR_INSET_SELECTOR);
    } catch (error) {
      return null;
    }
  }

  function barClampInset(value, span) {
    if (!Number.isFinite(value) || value <= 0) return 0;
    return Math.min(value, Math.max(0, span));
  }

  /**
   * One measurement pass: how far the bar's content must move in from each edge.
   * Returns { left: 0, right: 0 } whenever the answer is not confidently known
   * (no bar rect, no document, no covering edge, no main column), so a selector
   * that lands nowhere can never narrow or jitter the bar.
   */
  function measureBarInsets(bar) {
    const empty = { left: 0, right: 0 };
    const barRect = barReadRect(bar);
    if (barRect === null) return empty;
    const doc = barOwnerDocument(bar);
    if (!doc) return empty;

    const y = barRect.top + barRect.height / 2;
    const coveredLeft = barPointCovered(bar, doc, barRect.left + BAR_INSET_EDGE, y);
    const coveredRight = barPointCovered(bar, doc, barRect.right - BAR_INSET_EDGE, y);
    if (!coveredLeft && !coveredRight) return empty;

    const columnRect = barReadRect(barColumn(doc, bar));
    if (columnRect === null) return empty;

    const left = coveredLeft ? barClampInset(columnRect.left - barRect.left, barRect.width) : 0;
    const right = coveredRight ? barClampInset(barRect.right - columnRect.right, barRect.width) : 0;
    // Wholly masked (host drawer): do not squeeze the bar against the mask.
    if (left + right > barRect.width - BAR_INSET_MIN_CONTENT) return empty;
    return { left, right };
  }

  function barWriteInset(bar, name, value) {
    const next = value > 0 ? `${Math.round(value)}px` : '0px';
    try {
      const style = bar.style;
      if (!style || typeof style.setProperty !== 'function') return;
      if (typeof style.getPropertyValue === 'function' && style.getPropertyValue(name) === next) return;
      style.setProperty(name, next);
    } catch (error) {
      // Style writes are best effort; a failed write keeps the CSS fallback.
    }
  }

  /** Track the insets while the bar is mounted; returns the disposer. */
  function installBarInsets(bar) {
    const noop = () => {};
    if (!bar) return noop;
    const doc = barOwnerDocument(bar);
    if (!doc) return noop;
    const view = barView(doc);
    if (!view) return noop;

    const raf = typeof view.requestAnimationFrame === 'function'
      ? view.requestAnimationFrame.bind(view)
      : (callback) => setTimeout(callback, 16);
    const cancel = typeof view.cancelAnimationFrame === 'function'
      ? view.cancelAnimationFrame.bind(view)
      : (id) => clearTimeout(id);

    let frame = null;
    let pending = false;
    let stopped = false;
    let watchedColumn = null;
    let resizeObserver = null;
    let mutationObserver = null;
    let lastInsets = null;
    let lastMutationAt = 0;
    let lastBurstAt = 0;
    let trailingTimer = null;
    let burstFrame = null;
    let burstFrames = 0;
    let burstUntil = 0;

    const flush = () => {
      if (stopped) return;
      const column = barColumn(doc, bar);
      if (column !== watchedColumn) {
        watchedColumn = column;
        if (resizeObserver) {
          try {
            resizeObserver.disconnect();
          } catch (error) {
            // ignore
          }
          resizeObserver = null;
        }
        if (typeof ResizeObserver === 'function') {
          try {
            resizeObserver = new ResizeObserver(() => schedule());
            resizeObserver.observe(bar);
            if (column) resizeObserver.observe(column);
          } catch (error) {
            resizeObserver = null;
          }
        }
      }
      const insets = measureBarInsets(bar);
      // The first pass only records a baseline: nothing has moved yet, so a
      // burst would be wasted (the ResizeObserver still covers first layout).
      const changed = lastInsets !== null
        && (lastInsets.left !== insets.left || lastInsets.right !== insets.right);
      lastInsets = insets;
      barWriteInset(bar, '--dnh-inset-left', insets.left);
      barWriteInset(bar, '--dnh-inset-right', insets.right);
      if (changed) armSettle(false);
    };

    const schedule = () => {
      if (stopped || pending) return;
      pending = true;
      const run = () => {
        pending = false;
        frame = null;
        flush();
      };
      try {
        frame = raf(run);
      } catch (error) {
        pending = false;
        frame = null;
      }
    };

    /**
     * Re-measure every frame for a short window. Covers overlays that slide in
     * after the mutation that introduced them, and mode switches where nothing
     * changes size once the switch is committed.
     */
    const armSettle = (fromMutation) => {
      const now = Date.now();
      if (stopped || now < burstUntil) return;
      if (fromMutation && now - lastBurstAt < BAR_INSET_BURST_GAP_MS) return;
      lastBurstAt = now;
      burstUntil = now + BAR_INSET_SETTLE_MS;
      burstFrames = 0;
      const tick = () => {
        burstFrame = null;
        if (stopped || burstFrames >= BAR_INSET_SETTLE_FRAMES || Date.now() >= burstUntil) return;
        burstFrames += 1;
        flush();
        burstFrame = raf(tick);
      };
      burstFrame = raf(tick);
    };

    const measureAfterMutation = () => {
      lastMutationAt = Date.now();
      schedule();
      armSettle(true);
    };

    const onMutation = () => {
      if (stopped) return;
      const now = Date.now();
      if (now - lastMutationAt >= BAR_INSET_MUTATION_GAP_MS) {
        measureAfterMutation();
        return;
      }
      // Throttled: still guarantee one measurement after the burst of mutations.
      if (trailingTimer === null && typeof setTimeout === 'function') {
        trailingTimer = setTimeout(() => {
          trailingTimer = null;
          if (stopped) return;
          measureAfterMutation();
        }, BAR_INSET_MUTATION_GAP_MS);
        return;
      }
      schedule();
    };

    if (typeof view.addEventListener === 'function') {
      try {
        view.addEventListener('resize', schedule);
      } catch (error) {
        // ignore
      }
    }

    const MutationCtor = typeof MutationObserver !== 'undefined'
      ? MutationObserver
      : (view && typeof view.MutationObserver === 'function' ? view.MutationObserver : null);
    const mutationTarget = doc.documentElement || doc.body || null;
    if (MutationCtor && mutationTarget) {
      try {
        mutationObserver = new MutationCtor(onMutation);
        mutationObserver.observe(mutationTarget, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: BAR_INSET_ATTRIBUTE_FILTER,
        });
      } catch (error) {
        mutationObserver = null;
      }
    }

    schedule();

    return () => {
      stopped = true;
      if (frame !== null) {
        try {
          cancel(frame);
        } catch (error) {
          // ignore
        }
        frame = null;
      }
      if (burstFrame !== null) {
        try {
          cancel(burstFrame);
        } catch (error) {
          // ignore
        }
        burstFrame = null;
      }
      if (trailingTimer !== null && typeof clearTimeout === 'function') {
        try {
          clearTimeout(trailingTimer);
        } catch (error) {
          // ignore
        }
        trailingTimer = null;
      }
      if (resizeObserver) {
        try {
          resizeObserver.disconnect();
        } catch (error) {
          // ignore
        }
        resizeObserver = null;
      }
      if (mutationObserver) {
        try {
          mutationObserver.disconnect();
        } catch (error) {
          // ignore
        }
        mutationObserver = null;
      }
      if (typeof view.removeEventListener === 'function') {
        try {
          view.removeEventListener('resize', schedule);
        } catch (error) {
          // ignore
        }
      }
    };
  }

  function createBasicSettings(React, t) {
    const h = React.createElement;
    return function BasicSettings(props) {
      const editor = useShortcutEditor(React, props.shortcutPreferences, undefined, t);
      const hint = `${t('keys.hint')} ${t('keys.messageHint')}`;
      return h('div', { className: 'dnt-settings' },
        settingsSection(h, 'keys', t('config.groupShortcuts'), hint,
          editor.row(COMMAND_IDS.prevMessage, t('prevMessage')),
          editor.row(COMMAND_IDS.nextMessage, t('nextMessage')),
          editor.row(COMMAND_IDS.prevSession, t('prevSession')),
          editor.row(COMMAND_IDS.nextSession, t('nextSession')),
          editor.row(COMMAND_IDS.focusInput, t('focusInput')),
        ),
      );
    };
  }

  /**
   * Body of the "navigation history" tool page inside the toolset card. The card
   * owns the page header (title, description, status, switch), so this component
   * only renders the settings themselves; the outer card markup lives in
   * `src/toolset/view.js`, which is also what keeps this module testable.
   */
  function createNavHistorySettings(React, controller, fallbackT) {
    const h = React.createElement;
    return function NavHistorySettings(props) {
      const t = props && typeof props.t === 'function' ? props.t : fallbackT;
      const editor = useShortcutEditor(React, props?.shortcutPreferences, props?.shortcutDisabledHint, t);
      const [maxVisible, setMaxVisible] = React.useState(controller.getMaxVisible());
      const [entryWidth, setEntryWidth] = React.useState(controller.getEntryWidth());
      React.useEffect(() => {
        let alive = true;
        const sync = () => {
          if (!alive) return;
          setMaxVisible(controller.getMaxVisible());
          setEntryWidth(controller.getEntryWidth());
        };
        const off = controller.subscribe(sync);
        sync();
        return () => {
          alive = false;
          off();
        };
      }, []);

      const visibleLabel = t('config.maxVisible');
      const choices = [];
      for (let value = MIN_VISIBLE; value <= MAX_VISIBLE; value += 1) {
        choices.push(h('button', {
          key: value,
          type: 'button',
          className: 'dnt-segment',
          role: 'radio',
          'aria-checked': value === maxVisible,
          tabIndex: value === maxVisible ? 0 : -1,
          onClick: () => controller.setMaxVisible(value),
        }, String(value)));
      }
      const visibleControl = h('div', {
        className: 'dnt-segments', role: 'radiogroup', 'aria-label': visibleLabel,
        onKeyDown: (event) => {
          if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          const steps = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
          const step = steps[event.key];
          if (typeof step !== 'number') return;
          const radios = Array.from(event.currentTarget.children);
          const index = radios.indexOf(event.target);
          if (index === -1) return;
          event.preventDefault();
          event.stopPropagation();
          const next = radios[(index + step + radios.length) % radios.length];
          next.focus();
          next.click();
        },
      }, ...choices);

      const widthLabel = t('config.entryWidth');
      const widthValue = formatText(t, 'config.widthValue', { width: entryWidth });
      const widthControl = h('div', { className: 'dnh-cfg-width' },
        h('input', {
          type: 'range',
          min: MIN_ENTRY_WIDTH,
          max: MAX_ENTRY_WIDTH,
          step: WIDTH_STEP,
          value: entryWidth,
          'aria-label': widthLabel,
          'aria-valuetext': widthValue,
          onChange: (event) => controller.setEntryWidth(Number(event.target.value)),
        }),
        h('span', { className: 'dnh-cfg-value', 'aria-hidden': true }, widthValue),
      );

      return h('div', {
        className: 'dnt-settings',
        'data-dsh-nav-history-config': '',
        'aria-label': t('config.title'),
      },
        settingsSection(h, 'display', t('config.groupDisplay'), null,
          settingsField(h, 'maxVisible', visibleLabel, t('config.hint'), visibleControl),
          settingsField(h, 'entryWidth', widthLabel,
            formatText(t, 'config.widthHint', { min: MIN_ENTRY_WIDTH, max: MAX_ENTRY_WIDTH }), widthControl),
          h('div', { className: 'dnt-actions' },
            h('button', {
              type: 'button',
              className: 'dnt-button',
              onClick: () => {
                controller.setMaxVisible(DEFAULT_VISIBLE);
                controller.setEntryWidth(DEFAULT_ENTRY_WIDTH);
              },
            }, t('config.reset')),
          ),
        ),
        settingsSection(h, 'shortcuts', t('config.groupShortcuts'), props?.shortcutDisabledHint || t('keys.hint'),
          editor.row(COMMAND_IDS.back, t('back')),
          editor.row(COMMAND_IDS.forward, t('forward')),
        ),
      );
    };
  }

  /** Back/forward chevron, built as a component so the bar owns no markup helpers. */
  function createNavIcon(React) {
    const h = React.createElement;
    return function NavIcon({ direction }) {
      const path = direction === 'back'
        ? 'M9.8 3.6 5.2 8l4.6 4.4'
        : 'M6.2 3.6 10.8 8l-4.6 4.4';
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: 14,
          height: 14,
          'aria-hidden': 'true',
          focusable: 'false',
          style: { display: 'block' },
        },
        h('path', {
          d: path,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      );
    };
  }

  /**
   * Bottom history strip: arrows, the visible window of pages and the n/m counter.
   * `gate` carries the tool's on/off state: when the navigation tool is switched
   * off the strip renders nothing, but the slot stays registered so flipping the
   * switch back on restores it without a reload.
   */
  function createNavBar(React, controller, fallbackT, gate, preferences) {
    const h = React.createElement;
    const NavIcon = createNavIcon(React);
    // The ref callback is created once so React only calls it on mount/unmount;
    // an inline one would re-measure on every history change.
    let barNode = null;
    let releaseInsets = null;
    const attachBar = (node) => {
      if (!node) {
        if (typeof releaseInsets === 'function') {
          try {
            releaseInsets();
          } catch (error) {
            // ignore
          }
          releaseInsets = null;
        }
        barNode = null;
        return;
      }
      if (barNode === node && typeof releaseInsets === 'function') return;
      if (typeof releaseInsets === 'function') {
        try {
          releaseInsets();
        } catch (error) {
          // ignore
        }
        releaseInsets = null;
      }
      barNode = node;
      try {
        releaseInsets = installBarInsets(node);
      } catch (error) {
        releaseInsets = null;
      }
    };
    return function NavBar(props) {
      const t = props && typeof props.t === 'function' ? props.t : fallbackT;
      const [enabled, setEnabled] = React.useState(() => (gate ? gate.enabled() : true));
      const [snapshot, setSnapshot] = React.useState(controller.getSnapshot());
      const [, refreshShortcuts] = React.useState(0);
      React.useEffect(() => {
        let alive = true;
        const refresh = () => {
          if (alive) setSnapshot(controller.getSnapshot());
        };
        const off = controller.subscribe(refresh);
        const offShortcuts = preferences?.subscribe(() => refreshShortcuts((version) => version + 1));
        const offGate = gate ? gate.subscribe(() => setEnabled(gate.enabled())) : null;
        refresh();
        return () => {
          alive = false;
          off();
          offShortcuts?.();
          if (typeof offGate === 'function') offGate();
        };
      }, []);

      if (!enabled) return null;

      const buttonTitle = (action) => {
        const entry = preferences?.entry(COMMAND_IDS[action]);
        const keys = entry?.available && !entry.issue && !entry.conflicts?.length ? shortcutKeyText(entry) : '';
        return keys ? `${t(action)} (${keys})` : t(action);
      };
      const count = snapshot.length > 1
        ? t('count')
          .replace('{index}', String(snapshot.index + 1))
          .replace('{total}', String(snapshot.length))
        : '';

      const children = [
        h(
          'button',
          {
            type: 'button',
            className: 'dnh-btn',
            disabled: !snapshot.canBack,
            title: buttonTitle('back'),
            'aria-label': t('back'),
            onClick: () => controller.back(),
          },
          h(NavIcon, { direction: 'back' }),
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'dnh-btn',
            disabled: !snapshot.canForward,
            title: buttonTitle('forward'),
            'aria-label': t('forward'),
            onClick: () => controller.forward(),
          },
          h(NavIcon, { direction: 'forward' }),
        ),
        h('span', { className: 'dnh-sep', 'aria-hidden': 'true' }),
      ];

      if (snapshot.items.length <= 1) {
        const current = snapshot.items[0];
        children.push(
          h(
            'span',
            {
              key: 'current',
              className: snapshot.kind === 'panel' ? 'dnh-loc dnh-loc-panel' : 'dnh-loc',
              style: { maxWidth: `${snapshot.entryWidth}px` },
              title: (current && current.label) || snapshot.label || t('empty'),
            },
            (current && current.label) || snapshot.label || t('empty'),
          ),
        );
      } else {
        for (const item of snapshot.items) {
          children.push(
            h(
              'button',
              {
                key: `entry-${item.index}`,
                type: 'button',
                className: `dnh-item${item.active ? ' dnh-item-active' : ''}${item.kind === 'panel' ? ' dnh-item-panel' : ''}`,
                style: { maxWidth: `${snapshot.entryWidth}px` },
                title: item.label || t('empty'),
                'aria-current': item.active ? 'page' : undefined,
                onClick: () => controller.jumpTo(item.index),
              },
              item.label || t('empty'),
            ),
          );
        }
      }

      if (count !== '') {
        children.push(h('span', { key: 'count', className: 'dnh-count', 'aria-hidden': 'true' }, count));
      }

      return h(
        'div',
        {
          className: 'dnh-bar',
          role: 'toolbar',
          'aria-label': t('bar'),
          'data-dsh-nav-history': 'bar',
          ref: attachBar,
        },
        ...children,
      );
    };
  }

  /** Shared identifiers of the model-presets capability inside this bundle. */
  const MP_NS = 'model-presets';
  /** localStorage key; bumped only when the stored shape changes incompatibly. */
  const MP_STORE_KEY = 'dsh.model-presets.v1';
  const MP_SLOT_MIN = 1;
  const MP_SLOT_MAX = 9;
  const MP_DEFAULT_REMEMBER = true;
  const MP_DEFAULT_TOAST = true;
  /** Rows in the composer model menu and in the settings card share these slots. */
  const MP_SLOT_BADGES = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨'];
  /** How long a switch confirmation stays on screen. */
  const MP_TOAST_MS = 1600;
  /** Same two regions nav-history uses so shortcuts also fire from the composer. */
  const MP_REGIONS = ['page', 'editable'];
  /** Physical-key defaults; users can rebind every one of them in Settings → Shortcuts. */
  const MP_MODIFIERS = ['alt', 'shift'];

  /**
   * Host command id of one slot. Ids follow `nav-history.presets.<action>` so the
   * settings list (sorted by id) keeps the whole model-presets tool adjacent;
   * every dot-separated segment must start with a letter (host pattern
   * `/^[a-z][a-zA-Z0-9-]*(?:\.[a-zA-Z][a-zA-Z0-9-]*)+$/u`), so the slot number is
   * prefixed as `slotN`.
   */
  function presetCommandId(slot) {
    return `nav-history.presets.slot${Number(slot)}`;
  }

  /** Effort commands of the same tool. */
  const MP_EFFORT_UP_ID = 'nav-history.presets.effort.up';
  const MP_EFFORT_DOWN_ID = 'nav-history.presets.effort.down';

  /** Opens DSH's native composer model menu, where the preset rows live. */
  const MP_MODEL_MENU_ID = 'nav-history.presets.model-menu';

  /** Ids used before the per-tool prefix: their stored overrides are migrated once. */
  function legacyPresetCommandId(slot) {
    return `nav-history.preset.slot${Number(slot)}`;
  }

  const MP_LEGACY_EFFORT_UP_ID = 'nav-history.effort.up';
  const MP_LEGACY_EFFORT_DOWN_ID = 'nav-history.effort.down';

  // DSH keeps the draft element mounted while the Session bound to it changes.
  const COMPOSER_EDITOR = '[data-composer-card] [data-composer-input][contenteditable="true"]';
  const COMPOSER_SESSION = '[data-conversation-session]';

  function composerEditorOf(node) {
    const element = node?.nodeType === 1 ? node : node?.parentElement;
    return element?.closest?.(COMPOSER_EDITOR) ?? null;
  }

  function composerSessionOf(element) {
    return element?.closest?.(COMPOSER_SESSION)?.getAttribute('data-conversation-session') ?? null;
  }

  function composerIsVisible(editor) {
    if (editor.isConnected === false || editor.closest('[inert], [hidden], [aria-hidden="true"], [aria-disabled="true"]')) return false;
    if (typeof editor.checkVisibility === 'function') return editor.checkVisibility({ visibilityProperty: true });
    return typeof editor.getClientRects !== 'function' || editor.getClientRects().length > 0;
  }

  function composerSelection(doc) {
    return doc.getSelection?.() ?? doc.defaultView?.getSelection?.() ?? null;
  }

  /** Restore a valid selection in the focused editor, including backward selections. */
  function restoreComposerSelection(doc, editor, memory) {
    if (composerEditorOf(doc.activeElement) !== editor || composerSessionOf(editor) !== memory.sessionId) return;
    const { anchorNode, anchorOffset, focusNode, focusOffset } = memory;
    if (composerEditorOf(anchorNode) !== editor || composerEditorOf(focusNode) !== editor) return;
    try {
      const selection = composerSelection(doc);
      if (!selection || (selection.anchorNode === anchorNode && selection.anchorOffset === anchorOffset
        && selection.focusNode === focusNode && selection.focusOffset === focusOffset)) return;
      if (typeof selection.setBaseAndExtent === 'function') {
        selection.setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset);
      } else {
        selection.collapse(anchorNode, anchorOffset);
        selection.extend(focusNode, focusOffset);
      }
    } catch {
      // The editor can replace its text nodes between focus and selection restoration.
    }
  }

  /** One focus operation for the basic command, model picks, and menu dismissal. */
  function createComposerFocus(ctx) {
    let selections = new WeakMap();
    let tracking = null;
    let disposed = false;
    let revision = 0;

    function currentSession() {
      const location = readLocation(ctx);
      return location.panelId === null || location.panelId === 'conversation' ? location.sessionId : null;
    }

    function install() {
      if (tracking) return () => {};
      disposed = false;
      const doc = globalThis.document;
      const remember = () => {
        try {
          const selection = composerSelection(doc);
          if (!selection?.rangeCount) return;
          const { anchorNode, anchorOffset, focusNode, focusOffset } = selection;
          const editor = composerEditorOf(anchorNode);
          const sessionId = composerSessionOf(editor);
          if (!sessionId || composerEditorOf(focusNode) !== editor || composerEditorOf(doc.activeElement) !== editor) return;
          // A live Range moves into its parent when a Session replaces the draft.
          // Keep the original endpoints so Lexical takes over after a remount.
          selections.set(editor, { sessionId, anchorNode, anchorOffset, focusNode, focusOffset });
        } catch {
          // A detached selection has no editor to return to.
        }
      };
      doc?.addEventListener?.('selectionchange', remember);
      const stop = () => {
        if (tracking !== stop) return;
        doc?.removeEventListener?.('selectionchange', remember);
        tracking = null;
        selections = new WeakMap();
        disposed = true;
        ++revision;
      };
      tracking = stop;
      return stop;
    }

    /** A supplied id pins an asynchronous return to the Session that opened the menu. */
    function focus(expectedSessionId) {
      const sessionId = currentSession();
      const doc = globalThis.document;
      if (disposed || !doc || !sessionId || (expectedSessionId !== undefined && expectedSessionId !== sessionId)) return false;
      const request = ++revision;
      // SessionInput.focus() returns void even when its editor is unmounted. In a
      // browser verify the rendered owner and effect, including in split views.
      const canInspectFocus = 'activeElement' in doc && typeof doc.querySelectorAll === 'function';
      let editors = [];
      if (canInspectFocus) {
        editors = Array.from(doc.querySelectorAll(COMPOSER_EDITOR)).filter((editor) =>
          composerSessionOf(editor) === sessionId && composerIsVisible(editor));
        if (!editors.length) return false;
        if (editors.includes(composerEditorOf(doc.activeElement))) return true;
      }

      const remembered = new Map(editors.map((editor) => [editor, selections.get(editor)]));
      let requested = false;
      try {
        const sessions = ctx.sessions ?? ctx.get?.('sessions');
        const scope = sessions?.scope?.(sessionId);
        const input = scope?.get?.('conversation')?.input?.for?.(scope);
        if (typeof input?.focus === 'function') {
          input.focus();
          requested = true;
        }
      } catch {
        // The scoped service may have disappeared. Only its own visible editor is a fallback.
      }
      if (!canInspectFocus) return requested;
      let editor = composerEditorOf(doc.activeElement);
      if (!editors.includes(editor) && editors.length === 1 && currentSession() === sessionId) {
        try {
          editors[0].focus({ preventScroll: true });
        } catch {
          return false;
        }
        editor = composerEditorOf(doc.activeElement);
      }
      if (!editors.includes(editor) || composerSessionOf(editor) !== sessionId || currentSession() !== sessionId) return false;
      const memory = remembered.get(editor);
      if (memory?.sessionId === sessionId) {
        restoreComposerSelection(doc, editor, memory);
        // Lexical commits its focus selection in a microtask. Finish before the
        // next user gesture, and let a newer focus request or disposal win.
        queueMicrotask(() => {
          if (request === revision && currentSession() === sessionId) restoreComposerSelection(doc, editor, memory);
        });
      }
      return true;
    }

    return { install, focus };
  }

  /**
   * These commands belong to the whole bundle and stay registered across tool
   * toggles. Message navigation moved here from the navigation-history tool: the
   * basic toolset is always on, so the two commands keep working while the
   * history strip is switched off.
   *
   * The `prev-message` / `next-message` ids keep their `history.` segment on
   * purpose: the id keys DSH's stored bindings, and existing overrides must keep
   * applying after the move (the same approach the session commands use).
   */
  function registerBasicShortcuts(ctx, composer, t, preferences) {
    const shortcuts = ctx.shortcuts;

    const previous = { code: 'ArrowUp', modifiers: ['control'] };
    const next = { code: 'ArrowDown', modifiers: ['control'] };
    const focus = { code: 'KeyI', modifiers: ['alt'] };
    // Web reserves all three defaults. Linux Desktop also reserves the arrows.
    // An omitted profile stays unbound in DSH and uses the local preference there.
    // The message commands ship with no registry default at all: PageUp/PageDown
    // cannot be registered, so their Ctrl+Page chord lives in the local layer.
    const commands = [
      {
        key: 'prevMessage',
        aliases: ['previous message', 'prev message', '上一条用户消息', '上一条消息', 'nav history previous message'],
        defaults: {},
        run: () => navigateUserMessage('up'),
      },
      {
        key: 'nextMessage',
        aliases: ['next message', '下一条用户消息', '下一条消息', 'nav history next message'],
        defaults: {},
        run: () => navigateUserMessage('down'),
      },
      {
        key: 'prevSession',
        aliases: ['previous session', 'prev session', '上一条会话', '上一个会话', '工作区上一个会话'],
        defaults: { 'desktop:windows': previous, 'desktop:macos': previous },
        run: () => navigateWorkspaceSession(ctx, -1),
      },
      {
        key: 'nextSession',
        aliases: ['next session', '下一条会话', '下一个会话', '工作区下一个会话'],
        defaults: { 'desktop:windows': next, 'desktop:macos': next },
        run: () => navigateWorkspaceSession(ctx, 1),
      },
      {
        key: 'focusInput',
        aliases: ['focus input', 'focus composer', 'focus draft', '聚焦输入框', '会话输入框'],
        defaults: { 'desktop:windows': focus, 'desktop:macos': focus, 'desktop:linux': focus },
        run: () => composer.focus(),
      },
    ];
    const actions = {};
    const disposers = [];
    // Message commands own the dedicated repeat-aware local layer below; adding
    // them here too would run each press twice.
    for (const command of commands) {
      if (command.key !== 'prevMessage' && command.key !== 'nextMessage') {
        actions[COMMAND_IDS[command.key]] = command.run;
      }
    }
    if (shortcuts && typeof shortcuts.register === 'function') {
      for (const command of commands) {
        const id = COMMAND_IDS[command.key];
        try {
          disposers.push(registerPluginShortcut(shortcuts, {
            id,
            label: () => `${LABEL_PREFIX}${t(command.key)}`,
            aliases: command.aliases,
            defaults: command.defaults,
            regions: ['page', 'editable'],
            modals: [],
            resolve: (context) => shortcutContextAllowsNavigation(preferences, context)
              ? { status: 'handled', run: command.run }
              : { status: 'pass' },
          }));
        } catch (error) {
          console.warn(`[nav-history] basic shortcut ${id} registration failed:`, error);
        }
      }
    }
    disposers.push(installLocalShortcutKeys(preferences, actions));
    // Message navigation supplements the host catalog with PageUp/PageDown and
    // steps repeatedly while the chord is held.
    disposers.push(installPageMessageNavigation(preferences));
    disposers.push(installRepeatNavigation(ctx, preferences));
    /* One-time copy of overrides saved under the pre-tool-prefix message ids. */
    disposers.push(migrateLegacyCommandIds(shortcuts, [
      [LEGACY_COMMAND_IDS.prevMessage, COMMAND_IDS.prevMessage],
      [LEGACY_COMMAND_IDS.nextMessage, COMMAND_IDS.nextMessage],
    ]));
    return () => {
      for (const dispose of disposers.splice(0).reverse()) dispose();
    };
  }

  /**
   * Bilingual copy. Keys are read through `ctx.locale.bind('model-presets')`;
   * `{slot}`, `{label}`, `{effort}` and `{message}` are replaced by the caller so
   * the dictionary never depends on the locale service's interpolation rules.
   */
  const mpZh = {
    'presets.title': '常用模型配置',
    'presets.numberHint': '按 1–9 切换到对应配置',
    'presets.empty': '还没有常用模型配置',
    'presets.save': '保存当前设置为常用模型配置',
    'presets.savedAs': '已保存为 {slot}',
    'presets.slotNumber': '槽位 {slot}',
    'presets.defaultEffort': '默认',
    'presets.remember': '切换模型时恢复各自档位',

    'config.title': '常用模型配置',
    'config.groupSlots': '配置槽位',
    'config.groupBehavior': '常规',
    'config.none': '暂无配置。可在这里添加模型和思考档位，也可在输入框的模型菜单中保存当前配置。',
    'config.noneLocal': '暂无配置。可在这里添加模型和思考档位。',
    'config.slotHint': '为槽位设置全局快捷键，可直接切换到对应的模型和思考档位。',
    'config.groupShortcuts': '快捷键',
    'config.globalShortcutsHint': '以下三个全局快捷键可打开模型菜单或调整当前模型的思考档位。',
    'config.clear': '清空全部配置',
    'config.clearConfirm': '再点一次清空全部配置',
    'config.delete': '删除',
    'config.remember': '恢复模型上次的思考档位',
    'config.rememberHint': '切回模型时使用上次为它手动选择的档位。关闭后，DSH 使用该模型的默认档位。',
    'config.toast': '快捷键切换后显示提示',
    'config.shortcutsHint': '槽位默认没有全局快捷键。拖动手柄或聚焦后按 ↑/↓ 排序，自定义快捷键随配置移动。点 # 可绑定槽位编号，排序时数字会随位置更新。',
    'config.dragHint': '拖动或按上下方向键调整顺序',
    'config.followSlot': '绑定槽位编号',
    'config.addSlot': '添加槽位',
    'config.addFull': '槽位已满（最多 9 个）',
    'config.addHint': '从模型目录里选一个模型和思考档位',
    'config.addModel': '模型',
    'config.addEffort': '思考档位',
    'config.addConfirm': '添加',
    'config.addCancel': '取消',
    'config.addNoSession': '请先打开会话，再选择模型和档位。',
    'config.noModels': '模型目录中暂无可选模型。',
    'config.addCurrent': '用当前模型添加',
    'config.addEmpty': '模型目录加载中…',
    'config.addNoModel': '请先选择一个模型',
    'config.searchModel': '搜索模型…',
    'config.selectModel': '选择模型',
    'config.noModelMatch': '没有匹配的模型',

    'shortcut.preset': '切换到常用模型配置 {slot}',
    'shortcut.effortUp': '提高思考档位',
    'shortcut.effortDown': '降低思考档位',
    'shortcut.modelMenu': '打开模型选择菜单',

    'toast.preset': '已切换 · {slot} {label} · {effort}',
    'toast.effort': '思考档位 · {effort}',
    'toast.noSession': '请先打开一个会话',
    'toast.noComposer': '先打开一个会话，再使用这个快捷键',
    'toast.subagent': '子会话不能切换模型',
    'toast.unavailable': '该配置的模型当前不可用',
    'toast.emptySlot': '槽位 {slot} 还没有配置',
    'toast.full': '9 个槽位已满，请先在插件设置里删除一个',
    'toast.noSelection': '当前会话还没有选择模型',
    'toast.alreadySaved': '当前设置已经是常用配置 {slot}',
    'toast.noEfforts': '该模型不支持调整思考档位',
    'toast.effortMax': '已是最高档',
    'toast.effortMin': '已是最低档',
    'toast.removed': '已删除 {slot}',
    'toast.cleared': '已清空全部配置',
    'toast.busy': '会话正忙（另一个窗口正在写），稍后再试',
    'toast.failed': '切换失败：{message}',
    'toast.noDir': '读不到模型目录，请重试',
  };

  const mpEn = {
    'presets.title': 'Model presets',
    'presets.numberHint': 'Press 1–9 to select a preset',
    'presets.empty': 'No model presets yet',
    'presets.save': 'Save current settings as a model preset',
    'presets.savedAs': 'Saved as {slot}',
    'presets.slotNumber': 'Slot {slot}',
    'presets.defaultEffort': 'Default',
    'presets.remember': 'Restore each model\'s effort',

    'config.title': 'Model presets',
    'config.groupSlots': 'Preset slots',
    'config.groupBehavior': 'General',
    'config.none': 'No presets yet. Add a model and effort here, or save your current settings from the composer model menu.',
    'config.noneLocal': 'No presets yet. Add a model and effort here.',
    'config.slotHint': 'Set a global shortcut on a slot to switch directly to its model and thinking effort.',
    'config.groupShortcuts': 'Shortcuts',
    'config.globalShortcutsHint': 'These global shortcuts open the model menu or adjust the current model’s thinking effort.',
    'config.clear': 'Clear all presets',
    'config.clearConfirm': 'Click again to clear all presets',
    'config.delete': 'Delete',
    'config.remember': 'Restore each model’s last thinking effort',
    'config.rememberHint': 'Switching back restores the effort you last chose for that model. When this is off, DSH uses the model default.',
    'config.toast': 'Show a notification when switching by shortcut',
    'config.shortcutsHint': 'Slots start without a global shortcut. Drag a handle or focus it and press ↑/↓ to reorder. Custom shortcuts move with their presets. Select # to bind the slot number so the key changes with its position.',
    'config.dragHint': 'Drag or press Up or Down to reorder',
    'config.followSlot': 'Bind the slot number',
    'config.addSlot': 'Add slot',
    'config.addFull': 'All nine slots are full',
    'config.addHint': 'Pick a model and thinking effort from the catalog',
    'config.addModel': 'Model',
    'config.addEffort': 'Thinking effort',
    'config.addConfirm': 'Add',
    'config.addCancel': 'Cancel',
    'config.addNoSession': 'Open a session to choose a model and thinking effort.',
    'config.noModels': 'No models are available in the catalog.',
    'config.addCurrent': 'Add current model',
    'config.addEmpty': 'Loading the model catalog…',
    'config.addNoModel': 'Pick a model first',
    'config.searchModel': 'Search models…',
    'config.selectModel': 'Choose a model',
    'config.noModelMatch': 'No matching models',

    'shortcut.preset': 'Switch to model preset {slot}',
    'shortcut.effortUp': 'Raise thinking effort',
    'shortcut.effortDown': 'Lower thinking effort',
    'shortcut.modelMenu': 'Open the model menu',

    'toast.preset': 'Switched · {slot} {label} · {effort}',
    'toast.effort': 'Thinking effort · {effort}',
    'toast.noSession': 'Open a session first',
    'toast.noComposer': 'Open a session before using this shortcut',
    'toast.subagent': 'Subagent sessions cannot switch models',
    'toast.unavailable': 'That preset\'s model is unavailable',
    'toast.emptySlot': 'Slot {slot} is empty',
    'toast.full': 'All nine slots are full — delete one in the plugin settings',
    'toast.noSelection': 'This session has no model selected yet',
    'toast.alreadySaved': 'These settings are already preset {slot}',
    'toast.noEfforts': 'This model has no reasoning levels',
    'toast.effortMax': 'Already at the highest effort',
    'toast.effortMin': 'Already at the lowest effort',
    'toast.removed': 'Removed {slot}',
    'toast.cleared': 'All presets cleared',
    'toast.busy': 'The session is busy in another window — try again',
    'toast.failed': 'Switch failed: {message}',
    'toast.noDir': 'The model catalog is unavailable — try again',
  };

  /**
   * Stylesheet text for the model-presets capability. Classes are prefixed `dmp-`
   * (distinct from nav-history's `dnh-`) and only reference `--dsw-*` theme
   * tokens, so light/dark switching and future token renames degrade instead of
   * breaking layout.
   */
  const MP_CSS = `
    .dmp-section {
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-top: 4px;
      padding-top: 6px;
      border-top: 1px solid var(--dsw-alias-border-l1);
    }
    .dmp-head {
      padding: 4px 8px 2px;
      font-size: 11px;
      line-height: 16px;
      color: var(--dsw-alias-label-tertiary);
    }
    .dmp-empty {
      padding: 2px 8px 6px;
      font-size: 12px;
      line-height: 18px;
      color: var(--dsw-alias-label-tertiary);
    }
    .dmp-row {
      box-sizing: border-box;
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-height: 34px;
      padding: 5px 7px;
      border: 0;
      border-radius: var(--dsw-radius-md);
      background: transparent;
      color: var(--dsw-alias-label-primary);
      font: inherit;
      font-size: 13px;
      line-height: 20px;
      text-align: left;
      cursor: pointer;
      outline: none;
    }
    .dmp-row:disabled {
      color: var(--dsw-alias-label-dimmed);
      cursor: default;
    }
    .dmp-row-static,
    .dmp-row-switch {
      cursor: default;
    }
    .dmp-row-static {
      color: var(--dsw-alias-label-secondary);
    }
    .dmp-row:focus-visible {
      background: var(--dsw-alias-interactive-bg-hover);
    }
    @media (hover: hover) {
      .dmp-row:not(:disabled):not(.dmp-row-static):hover {
        background: var(--dsw-alias-interactive-bg-hover);
      }
    }
    .dmp-badge {
      flex: 0 0 auto;
      width: 16px;
      text-align: center;
      color: var(--dsw-alias-label-tertiary);
      font-variant-numeric: tabular-nums;
    }
    .dmp-name {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .dmp-effort {
      flex: 0 0 auto;
      font-size: 11px;
      line-height: 16px;
      color: var(--dsw-alias-label-tertiary);
    }
    .dmp-check {
      flex: 0 0 14px;
      text-align: center;
      font-size: 12px;
      color: var(--dsw-alias-label-primary);
    }
    .dmp-row-active {
      background: var(--dsw-alias-interactive-bg-active);
    }
    .dmp-row-active .dmp-name {
      font-weight: 600;
    }
    .dmp-plus {
      flex: 0 0 auto;
      width: 16px;
      text-align: center;
      color: var(--dsw-alias-label-tertiary);
    }
    .dmp-switch {
      position: relative;
      flex: 0 0 auto;
      width: 28px;
      height: 16px;
      padding: 0;
      border: 0;
      border-radius: 999px;
      background: var(--dsw-alias-border-l2);
      cursor: pointer;
      transition: background 0.15s ease;
    }
    .dmp-switch-on {
      background: var(--dsw-alias-brand-primary);
    }
    .dmp-switch:disabled {
      opacity: 0.5;
      cursor: default;
    }
    .dmp-switch:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 2px;
    }
    .dmp-knob {
      position: absolute;
      top: 2px;
      left: 2px;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #fff;
      transition: transform 0.15s ease;
    }
    .dmp-switch-on .dmp-knob {
      transform: translateX(12px);
    }
    .dmp-toast {
      position: fixed;
      left: 50%;
      bottom: 112px;
      transform: translateX(-50%);
      z-index: 2200;
      max-width: min(420px, 80vw);
      padding: 7px 14px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 999px;
      background: var(--dsw-alias-bg-layer-2);
      box-shadow: var(--dsw-elevation-prominent);
      color: var(--dsw-alias-label-primary);
      font-size: 12.5px;
      line-height: 18px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      pointer-events: none;
    }

    .dmp-cfg-list {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .dmp-cfg-item {
      display: grid;
      grid-template-columns: auto auto minmax(0, 1fr) minmax(0, auto) auto;
      align-items: center;
      gap: 6px 8px;
      padding-block: 7px;
    }
    .dmp-cfg-item + .dmp-cfg-item { border-top: 1px solid var(--dsw-alias-border-l1); }
    .dmp-cfg-name, .dmp-add-title {
      font-size: 13px;
      line-height: 20px;
      font-weight: 500;
      overflow-wrap: anywhere;
    }
    .dmp-add-title { margin: 0; }
    .dmp-shortcut {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      align-items: center;
      gap: 2px;
      min-width: 0;
    }
    .dmp-cfg-item .dnt-error { grid-column: 3 / -1; overflow-wrap: anywhere; }
    .dmp-grip {
      display: grid;
      place-items: center;
      width: 20px;
      height: 28px;
      color: var(--dsw-alias-label-tertiary);
      cursor: grab;
      user-select: none;
    }
    .dmp-grip:active { cursor: grabbing; }
    .dmp-cfg-item-dragging { opacity: 0.45; }
    .dmp-cfg-item-dragover {
      border-radius: 6px;
      outline: 2px dashed var(--dsw-alias-brand-primary);
    }
    .dmp-cfg-list ~ .dmp-slot-actions {
      padding-top: 12px;
      border-top: 1px solid var(--dsw-alias-border-l1);
    }
    .dmp-slot-actions .dnt-danger { margin-inline-start: auto; }

    .dmp-add-form, .dmp-add-fields, .dmp-picker, .dmp-picker-group {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
    }
    .dmp-add-form, .dmp-add-fields { gap: 12px; }
    .dmp-add-fields {
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
      align-items: start;
    }
    .dmp-add-fields .dnt-field {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 4px;
      padding: 0;
      border: 0;
    }
    .dmp-select {
      min-width: 0;
      width: 100%;
      min-height: 32px;
      padding: 4px 8px;
      border: 1px solid var(--dsw-alias-border-l2);
      border-radius: 7px;
      background: var(--dsw-alias-bg-base);
      color: var(--dsw-alias-label-primary);
      font: inherit;
      font-size: 13px;
      line-height: 20px;
    }
    .dmp-picker-trigger {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 8px;
      text-align: start;
      overflow-wrap: anywhere;
    }
    .dmp-picker-trigger::after {
      content: '';
      width: 6px;
      height: 6px;
      margin-inline: 2px;
      border: solid var(--dsw-alias-label-tertiary);
      border-width: 0 1.5px 1.5px 0;
      transform: rotate(45deg);
    }
    .dmp-picker { width: 100%; gap: 4px; }
    .dmp-picker-list {
      max-height: 14rem;
      overflow-y: auto;
      padding: 4px;
      border: 1px solid var(--dsw-alias-border-l2);
      border-radius: 7px;
      background: var(--dsw-alias-bg-base);
    }
    .dmp-picker-list:empty { padding: 0; border: 0; }
    .dmp-provider, .dmp-picker-item { padding: 4px 6px; overflow-wrap: anywhere; }
    .dmp-provider { color: var(--dsw-alias-label-tertiary); font-size: 12px; }
    .dmp-picker-item {
      position: relative;
      padding-inline-end: 24px;
      border: 0;
      border-radius: 5px;
      background: transparent;
      color: var(--dsw-alias-label-primary);
      font: inherit;
      font-size: 13px;
      line-height: 1.5;
      text-align: start;
    }
    .dmp-picker-item-active, .dmp-picker-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
    .dmp-picker-item[aria-selected='true']::after {
      content: '';
      position: absolute;
      inset-inline-end: 10px;
      top: 50%;
      width: 5px;
      height: 10px;
      border: solid currentColor;
      border-width: 0 1.5px 1.5px 0;
      transform: translateY(-60%) rotate(45deg);
    }

    @container dnt-toolset (max-width: 520px) {
      .dmp-cfg-item { grid-template-columns: auto auto minmax(0, 1fr) auto; }
      .dmp-cfg-name { grid-column: 3 / -1; }
      .dmp-shortcut { grid-column: 3; justify-content: flex-start; }
      .dmp-delete { grid-column: 4; justify-self: end; }
      .dmp-add-fields { grid-template-columns: minmax(0, 1fr); }
    }
  `;

  /** `①`…`⑨` for a slot number, or the number itself outside the range. */
  function slotBadge(slot) {
    const index = Number(slot) - 1;
    return Number.isInteger(index) && index >= 0 && index < MP_SLOT_BADGES.length ? MP_SLOT_BADGES[index] : String(slot);
  }

  /** Stable identity of a model route; empty when the selection is incomplete. */
  function routeKey(selection) {
    if (!selection || !isNonEmptyString(selection.provider) || !isNonEmptyString(selection.model)) return '';
    return `${selection.provider}/${selection.model}`;
  }

  /** The catalog entry for one provider/model pair, or null. */
  function findModel(groups, provider, model) {
    const list = Array.isArray(groups) ? groups : [];
    for (const group of list) {
      if (!group || group.id !== provider) continue;
      for (const entry of group.models || []) {
        if (entry && entry.id === model) return entry;
      }
    }
    return null;
  }

  /** Adapter-declared reasoning levels, in the provider's order (low → high). */
  function effortLevels(model) {
    const reasoning = model && model.reasoning;
    return reasoning && Array.isArray(reasoning.efforts) ? reasoning.efforts : [];
  }

  /** The provider's default level, or undefined when it declares none. */
  function defaultEffort(model) {
    const reasoning = model && model.reasoning;
    return reasoning && isNonEmptyString(reasoning.defaultEffort) ? reasoning.defaultEffort : undefined;
  }

  /** Localized label of one level id, falling back to the raw id. */
  function effortLabel(levels, id) {
    if (!isNonEmptyString(id)) return undefined;
    for (const level of levels || []) {
      if (level && level.id === id) return isNonEmptyString(level.name) ? level.name : id;
    }
    return id;
  }

  /** Effective effort of a selection: explicit value, else the model default. */
  function effectiveEffort(model, selection) {
    if (selection && isNonEmptyString(selection.reasoningEffort)) return selection.reasoningEffort;
    return defaultEffort(model);
  }

  /**
   * DSH-style slot title: the model display name followed by the effort's
   * display name — the same composition as the composer's model trigger. A
   * preset without a pinned effort shows the model name alone.
   */
  function presetTitle(preset, model) {
    const name = model && isNonEmptyString(model.name) ? model.name : (preset && preset.model) || '';
    const effort = preset && isNonEmptyString(preset.effort)
      ? effortLabel(effortLevels(model), preset.effort)
      : undefined;
    return effort === undefined || effort === '' ? name : `${name} ${effort}`;
  }

  /**
   * Case-insensitive model search over the provider name, model id and display
   * name. Returns the catalog groups with only the matching models, in catalog
   * order; a provider-name hit keeps all of that provider's models.
   */
  function filterCatalog(groups, query) {
    const needle = typeof query === 'string' ? query.trim().toLowerCase() : '';
    const rows = [];
    for (const group of Array.isArray(groups) ? groups : []) {
      if (!group || !Array.isArray(group.models)) continue;
      const providerHit = needle !== '' && `${group.name || ''} ${group.id || ''}`.toLowerCase().includes(needle);
      const models = group.models.filter((model) => {
        if (!model || !isNonEmptyString(model.id)) return false;
        if (needle === '' || providerHit) return true;
        return model.id.toLowerCase().includes(needle)
          || String(model.name || '').toLowerCase().includes(needle);
      });
      if (models.length > 0) rows.push({ group, models });
    }
    return rows;
  }

  /**
   * Pure logic for stored presets, remembered efforts and the directory-sync
   * decision. Nothing here touches React, the DOM, localStorage or Cordis, so the
   * whole table is directly unit-testable with `node --test`.
   */


  /** A fresh, empty plugin state. */
  function presetEmptyState() {
    return {
      version: 1,
      slots: {},
      memory: {},
      rememberEffort: MP_DEFAULT_REMEMBER,
      showToast: MP_DEFAULT_TOAST,
    };
  }

  /** `"3"` for 3 within 1..9, otherwise null. */
  function presetSlotKey(slot) {
    const value = Number(slot);
    return Number.isInteger(value) && value >= MP_SLOT_MIN && value <= MP_SLOT_MAX ? String(value) : null;
  }

  /** Coerce one stored preset; invalid or incomplete entries are dropped. */
  function normalizePreset(raw) {
    if (!raw || !isNonEmptyString(raw.provider) || !isNonEmptyString(raw.model)) return null;
    const preset = { provider: raw.provider, model: raw.model };
    if (isNonEmptyString(raw.effort)) preset.effort = raw.effort;
    if (isNonEmptyString(raw.label)) {
      const label = raw.label.trim().slice(0, 40);
      if (label !== '') preset.label = label;
    }
    return preset;
  }

  /** Coerce the whole stored document; unknown shapes fall back to defaults. */
  function normalizePresetState(raw) {
    const base = presetEmptyState();
    if (!raw || typeof raw !== 'object') return base;

    const slots = {};
    const rawSlots = raw.slots && typeof raw.slots === 'object' ? raw.slots : {};
    for (const key of Object.keys(rawSlots)) {
      const slot = presetSlotKey(key);
      if (slot === null) continue;
      const preset = normalizePreset(rawSlots[key]);
      if (preset !== null) slots[slot] = preset;
    }

    const memory = {};
    const rawMemory = raw.memory && typeof raw.memory === 'object' ? raw.memory : {};
    for (const key of Object.keys(rawMemory)) {
      if (!isNonEmptyString(key)) continue;
      const value = rawMemory[key];
      if (value === null) memory[key] = null;
      else if (isNonEmptyString(value)) memory[key] = value;
    }

    return {
      version: 1,
      slots,
      memory,
      rememberEffort: typeof raw.rememberEffort === 'boolean' ? raw.rememberEffort : MP_DEFAULT_REMEMBER,
      showToast: typeof raw.showToast === 'boolean' ? raw.showToast : MP_DEFAULT_TOAST,
    };
  }

  /** Lowest free slot number, or null when all nine are taken. */
  function firstEmptyPresetSlot(state) {
    for (let slot = MP_SLOT_MIN; slot <= MP_SLOT_MAX; slot += 1) {
      if (!state.slots[String(slot)]) return slot;
    }
    return null;
  }

  /**
   * Renumber occupied slots to 1..N, keeping their order. Slot numbers are
   * positions: deleting a middle slot shifts the following presets down, so the
   * list never shows a hole. Remembered efforts are keyed by route and survive.
   */
  function compactPresetSlots(state) {
    const slots = orderedPresetSlots(state);
    if (slots.length === 0) return state;
    if (slots.every((slot, index) => slot === index + 1)) return state;
    const next = presetEmptyState();
    next.memory = state.memory;
    next.rememberEffort = state.rememberEffort;
    next.showToast = state.showToast;
    slots.forEach((slot, index) => {
      next.slots[String(index + 1)] = state.slots[String(slot)];
    });
    return next;
  }

  /**
   * The slot a new preset should occupy: one past the current highest slot, so a
   * deleted slot is never backfilled by the next add. Falls back to the first
   * free number only for a legacy sparse state whose tail is already at the cap.
   */
  function nextAppendSlot(state) {
    const slots = orderedPresetSlots(state);
    if (slots.length >= MP_SLOT_MAX) return null;
    const highest = slots.length > 0 ? slots[slots.length - 1] : MP_SLOT_MIN - 1;
    if (highest < MP_SLOT_MAX && state.slots[String(highest + 1)] === undefined) return highest + 1;
    return firstEmptyPresetSlot(state);
  }

  /** Occupied slots in ascending order. */
  function orderedPresetSlots(state) {
    return Object.keys(state.slots)
      .map(Number)
      .sort((left, right) => left - right);
  }

  /**
   * The nearest occupied slot in one direction, or null at the edge. Reordering
   * walks occupied slots only, so gaps left by deletions never become rows.
   */
  function neighborSlot(state, slot, delta) {
    const occupied = orderedPresetSlots(state);
    const index = occupied.indexOf(Number(slot));
    if (index < 0) return null;
    const target = index + (delta < 0 ? -1 : 1);
    if (target < 0 || target >= occupied.length) return null;
    return occupied[target];
  }

  /**
   * Swap the presets of two slots; every other slot keeps its position. Slot
   * numbers are positional identities (their shortcut defaults follow the
   * number), so a reorder moves content between them and never renames a slot.
   */
  function swapPresetSlots(state, left, right) {
    const first = presetSlotKey(left);
    const second = presetSlotKey(right);
    if (first === null || second === null || first === second) return state;
    const leftPreset = state.slots[first];
    const rightPreset = state.slots[second];
    if (leftPreset === undefined && rightPreset === undefined) return state;
    const slots = { ...state.slots };
    delete slots[first];
    delete slots[second];
    if (rightPreset !== undefined) slots[first] = rightPreset;
    if (leftPreset !== undefined) slots[second] = leftPreset;
    return { ...state, slots };
  }

  /** Immutable write of one slot. */
  function setPreset(state, slot, preset) {
    const key = presetSlotKey(slot);
    if (key === null) return state;
    const normalized = normalizePreset(preset);
    if (normalized === null) return state;
    return { ...state, slots: { ...state.slots, [key]: normalized } };
  }

  /** Immutable removal of one slot. */
  function removePresetSlot(state, slot) {
    const key = presetSlotKey(slot);
    if (key === null || !state.slots[key]) return state;
    const slots = { ...state.slots };
    delete slots[key];
    return { ...state, slots };
  }

  /** Immutable removal of every slot; the remembered efforts stay. */
  function clearPresets(state) {
    if (Object.keys(state.slots).length === 0) return state;
    return { ...state, slots: {} };
  }

  /**
   * The slot whose preset equals the selection, or null. Comparison is on the
   * route plus the *effective* effort (explicit value, else the model default),
   * so a preset that pins a level still highlights when DSH omits the effort.
   * `model` is the catalog entry of the current route; pass null when unknown.
   */
  function matchPresetSlot(state, current, model) {
    if (!current) return null;
    const route = routeKey(current);
    if (route === '') return null;
    const currentEffort = effectiveEffort(model, current);
    for (const key of Object.keys(state.slots)) {
      const preset = state.slots[key];
      if (!preset || routeKey(preset) !== route) continue;
      const presetEffort = isNonEmptyString(preset.effort) ? preset.effort : defaultEffort(model);
      if (presetEffort === currentEffort) return Number(key);
    }
    return null;
  }

  /**
   * Move one level through the adapter's list.
   * @returns `{ id, atEnd, reason }`: `atEnd` with reason `edge` means the edge
   *   was reached, `empty`/`single` mean the model cannot be nudged at all.
   */
  function nudgeEffort(levels, current, delta) {
    const list = Array.isArray(levels) ? levels.filter((level) => level && isNonEmptyString(level.id)) : [];
    if (list.length === 0) return { id: null, atEnd: true, reason: 'empty' };
    if (list.length === 1) return { id: list[0].id, atEnd: true, reason: 'single' };
    let index = list.findIndex((level) => level.id === current);
    /* An unknown effort is the provider default: it has no position in the list,
       so start from the middle. Stepping from either extreme instead would jump
       to the far end and read as an inverted direction. */
    if (index < 0) index = Math.floor((list.length - 1) / 2);
    const next = index + delta;
    if (next < 0 || next >= list.length) return { id: null, atEnd: true, reason: 'edge' };
    return { id: list[next].id, atEnd: false, reason: '' };
  }

  /**
   * Decide what one directory snapshot means.
   *
   * - A new route with a remembered effort different from the one DSH just picked
   *   asks for `restore` (the plugin re-selects the remembered level once).
   * - The same route with a different effort is a deliberate user choice, so it
   *   asks for `remember` (a null effort means "explicitly Default").
   * - Anything else is `none`; `route`/`effort` are always returned so the caller
   *   can advance its own bookkeeping without recomputing them.
   */
  function decidePresetSync(input) {
    const memory = input.memory || {};
    const route = routeKey(input.selection);
    if (route === '') return { action: 'none', route: undefined, effort: undefined };
    const effort = isNonEmptyString(input.selection.reasoningEffort) ? input.selection.reasoningEffort : null;

    if (route !== input.lastRoute) {
      if (input.enabled === false) return { action: 'none', route, effort };
      const remembered = memory[route];
      if (!isNonEmptyString(remembered) || remembered === effort) return { action: 'none', route, effort };
      return { action: 'restore', route, effort: remembered, from: effort };
    }

    if (effort !== input.lastEffort) return { action: 'remember', route, effort };
    return { action: 'none', route, effort };
  }

  /**
   * localStorage persistence. The document is validated on the way out through
   * `normalizePresetState`, so a hand-edited or future-version value never crashes the
   * plugin; it simply falls back to defaults.
   */


  function presetReadRaw() {
    try {
      if (typeof localStorage === 'undefined') return null;
      return localStorage.getItem(MP_STORE_KEY);
    } catch (error) {
      return null;
    }
  }

  /** Load and normalize the stored state. */
  function loadPresetState() {
    const raw = presetReadRaw();
    if (typeof raw !== 'string' || raw === '') return normalizePresetState(null);
    try {
      return normalizePresetState(JSON.parse(raw));
    } catch (error) {
      return normalizePresetState(null);
    }
  }

  /** Persist the state; a full or disabled storage keeps the session usable. */
  function savePresetState(state) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(MP_STORE_KEY, JSON.stringify(state));
    } catch (error) {
      /* ignore quota and privacy-mode failures */
    }
  }

  /**
   * Runtime controller: owns the persisted state, the live session directory
   * binding, the remembered-effort sync, and every operation the UI and the
   * shortcuts invoke. Services are resolved lazily through `ctx.get`, so the
   * plugin keeps working (in reduced form) when an optional service is absent.
   */






  /** Build the controller once per plugin instance. */
  function createPresetController(options) {
    const ctx = options.ctx;
    const t = options.t;
    const composer = options.composer ?? createComposerFocus(ctx);
    /** Tool on/off switch owned by the toolset card; disabled means "hands off". */
    const isEnabled = typeof options.isEnabled === 'function' ? options.isEnabled : () => true;

    /* Compact a legacy stored document once: slot numbers are positions, so a
       hole left by an older build must not show up as a gap in the list. */
    let state = compactPresetSlots(loadPresetState());
    const listeners = new Set();
    let scope = null;
    let activeSession = null;
    let bound = null;
    let lastRoute = null;
    let lastEffort = null;
    /** A restore that was skipped because the tool was off, awaiting resolution. */
    let deferredRestore = null;
    let priming = false;
    let restoring = false;
    /** Serialises shortcut rebinds triggered by slot movement. */
    let shortcutWriteQueue = Promise.resolve();
    let toast = null;
    let toastTimer = null;

    function subscribe(listener) {
      if (typeof listener !== 'function') return () => {};
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }

    function publish() {
      for (const listener of Array.from(listeners)) {
        try {
          listener();
        } catch (error) {
          /* one failing listener must not stop the others */
        }
      }
    }

    function getSnapshot() {
      return state;
    }

    function getToast() {
      return toast;
    }

    function notify(text) {
      if (!text) return;
      toast = { text: String(text), seq: toast ? toast.seq + 1 : 1 };
      if (toastTimer !== null) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toastTimer = null;
        toast = null;
        publish();
      }, MP_TOAST_MS);
      publish();
    }

    /** Localized text with `{name}` placeholders replaced by hand. */
    function format(key, vars) {
      let text = t(key);
      const values = vars || {};
      for (const name of Object.keys(values)) {
        text = text.split(`{${name}}`).join(String(values[name]));
      }
      return text;
    }

    function service(name) {
      for (const source of [scope, ctx]) {
        if (!source) continue;
        try {
          const value = typeof source.get === 'function' ? source.get(name) : source[name];
          if (value !== undefined && value !== null) return value;
        } catch (error) {
          /* try the next source */
        }
      }
      return undefined;
    }

    function currentSessionId() {
      const workspace = service('uiWorkspace');
      try {
        const selection = workspace && workspace.selection;
        const snapshot = selection && typeof selection.getSnapshot === 'function' ? selection.getSnapshot() : null;
        const id = snapshot && snapshot.sessionId;
        if (typeof id === 'string' && id !== '') return id;
      } catch (error) {
        /* fall through to the retained main-view session */
      }
      /* The settings page can be opened from a whole-page panel, where the
         workspace selection carries no session; fall back to the session the
         main view still retains so the picker keeps working there. */
      const sessions = service('sessions');
      try {
        const list = sessions && sessions.list && typeof sessions.list.getSnapshot === 'function'
          ? sessions.list.getSnapshot()
          : null;
        const rows = list && list.byId ? Object.values(list.byId) : [];
        const retained = rows.filter((row) => row && row.retainedBy && (row.retainedBy.mainView || 0) > 0);
        const last = retained.length > 0 ? retained[retained.length - 1] : null;
        if (last && typeof last.id === 'string' && last.id !== '') return last.id;
      } catch (error) {
        /* no retained session */
      }
      return null;
    }

    function isSubagent(id) {
      const sessions = service('sessions');
      try {
        return Boolean(sessions
          && typeof sessions.subagentAddress === 'function'
          && sessions.subagentAddress(id) !== undefined);
      } catch (error) {
        return false;
      }
    }

    function directoryFor(id) {
      const models = service('modelDirectories');
      if (!models || typeof models.directoryFor !== 'function' || !id) return null;
      try {
        return models.directoryFor(id);
      } catch (error) {
        return null;
      }
    }

    function directoryStore(id) {
      const directory = directoryFor(id);
      return directory ? directory.store : null;
    }

    function persist() {
      savePresetState(state);
    }

    function setScope(next) {
      scope = next || null;
    }

    function detach() {
      unbind();
      scope = null;
      activeSession = null;
    }

    /** Follow the active session: rebind the directory subscription on change. */
    function bind() {
      const id = currentSessionId();
      if (id === activeSession) {
        /* The service may have appeared after the first bind; retry once. */
        if (id !== null && bound === null) attach(id);
        return;
      }
      unbind();
      activeSession = id;
      if (id === null) return;
      attach(id);
    }

    function attach(id) {
      const directory = directoryFor(id);
      if (!directory) return;
      let off = null;
      try {
        off = directory.store.subscribe(onStore);
      } catch (error) {
        off = null;
      }
      bound = { id, directory, off };
      priming = true;
      lastRoute = null;
      lastEffort = null;
      deferredRestore = null;
      onStore();
    }

    function unbind() {
      if (bound && typeof bound.off === 'function') {
        try {
          bound.off();
        } catch (error) {
          /* ignore */
        }
      }
      bound = null;
      priming = false;
      lastRoute = null;
      lastEffort = null;
      deferredRestore = null;
    }

    /** The first snapshot of a binding only seeds bookkeeping; it never restores. */
    function onStore() {
      if (!bound || restoring) return;
      let snapshot = null;
      try {
        snapshot = bound.directory.store.getSnapshot();
      } catch (error) {
        snapshot = null;
      }
      const selection = snapshot && snapshot.current;
      if (!selection) return;

      if (priming) {
        priming = false;
        lastRoute = routeKey(selection);
        lastEffort = selection.reasoningEffort || null;
        return;
      }

      const decision = decidePresetSync({
        lastRoute,
        lastEffort,
        selection,
        memory: state.memory,
        enabled: state.rememberEffort,
      });
      if (decision.route === undefined) return;
      if (deferredRestore !== null && deferredRestore.route !== decision.route) deferredRestore = null;

      if (decision.action === 'remember') {
        /* A disabled tool defers the restore instead of performing it, so the
         * next publish is usually the provider resolving that model's default
         * effort. That is not an explicit choice and must not be remembered;
         * only a change away from the deferred baseline is. */
        const resolution = deferredRestore !== null
          && deferredRestore.route === decision.route
          && (deferredRestore.from === null || decision.effort === deferredRestore.from);
        deferredRestore = null;
        lastRoute = decision.route;
        lastEffort = decision.effort;
        if (resolution) return;

        /* Remembering keeps working while the tool is off: the promise is "this
         * model's last explicit effort", and dropping those edits would make a
         * re-enabled tool restore a staler value than the user last chose. */
        if (state.memory[decision.route] !== decision.effort) {
          state = { ...state, memory: { ...state.memory, [decision.route]: decision.effort } };
          persist();
          publish();
        }
        return;
      }

      lastRoute = decision.route;
      /* Track the effort the session actually shows, not the one we wanted to
       * restore: a skipped restore must not look like an explicit change later. */
      lastEffort = decision.action === 'restore' ? (decision.from === undefined ? null : decision.from) : decision.effort;

      if (decision.action === 'restore') {
        if (!isEnabled()) {
          deferredRestore = { route: decision.route, from: lastEffort, target: decision.effort };
          return;
        }
        const model = findModel(snapshot.groups, selection.provider, selection.model);
        if (!model) return;
        const levels = effortLevels(model);
        if (!levels.some((level) => level && level.id === decision.effort)) return;
        /* The host already landed on the same effective level: nothing to do. */
        if (effectiveEffort(model, selection) === decision.effort) return;
        lastEffort = decision.effort;
        void restore(bound.directory, selection, decision.effort);
      }
    }

    /** One corrective select per route change; failures stay silent. */
    async function restore(directory, selection, effort) {
      restoring = true;
      try {
        await directory.select({
          provider: selection.provider,
          model: selection.model,
          reasoningEffort: effort,
        });
      } catch (error) {
        /* ignore: the next route change retries */
      } finally {
        restoring = false;
      }
    }

    async function ensureCatalog(directory) {
      let snapshot = null;
      try {
        snapshot = directory.store.getSnapshot();
      } catch (error) {
        snapshot = null;
      }
      if (snapshot && snapshot.status === 'ready' && snapshot.groups.length > 0) return snapshot;
      try {
        await directory.load();
      } catch (error) {
        /* surfaced by the caller as an empty/unavailable catalog */
      }
      try {
        return directory.store.getSnapshot();
      } catch (error) {
        return null;
      }
    }

    /**
     * Select one complete model route; `describe` builds the confirmation toast.
     * @returns whether the host accepted the selection.
     */
    async function applySelection(sessionId, selection, describe) {
      if (!sessionId) {
        notify(format('toast.noSession'));
        return false;
      }
      if (isSubagent(sessionId)) {
        notify(format('toast.subagent'));
        return false;
      }
      const directory = directoryFor(sessionId);
      if (!directory) {
        notify(format('toast.noDir'));
        return false;
      }
      const snapshot = await ensureCatalog(directory);
      if (!snapshot) {
        notify(format('toast.noDir'));
        return false;
      }
      const model = findModel(snapshot.groups, selection.provider, selection.model);
      if (!model) {
        notify(format('toast.unavailable'));
        return false;
      }
      const levels = effortLevels(model);
      const effort = typeof selection.effort === 'string'
        && levels.some((level) => level && level.id === selection.effort)
        ? selection.effort
        : undefined;
      const route = routeKey({ provider: selection.provider, model: selection.model });

      restoring = true;
      let result = null;
      try {
        result = await directory.select(effort === undefined
          ? { provider: selection.provider, model: selection.model }
          : { provider: selection.provider, model: selection.model, reasoningEffort: effort });
      } catch (error) {
        result = { ok: false, error: { message: error instanceof Error ? error.message : String(error) } };
      } finally {
        restoring = false;
      }

      if (!result || result.ok !== true) {
        const error = result && result.error;
        const detail = error
          ? `${error.code ? `${error.code}: ` : ''}${error.message || ''}`.trim()
          : 'unknown error';
        notify(error && error.code === 'session/writer-held'
          ? format('toast.busy')
          : format('toast.failed', { message: detail }));
        return false;
      }

      if (sessionId === activeSession) {
        lastRoute = route;
        lastEffort = effort === undefined ? null : effort;
      }
      if (state.rememberEffort) {
        const next = effort === undefined ? null : effort;
        if (state.memory[route] !== next) {
          state = { ...state, memory: { ...state.memory, [route]: next } };
          persist();
          publish();
        }
      }

      if (typeof describe === 'function') {
        const text = describe({
          model,
          effort,
          effortName: effort === undefined
            ? format('presets.defaultEffort')
            : (effortLabel(levels, effort) || effort),
        });
        if (text) notify(text);
      }
      return true;
    }

    /** Apply slot `slot`; `fromShortcut` adds the keyboard confirmation toast. */
    async function applySlot(slot, options) {
      const opts = options || {};
      const preset = state.slots[String(slot)];
      if (!preset) {
        if (opts.fromShortcut) notify(format('toast.emptySlot', { slot: slotBadge(slot) }));
        return false;
      }
      const badge = slotBadge(slot);
      const label = preset.model;
      const describe = opts.fromShortcut && state.showToast
        ? (info) => format('toast.preset', { slot: badge, label, effort: info.effortName })
        : null;
      return applySelection(
        opts.sessionId === undefined ? currentSessionId() : opts.sessionId,
        { provider: preset.provider, model: preset.model, effort: preset.effort },
        describe,
      );
    }

    /** Raise (delta > 0) or lower the current model's effort one level. */
    async function stepEffort(delta) {
      const sessionId = currentSessionId();
      if (!sessionId) {
        notify(format('toast.noSession'));
        return false;
      }
      if (isSubagent(sessionId)) {
        notify(format('toast.subagent'));
        return false;
      }
      const directory = directoryFor(sessionId);
      if (!directory) {
        notify(format('toast.noDir'));
        return false;
      }
      const snapshot = await ensureCatalog(directory);
      if (!snapshot || !snapshot.current) {
        notify(format('toast.noSelection'));
        return false;
      }
      const current = snapshot.current;
      const model = findModel(snapshot.groups, current.provider, current.model);
      if (!model) {
        notify(format('toast.unavailable'));
        return false;
      }
      const levels = effortLevels(model);
      const step = nudgeEffort(levels, effectiveEffort(model, current), delta);
      if (step.atEnd) {
        const text = step.reason === 'edge'
          ? format(delta > 0 ? 'toast.effortMax' : 'toast.effortMin')
          : format('toast.noEfforts');
        notify(text);
        return false;
      }
      return applySelection(
        sessionId,
        { provider: current.provider, model: current.model, effort: step.id },
        state.showToast ? (info) => format('toast.effort', { effort: info.effortName }) : null,
      );
    }

    /** Save the active session's current selection into the first free slot. */
    function saveCurrent() {
      const sessionId = currentSessionId();
      if (!sessionId) {
        notify(format('toast.noSession'));
        return null;
      }
      if (isSubagent(sessionId)) {
        notify(format('toast.subagent'));
        return null;
      }
      const directory = directoryFor(sessionId);
      if (!directory) {
        notify(format('toast.noDir'));
        return null;
      }
      let snapshot = null;
      try {
        snapshot = directory.store.getSnapshot();
      } catch (error) {
        snapshot = null;
      }
      const current = snapshot && snapshot.current;
      if (!current) {
        notify(format('toast.noSelection'));
        return null;
      }
      const result = addSlot({
        provider: current.provider,
        model: current.model,
        effort: current.reasoningEffort,
      });
      if (result.ok) return result.slot;
      return typeof result.slot === 'number' ? result.slot : null;
    }

    /**
     * Add one provider/model/effort combination to the first free slot. The
     * settings page calls this with the picker's choice; the model menu calls it
     * through {@link saveCurrent}.
     * @returns `{ ok, slot?, reason? }`; the confirmation toast is emitted here.
     */
    function addSlot(selection) {
      if (!selection
        || typeof selection.provider !== 'string' || selection.provider === ''
        || typeof selection.model !== 'string' || selection.model === '') {
        notify(format('toast.noSelection'));
        return { ok: false, reason: 'invalid' };
      }
      const effort = typeof selection.effort === 'string' && selection.effort !== '' ? selection.effort : undefined;
      const route = routeKey({ provider: selection.provider, model: selection.model });
      for (const key of Object.keys(state.slots)) {
        const preset = state.slots[key];
        if (routeKey(preset) !== route) continue;
        const presetEffort = typeof preset.effort === 'string' && preset.effort !== '' ? preset.effort : undefined;
        if (presetEffort !== effort) continue;
        notify(format('toast.alreadySaved', { slot: slotBadge(Number(key)) }));
        return { ok: false, reason: 'exists', slot: Number(key) };
      }
      const slot = nextAppendSlot(state);
      if (slot === null) {
        notify(format('toast.full'));
        return { ok: false, reason: 'full' };
      }
      state = setPreset(state, slot, { provider: selection.provider, model: selection.model, effort });
      persist();
      publish();
      notify(format('presets.savedAs', { slot: slotBadge(slot) }));
      /* A fresh slot starts unbound: drop any stored override for that number. */
      try {
        const task = resetSlotShortcut(slot);
        if (task && typeof task.catch === 'function') task.catch(() => {});
      } catch (error) {
        /* the slot itself is saved; the shortcut keeps its stored state */
      }
      return { ok: true, slot };
    }

    /** Ensure the active session's model catalog is loaded for the picker. */
    function loadCatalog() {
      const directory = directoryFor(currentSessionId());
      if (!directory || typeof directory.load !== 'function') return Promise.resolve(null);
      try {
        const task = directory.load();
        if (task && typeof task.catch === 'function') task.catch(() => {});
        return task;
      } catch (error) {
        return Promise.resolve(null);
      }
    }

    function deleteSlot(slot) {
      if (!state.slots[String(slot)]) return;
      const ordered = orderedPresetSlots(state);
      const moves = planCompactionShortcutMoves(ordered, Number(slot));
      /* Positions stay contiguous: the presets after the deleted one shift down,
         and the freed tail number is what the next add will use. */
      state = compactPresetSlots(removePresetSlot(state, slot));
      persist();
      publish();
      queueSlotShortcutMoves(moves);
      notify(format('toast.removed', { slot: slotBadge(slot) }));
    }

    /** Exchange two occupied slots (drag reorder); returns whether it moved. */
    function moveSlotTo(from, to) {
      const left = Number(from);
      const right = Number(to);
      if (!Number.isInteger(left) || !Number.isInteger(right) || left === right) return false;
      if (!state.slots[String(left)] || !state.slots[String(right)]) return false;
      return swapSlotsWithShortcuts(left, right);
    }

    function clearAll() {
      if (Object.keys(state.slots).length === 0) return;
      state = clearPresets(state);
      persist();
      publish();
      notify(format('toast.cleared'));
    }

    function setRemember(value) {
      state = { ...state, rememberEffort: Boolean(value) };
      persist();
      publish();
    }

    function setShowToast(value) {
      state = { ...state, showToast: Boolean(value) };
      persist();
      publish();
    }

    /** Reorder: swap this slot's preset with the nearest occupied neighbour. */
    function moveSlot(slot, delta) {
      const target = neighborSlot(state, slot, delta);
      if (target === null) return false;
      return swapSlotsWithShortcuts(Number(slot), target);
    }

    /** Compare the physical key or key pair and the complete modifier set. */
    function sameShortcutBinding(left, right) {
      const leftBinding = left === undefined ? null : left;
      const rightBinding = right === undefined ? null : right;
      if (leftBinding === null || rightBinding === null) return leftBinding === rightBinding;
      const sameKeys = (leftBinding.code === rightBinding.code && leftBinding.secondCode === rightBinding.secondCode)
        || (leftBinding.code === rightBinding.secondCode && leftBinding.secondCode === rightBinding.code);
      if (!sameKeys) return false;
      const leftModifiers = Array.isArray(leftBinding.modifiers) ? leftBinding.modifiers : [];
      const rightModifiers = Array.isArray(rightBinding.modifiers) ? rightBinding.modifiers : [];
      return leftModifiers.length === rightModifiers.length
        && leftModifiers.every((modifier) => rightModifiers.includes(modifier));
    }

    /** Whether a binding is just "the chord of this slot number". */
    function followsSlotNumber(slot, binding) {
      if (!binding) return false;
      const chord = slotChord(slot);
      return chord !== null && sameShortcutBinding(binding, chord);
    }

    /**
     * The effective binding of a slot command, or `known:false` when the command
     * is not registered (service absent or catalog not ready yet).
     */
    function readSlotBinding(slot) {
      const info = slotShortcut(slot);
      if (!info) return { known: false, binding: null };
      return { known: true, binding: info.binding === undefined ? null : info.binding };
    }

    /**
     * Shortcuts belong to the preset, not the position: a custom binding moves
     * with its slot content, while a follow-the-number binding is re-resolved to
     * the destination slot's chord.
     */
    function planSwapShortcutMoves(left, right) {
      const leftInfo = readSlotBinding(left);
      const rightInfo = readSlotBinding(right);
      if (!leftInfo.known || !rightInfo.known) return [];
      const leftFollows = followsSlotNumber(left, leftInfo.binding);
      const rightFollows = followsSlotNumber(right, rightInfo.binding);
      const targetLeft = rightFollows ? slotChord(left) : rightInfo.binding;
      const targetRight = leftFollows ? slotChord(right) : leftInfo.binding;
      const moves = [];
      if (!sameShortcutBinding(targetLeft, leftInfo.binding)) moves.push({ slot: left, binding: targetLeft });
      if (!sameShortcutBinding(targetRight, rightInfo.binding)) moves.push({ slot: right, binding: targetRight });
      return moves;
    }

    /** Same rule for the downward shift after a deletion. */
    function planCompactionShortcutMoves(orderedSlots, removedSlot) {
      const bindings = new Map();
      for (const slot of orderedSlots) {
        const info = readSlotBinding(slot);
        if (!info.known) return [];
        bindings.set(slot, info.binding);
      }
      const moves = [];
      const remaining = orderedSlots.filter((slot) => slot !== removedSlot);
      remaining.forEach((oldSlot, index) => {
        const newSlot = index + 1;
        const binding = bindings.get(oldSlot);
        const target = followsSlotNumber(oldSlot, binding) ? slotChord(newSlot) : binding;
        if (!sameShortcutBinding(target, bindings.get(newSlot))) {
          moves.push({ slot: newSlot, binding: target });
        }
      });
      return moves;
    }

    /**
     * Apply planned writes one at a time: every edit reads the fresh config
     * revision, so two quick drags cannot race over the same revision.
     */
    function queueSlotShortcutMoves(moves) {
      if (!Array.isArray(moves) || moves.length === 0) return;
      shortcutWriteQueue = shortcutWriteQueue
        .then(async () => {
          for (const move of moves) {
            await editSlotShortcut({ type: 'set', id: presetCommandId(move.slot), binding: move.binding });
          }
        })
        .catch((error) => {
          console.warn('[nav-history] slot shortcut move failed:', error);
        });
    }

    /** Swap slot content and carry its shortcuts along. */
    function swapSlotsWithShortcuts(left, right) {
      const moves = planSwapShortcutMoves(left, right);
      const next = swapPresetSlots(state, left, right);
      if (next === state) return false;
      state = next;
      persist();
      publish();
      queueSlotShortcutMoves(moves);
      return true;
    }

    function shortcutsService() {
      const shortcuts = service('shortcuts');
      return shortcuts && typeof shortcuts.edit === 'function' ? shortcuts : null;
    }

    /** Effective binding of one slot command, or null when the service is absent. */
    function slotShortcut(slot) {
      const shortcuts = shortcutsService();
      if (!shortcuts || !shortcuts.catalog || typeof shortcuts.catalog.getSnapshot !== 'function') return null;
      const id = presetCommandId(slot);
      let rows = [];
      try {
        rows = shortcuts.catalog.getSnapshot() || [];
      } catch (error) {
        return null;
      }
      const row = (Array.isArray(rows) ? rows : []).find((item) => item && item.id === id);
      if (!row) return null;
      return {
        id,
        binding: row.binding,
        keys: Array.isArray(row.keys) ? row.keys : [],
        issue: row.issue || null,
        conflicts: Array.isArray(row.conflicts) ? row.conflicts : [],
        modified: Boolean(row.modified),
      };
    }

    /** Re-render the settings page when the shortcut catalog changes. */
    function subscribeShortcuts(listener) {
      const shortcuts = shortcutsService();
      if (!shortcuts || !shortcuts.catalog || typeof shortcuts.catalog.subscribe !== 'function') return () => {};
      try {
        return shortcuts.catalog.subscribe(listener);
      } catch (error) {
        return () => {};
      }
    }

    /**
     * The built-in "follow the slot number" chord for the current runtime, or
     * null when the browser runtime cannot deliver a digit chord.
     */
    function slotChord(slot) {
      const shortcuts = shortcutsService();
      const runtime = shortcuts && shortcuts.runtime;
      const platform = shortcuts && shortcuts.platform;
      const code = `Digit${Number(slot)}`;
      if (runtime === 'web') {
        if (platform === 'macos') return { code, modifiers: ['meta', 'alt'] };
        if (platform === 'windows') return { code, modifiers: ['control', 'alt'] };
        return null;
      }
      return { code, modifiers: ['alt', 'shift'] };
    }

    /** Opt one slot into its slot-number chord (an explicit override). */
    async function followSlotShortcut(slot) {
      const binding = slotChord(slot);
      if (binding === null) return { status: 'unavailable' };
      return setSlotShortcut(slot, binding);
    }

    /** Validate a candidate physical binding through the host (issues/conflicts). */
    function describeShortcut(binding, commandId) {
      return describeShortcutEdit(shortcutsService(), binding, commandId);
    }

    async function editSlotShortcut(edit) {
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

    /** Assign a custom binding for one slot command. */
    function setSlotShortcut(slot, binding) {
      return editSlotShortcut({ type: 'set', id: presetCommandId(slot), binding });
    }

    /** Explicitly unbind one slot command (the override stores null). */
    function clearSlotShortcut(slot) {
      return editSlotShortcut({ type: 'set', id: presetCommandId(slot), binding: null });
    }

    /** Drop the override so the registered default applies again. */
    function resetSlotShortcut(slot) {
      return editSlotShortcut({ type: 'reset', id: presetCommandId(slot) });
    }

    /** Suppress host shortcut dispatch while the recorder owns the keyboard. */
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
      if (toastTimer !== null) {
        clearTimeout(toastTimer);
        toastTimer = null;
      }
      listeners.clear();
      unbind();
      scope = null;
      activeSession = null;
      toast = null;
    }

    return {
      getSnapshot,
      getToast,
      notify,
      subscribe,
      bind,
      setScope,
      detach,
      dispose,
      directoryStore,
      currentSessionId,
      isSubagent,
      applySlot,
      stepEffort,
      saveCurrent,
      addSlot,
      loadCatalog,
      deleteSlot,
      clearAll,
      moveSlot,
      moveSlotTo,
      setRemember,
      setShowToast,
      slotShortcut,
      subscribeShortcuts,
      describeShortcut,
      slotChord,
      followSlotShortcut,
      focusComposer: composer.focus,
      setSlotShortcut,
      clearSlotShortcut,
      resetSlotShortcut,
      beginShortcutRecording,
      endShortcutRecording,
      /** Surface one already-formatted message through the transient toast. */
      notifyUser: (text) => { notify(String(text)); },
    };
  }

  /**
   * Model-preset shortcut commands. Every command is an ordinary editable DSH
   * shortcut, so it appears in Settings → Shortcuts, can be rebound or cleared
   * there, and follows the device's binding file like the rest of the app.
   *
   * Slot commands exist only for slots that hold a preset: the catalog is kept in
   * step with the controller, so an empty slot never shows a shortcut row and a
   * removed slot disappears from Settings → Shortcuts immediately.
   */








  /**
   * Command ids must satisfy the host's pattern
   * `/^[a-z][a-zA-Z0-9-]*(?:\.[a-zA-Z][a-zA-Z0-9-]*)+$/u`: every dot-separated
   * segment starts with a letter. A digit-leading segment (e.g. "...preset.1")
   * makes the whole catalog fail validation in the desktop bridge, which marks
   * the shortcut configuration unreadable and disables EVERY configurable
   * shortcut - so slots are named "slot1".."slot9".
   */

  /** Physical default for one command: Alt+Shift+<code> on both desktop systems. */
  function presetDefaultBinding(code) {
    return {
      'desktop:windows': { code, modifiers: MP_MODIFIERS.slice() },
      'desktop:macos': { code, modifiers: MP_MODIFIERS.slice() },
    };
  }

  /**
   * The model menu is opened by activating DSH's own composer trigger, so its
   * state and keyboard handling stay native. The renderer guarantees a stable
   * `[data-slot="<key>"]` wrapper around every slot render site; the trigger is
   * the menu button inside the `conversation.input.model` slot.
   */
  const PRESET_MENU_SELECTOR = '[data-dsh-nav-history="model-presets-menu"]';

  /** The visible model-menu section while it is open, or null when it is not mounted. */
  function presetMenuSection(doc) {
    if (doc === null || typeof doc.querySelector !== 'function') return null;
    try {
      return doc.querySelector(PRESET_MENU_SELECTOR);
    } catch (error) {
      return null;
    }
  }

  /**
   * Highlight the row the menu opens on: the current preset when the active model
   * matches one, else the first saved preset. An empty list leaves the native
   * trigger focus alone. The menu is portaled, so a row focus also scrolls it into
   * view.
   */
  function focusActivePresetRow(doc) {
    const section = presetMenuSection(doc);
    if (section === null || typeof section.querySelector !== 'function') return false;
    let row = null;
    try {
      /* Scope to preset rows: the switch row below also carries aria-checked. */
      row = section.querySelector('[data-preset-slot][aria-checked="true"]');
    } catch (error) {
      row = null;
    }
    if (row === null && typeof section.querySelectorAll === 'function') {
      try {
        row = section.querySelectorAll('[data-preset-slot]')[0] || null;
      } catch (error) {
        row = null;
      }
    }
    if (row === null || typeof row.focus !== 'function') return false;
    try {
      row.focus();
      // Let this mount's layout effects settle before the next user input.
      const menu = section.closest?.('[role="menu"]');
      if (menu?.contains) queueMicrotask(() => {
        if (row.isConnected && doc.activeElement !== row && menu.contains(doc.activeElement)) row.focus();
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  /** Retry the initial row focus until the portaled section has mounted. */
  function scheduleFocusPresetRow(doc) {
    const attempt = (remaining) => {
      if (focusActivePresetRow(doc)) return;
      if (remaining <= 0) return;
      const later = () => { attempt(remaining - 1); };
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(later);
      else if (typeof setTimeout === 'function') setTimeout(later, 16);
    };
    attempt(4);
  }

  /** Capture the portaled menu's owner before the host unmounts it. */
  function presetMenuSession(section, controller) {
    return section?.getAttribute?.('data-preset-session') || controller.currentSessionId?.();
  }

  function focusAfterPresetMenuCloses(controller, sessionId) {
    if (!sessionId) return;
    setTimeout(() => { controller.focusComposer?.(sessionId); }, 0);
  }

  /** Click the visible native model trigger, then park the keyboard on the active preset. */
  function openModelMenu(controller, t) {
    const doc = typeof document === 'undefined' ? null : document;
    const section = presetMenuSection(doc);
    const sessionId = presetMenuSession(section, controller);
    const trigger = findModelTrigger(doc, sessionId);
    if (trigger === null) {
      if (controller && typeof controller.notifyUser === 'function') {
        controller.notifyUser(t('toast.noComposer'));
      }
      return;
    }
    let wasOpen = false;
    try {
      wasOpen = typeof trigger.getAttribute === 'function'
        && trigger.getAttribute('aria-expanded') === 'true';
    } catch (error) {
      wasOpen = false;
    }
    if (!wasOpen) wasOpen = section !== null;
    try {
      trigger.click();
    } catch (error) {
      console.warn('[nav-history] model menu shortcut failed:', error);
      return;
    }
    if (wasOpen) {
      /* The same shortcut closes an open menu: return the keyboard to the draft. */
      focusAfterPresetMenuCloses(controller, sessionId);
      return;
    }
    scheduleFocusPresetRow(doc);
  }

  /** The first visible trigger of the active composer, or null when there is none. */
  function findModelTrigger(doc, sessionId) {
    if (!doc || sessionId === null || typeof doc.querySelectorAll !== 'function') return null;
    const anchors = doc.querySelectorAll('[data-slot="conversation.input.model"]');
    for (const anchor of anchors) {
      if (sessionId && typeof anchor.closest === 'function' && composerSessionOf(anchor) !== sessionId) continue;
      for (const candidate of anchor.querySelectorAll('button[aria-haspopup="menu"]')) {
        if (!candidate.disabled && typeof candidate.click === 'function'
          && (!candidate.getClientRects || candidate.getClientRects().length > 0)) return candidate;
      }
    }
    return null;
  }

  /** Desktop Alt+M; the Web runtime needs a primary-modifier chord. */
  function presetModelMenuBinding() {
    return {
      'desktop:windows': { code: 'KeyM', modifiers: ['alt'] },
      'desktop:macos': { code: 'KeyM', modifiers: ['alt'] },
      'web:windows': { code: 'KeyM', modifiers: ['primary', 'shift'] },
      'web:macos': { code: 'KeyM', modifiers: ['primary', 'shift'] },
    };
  }

  /** Digits activate visible preset rows. The native menu closes on Escape before focus returns. */
  function installMenuKeys(controller, preferences) {
    const doc = typeof document === 'undefined' ? null : document;
    if (doc === null || typeof doc.addEventListener !== 'function') return () => {};
    const onKeyDown = (event) => {
      if (preferences?.isRecording?.()) return;
      const key = fixedPageKey(event);
      if (key !== 'Escape' && !/^[1-9]$/u.test(key)) return;
      const section = presetMenuSection(doc);
      if (section === null) return;
      if (typeof section.closest === 'function' && section.closest('[role="menu"]') === null) return;
      if (!pageOwnsKeys(section, event)) return;
      if (key === 'Escape') {
        focusAfterPresetMenuCloses(controller, presetMenuSession(section, controller));
        return;
      }
      const row = section.querySelector?.(`[data-preset-slot="${key}"]`);
      if (!row || row.disabled || typeof row.click !== 'function') return;
      event.preventDefault();
      if (typeof event.stopPropagation === 'function') event.stopPropagation();
      row.click();
    };
    doc.addEventListener('keydown', onKeyDown, true);
    return () => {
      try {
        doc.removeEventListener('keydown', onKeyDown, true);
      } catch (error) {
        /* ignore */
      }
    };
  }

  /** Occupied slots of one controller snapshot, ascending; empty when unreadable. */
  function occupiedSlots(snapshot) {
    if (!snapshot || typeof snapshot !== 'object' || !snapshot.slots || typeof snapshot.slots !== 'object') {
      return [];
    }
    return orderedPresetSlots(snapshot);
  }

  /** Register the preset commands for the slots that currently exist. */
  function registerPresetShortcuts(shortcuts, controller, t, preferences) {
    if (!shortcuts || typeof shortcuts.register !== 'function') return () => {};
    const disposers = [];
    const slotDisposers = new Map();

    const add = (id, label, aliases, defaults, run) => {
      try {
        disposers.push(registerPluginShortcut(shortcuts, {
          id,
          label,
          aliases,
          defaults,
          regions: MP_REGIONS,
          modals: [],
          resolve: () => preferences?.isRecording?.() ? { status: 'pass' } : { status: 'handled', run },
        }));
      } catch (error) {
        console.warn(`[nav-history] preset shortcut ${id} registration failed:`, error);
      }
    };

    const runSlot = async (slot) => {
      const sessionId = controller.currentSessionId?.();
      try {
        const applied = await controller.applySlot(slot, { fromShortcut: true });
        if (applied && sessionId) controller.focusComposer?.(sessionId);
      } catch (error) {
        console.warn('[nav-history] preset switch failed:', error);
      }
    };
    const runEffort = (delta) => {
      const task = controller.stepEffort(delta);
      if (task && typeof task.catch === 'function') {
        task.catch((error) => console.warn('[nav-history] effort switch failed:', error));
      }
    };

    const registerSlot = (slot) => {
      if (slotDisposers.has(slot)) return;
      try {
        slotDisposers.set(slot, shortcuts.register({
          id: presetCommandId(slot),
          label: () => `${LABEL_PREFIX}${t('shortcut.preset').split('{slot}').join(slotBadge(slot))}`,
          aliases: ['model preset', 'switch model preset', 'preset', '常用配置', '模型常用配置', '常用模型配置', 'model presets', `preset ${slot}`],
          /* Slots start unbound: Alt+M and the bare digits select them without a
             global chord, and a user can still record one per slot. */
          defaults: {},
          regions: MP_REGIONS,
          modals: [],
          resolve: () => preferences?.isRecording?.()
            ? { status: 'pass' }
            : { status: 'handled', run: () => runSlot(slot) },
        }));
      } catch (error) {
        console.warn(`[nav-history] preset shortcut ${presetCommandId(slot)} registration failed:`, error);
      }
    };

    const unregisterSlot = (slot) => {
      const dispose = slotDisposers.get(slot);
      if (dispose === undefined) return;
      slotDisposers.delete(slot);
      try {
        dispose();
      } catch (error) {
        /* ignore */
      }
    };

    /** Keep the command set equal to the occupied slots of the controller. */
    const sync = () => {
      let snapshot = null;
      try {
        snapshot = typeof controller.getSnapshot === 'function' ? controller.getSnapshot() : null;
      } catch (error) {
        snapshot = null;
      }
      const wanted = new Set(occupiedSlots(snapshot));
      for (const slot of Array.from(slotDisposers.keys())) {
        if (!wanted.has(slot)) unregisterSlot(slot);
      }
      for (const slot of wanted) registerSlot(slot);
    };

    add(
      MP_EFFORT_UP_ID,
      () => `${LABEL_PREFIX}${t('shortcut.effortUp')}`,
      ['raise effort', 'effort up', 'thinking effort', '提高思考档位', '思考档位'],
      presetDefaultBinding('ArrowDown'),
      () => runEffort(1),
    );

    add(
      MP_EFFORT_DOWN_ID,
      () => `${LABEL_PREFIX}${t('shortcut.effortDown')}`,
      ['lower effort', 'effort down', 'thinking effort', '降低思考档位', '思考档位'],
      presetDefaultBinding('ArrowUp'),
      () => runEffort(-1),
    );

    add(
      MP_MODEL_MENU_ID,
      () => `${LABEL_PREFIX}${t('shortcut.modelMenu')}`,
      ['model menu', 'open model menu', 'switch model', 'model selection', '模型菜单', '切换模型', '选择模型', '常用模型配置'],
      presetModelMenuBinding(),
      () => openModelMenu(controller, t),
    );

    /* One-time copy of overrides saved under the pre-tool-prefix ids of the
       always-present effort commands. Slots are only registered once they exist,
       so their development-only legacy ids are left alone: a freshly created
       slot must start on its default binding. */
    disposers.push(migrateLegacyCommandIds(shortcuts, [
      [MP_LEGACY_EFFORT_UP_ID, MP_EFFORT_UP_ID],
      [MP_LEGACY_EFFORT_DOWN_ID, MP_EFFORT_DOWN_ID],
    ]));

    disposers.push(installMenuKeys(controller, preferences));

    sync();

    if (typeof controller.subscribe === 'function') {
      disposers.push(controller.subscribe(sync));
    }

    return () => {
      for (const slot of Array.from(slotDisposers.keys())) unregisterSlot(slot);
      for (const dispose of disposers) {
        try {
          dispose();
        } catch (error) {
          /* ignore */
        }
      }
    };
  }

  /**
   * React surfaces. `React` is injected by the caller so this module stays free of
   * bundler globals and is directly unit-testable.
   *
   * Three surfaces:
   *  - the composer model-menu section (list slot, session scope),
   *  - the settings block embedded in nav-history's plugin-detail card,
   *  - the transient confirmation toast (`shell.overlay`, click-through layer).
   */






  /** `t(key)` with `{name}` placeholders filled in. */
  function mpWithVars(t, key, vars) {
    let text = t(key);
    const values = vars || {};
    for (const name of Object.keys(values)) {
      text = text.split(`{${name}}`).join(String(values[name]));
    }
    return text;
  }

  /** Accessible switch built from a button so no UI primitive is imported. */
  function createPresetSwitch(React) {
    const h = React.createElement;
    return function PresetSwitch(props) {
      const checked = Boolean(props && props.checked);
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        'aria-label': props && props.label ? props.label : undefined,
        className: `dmp-switch${checked ? ' dmp-switch-on' : ''}`,
        disabled: Boolean(props && props.disabled),
        onClick: () => {
          if (props && typeof props.onChange === 'function') props.onChange(!checked);
        },
      }, h('span', { className: 'dmp-knob', 'aria-hidden': 'true' }));
    };
  }

  /** The "常用配置" block appended to the composer's model menu. */
  function createPresetMenuSection(React, controller, t, shortcuts) {
    const h = React.createElement;
    const PresetSwitch = createPresetSwitch(React);

    return function ModelPresetsMenu(props) {
      const tr = props && typeof props.t === 'function' ? props.t : t;
      const sessionId = props && props.sessionId;
      const store = controller.directoryStore(sessionId);
      const sectionRef = React.useRef(null);
      const [, bump] = React.useState(0);
      const [catalog, setCatalog] = React.useState(store ? store.getSnapshot() : null);

      React.useEffect(() => {
        const offController = controller.subscribe(() => bump((value) => value + 1));
        let offStore = null;
        if (store && typeof store.subscribe === 'function') {
          setCatalog(store.getSnapshot());
          offStore = store.subscribe(() => setCatalog(store.getSnapshot()));
        }
        return () => {
          offController();
          if (typeof offStore === 'function') offStore();
        };
      }, [store]);

      const state = controller.getSnapshot();
      const slots = orderedPresetSlots(state);
      const groups = catalog && Array.isArray(catalog.groups) ? catalog.groups : [];
      const current = catalog && catalog.current ? catalog.current : null;
      const currentModel = current ? findModel(groups, current.provider, current.model) : null;
      const activeSlot = current ? matchPresetSlot(state, current, currentModel) : null;
      const locked = Boolean(props && props.locked);
      const availableSlots = locked ? 0 : slots.length;
      useFixedPageKeys(React, shortcuts, 'preset-menu', availableSlots, tr, sectionRef);

      const pick = (slot) => {
        try {
          if (props && typeof props.dismiss === 'function') props.dismiss();
        } catch (error) {
          /* the menu may already be closing */
        }
        const restoreFocus = () => {
          try {
            controller.focusComposer(sessionId);
          } catch (error) {
            /* focus restoration is best effort */
          }
        };
        /* fromShortcut: the menu pick gets the same confirmation toast as a
           global preset shortcut. */
        const task = controller.applySlot(slot, { fromShortcut: true, sessionId });
        if (task && typeof task.then === 'function') {
          task.then(restoreFocus, restoreFocus);
        } else {
          restoreFocus();
        }
      };

      const rows = slots.map((slot) => {
        const preset = state.slots[String(slot)];
        const model = findModel(groups, preset.provider, preset.model);
        const levels = effortLevels(model);
        const effortText = preset.effort
          ? (effortLabel(levels, preset.effort) || preset.effort)
          : tr('presets.defaultEffort');
        const active = activeSlot === slot;
        const title = `${preset.provider}/${preset.model}${preset.effort ? ` · ${preset.effort}` : ''}`;
        return h('button', {
          key: String(slot),
          type: 'button',
          role: 'menuitemradio',
          'aria-checked': active ? 'true' : 'false',
          className: `dmp-row${active ? ' dmp-row-active' : ''}`,
          disabled: locked,
          title,
          'aria-current': active ? 'true' : undefined,
          'data-preset-slot': String(slot),
          onClick: () => pick(slot),
        }, [
          h('span', { key: 'badge', className: 'dmp-badge', title: mpWithVars(tr, 'presets.slotNumber', { slot }) }, slotBadge(slot)),
          h('span', { key: 'name', className: 'dmp-name' }, model ? (model.name || preset.model) : preset.model),
          h('span', { key: 'effort', className: 'dmp-effort' }, effortText),
          active ? h('span', { key: 'check', className: 'dmp-check', 'aria-hidden': 'true' }, '✓') : null,
        ]);
      });

      const saveRow = activeSlot !== null
        ? h('div', { key: 'saved', className: 'dmp-row dmp-row-static' }, [
          h('span', { key: 'text', className: 'dmp-name' }, mpWithVars(tr, 'presets.savedAs', { slot: slotBadge(activeSlot) })),
        ])
        : h('button', {
          key: 'save',
          type: 'button',
          role: 'menuitem',
          className: 'dmp-row',
          disabled: locked,
          onClick: () => controller.saveCurrent(),
        }, [
          h('span', { key: 'plus', className: 'dmp-plus', 'aria-hidden': 'true' }, '＋'),
          h('span', { key: 'text', className: 'dmp-name' }, tr('presets.save')),
        ]);

      const switchRow = h('div', { key: 'remember', className: 'dmp-row dmp-row-switch' }, [
        h('span', { key: 'label', className: 'dmp-name' }, tr('presets.remember')),
        h(PresetSwitch, {
          key: 'switch',
          checked: state.rememberEffort,
          label: tr('presets.remember'),
          onChange: (value) => controller.setRemember(value),
        }),
      ]);

      return h('div', {
        ref: sectionRef,
        className: 'dmp-section',
        role: 'group',
        'aria-label': tr('presets.title'),
        'data-dsh-nav-history': 'model-presets-menu',
        'data-preset-session': sessionId,
      }, [
        h('div', { key: 'head', className: 'dmp-head' }, tr('presets.title'),
          availableSlots > 0 ? ` · ${tr('presets.numberHint')}` : null),
        slots.length === 0 ? h('div', { key: 'empty', className: 'dmp-empty' }, tr('presets.empty')) : null,
        ...rows,
        saveRow,
        switchRow,
      ]);
    };
  }

  /** The embedded settings block inside nav-history's plugin-detail card. */
  function createPresetSettingsBlock(React, controller, t) {
    const h = React.createElement;
    const SettingsSwitch = createSettingsSwitch(React);

    return function ModelPresetsCard(props) {
      const tr = props && typeof props.t === 'function' ? props.t : t;
      const [, bump] = React.useState(0);
      const [confirming, setConfirming] = React.useState(false);
      const [adding, setAdding] = React.useState(false);
      const [addRoute, setAddRoute] = React.useState('');
      const [addEffort, setAddEffort] = React.useState('');
      const [dragSource, setDragSource] = React.useState(null);
      const [dragOver, setDragOver] = React.useState(null);
      const [pickerOpen, setPickerOpen] = React.useState(false);
      const [pickerQuery, setPickerQuery] = React.useState('');
      const [pickerActive, setPickerActive] = React.useState(0);
      const instanceId = React.useId();
      const pickerListId = `dmp-models-${instanceId}`;
      const shortcutHintId = `dmp-shortcuts-${instanceId}`;
      const shortcutDisabledHint = props?.shortcutDisabledHint;
      const shortcutsDisabled = Boolean(shortcutDisabledHint);
      const editor = useShortcutEditor(React, props?.shortcutPreferences, shortcutDisabledHint, props?.shortcutT || tr);
      const pickerListRef = React.useRef(null);
      const activeOptionRef = React.useRef(null);
      const gripRefs = React.useRef({});
      const focusSlotAfterMove = React.useRef(null);
      const sessionId = controller.currentSessionId();
      const catalogStore = sessionId ? controller.directoryStore(sessionId) : null;
      const catalog = catalogStore ? catalogStore.getSnapshot() : null;

      React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);

      /* The add-slot picker reads the same live catalog the composer uses. */
      React.useEffect(() => {
        if (!catalogStore || typeof catalogStore.subscribe !== 'function') return undefined;
        const refresh = () => bump((value) => value + 1);
        const off = catalogStore.subscribe(refresh);
        if (catalogStore.getSnapshot() !== catalog) refresh();
        return off;
      }, [catalogStore]);

      React.useEffect(() => {
        if (!confirming) return undefined;
        const timer = setTimeout(() => setConfirming(false), 4000);
        return () => clearTimeout(timer);
      }, [confirming]);

      const state = controller.getSnapshot();
      const slots = orderedPresetSlots(state);
      React.useEffect(() => {
        const slot = focusSlotAfterMove.current;
        if (slot !== null) {
          focusSlotAfterMove.current = null;
          gripRefs.current[slot]?.focus();
        }
      }, [state.slots]);

      /* Add-slot picker data: provider-grouped models plus the picked model's
       * declared reasoning levels, so the slot can be created without switching
       * the session's current model first. */
      const groups = catalog && Array.isArray(catalog.groups) ? catalog.groups : [];
      const currentSelection = catalog?.current;
      const currentRoute = routeKey(currentSelection);
      const catalogRows = adding ? filterCatalog(groups, '') : [];
      const first = catalogRows[0];
      const hasCatalog = first !== undefined;
      const currentInCatalog = currentRoute && findModel(groups, currentSelection.provider, currentSelection.model);
      let pickedRoute = addRoute;
      if (!pickedRoute && hasCatalog) {
        pickedRoute = currentInCatalog ? currentRoute : `${first.group.id}/${first.models[0].id}`;
      }
      const pickedCut = pickedRoute.indexOf('/');
      const pickedModel = pickedCut > 0
        ? findModel(groups, pickedRoute.slice(0, pickedCut), pickedRoute.slice(pickedCut + 1))
        : null;
      const pickedLevels = effortLevels(pickedModel);
      const pickedEffort = pickedLevels.some((level) => level.id === addEffort) ? addEffort : '';
      const slotsFull = slots.length >= 9;

      const openAdd = () => {
        controller.loadCatalog();
        setAddRoute('');
        setAddEffort('');
        setPickerOpen(false);
        setPickerQuery('');
        setAdding(true);
      };
      const submitAdd = () => {
        if (!pickedModel) {
          controller.notify(tr('config.addNoModel'));
          return;
        }
        const result = controller.addSlot({
          provider: pickedRoute.slice(0, pickedCut),
          model: pickedRoute.slice(pickedCut + 1),
          effort: pickedEffort || undefined,
        });
        if (result && result.ok) {
          setAdding(false);
          setAddRoute('');
          setAddEffort('');
          setPickerOpen(false);
          setPickerQuery('');
        }
      };

      /* Searchable model picker: a text field filters provider / model id /
       * display name, ↑/↓ walk the matches and Enter picks one. */
      const pickerRows = pickerQuery ? filterCatalog(groups, pickerQuery) : catalogRows;
      const pickerFlat = pickerOpen ? pickerRows.flatMap(({ group, models }) => models.map((model) => ({ group, model }))) : [];
      const activeIndex = Math.min(Math.max(0, pickerActive), pickerFlat.length - 1);
      const optionId = (index) => `${pickerListId}-option-${index}`;

      React.useEffect(() => {
        const list = pickerListRef.current;
        const option = activeOptionRef.current;
        if (!list || !option) return;
        const top = list.getBoundingClientRect().top + list.clientTop;
        const bottom = top + list.clientHeight;
        const bounds = option.getBoundingClientRect();
        if (bounds.top < top) list.scrollTop += bounds.top - top;
        else if (bounds.bottom > bottom) list.scrollTop += bounds.bottom - bottom;
      }, [pickerOpen, pickerQuery, activeIndex, catalog]);

      const closePicker = () => {
        setPickerOpen(false);
        setPickerQuery('');
        setPickerActive(0);
      };
      const chooseModel = (group, model) => {
        setAddRoute(`${group.id}/${model.id}`);
        setAddEffort('');
        closePicker();
      };
      const openPicker = () => {
        const routes = catalogRows.flatMap(({ group, models }) => models.map((model) => `${group.id}/${model.id}`));
        const index = routes.indexOf(pickedRoute);
        setPickerQuery('');
        setPickerActive(index >= 0 ? index : 0);
        setPickerOpen(true);
      };
      const pickerKeyDown = (event) => {
        if (event.isComposing || event.nativeEvent?.isComposing || activeIndex < 0) return;
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          const delta = event.key === 'ArrowDown' ? 1 : -1;
          setPickerActive(Math.max(0, Math.min(activeIndex + delta, pickerFlat.length - 1)));
        } else if (event.key === 'Enter') {
          event.preventDefault();
          const { group, model } = pickerFlat[activeIndex];
          chooseModel(group, model);
        }
      };

      /* Drag reordering: a small grip starts the drag, the row is the drop target,
       * and dropping exchanges the two slots. */
      const dragHandlers = (slot) => ({
        onDragOver: (event) => {
          if (dragSource === null || dragSource === slot) return;
          if (event && typeof event.preventDefault === 'function') event.preventDefault();
          if (event && event.dataTransfer && typeof event.dataTransfer === 'object') {
            try {
              event.dataTransfer.dropEffect = 'move';
            } catch (error) {
              /* some synthetic events expose a read-only dataTransfer */
            }
          }
          setDragOver(slot);
        },
        onDragLeave: (event) => {
          const target = event && event.relatedTarget;
          const row = event && event.currentTarget;
          if (target && row && typeof row.contains === 'function' && row.contains(target)) return;
          setDragOver((current) => (current === slot ? null : current));
        },
        onDrop: (event) => {
          if (event && typeof event.preventDefault === 'function') event.preventDefault();
          const from = dragSource;
          setDragSource(null);
          setDragOver(null);
          if (from === null || from === slot) return;
          controller.moveSlotTo(from, slot);
        },
      });

      const reorderWithKeys = (event, slot, index) => {
        if (event.defaultPrevented || event.isComposing || event.nativeEvent?.isComposing) return;
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.preventDefault();
        event.stopPropagation();
        const next = slots[index + (event.key === 'ArrowUp' ? -1 : 1)];
        if (next === undefined) return;
        focusSlotAfterMove.current = next;
        if (!controller.moveSlotTo(slot, next)) focusSlotAfterMove.current = null;
      };

      const items = slots.map((slot, index) => {
        const preset = state.slots[String(slot)];
        const model = findModel(groups, preset.provider, preset.model);
        const title = presetTitle(preset, model);
        const className = 'dmp-cfg-item'
          + (dragSource === slot ? ' dmp-cfg-item-dragging' : '')
          + (dragOver === slot ? ' dmp-cfg-item-dragover' : '');
        return h('li', { key: String(slot), className, ...dragHandlers(slot) }, [
          h('span', {
            key: 'grip',
            className: 'dmp-grip',
            draggable: true,
            role: 'button',
            tabIndex: 0,
            title: tr('config.dragHint'),
            'aria-label': `${slotBadge(slot)} ${title} · ${tr('config.dragHint')}`,
            'aria-keyshortcuts': 'ArrowUp ArrowDown',
            ref: (node) => { gripRefs.current[slot] = node; },
            onKeyDown: (event) => reorderWithKeys(event, slot, index),
            onDragStart: (event) => {
              if (event && event.dataTransfer && typeof event.dataTransfer.setData === 'function') {
                try {
                  event.dataTransfer.setData('text/plain', String(slot));
                } catch (error) {
                  /* ignore a missing data store */
                }
              }
              setDragSource(slot);
            },
            onDragEnd: () => {
              setDragSource(null);
              setDragOver(null);
            },
          }, '⠿'),
          h('span', { key: 'badge', className: 'dmp-badge' }, slotBadge(slot)),
          h('span', { key: 'title', className: 'dmp-cfg-name', title }, title),
          editor.control(presetCommandId(slot), `${slotBadge(slot)} ${title}`, {
            className: 'dmp-shortcut',
            describedBy: shortcutHintId,
            assign: { binding: controller.slotChord(slot), label: tr('config.followSlot') },
          }),
          h('button', {
            key: 'delete',
            type: 'button',
            className: 'dnt-button dmp-delete',
            'aria-label': `${tr('config.delete')} ${slotBadge(slot)} ${title}`,
            onClick: () => controller.deleteSlot(slot),
          }, tr('config.delete')),
        ]);
      });

      const renderModelPicker = () => {
        if (!pickerOpen) {
          const label = pickedModel ? (pickedModel.name || pickedModel.id) : tr('config.selectModel');
          return h('button', {
            type: 'button',
            className: 'dmp-select dmp-picker-trigger',
            'aria-label': `${tr('config.addModel')} · ${label}`,
            'aria-haspopup': 'listbox',
            'aria-expanded': false,
            autoFocus: true,
            onClick: openPicker,
          }, h('span', null, label));
        }

        let optionIndex = 0;
        const results = pickerRows.map(({ group, models }) => h('div', {
          key: group.id,
          className: 'dmp-picker-group',
          role: 'group',
          'aria-label': group.name || group.id,
        }, [
          h('div', { key: 'label', className: 'dmp-provider' }, group.name || group.id),
          ...models.map((model) => {
            const route = `${group.id}/${model.id}`;
            const index = optionIndex++;
            const highlighted = index === activeIndex;
            return h('button', {
              key: route,
              id: optionId(index),
              type: 'button',
              role: 'option',
              tabIndex: -1,
              ref: highlighted ? activeOptionRef : undefined,
              className: `dmp-picker-item${highlighted ? ' dmp-picker-item-active' : ''}`,
              'aria-selected': route === pickedRoute,
              onClick: () => chooseModel(group, model),
            }, model.name || model.id);
          }),
        ]));
        return h('div', {
          className: 'dmp-picker',
          onKeyDown: (event) => {
            if (event.key === 'Escape' && !event.isComposing && !event.nativeEvent?.isComposing) {
              event.preventDefault();
              closePicker();
            }
          },
        }, [
          h('input', {
            key: 'search',
            className: 'dmp-select',
            type: 'search',
            role: 'combobox',
            'aria-autocomplete': 'list',
            'aria-expanded': true,
            'aria-controls': pickerListId,
            'aria-activedescendant': activeIndex >= 0 ? optionId(activeIndex) : undefined,
            autoFocus: true,
            placeholder: tr('config.searchModel'),
            'aria-label': tr('config.searchModel'),
            value: pickerQuery,
            onChange: (event) => {
              setPickerQuery(event.currentTarget.value);
              setPickerActive(0);
            },
            onKeyDown: pickerKeyDown,
          }),
          h('div', {
            key: 'list',
            id: pickerListId,
            className: 'dmp-picker-list',
            role: 'listbox',
            'aria-label': tr('config.addModel'),
            ref: pickerListRef,
          }, results),
          results.length === 0 ? h('p', { key: 'empty', className: 'dnt-hint', role: 'status' }, tr('config.noModelMatch')) : null,
        ]);
      };

      const canUseCurrent = Boolean(adding && !hasCatalog && sessionId && currentRoute && !controller.isSubagent?.(sessionId));
      let catalogHint = 'config.noModels';
      if (!sessionId) catalogHint = 'config.addNoSession';
      else if (catalog?.status === 'loading') catalogHint = 'config.addEmpty';
      const addForm = adding ? h('div', { key: 'form', className: 'dmp-add-form', role: 'group', 'aria-label': tr('config.addSlot') }, [
        hasCatalog ? h('div', { key: 'fields', className: 'dmp-add-fields' }, [
          settingsField(h, 'model', tr('config.addModel'), null, renderModelPicker()),
          settingsField(h, 'effort', tr('config.addEffort'), null, h('select', {
            className: 'dmp-select',
            'aria-label': tr('config.addEffort'),
            value: pickedEffort,
            onChange: (event) => setAddEffort(event.currentTarget.value),
          }, [
            h('option', { key: 'default', value: '' }, tr('presets.defaultEffort')),
            ...pickedLevels.map((level) => h('option', { key: level.id, value: level.id }, level.name || level.id)),
          ])),
        ]) : h('p', { key: 'hint', className: 'dnt-hint', role: 'status' }, tr(catalogHint)),
        h('div', { key: 'actions', className: 'dnt-actions' }, [
          hasCatalog || canUseCurrent ? h('button', {
            key: 'confirm',
            type: 'button',
            className: 'dnt-button dnt-primary',
            disabled: hasCatalog && !pickedModel,
            onClick: hasCatalog ? submitAdd : () => {
              if (controller.saveCurrent() !== null) setAdding(false);
            },
          }, tr(hasCatalog ? 'config.addConfirm' : 'config.addCurrent')) : null,
          h('button', {
            key: 'cancel',
            type: 'button',
            className: 'dnt-button',
            onClick: () => {
              setAdding(false);
              setAddEffort('');
              closePicker();
            },
          }, tr('config.addCancel')),
        ]),
      ]) : null;

      const slotActions = h('div', { key: 'slotActions', className: 'dnt-actions dmp-slot-actions' }, [
        adding ? h('h5', { key: 'title', className: 'dmp-add-title' }, tr('config.addSlot')) : h('button', {
          key: 'open',
          type: 'button',
          className: 'dnt-button dnt-primary',
          disabled: slotsFull,
          title: slotsFull ? undefined : tr('config.addHint'),
          onClick: openAdd,
        }, tr(slotsFull ? 'config.addFull' : 'config.addSlot')),
        slots.length > 0 ? h('button', {
          key: 'clear',
          type: 'button',
          className: 'dnt-button dnt-danger',
          onClick: () => {
            if (confirming) {
              setConfirming(false);
              controller.clearAll();
            } else {
              setConfirming(true);
            }
          },
        }, tr(confirming ? 'config.clearConfirm' : 'config.clear')) : null,
      ]);

      const slotDescription = slots.length === 0
        ? tr(shortcutsDisabled ? 'config.noneLocal' : 'config.none')
        : (shortcutsDisabled ? null : tr('config.slotHint'));
      const shortcutHint = shortcutDisabledHint || (slots.length > 0 ? tr('config.shortcutsHint') : null);
      return h('div', {
        className: 'dnt-settings',
        'data-dsh-nav-history': 'model-presets-settings',
        'aria-label': tr('config.title'),
      }, [
        settingsSection(h, 'slots', tr('config.groupSlots'), slotDescription,
          slots.length > 0 ? h('ul', { key: 'list', className: 'dmp-cfg-list' }, items) : null,
          shortcutHint ? h('p', { key: 'shortcuts', id: shortcutHintId, className: 'dnt-hint' }, shortcutHint) : null,
          slotActions,
          addForm,
        ),
        settingsSection(h, 'shortcuts', tr('config.groupShortcuts'), shortcutDisabledHint || tr('config.globalShortcutsHint'),
          editor.row(MP_MODEL_MENU_ID, tr('shortcut.modelMenu')),
          editor.row(MP_EFFORT_UP_ID, tr('shortcut.effortUp')),
          editor.row(MP_EFFORT_DOWN_ID, tr('shortcut.effortDown')),
        ),
        settingsSection(h, 'behavior', tr('config.groupBehavior'), null,
          settingsField(h, 'remember', tr('config.remember'), tr('config.rememberHint'), h(SettingsSwitch, {
            checked: state.rememberEffort,
            label: tr('config.remember'),
            onChange: (value) => controller.setRemember(value),
          })),
          settingsField(h, 'toast', tr('config.toast'), null, h(SettingsSwitch, {
            checked: state.showToast,
            label: tr('config.toast'),
            onChange: (value) => controller.setShowToast(value),
          })),
        ),
      ]);
    };
  }

  /** Short-lived confirmation, rendered in the frame-wide click-through layer. */
  function createPresetToast(React, controller) {
    const h = React.createElement;
    return function ModelPresetsToast() {
      const [toast, setToast] = React.useState(() => controller.getToast());
      React.useEffect(() => controller.subscribe(() => setToast(controller.getToast())), []);
      if (!toast) return null;
      return h('div', {
        className: 'dmp-toast',
        role: 'status',
        'aria-live': 'polite',
        'data-dsh-nav-history': 'model-presets-toast',
      }, toast.text);
    };
  }

  /**
   * Session marks: a local, independent list of sessions the user wants to jump
   * between. This is deliberately separate from the third-party archive
   * manager's favorites; the plugin stays self-contained.
   */
  const SM_NS = 'session-marks';
  const SM_STORE_KEY = 'dsh.nav-history.marks.v1';
  const SM_VERSION = 1;
  const SM_MAX_MARKS = 200;
  const SM_PAGE_SIZE = 10;
  const SM_PAGE_KEYS = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];

  const SM_TOGGLE_ID = 'nav-history.marks.toggle';
  const SM_ATTENTION_ID = 'nav-history.marks.attention';
  const SM_SHORTCUT_IDS = [SM_TOGGLE_ID, SM_ATTENTION_ID];
  const SM_REGIONS = ['page', 'editable'];
  const SM_TOAST_MS = 1800;

  /**
   * Pure mark-list logic. Mark order is not stored as a user-visible order:
   * sessions are visited in the sidebar's session-list order so jumps follow the
   * list the user actually sees. Mark ids absent from the current list are kept
   * at the end, preserving their mark order, so a temporarily missing session is
   * not silently forgotten.
   */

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

  /** localStorage persistence for the independent session-mark list. */


  function loadMarkState() {
    try {
      if (typeof localStorage === 'undefined') return markEmptyState();
      const raw = localStorage.getItem(SM_STORE_KEY);
      if (raw === null || raw === '') return markEmptyState();
      return normalizeMarkState(JSON.parse(raw));
    } catch (error) {
      return markEmptyState();
    }
  }

  function saveMarkState(state) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(SM_STORE_KEY, JSON.stringify({
        version: 1,
        ids: state.ids,
        showRowButton: state.showRowButton !== false,
        includeMarked: state.includeMarked !== false,
        includeRunning: state.includeRunning === true,
        includeCompleted: state.includeCompleted !== false,
        sidebarLocate: state.sidebarLocate !== false,
        anchor: state.anchor === 'top' ? 'top' : 'bottom',
      }));
    } catch (error) {
      /* quota/privacy mode: marks stay in memory only */
    }
  }

  /** Session-marks copy. Toolset list copy lives in toolset/locales.js. */
  const marksZh = {
    'shortcut.toggle': '会话标记：标记 / 取消标记当前会话',
    'shortcut.attention': '关注：打开详情列表',

    'attn.title': '关注会话',
    'attn.summary': '关注会话：已标记 {marked}，已完成 {completed}，待处理 {pending}，进行中 {running}',
    'attn.summaryHidden': '关注会话：当前筛选已隐藏 {hidden} 个会话',
    'attn.completed': '已完成（{count}）',
    'attn.marked': '已标记（{count}）',
    'attn.empty': '没有符合当前筛选的会话',
    'attn.open': '打开会话',

    'picker.title': '关注会话',
    'picker.hint': '↑↓ 选择 · Enter 或 1–9 打开 · S 切换标记 · Esc 关闭',
    'picker.hintTen': '↑↓ 选择 · Enter 或 1–9,0 打开 · S 切换标记 · Esc 关闭',
    'picker.hintPaged': '{pages} 切页 · ↑↓ 选择 · Enter 或 1–9,0 打开 · S 切换标记 · Esc 关闭',
    'picker.emptyHint': 'Tab 移至筛选按钮 · Esc 关闭',
    'picker.completed': '已完成',
    'picker.marked': '已标记会话',
    'picker.running': '进行中',
    'picker.pending': '待处理',
    'picker.pending.question': '等待回答',
    'picker.pending.approval': '等待审批',
    'picker.pending.planReview': '计划待审',
    'picker.pendingShort.question': '待回答',
    'picker.pendingShort.approval': '待审批',
    'picker.pendingShort.planReview': '计划待审',
    'picker.page': '{key} 页',
    'picker.pagePrev': '上一页',
    'picker.pageNext': '下一页',
    'picker.unresolved': '会话暂不可用',

    'filter.markedToggle': '包含已标记的会话',
    'filter.running': '包含进行中的会话',
    'filter.completed': '包含已完成的会话',
    'filter.soloHint': '{key}+点击仅开启此项',
    'filter.soloFooter': '点击切换 · {key}+点击仅开启此项',
    'filter.soloKeyFooter': 'Enter 切换 · {key}+Enter 仅开启此项 · Esc 关闭',
    'filter.markedShort': '已标记',
    'filter.runningShort': '进行中',
    'filter.completedShort': '已完成',
    'filter.marked': '已标记会话',
    'filter.sidebarLocate': '悬停或选定关注会话时，在左侧工作区展开并定位；移出后短暂保留，未打开则恢复原位置',
    'filter.sidebarLocateShort': '定位',
    'filter.sidebarLocateFooter': '点击开关：悬停会话时展开工作区并定位，移出后未打开会恢复',
    'filter.sidebarLocateKeyFooter': 'Enter 开关侧栏联动定位 · Esc 关闭',

    'menu.mark': '标记会话',
    'menu.unmark': '取消标记',
    'row.mark': '标记会话',
    'row.unmark': '取消标记会话',
    'row.marked': '已标记会话',

    'config.general': '常规',
    'config.showRowButton': '悬停时显示标记按钮',
    'config.showRowButtonHint': '鼠标移到侧栏会话时，行尾会显示旗帜。也可以从会话右键菜单标记。',
    'config.anchor': '关注列表按钮位置',
    'config.anchorTop': '左上角',
    'config.anchorBottom': '左下角',
    'config.anchorHint': '列表从左上角向下展开，或从左下角向上展开。',
    'config.shortcuts': '快捷键',
    'config.shortcutHint': '以下两个全局快捷键可标记当前会话或打开关注列表。',

    'toast.none': '还没有标记的会话',
    'toast.noAttention': '没有待关注的会话',
    'toast.noCurrent': '没有打开的会话',
    'toast.marked': '已标记会话',
    'toast.unmarked': '已取消标记',
    'toast.missing': '该会话已不存在，可能已被删除',
    'toast.openFailed': '无法打开该会话',
  };

  const marksEn = {
    'shortcut.toggle': 'Session marks: mark / unmark the current session',
    'shortcut.attention': 'Attention: open the details list',

    'attn.title': 'Sessions needing attention',
    'attn.summary': 'Attention: {marked} marked, {completed} completed, {pending} waiting, {running} running',
    'attn.summaryHidden': 'Attention: {hidden} sessions hidden by filters',
    'attn.completed': 'Completed ({count})',
    'attn.marked': 'Marked ({count})',
    'attn.empty': 'No sessions match these filters',
    'attn.open': 'Open session',

    'picker.title': 'Attention',
    'picker.hint': '↑↓ select · Enter or 1–9 open · S toggle mark · Esc close',
    'picker.hintTen': '↑↓ select · Enter or 1–9,0 open · S toggle mark · Esc close',
    'picker.hintPaged': '{pages} page · ↑↓ select · Enter or 1–9,0 open · S toggle mark · Esc close',
    'picker.emptyHint': 'Tab to filters · Esc to close',
    'picker.completed': 'Completed',
    'picker.marked': 'Marked session',
    'picker.running': 'Running',
    'picker.pending': 'Waiting',
    'picker.pending.question': 'Waiting for answer',
    'picker.pending.approval': 'Waiting for approval',
    'picker.pending.planReview': 'Plan awaiting review',
    'picker.pendingShort.question': 'Answer',
    'picker.pendingShort.approval': 'Approval',
    'picker.pendingShort.planReview': 'Plan review',
    'picker.page': 'Page {key}',
    'picker.pagePrev': 'Previous page',
    'picker.pageNext': 'Next page',
    'picker.unresolved': 'Session unavailable',

    'filter.markedToggle': 'Include marked sessions',
    'filter.running': 'Include running sessions',
    'filter.completed': 'Include completed sessions',
    'filter.soloHint': '{key}+click to enable only this',
    'filter.soloFooter': 'Click to toggle · {key}+click for solo',
    'filter.soloKeyFooter': 'Enter toggle · {key}+Enter solo · Esc close',
    'filter.markedShort': 'Marked',
    'filter.runningShort': 'Running',
    'filter.completedShort': 'Completed',
    'filter.marked': 'Marked sessions',
    'filter.sidebarLocate': 'Expand and highlight the hovered session in the left sidebar, then restore the previous view if it is not opened',
    'filter.sidebarLocateShort': 'Locate',
    'filter.sidebarLocateFooter': 'Click to toggle: expand and locate while hovering, restore if the session is not opened',
    'filter.sidebarLocateKeyFooter': 'Enter toggle sidebar locate · Esc close',

    'menu.mark': 'Mark session',
    'menu.unmark': 'Unmark session',
    'row.mark': 'Mark session',
    'row.unmark': 'Unmark session',
    'row.marked': 'Marked session',

    'config.general': 'General',
    'config.showRowButton': 'Show the mark button on hover',
    'config.showRowButtonHint': 'Show a flag when the pointer is over a sidebar session. You can also mark a session from its context menu.',
    'config.anchor': 'Attention list button position',
    'config.anchorTop': 'Top left',
    'config.anchorBottom': 'Bottom left',
    'config.anchorHint': 'The list opens down from the top left or up from the bottom left.',
    'config.shortcuts': 'Shortcuts',
    'config.shortcutHint': 'These global shortcuts mark the current session or open the attention list.',

    'toast.none': 'No marked sessions yet',
    'toast.noAttention': 'Nothing needs attention right now',
    'toast.noCurrent': 'No session is open',
    'toast.marked': 'Session marked',
    'toast.unmarked': 'Session unmarked',
    'toast.missing': 'That session no longer exists; it may have been deleted',
    'toast.openFailed': 'Could not open that session',
  };

  /** Inline CSS for the attention list, session row controls and toast. */
  const SM_CSS = `
    .smk-row-btn {
      appearance: none;
      border: 0;
      background: transparent;
      width: 22px;
      height: 22px;
      padding: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 6px;
      color: var(--dsw-alias-label-secondary);
      cursor: pointer;
    }
    .smk-row-btn:hover {
      background: var(--dsw-alias-bg-layer-2);
      color: var(--dsw-alias-label-primary);
    }
    .smk-row-btn.is-on {
      color: var(--dsw-alias-brand-primary);
    }
    .smk-row-btn:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
    }
    .smk-glyph {
      font-size: 13px;
      line-height: 1;
    }
    .smk-indicator {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 14px;
      color: var(--dsw-alias-brand-primary);
      font-size: 11px;
      line-height: 1;
    }
    .smk-toast {
      position: fixed;
      left: 50%;
      bottom: 112px;
      transform: translateX(-50%);
      z-index: 2200;
      max-width: min(420px, 80vw);
      padding: 7px 14px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 999px;
      background: var(--dsw-alias-bg-layer-2);
      box-shadow: var(--dsw-elevation-prominent);
      color: var(--dsw-alias-label-primary);
      font-size: 12.5px;
      line-height: 1.35;
      pointer-events: none;
    }
    .smk-attn {
      position: fixed;
      left: 12px;
      bottom: 48px;
      z-index: 2200;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 6px;
      pointer-events: auto;
      transition: bottom 160ms ease;
    }
    .smk-attn[data-anchor='top'] {
      top: 48px;
      bottom: auto;
    }
    .smk-attn[data-anchor='bottom'] {
      bottom: 48px;
      top: auto;
    }
    .smk-attn-toggle {
      appearance: none;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      min-width: 36px;
      height: 30px;
      padding: 0 9px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 8px;
      background: var(--dsw-alias-bg-layer-2);
      box-shadow: var(--dsw-elevation-prominent);
      color: var(--dsw-alias-label-primary);
      font: inherit;
      cursor: pointer;
    }
    .smk-attn-toggle:hover {
      background: var(--dsw-alias-interactive-bg-hover);
    }
    .smk-attn-toggle:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
    }
    .smk-attn-toggle-muted {
      min-width: 30px;
      padding: 0 8px;
      opacity: 0.72;
      color: var(--dsw-alias-label-tertiary);
    }
    .smk-attn-toggle-muted:hover,
    .smk-attn-toggle-muted:focus-visible {
      opacity: 1;
      color: var(--dsw-alias-label-secondary);
    }
    .smk-attn-muted-icon {
      display: block;
      flex: none;
    }
    .smk-attn-stat {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      height: 18px;
      padding: 0 5px;
      border-radius: 999px;
      background: var(--dsw-alias-bg-layer-1);
      font-size: 10.5px;
      font-weight: 600;
      line-height: 18px;
    }
    .smk-attn-stat-marked {
      color: var(--dsw-alias-brand-primary);
    }
    .smk-attn-stat-pending {
      color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary, #d97706));
    }
    .smk-attn-stat-completed {
      color: var(--dsw-alias-label-primary);
    }
    .smk-attn-stat-running {
      color: var(--dsw-alias-label-secondary);
    }
    .smk-attn-stat-marked > span:first-child {
      font-size: 11px;
      line-height: 1;
    }
    .smk-state-dot {
      position: relative;
      display: inline-block;
      flex: none;
    }
    .smk-state-dot::after {
      content: '';
      position: absolute;
      inset: 20%;
      border-radius: 50%;
      background: currentColor;
    }
    .smk-state-dot[data-state='done'] {
      color: var(--dsw-alias-state-success-primary, #3fb950);
    }
    .smk-state-dot[data-state='warning'] {
      color: var(--dsw-alias-state-warn-primary, #f59e0b);
    }
    .smk-attn-panel {
      /* DSH ships no global box-sizing reset; keep the declared width the outer
         width so the border never widens the panel past its column budget. */
      box-sizing: border-box;
      position: absolute;
      left: 0;
      bottom: 36px;
      z-index: 2300;
      width: min(404px, 88vw);
      max-height: min(560px, 82vh);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 12px;
      background: var(--dsw-alias-bg-layer-2);
      box-shadow: var(--dsw-elevation-prominent);
      transition: width 140ms ease;
    }
    .smk-attn[data-anchor='top'] .smk-attn-panel {
      top: 36px;
      bottom: auto;
    }
    .smk-attn[data-anchor='bottom'] .smk-attn-panel {
      bottom: 36px;
      top: auto;
    }
    .smk-attn[data-open='true'] .smk-attn-panel {
      bottom: 0;
      top: auto;
    }
    .smk-attn[data-open='true'][data-anchor='top'] .smk-attn-panel {
      top: 0;
      bottom: auto;
    }
    .smk-attn-filters {
      display: flex;
      flex-wrap: nowrap;
      gap: 4px;
      padding: 0;
    }
    .smk-attn-filter-pill {
      appearance: none;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      height: 24px;
      padding: 0 8px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 999px;
      background: transparent;
      color: var(--dsw-alias-label-tertiary);
      font: inherit;
      font-size: 11px;
      line-height: 1;
      white-space: nowrap;
      cursor: pointer;
      user-select: none;
      transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
    }
    .smk-attn-filter-pill:hover {
      background: var(--dsw-alias-interactive-bg-hover);
      color: var(--dsw-alias-label-secondary);
    }
    .smk-attn-filter-pill[aria-pressed='true'] {
      background: var(--dsw-alias-interactive-bg-active);
      border-color: var(--dsw-alias-border-l2, var(--dsw-alias-border-l1));
      color: var(--dsw-alias-label-primary);
    }
    .smk-attn-filter-pill:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
    }
    .smk-attn-filter-flag {
      font-size: 11px;
      line-height: 1;
      color: inherit;
    }
    .smk-attn-filter-pill[aria-pressed='true'] .smk-attn-filter-flag {
      color: var(--dsw-alias-brand-primary);
    }
    .smk-attn-filter-ring {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      flex: 0 0 auto;
      border: 1.5px solid var(--dsw-alias-brand-primary);
    }
    .smk-attn-locate-group {
      display: inline-flex;
      align-items: center;
      padding-left: 8px;
      border-left: 1px solid var(--dsw-alias-border-l1);
    }
    .smk-attn-locate-pill[aria-pressed='false'] {
      border-style: dashed;
    }
    .smk-attn-locate-icon {
      display: block;
      flex: none;
      color: inherit;
    }
    .smk-attn-filter-pill[aria-pressed='true'] .smk-attn-locate-icon {
      color: var(--dsw-alias-brand-primary);
    }
    /* One step stronger than the native hover/selected fill, so the located row
       reads as the locator target even when it is already the native selection. */
    [data-row-key^="session:"][data-smk-sidebar-locate="true"] {
      background-color: var(--dsw-alias-interactive-bg-hover-accent, var(--dsw-alias-interactive-bg-hover));
    }
    .smk-attn-empty {
      flex: 1 1 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      color: var(--dsw-alias-label-tertiary);
      font-size: 12px;
      text-align: center;
    }
    .smk-picker-head {
      display: flex;
      align-items: center;
      justify-content: flex-start;
      flex-wrap: wrap;
      gap: 8px;
      row-gap: 6px;
      min-height: 38px;
      padding: 8px 12px;
    }
    .smk-picker-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--dsw-alias-label-primary);
      white-space: nowrap;
    }
    .smk-picker-pager {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 0 10px 6px;
      overflow-x: auto;
    }
    /* Several tiled pages widen the panel, so the strip shares the header row:
       it takes the leftover width after the title and pills, and never adds a
       line (no scrollbar height either, so the header cannot grow). */
    .smk-picker-pager.is-inline {
      flex: 1 1 0;
      min-width: 0;
      padding: 0;
      scrollbar-width: none;
    }
    .smk-picker-pager.is-inline::-webkit-scrollbar {
      width: 0;
      height: 0;
    }
    /* Bottom-left dock: the strip sits right above the pinned title row. */
    .smk-attn[data-anchor='bottom'] .smk-picker-pager:not(.is-inline) {
      padding: 6px 10px 0;
    }
    .smk-picker-pager-nav,
    .smk-picker-pager-tab {
      appearance: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 24px;
      height: 22px;
      padding: 0 6px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 6px;
      background: transparent;
      color: var(--dsw-alias-label-tertiary);
      font: inherit;
      font-size: 11px;
      font-variant-numeric: tabular-nums;
      line-height: 1;
      cursor: pointer;
      user-select: none;
      transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
    }
    .smk-picker-pager-nav:hover,
    .smk-picker-pager-tab:hover {
      background: var(--dsw-alias-interactive-bg-hover);
      color: var(--dsw-alias-label-primary);
    }
    .smk-picker-pager-tab.is-visible {
      background: var(--dsw-alias-bg-layer-1);
      color: var(--dsw-alias-label-secondary);
    }
    .smk-picker-pager-tab.is-active {
      border-color: var(--dsw-alias-brand-primary);
      background: var(--dsw-alias-interactive-bg-active);
      color: var(--dsw-alias-brand-primary);
      font-weight: 600;
    }
    .smk-picker-pager-nav:focus-visible,
    .smk-picker-pager-tab:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
    }
    .smk-picker-list {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      padding: 0 6px 6px;
    }
    .smk-picker-columns {
      display: flex;
      flex: 1 1 auto;
      min-height: 0;
      gap: 8px;
      padding: 0 8px 8px;
      overflow: hidden;
    }
    .smk-picker-col {
      flex: 1 1 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
      min-height: 0;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 10px;
      background: var(--dsw-alias-bg-layer-1);
      overflow: hidden;
      transition: border-color 120ms ease, background 120ms ease;
    }
    .smk-picker-col.is-active {
      border-color: var(--dsw-alias-brand-primary);
      background: var(--dsw-alias-bg-layer-2);
    }
    .smk-picker-col-head {
      appearance: none;
      width: 100%;
      flex: none;
      display: flex;
      align-items: center;
      gap: 6px;
      height: 28px;
      padding: 0 9px;
      border: 0;
      border-bottom: 1px solid var(--dsw-alias-border-l1);
      background: transparent;
      color: var(--dsw-alias-label-tertiary);
      font: inherit;
      font-size: 11px;
      text-align: left;
      cursor: pointer;
      user-select: none;
    }
    .smk-picker-col-head:hover {
      background: var(--dsw-alias-interactive-bg-hover);
      color: var(--dsw-alias-label-secondary);
    }
    .smk-picker-col-head:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: -2px;
    }
    .smk-picker-col.is-active .smk-picker-col-head {
      color: var(--dsw-alias-brand-primary);
    }
    .smk-picker-col-title {
      font-weight: 600;
      white-space: nowrap;
    }
    .smk-picker-col-list {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      padding: 4px;
    }
    .smk-picker-item {
      appearance: none;
      width: 100%;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 7px 8px;
      border: 0;
      border-radius: 8px;
      background: none;
      color: var(--dsw-alias-label-primary);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .smk-picker-item:hover,
    .smk-picker-item:focus-visible {
      background: var(--dsw-alias-interactive-bg-hover);
      outline: none;
    }
    .smk-picker-item-active {
      background: var(--dsw-alias-interactive-bg-selected, var(--dsw-alias-interactive-bg-hover));
    }
    .smk-picker-badge {
      flex: 0 0 auto;
      width: 18px;
      height: 18px;
      border-radius: 5px;
      background: var(--dsw-alias-bg-layer-1);
      color: var(--dsw-alias-label-secondary);
      font-size: 10.5px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      line-height: 18px;
      text-align: center;
    }
    .smk-picker-item-active .smk-picker-badge {
      color: var(--dsw-alias-brand-primary);
    }
    .smk-picker-badge-muted {
      background: transparent;
      color: var(--dsw-alias-label-tertiary);
      font-weight: 500;
      opacity: 0.42;
    }
    .smk-picker-item-title {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 12.5px;
    }
    /* A row whose session the client catalog cannot resolve yet. */
    .smk-picker-item-unresolved {
      color: var(--dsw-alias-label-tertiary);
    }
    .smk-picker-pending {
      display: inline-flex;
      flex: 0 0 auto;
      align-items: center;
      gap: 3px;
      white-space: nowrap;
    }
    .smk-picker-pending-label {
      font-size: 10.5px;
      font-weight: 500;
      line-height: 1;
      color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary, #d97706));
    }
    .smk-picker-done {
      display: inline-flex;
      flex: 0 0 auto;
      align-items: center;
      justify-content: center;
    }
    .smk-picker-mark {
      flex: 0 0 auto;
      color: var(--dsw-alias-brand-primary);
      font-size: 12px;
      line-height: 1;
    }
    .smk-picker-running {
      display: inline-flex;
      flex: 0 0 auto;
      align-items: center;
      justify-content: center;
      color: var(--dsw-alias-label-tertiary);
    }
    .smk-running-spinner {
      flex: none;
      color: var(--dsw-alias-label-tertiary);
    }
    .smk-running-spin {
      transform-origin: center;
      animation: smk-state-dot-spin 1.5s linear infinite;
    }
    .smk-running-track,
    .smk-running-arc {
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
    }
    .smk-running-track {
      opacity: 0.25;
    }
    .smk-running-arc {
      stroke-dasharray: 12 150;
      animation: smk-state-dot-dash 1.5s ease-in-out infinite;
    }
    @keyframes smk-state-dot-spin {
      to { transform: rotate(360deg); }
    }
    @keyframes smk-state-dot-dash {
      0% { stroke-dasharray: 12 150; stroke-dashoffset: 0; }
      50% { stroke-dasharray: 24 150; stroke-dashoffset: -6; }
      to { stroke-dasharray: 12 150; stroke-dashoffset: 0; }
    }
    @media (prefers-reduced-motion: reduce) {
      .smk-running-spin,
      .smk-running-arc {
        animation: none;
      }
      .smk-running-arc {
        stroke-dasharray: 18 150;
        stroke-dashoffset: -3;
      }
    }
    .smk-picker-hint {
      box-sizing: border-box;
      padding: 8px 14px 11px;
      border-top: 1px solid var(--dsw-alias-border-l1);
      color: var(--dsw-alias-label-tertiary);
      font-size: 11px;
    }
    /* Bottom-left dock: hint on top, title + filter pills pinned to the bottom
       edge that the panel grows away from. */
    .smk-attn[data-anchor='bottom'] .smk-picker-hint {
      border-top: 0;
      border-bottom: 1px solid var(--dsw-alias-border-l1);
      padding: 8px 14px 9px;
    }
    .smk-attn[data-anchor='bottom'] .smk-picker-head {
      border-top: 1px solid var(--dsw-alias-border-l1);
    }
  `;

  /**
   * Runtime controller for independent session marks. It owns the local mark
   * list, resolves titles and the visible session order from the host services,
   * and performs the actual session switch through `uiWorkspace.openSession`.
   */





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

  /** Editable global shortcuts for marking the active session and opening its attention list. */



  /** Desktop Ctrl+Alt+S (mark/unmark); the Web runtime needs a primary-modifier chord. */
  function toggleBinding() {
    const desktop = { code: 'KeyS', modifiers: ['control', 'alt'] };
    const web = { code: 'KeyS', modifiers: ['primary', 'alt'] };
    return {
      'desktop:windows': { ...desktop, modifiers: desktop.modifiers.slice() },
      'desktop:macos': { ...desktop, modifiers: desktop.modifiers.slice() },
      'web:windows': { ...web, modifiers: web.modifiers.slice() },
      'web:macos': { ...web, modifiers: web.modifiers.slice() },
    };
  }

  /** Alt+` (the ~ key, no Shift); Web needs a primary-modifier chord. */
  function attentionBinding() {
    const desktop = { code: 'Backquote', modifiers: ['alt'] };
    const web = { code: 'Backquote', modifiers: ['primary', 'alt'] };
    return {
      'desktop:windows': { ...desktop, modifiers: desktop.modifiers.slice() },
      'desktop:macos': { ...desktop, modifiers: desktop.modifiers.slice() },
      'web:windows': { ...web, modifiers: web.modifiers.slice() },
      'web:macos': { ...web, modifiers: web.modifiers.slice() },
    };
  }

  function registerSessionMarkShortcuts(shortcuts, controller, t, preferences) {
    if (!shortcuts || typeof shortcuts.register !== 'function') return () => {};
    const disposers = [];

    const add = (id, labelKey, aliases, run, defaults = {}) => {
      try {
        disposers.push(registerPluginShortcut(shortcuts, {
          id,
          label: () => `${LABEL_PREFIX}${t(labelKey)}`,
          aliases,
          defaults,
          regions: SM_REGIONS,
          modals: id === SM_ATTENTION_ID ? [SM_ATTENTION_ID] : [],
          resolve: (context) => {
            if (preferences?.isRecording?.() || context?.region === 'terminal') return { status: 'pass' };
            if (context?.modal && !(id === SM_ATTENTION_ID && context.modal === SM_ATTENTION_ID)) return { status: 'pass' };
            return { status: 'handled', run };
          },
        }));
      } catch (error) {
        console.warn(`[nav-history] session-mark shortcut ${id} registration failed:`, error);
      }
    };

    add(SM_TOGGLE_ID, 'shortcut.toggle', [
      'mark session', 'unmark session', 'session mark', '会话标记', '标记会话', '取消标记',
    ], () => {
      const sessionId = controller.currentSessionId();
      if (sessionId === null) {
        controller.notify(t('toast.noCurrent'));
        return;
      }
      controller.toggle(sessionId);
    }, toggleBinding());

    add(SM_ATTENTION_ID, 'shortcut.attention', [
      'attention', 'next attention', 'next completed session', '关注', '下一个关注', '已完成会话', '待处理会话', '~',
    ], () => { controller.toggleMarkPicker(); }, attentionBinding());

    return () => {
      for (const dispose of disposers.splice(0)) {
        try {
          dispose();
        } catch (error) {
          // ignore
        }
      }
    };
  }

  /** React surfaces for session marks: settings page, row controls and toast. */






  /** Ctrl+click (or Cmd+click on macOS) solos one attention filter pill. */
  function isSoloFilterClick(event, isMac) {
    if (!event || event.altKey || event.shiftKey || event.getModifierState?.('AltGraph')) return false;
    return isMac
      ? Boolean(event.metaKey && !event.ctrlKey)
      : Boolean(event.ctrlKey && !event.metaKey);
  }

  const SMK_SINGLE_WIDTH = 404;
  const SMK_COL_WIDTH = 296;
  const SMK_COL_MIN_WIDTH = 264;
  const SMK_COL_GAP = 8;
  const SMK_PANEL_PAD = 16;
  const SMK_MAX_TILED_COLS = 4;
  const SMK_SIDEBAR_LOCATE_ATTR = 'data-smk-sidebar-locate';
  /** Grace period so the pointer can travel from the attention panel to the sidebar. */
  const SMK_LOCATE_RESTORE_MS = 180;

  /** Find a rendered Workspace-browser row by its full `data-row-key` value. */
  function findSidebarRow(doc, key, scanPrefix) {
    if (!doc || typeof key !== 'string' || key === '') return null;
    if (typeof doc.querySelector === 'function') {
      const escaped = typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(key)
        : key.replace(/["\\]/gu, '\\$&');
      try {
        const direct = doc.querySelector(`[data-row-key="${escaped}"]`);
        if (direct) return direct;
      } catch (error) {
        /* fall through to attribute scan */
      }
    }
    if (typeof doc.querySelectorAll !== 'function') return null;
    try {
      const rows = doc.querySelectorAll(scanPrefix);
      for (const row of rows) {
        if (row && typeof row.getAttribute === 'function' && row.getAttribute('data-row-key') === key) {
          return row;
        }
      }
    } catch (error) {
      return null;
    }
    return null;
  }

  /** Locate a rendered session row in DSH's left workspace sidebar by session id. */
  function findSidebarSessionRow(doc, sessionId) {
    if (typeof sessionId !== 'string' || sessionId === '') return null;
    return findSidebarRow(doc, `session:${sessionId}`, '[data-row-key^="session:"]');
  }

  /** Locate the workspace group header that owns a session's rows. */
  function findSidebarWorkspaceHeader(doc, workspaceId) {
    if (typeof workspaceId !== 'string' || workspaceId === '') return null;
    return findSidebarRow(doc, `workspace:${workspaceId}`, '[data-row-key^="workspace:"]');
  }

  /** The scrolling sidebar viewport, when the host exposes it. */
  function findSidebarScrollport(doc) {
    if (!doc) return null;
    if (typeof doc.querySelector === 'function') {
      try {
        const direct = doc.querySelector('[data-sidebar-scrollport]');
        if (direct) return direct;
      } catch (error) {
        /* fall through to the attribute scan */
      }
    }
    if (typeof doc.querySelectorAll !== 'function') return null;
    try {
      return doc.querySelectorAll('[data-sidebar-scrollport]')[0] ?? null;
    } catch (error) {
      return null;
    }
  }

  /** Reveal a sidebar row only when outside the clear viewport (above the 24px bottom fade). */
  function revealSidebarRow(row) {
    if (!row || typeof row.scrollIntoView !== 'function') return;
    const scrollport = typeof row.closest === 'function' ? row.closest('[data-sidebar-scrollport]') : null;
    if (scrollport && typeof scrollport.getBoundingClientRect === 'function' && typeof row.getBoundingClientRect === 'function') {
      const portRect = scrollport.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      if (portRect.height > 0 && rowRect.height > 0
          && rowRect.top >= portRect.top + 4 && rowRect.bottom <= portRect.bottom - 24) {
        return;
      }
      row.scrollIntoView({ block: 'center', inline: 'nearest' });
      return;
    }
    row.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  /** Remove the temporary sidebar-locate marker from one row and any strays. */
  function clearSidebarLocate(doc, row) {
    try {
      row?.removeAttribute?.(SMK_SIDEBAR_LOCATE_ATTR);
      if (doc && typeof doc.querySelectorAll === 'function') {
        for (const stray of doc.querySelectorAll(`[${SMK_SIDEBAR_LOCATE_ATTR}]`)) {
          stray?.removeAttribute?.(SMK_SIDEBAR_LOCATE_ATTR);
        }
      }
    } catch (error) {
      /* ignore */
    }
  }

  function smkPendingLabels(t, kind) {
    if (kind === 'approval') {
      return { full: t('picker.pending.approval'), short: t('picker.pendingShort.approval') };
    }
    if (kind === 'plan-review') {
      return { full: t('picker.pending.planReview'), short: t('picker.pendingShort.planReview') };
    }
    if (kind === 'question') {
      return { full: t('picker.pending.question'), short: t('picker.pendingShort.question') };
    }
    return { full: t('picker.pending'), short: t('picker.pending') };
  }

  /**
   * Box height of one surface with its own inline height lock lifted. The panel
   * pins its box for as long as it stays open, so measuring the pinned box would
   * feed that pin back into itself and let small rounding or box-model
   * differences creep the panel taller on every measurement.
   */
  function smkNaturalHeight(node) {
    if (!node || typeof node.getBoundingClientRect !== 'function') return 0;
    // A host without a style object has no lock to lift; measure it as-is.
    const style = node.style ?? null;
    const lockedMinHeight = style ? style.minHeight : '';
    const lockedHeight = style ? style.height : '';
    if (style) {
      style.minHeight = '0px';
      style.height = 'auto';
    }
    const height = node.getBoundingClientRect().height;
    if (style) {
      style.minHeight = lockedMinHeight;
      style.height = lockedHeight;
    }
    return typeof height === 'number' && height > 0 ? height : 0;
  }

  function useMarked(React, controller, sessionId, hideWithoutButton = false) {
    // null hides the hover action. The trailing indicator only follows the mark.
    const readMark = () => hideWithoutButton && !controller.showRowButton() ? null : controller.isMarked(sessionId);
    const [marked, setMarked] = React.useState(readMark);
    React.useEffect(() => {
      const sync = () => setMarked(readMark());
      const unsubscribe = controller.subscribe(sync);
      sync();
      return unsubscribe;
    }, [sessionId, hideWithoutButton]);
    return marked;
  }

  /** Settings for the sidebar action, attention-list position and shortcut bindings. */
  function createSessionMarksSettings(React, controller, t) {
    const h = React.createElement;
    const Switch = createSettingsSwitch(React);

    return function SessionMarksSettings(props) {
      const tr = props && typeof props.t === 'function' ? props.t : t;
      const [, bump] = React.useState(0);
      const shortcutDisabledHint = props?.shortcutDisabledHint;
      const editor = useShortcutEditor(React, props?.shortcutPreferences, shortcutDisabledHint, props?.shortcutT || tr);
      React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);

      const anchor = controller.anchor();
      const positions = h('div', { className: 'dnt-segments', role: 'group', 'aria-label': tr('config.anchor') },
        ...['top', 'bottom'].map((position) => h('button', {
          key: position,
          type: 'button',
          className: 'dnt-segment',
          'aria-pressed': anchor === position,
          onClick: () => controller.setAnchor(position),
        }, tr(position === 'top' ? 'config.anchorTop' : 'config.anchorBottom'))),
      );

      return h('div', { className: 'dnt-settings', 'data-dsh-nav-history': 'session-marks' },
        settingsSection(h, 'general', tr('config.general'), null,
          settingsField(h, 'row-button', tr('config.showRowButton'), tr('config.showRowButtonHint'), h(Switch, {
            checked: controller.showRowButton(),
            label: tr('config.showRowButton'),
            onChange: (value) => controller.setShowRowButton(value),
          })),
          settingsField(h, 'anchor', tr('config.anchor'), tr('config.anchorHint'), positions),
        ),
        settingsSection(h, 'shortcuts', tr('config.shortcuts'), shortcutDisabledHint || tr('config.shortcutHint'),
          editor.row(SM_TOGGLE_ID, tr('shortcut.toggle')),
          editor.row(SM_ATTENTION_ID, tr('shortcut.attention')),
        ),
      );
    };
  }

  /** Hover action for one session row: a flag that toggles the mark. */
  function createSessionMarkRowButton(React, controller, t) {
    const h = React.createElement;

    return function SessionMarkRowButton(props) {
      const sessionId = props && typeof props.sessionId === 'string' ? props.sessionId : null;
      const marked = useMarked(React, controller, sessionId, true);
      if (marked === null) return null;
      const label = marked ? t('row.unmark') : t('row.mark');
      return h('button', {
        type: 'button',
        className: `smk-row-btn${marked ? ' is-on' : ''}`,
        title: label,
        'aria-label': label,
        'aria-pressed': marked ? 'true' : 'false',
        onClick: () => controller.toggle(sessionId),
      }, h('span', { className: 'smk-glyph', 'aria-hidden': 'true' }, marked ? '⚑' : '⚐'));
    };
  }

  /** Persisted indicator after a marked row's time label. */
  function createSessionMarkIndicator(React, controller, t) {
    const h = React.createElement;

    return function SessionMarkIndicator(props) {
      const sessionId = props && typeof props.sessionId === 'string' ? props.sessionId : null;
      const marked = useMarked(React, controller, sessionId);
      if (!marked) return null;
      return h('span', {
        className: 'smk-indicator',
        title: t('row.marked'),
        'aria-label': t('row.marked'),
        'data-session-marked': 'true',
      }, '⚑');
    };
  }


  /** Native context-menu glyph for the mark action. */
  function createSessionMarkMenuIcon(React) {
    const h = React.createElement;
    return function SessionMarkMenuIcon() {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: 16,
        height: 16,
        fill: 'none',
        'aria-hidden': 'true',
      }, h('path', {
        d: 'M4 2.6h8v10.8L8 10.7l-4 2.7V2.6Z',
        stroke: 'currentColor',
        strokeWidth: 1.4,
        strokeLinejoin: 'round',
      }));
    };
  }
  /** Short-lived toast for no-mark / no-session feedback. */
  function createSessionMarkToast(React, controller) {
    const h = React.createElement;

    return function SessionMarkToast() {
      const [toast, setToast] = React.useState(() => controller.getToast());
      React.useEffect(() => controller.subscribe(() => setToast(controller.getToast())), []);
      if (!toast) return null;
      return h('div', {
        className: 'smk-toast',
        role: 'status',
        'aria-live': 'polite',
        'data-dsh-nav-history': 'session-marks-toast',
      }, toast.text);
    };
  }

  /** Compact attention dock: the unified detail list expands above it. */
  function createSessionAttentionHud(React, controller, t, preferences, shortcuts) {
    const h = React.createElement;
    const useLayoutEffect = React.useLayoutEffect ?? React.useEffect;
    const runningSpinner = (key, size) => h('svg', {
      key,
      className: 'smk-running-spinner',
      'data-state': 'ongoing',
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      'aria-hidden': 'true',
    }, h('g', { key: 'motion', className: 'smk-running-spin' }, [
      h('circle', { key: 'track', className: 'smk-running-track', cx: 12, cy: 12, r: 9.5 }),
      h('circle', { key: 'arc', className: 'smk-running-arc', cx: 12, cy: 12, r: 9.5 }),
    ]));
    const completedDot = (key, size) => h('span', {
      key,
      className: 'smk-state-dot',
      'data-state': 'done',
      style: { width: `${size}px`, height: `${size}px` },
      'aria-hidden': 'true',
    });
    const warningDot = (key, size) => h('span', {
      key,
      className: 'smk-state-dot',
      'data-state': 'warning',
      style: { width: `${size}px`, height: `${size}px` },
      'aria-hidden': 'true',
    });
    const mutedFilterIcon = (key) => h('svg', {
      key,
      className: 'smk-attn-muted-icon',
      viewBox: '0 0 16 16',
      width: 14,
      height: 14,
      fill: 'none',
      'aria-hidden': 'true',
    }, h('path', {
      d: 'M2.5 3.5h11l-4.2 4.9v3.6l-2.6 1.2V8.4L2.5 3.5Z',
      stroke: 'currentColor',
      strokeWidth: 1.35,
      strokeLinejoin: 'round',
    }));
    const locateIcon = (key) => h('svg', {
      key,
      className: 'smk-attn-locate-icon',
      viewBox: '0 0 16 16',
      width: 11,
      height: 11,
      fill: 'none',
      'aria-hidden': 'true',
    }, [
      h('circle', { key: 'ring', cx: 8, cy: 8, r: 4.5, stroke: 'currentColor', strokeWidth: 1.5 }),
      h('circle', { key: 'dot', cx: 8, cy: 8, r: 1.5, fill: 'currentColor' }),
      h('path', {
        key: 'ticks',
        d: 'M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
      }),
    ]);

    return function SessionAttentionHud() {
      const [, bump] = React.useState(0);
      const [left, setLeft] = React.useState(12);
      const [bottom, setBottom] = React.useState(48);
      const [hintMinHeight, setHintMinHeight] = React.useState(0);
      const [filterHovered, setFilterHovered] = React.useState(false);
      const [filterFocused, setFilterFocused] = React.useState(false);
      const [locateHovered, setLocateHovered] = React.useState(false);
      const [locateFocused, setLocateFocused] = React.useState(false);
      const [previewSessionId, setPreviewSessionId] = React.useState(null);
      const [viewportSize, setViewportSize] = React.useState(() => {
        const win = typeof window !== 'undefined' ? window : null;
        const width = win && typeof win.innerWidth === 'number' && win.innerWidth > 0 ? win.innerWidth : 1280;
        const height = win && typeof win.innerHeight === 'number' && win.innerHeight > 0 ? win.innerHeight : 800;
        return { width, height };
      });
      const rootRef = React.useRef(null);
      const panelRef = React.useRef(null);
      const hintRef = React.useRef(null);
      const toggleRef = React.useRef(null);
      const locatedRowRef = React.useRef(null);
      const lastLocatedIdRef = React.useRef(null);
      const locateRestoreRef = React.useRef(null);
      const locatePreviewRef = React.useRef(null);
      const locateFinishTimerRef = React.useRef(null);
      const locatePointerInSidebarRef = React.useRef(false);
      const locateCommitRef = React.useRef(false);
      const lastPointerPosRef = React.useRef({ x: null, y: null });
      const pointerSuppressedRef = React.useRef(false);
      const previousFocus = React.useRef(null);
      const restoreOnClose = React.useRef(true);
      const keyboardMoveRef = React.useRef(false);
      const windowStartRef = React.useRef(0);
      const hintId = React.useId();
      React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);
      const picker = controller.getMarkPicker();
      const open = picker !== null;
      const panelItems = picker?.items ?? [];
      const panelItemIds = panelItems.map((entry) => entry.sessionId).join('\u0000');
      const panelIndex = picker?.index ?? 0;
      const activeItemId = panelItems[panelIndex]?.sessionId ?? '';
      const totalPages = picker?.pageCount ?? 0;
      const activePage = picker?.page ?? 0;
      const anchor = controller.anchor();
      const activeBounds = open && panelItems.length > 0
        ? pickerPageBounds(panelItems.length, activePage, SM_PAGE_SIZE)
        : { start: 0, end: 0 };
      const activePageCount = activeBounds.end - activeBounds.start;
      useFixedPageKeys(React, shortcuts, 'attention', activePageCount, t, panelRef, { pages: totalPages });

      useLayoutEffect(() => {
        const panel = panelRef.current;
        if (!open || !panel || !pageOwnsKeys(panel)) return undefined;
        const doc = panel.ownerDocument;
        if (!panel.contains(doc.activeElement)) previousFocus.current = doc.activeElement;
        const previous = previousFocus.current;
        restoreOnClose.current = true;
        panel.focus({ preventScroll: true });
        return () => {
          // The dock button mounts again after the dialog leaves the DOM.
          queueMicrotask(() => {
            if (!restoreOnClose.current || panelRef.current) return;
            const active = doc.activeElement;
            if (active && active !== doc.body && !panel.contains(active)) return;
            const target = previous?.isConnected && previous !== doc.body ? previous : toggleRef.current;
            target?.focus?.({ preventScroll: true });
          });
        };
      }, [open]);

      useLayoutEffect(() => {
        if (!open) return;
        const option = panelRef.current?.querySelector?.(`[role="option"][data-item-index="${panelIndex}"]`);
        if (keyboardMoveRef.current) {
          keyboardMoveRef.current = false;
          option?.focus?.({ preventScroll: true });
        }
        option?.scrollIntoView?.({ block: 'nearest' });
      }, [open, panelIndex, activeItemId]);

      const sidebarLocateEnabled = controller.sidebarLocate();
      const visiblePreviewId = open && sidebarLocateEnabled && previewSessionId
        && panelItems.some((entry) => entry.sessionId === previewSessionId)
        ? previewSessionId
        : null;

      /**
       * Remember where the workspace browser was before hover changed it. The
       * first preview of one hover sequence owns the snapshot; moving between
       * preview rows must not overwrite the position to restore afterwards.
       */
      const clearLocateFinishTimer = () => {
        if (locateFinishTimerRef.current !== null) {
          clearTimeout(locateFinishTimerRef.current);
          locateFinishTimerRef.current = null;
        }
      };

      const beginLocateRestore = (dom) => {
        if (locateRestoreRef.current) {
          // Reopening inside the grace keeps the pre-close baseline, but a commit
          // from the previous open must not leak into this sequence.
          locateCommitRef.current = false;
          return locateRestoreRef.current;
        }
        const currentRow = findSidebarSessionRow(dom, controller.currentSessionId());
        let scrollport = null;
        if (currentRow && typeof currentRow.closest === 'function') {
          scrollport = currentRow.closest('[data-sidebar-scrollport]');
        }
        if (!scrollport) scrollport = findSidebarScrollport(dom);
        const restore = {
          scrollport,
          scrollTop: scrollport && typeof scrollport.scrollTop === 'number' ? scrollport.scrollTop : 0,
          scrollLeft: scrollport && typeof scrollport.scrollLeft === 'number' ? scrollport.scrollLeft : 0,
          baselineSessionId: controller.currentSessionId(),
          expanded: [],
        };
        locateRestoreRef.current = restore;
        locateCommitRef.current = false;
        clearLocateFinishTimer();
        return restore;
      };

      /**
       * Finish a hover preview after a short grace period. The grace lets the
       * pointer move from the attention panel into the sidebar (or back into the
       * list) without the spotlight collapsing under it.
       */
      const scheduleLocateRestore = () => {
        clearLocateFinishTimer();
        if (!locateRestoreRef.current || locatePreviewRef.current !== null || locatePointerInSidebarRef.current) return;
        locateFinishTimerRef.current = setTimeout(() => {
          locateFinishTimerRef.current = null;
          if (locatePreviewRef.current !== null || locatePointerInSidebarRef.current) return;
          finishLocateRestore();
        }, SMK_LOCATE_RESTORE_MS);
      };

      /** Expand a folded workspace so its hovered session can be highlighted. */
      const expandWorkspaceFor = (dom, sessionId) => {
        const workspaceId = controller.workspaceIdOf(sessionId);
        if (!workspaceId) return false;
        const header = findSidebarWorkspaceHeader(dom, workspaceId);
        if (!header || typeof header.getAttribute !== 'function') return false;
        if (header.getAttribute('aria-expanded') !== 'false') return false;
        const restore = beginLocateRestore(dom);
        if (restore.expanded.some((item) => item.workspaceId === workspaceId)) return false;
        if (typeof header.click !== 'function') return false;
        restore.expanded.push({ header, workspaceId });
        try {
          header.click();
          return true;
        } catch (error) {
          restore.expanded.pop();
          return false;
        }
      };

      /**
       * Hover previews never select a session. If the user actually opened one of
       * the previewed sessions (or another session), keep the workspace where it
       * is; otherwise fold the groups this hover expanded and restore the scroll
       * offset recorded before the first preview.
       */
      const finishLocateRestore = () => {
        clearLocateFinishTimer();
        if (locatePreviewRef.current !== null || locatePointerInSidebarRef.current) return;
        const restore = locateRestoreRef.current;
        locateRestoreRef.current = null;
        if (!restore) return;
        const dom = panelRef.current?.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
        clearSidebarLocate(dom, locatedRowRef.current);
        locatedRowRef.current = null;
        lastLocatedIdRef.current = null;
        const committed = locateCommitRef.current
          || (restore.baselineSessionId !== null && controller.currentSessionId() !== restore.baselineSessionId);
        locateCommitRef.current = false;
        if (committed) return;
        for (const item of [...restore.expanded].reverse()) {
          let header = item.header;
          if (!header || header.isConnected === false) {
            header = findSidebarWorkspaceHeader(dom, item.workspaceId);
          }
          if (!header || header.isConnected === false) continue;
          if (header.getAttribute?.('aria-expanded') !== 'true') continue;
          try {
            header.click?.();
          } catch (error) {
            /* ignore */
          }
        }
        let port = restore.scrollport;
        if (!port || port.isConnected === false) port = findSidebarScrollport(dom);
        const applyScroll = () => {
          if (locateRestoreRef.current !== null) return;
          let currentPort = port;
          if (!currentPort || currentPort.isConnected === false) {
            currentPort = findSidebarScrollport(dom);
          }
          if (!currentPort || currentPort.isConnected === false) return;
          const style = currentPort.style;
          const previousBehavior = style ? style.scrollBehavior : '';
          if (style) style.scrollBehavior = 'auto';
          try {
            currentPort.scrollTop = restore.scrollTop;
            currentPort.scrollLeft = restore.scrollLeft;
          } catch (error) {
            /* ignore */
          } finally {
            if (style) style.scrollBehavior = previousBehavior;
          }
        };
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(applyScroll);
        } else {
          setTimeout(applyScroll, 0);
        }
      };

      useLayoutEffect(() => {
        locatePreviewRef.current = visiblePreviewId;
        if (!visiblePreviewId) return undefined;
        clearLocateFinishTimer();
        const dom = panelRef.current?.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
        beginLocateRestore(dom);
        return () => {
          locatePreviewRef.current = null;
          scheduleLocateRestore();
        };
      }, [visiblePreviewId]);

      useLayoutEffect(() => {
        const dom = panelRef.current?.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
        const clearLocated = () => {
          clearSidebarLocate(dom, locatedRowRef.current);
          locatedRowRef.current = null;
        };
        if (!visiblePreviewId) {
          if (!open || !sidebarLocateEnabled) {
            clearLocated();
            lastLocatedIdRef.current = null;
          }
          return undefined;
        }
        if (lastLocatedIdRef.current !== null && lastLocatedIdRef.current !== visiblePreviewId) {
          clearLocated();
        }
        const apply = (attempt = 0) => {
          if (locatePreviewRef.current !== visiblePreviewId) return;
          const row = findSidebarSessionRow(dom, visiblePreviewId);
          if (!row) {
            // The workspace may be folded; open it and give the browser a few
            // short attempts to flush the new rows. The preview id ref keeps a
            // retry alive when an unrelated HUD render re-runs this effect.
            expandWorkspaceFor(dom, visiblePreviewId);
            if (attempt < 3) {
              setTimeout(() => apply(attempt + 1), attempt === 0 ? 0 : 50);
              return;
            }
            // Leave the group tracked; the preview's finish will fold it. The
            // row may simply be outside the host's current sidebar search.
            lastLocatedIdRef.current = null;
            return;
          }
          const previous = locatedRowRef.current;
          const stale = Boolean(previous && (previous !== row || previous.isConnected === false));
          if (stale) clearLocated();
          if (locatedRowRef.current !== row || row.getAttribute?.(SMK_SIDEBAR_LOCATE_ATTR) !== 'true') {
            try {
              row.setAttribute?.(SMK_SIDEBAR_LOCATE_ATTR, 'true');
            } catch (error) {
              /* ignore */
            }
            locatedRowRef.current = row;
          }
          if (lastLocatedIdRef.current !== visiblePreviewId) {
            lastLocatedIdRef.current = visiblePreviewId;
            try {
              revealSidebarRow(row);
            } catch (error) {
              /* ignore */
            }
          }
        };
        apply(0);
        return undefined;
      }, [visiblePreviewId, panelItemIds, open, sidebarLocateEnabled]);

      React.useEffect(() => () => {
        const dom = panelRef.current?.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
        clearLocateFinishTimer();
        locatePreviewRef.current = null;
        locatePointerInSidebarRef.current = false;
        if (locateRestoreRef.current) finishLocateRestore();
        clearSidebarLocate(dom, locatedRowRef.current);
        locatedRowRef.current = null;
        lastLocatedIdRef.current = null;
      }, []);

      const openRow = (index) => {
        const current = controller.getMarkPicker();
        const row = index ?? current?.index;
        if (!current?.items[row]) return false;
        restoreOnClose.current = false;
        locateCommitRef.current = true;
        const opened = controller.confirmMarkPicker(row);
        if (!opened) locateCommitRef.current = false;
        return opened;
      };

      const openNumber = (key) => {
        const current = controller.getMarkPicker();
        if (!current || current.items.length === 0) return false;
        const offset = pickerNumberIndex(key);
        if (offset === null) return false;
        const { start, end } = pickerPageBounds(current.items.length, current.page, SM_PAGE_SIZE);
        const target = start + offset;
        if (target >= end) return false;
        restoreOnClose.current = false;
        locateCommitRef.current = true;
        const opened = controller.confirmMarkPicker(target);
        if (!opened) locateCommitRef.current = false;
        return opened;
      };

      const syncPickerPreview = () => {
        pointerSuppressedRef.current = true;
        const next = controller.getMarkPicker();
        setPreviewSessionId(next?.items?.[next.index]?.sessionId ?? null);
      };

      const handleRowPointer = (sessionId, event) => {
        const hasCoords = typeof event?.clientX === 'number' && typeof event?.clientY === 'number';
        if (hasCoords) {
          const prev = lastPointerPosRef.current;
          if (pointerSuppressedRef.current && prev.x === event.clientX && prev.y === event.clientY) return;
          lastPointerPosRef.current = { x: event.clientX, y: event.clientY };
        }
        pointerSuppressedRef.current = false;
        setPreviewSessionId(sessionId);
      };

      useLayoutEffect(() => {
        if (!open) {
          setHintMinHeight(0);
          setFilterHovered(false);
          setFilterFocused(false);
          setLocateHovered(false);
          setLocateFocused(false);
          setPreviewSessionId(null);
          pointerSuppressedRef.current = false;
          locatePointerInSidebarRef.current = false;
          locatePreviewRef.current = null;
          clearLocateFinishTimer();
          const dom = panelRef.current?.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
          clearSidebarLocate(dom, locatedRowRef.current);
          locatedRowRef.current = null;
          lastLocatedIdRef.current = null;
          if (locateCommitRef.current) {
            // A committed open keeps the expanded group and current viewport.
            locateRestoreRef.current = null;
          } else if (locateRestoreRef.current) {
            // Keep the grace on close: a sidebar button/menu click also closes
            // the panel, and folding the row before its click lands loses it.
            scheduleLocateRestore();
          }
          locateCommitRef.current = false;
          return;
        }
        // Seed the sidebar preview before paint so the opening frame already
        // locates the initial highlighted row, exactly like a later hover does.
        const initial = controller.getMarkPicker();
        setPreviewSessionId(initial?.items?.[initial.index]?.sessionId ?? null);
      }, [open]);

      const selectPage = (pageIndex) => {
        if (!controller.selectMarkPickerPage(pageIndex)) return;
        syncPickerPreview();
        panelRef.current?.focus?.({ preventScroll: true });
      };

      React.useEffect(() => {
        const dom = typeof document !== 'undefined' ? document : null;
        if (dom === null || typeof dom.querySelector !== 'function') return undefined;
        const win = typeof window !== 'undefined' ? window : null;
        let stopped = false;
        let observer = null;
        const watched = new Set();
        const observe = (element) => {
          if (!element || typeof ResizeObserver !== 'function') return;
          if (observer === null) {
            try {
              observer = new ResizeObserver(() => measure());
            } catch (error) {
              observer = null;
              return;
            }
          }
          if (watched.has(element)) return;
          try {
            observer.observe(element);
            watched.add(element);
          } catch (error) {
            /* ignore */
          }
        };
        const measure = () => {
          if (stopped) return;
          const sidebar = dom.querySelector('[data-sidebar-scrollport]') || dom.querySelector('[data-sidebar-toggle]');
          if (!sidebar || typeof sidebar.getBoundingClientRect !== 'function') {
            setLeft(12);
          } else {
            const rect = sidebar.getBoundingClientRect();
            if (rect && rect.width > 0 && rect.right > 0) setLeft(Math.round(rect.right) + 12);
            else setLeft(12);
          }
          const bottomBar = dom.querySelector('[data-shell-bottom]');
          observe(sidebar);
          observe(bottomBar);
          const viewportW = win && typeof win.innerWidth === 'number' && win.innerWidth > 0 ? win.innerWidth : 1280;
          const viewport = win && typeof win.innerHeight === 'number' ? win.innerHeight : 0;
          setViewportSize((prev) => (
            prev.width === viewportW && prev.height === (viewport > 0 ? viewport : prev.height)
              ? prev
              : { width: viewportW, height: viewport > 0 ? viewport : prev.height }
          ));
          if (viewport <= 0) {
            setBottom(48);
            return;
          }
          // Anchor to the shell's bottom row instead of the composer. The composer
          // stack is ~30px above the footer, so centering the 30px entry between
          // them puts its bottom edge exactly at the footer's top edge; using the
          // footer height as the viewport-bottom offset reproduces that final value
          // on pages without a composer as well.
          let raw = null;
          if (bottomBar && typeof bottomBar.getBoundingClientRect === 'function') {
            const barRect = bottomBar.getBoundingClientRect();
            if (barRect && barRect.height > 0 && barRect.top > 0 && barRect.top < viewport) {
              raw = Math.round(viewport - barRect.top);
            }
          }
          if (raw === null) setBottom(48);
          else setBottom(Math.min(Math.max(8, raw), Math.max(8, viewport - 40)));
        };
        measure();
        // On desktop restart the shell sidebar/footer can mount after this
        // component; keep re-measuring through the settling window so a transient
        // fallback value never becomes the final sticky position.
        const realDocument = Boolean(dom.documentElement);
        let rafId = 0;
        const timers = [];
        if (realDocument && typeof requestAnimationFrame === 'function') {
          let frames = 0;
          const tick = () => {
            if (stopped) return;
            measure();
            frames += 1;
            if (frames < 90) rafId = requestAnimationFrame(tick);
          };
          rafId = requestAnimationFrame(tick);
        }
        if (realDocument && win && typeof win.setTimeout === 'function') {
          for (const delay of [80, 200, 500, 1000, 1800, 3000]) {
            timers.push(win.setTimeout(measure, delay));
          }
        }
        if (win && typeof win.addEventListener === 'function') win.addEventListener('resize', measure);
        return () => {
          stopped = true;
          if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
          if (win && typeof win.clearTimeout === 'function') {
            for (const timer of timers) win.clearTimeout(timer);
          }
          if (win && typeof win.removeEventListener === 'function') win.removeEventListener('resize', measure);
          if (observer !== null) {
            try {
              observer.disconnect();
            } catch (error) {
              /* ignore */
            }
          }
        };
      }, []);

      React.useEffect(() => {
        if (!open) return undefined;
        const dom = typeof document !== 'undefined' ? document : null;
        if (dom === null || typeof dom.addEventListener !== 'function') return undefined;
        const onPointerDown = (event) => {
          const root = rootRef.current;
          const target = event && event.target;
          if (root && target && typeof root.contains === 'function' && root.contains(target)) return;
          restoreOnClose.current = false;
          controller.closeMarkPicker();
        };
        dom.addEventListener('pointerdown', onPointerDown, true);
        return () => dom.removeEventListener('pointerdown', onPointerDown, true);
      }, [open]);

      React.useEffect(() => {
        if (!open) return undefined;
        const dom = typeof document !== 'undefined' ? document : null;
        if (dom === null || !dom.documentElement || typeof dom.addEventListener !== 'function') return undefined;
        const inSidebar = (target) => Boolean(target && typeof target.closest === 'function'
          && target.closest('[data-sidebar-scrollport]'));
        const onPointerOver = (event) => {
          if (!inSidebar(event.target)) return;
          locatePointerInSidebarRef.current = true;
          clearLocateFinishTimer();
        };
        const onPointerOut = (event) => {
          if (!inSidebar(event.target) || inSidebar(event.relatedTarget)) return;
          locatePointerInSidebarRef.current = false;
          scheduleLocateRestore();
        };
        const onPointerDown = (event) => {
          const target = event.target;
          if (!inSidebar(target)) return;
          if (typeof target.closest === 'function' && target.closest('button, [role="button"], [aria-haspopup]')) return;
          const row = typeof target.closest === 'function' ? target.closest('[data-row-key^="session:"]') : null;
          if (!row) return;
          locateCommitRef.current = true;
          clearLocateFinishTimer();
        };
        dom.addEventListener('pointerover', onPointerOver, true);
        dom.addEventListener('pointerout', onPointerOut, true);
        dom.addEventListener('pointerdown', onPointerDown, true);
        return () => {
          dom.removeEventListener('pointerover', onPointerOver, true);
          dom.removeEventListener('pointerout', onPointerOut, true);
          dom.removeEventListener('pointerdown', onPointerDown, true);
          if (locatePointerInSidebarRef.current) {
            locatePointerInSidebarRef.current = false;
            scheduleLocateRestore();
          }
        };
      }, [open]);

      React.useEffect(() => {
        if (!open) return undefined;
        const dom = typeof document !== 'undefined' ? document : null;
        if (dom === null || typeof dom.addEventListener !== 'function') return undefined;
        const syncKeyboardPreview = () => {
          syncPickerPreview();
        };
        const onKeyDown = (event) => {
          const key = fixedPageKey(event);
          const panel = panelRef.current;
          if (!key || preferences?.isRecording?.() || !pageOwnsKeys(panel, event)) return;
          switch (key) {
            case 'ArrowUp':
            case 'ArrowDown': {
              keyboardMoveRef.current = true;
              if (!controller.moveMarkPicker(key === 'ArrowUp' ? -1 : 1)) {
                keyboardMoveRef.current = false;
                return;
              }
              syncKeyboardPreview();
              break;
            }
            case 'ArrowLeft':
            case 'PageUp': {
              keyboardMoveRef.current = true;
              if (!controller.moveMarkPickerPage(-1)) {
                keyboardMoveRef.current = false;
                return;
              }
              syncKeyboardPreview();
              break;
            }
            case 'ArrowRight':
            case 'PageDown': {
              keyboardMoveRef.current = true;
              if (!controller.moveMarkPickerPage(1)) {
                keyboardMoveRef.current = false;
                return;
              }
              syncKeyboardPreview();
              break;
            }
            case 'Enter': {
              const button = event.target?.closest?.('button');
              if (button && panel?.contains(button)) return;
              if (!openRow()) return;
              break;
            }
            case 'Escape':
              if (!controller.closeMarkPicker()) return;
              break;
            case 's':
              if (!controller.toggleMarkPickerItem()) return;
              syncKeyboardPreview();
              // Unmarking may remove the focused row while the dialog stays open.
              panel?.focus({ preventScroll: true });
              break;
            default: {
              if (pickerPageIndexForKey(key) !== null) {
                keyboardMoveRef.current = true;
                if (!controller.selectMarkPickerPageKey(key)) {
                  keyboardMoveRef.current = false;
                  return;
                }
                syncKeyboardPreview();
                break;
              }
              if (!openNumber(key)) return;
            }
          }
          event.preventDefault();
          event.stopPropagation();
        };
        dom.addEventListener('keydown', onKeyDown, true);
        return () => dom.removeEventListener('keydown', onKeyDown, true);
      }, [open]);

      const attention = controller.attentionSummary();
      const { counts, totalCount, hiddenCount } = attention;
      if (totalCount === 0 && !open) return null;

      if (!open) {
        windowStartRef.current = 0;
      }

      const isMac = shortcuts?.platform === 'macos';
      const modifierKey = isMac ? '⌘' : 'Ctrl';
      const soloHint = formatText(t, 'filter.soloHint', { key: modifierKey });
      const anyTipActive = filterHovered || filterFocused || locateHovered || locateFocused;
      const lockHintHeight = () => {
        if (anyTipActive) return;
        const height = smkNaturalHeight(hintRef.current);
        if (height > 0) setHintMinHeight(Math.ceil(height));
      };
      const isAlreadySolo = (filter) => controller.includeMarked() === (filter === 'marked')
        && controller.includeCompleted() === (filter === 'completed')
        && controller.includeRunning() === (filter === 'running');
      const applyFilterAction = (filter, solo) => {
        if (solo && isAlreadySolo(filter)) return;
        if (solo) {
          controller.soloFilter(filter);
          syncPickerPreview();
          return;
        }
        if (filter === 'marked') controller.setIncludeMarked(!controller.includeMarked());
        else if (filter === 'completed') controller.setIncludeCompleted(!controller.includeCompleted());
        else controller.setIncludeRunning(!controller.includeRunning());
        syncPickerPreview();
      };
      const filterPillProps = (filter, titleKey, pressed) => ({
        key: filter,
        type: 'button',
        className: 'smk-attn-filter-pill',
        'data-filter': filter,
        'aria-pressed': pressed ? 'true' : 'false',
        title: `${t(titleKey)} · ${soloHint}`,
        onPointerDown: (event) => {
          if (event && typeof event.preventDefault === 'function') event.preventDefault();
          panelRef.current?.focus?.({ preventScroll: true });
        },
        onKeyDown: (event) => {
          if (!event || event.repeat || event.isComposing || preferences?.isRecording?.()) return;
          if ((event.key === 'Enter' || event.key === ' ') && isSoloFilterClick(event, isMac)) {
            event.preventDefault?.();
            event.stopPropagation?.();
            applyFilterAction(filter, true);
          }
        },
        onClick: (event) => applyFilterAction(filter, isSoloFilterClick(event, isMac)),
      });
      const filterRow = h('div', {
        key: 'filters',
        className: 'smk-attn-filters',
        onMouseEnter: () => {
          lockHintHeight();
          setFilterHovered(true);
        },
        onMouseLeave: () => {
          setFilterHovered(false);
          if (!filterFocused && !locateHovered && !locateFocused) setHintMinHeight(0);
        },
        onFocus: () => {
          lockHintHeight();
          setFilterFocused(true);
        },
        onBlur: (event) => {
          if (!event?.currentTarget?.contains?.(event.relatedTarget)) {
            setFilterFocused(false);
            if (!filterHovered && !locateHovered && !locateFocused) setHintMinHeight(0);
          }
        },
      }, [
        h('button', filterPillProps('marked', 'filter.markedToggle', controller.includeMarked()), [
          h('span', { key: 'icon', className: 'smk-attn-filter-flag', 'aria-hidden': 'true' }, '⚑'),
          h('span', { key: 'label' }, t('filter.markedShort')),
        ]),
        h('button', filterPillProps('completed', 'filter.completed', controller.includeCompleted()), [
          completedDot('icon', 10),
          h('span', { key: 'label' }, t('filter.completedShort')),
        ]),
        h('button', filterPillProps('running', 'filter.running', controller.includeRunning()), [
          h('span', { key: 'icon', className: 'smk-attn-filter-ring', 'aria-hidden': 'true' }),
          h('span', { key: 'label' }, t('filter.runningShort')),
        ]),
      ]);
      const locatePill = h('div', { key: 'sidebar-locate-group', className: 'smk-attn-locate-group' },
        h('button', {
          key: 'sidebar-locate',
          type: 'button',
          className: 'smk-attn-filter-pill smk-attn-locate-pill',
          'data-toggle': 'sidebar-locate',
          'aria-pressed': sidebarLocateEnabled ? 'true' : 'false',
          title: t('filter.sidebarLocate'),
          onMouseEnter: () => {
            lockHintHeight();
            setLocateHovered(true);
          },
          onMouseLeave: () => {
            setLocateHovered(false);
            if (!locateFocused && !filterHovered && !filterFocused) setHintMinHeight(0);
          },
          onFocus: () => {
            lockHintHeight();
            setLocateFocused(true);
          },
          onBlur: () => {
            setLocateFocused(false);
            if (!locateHovered && !filterHovered && !filterFocused) setHintMinHeight(0);
          },
          onPointerDown: (event) => {
            if (event && typeof event.preventDefault === 'function') event.preventDefault();
            panelRef.current?.focus?.({ preventScroll: true });
          },
          onClick: () => {
            const next = !controller.sidebarLocate();
            controller.setSidebarLocate(next);
            if (next) setPreviewSessionId(activeItemId || null);
          },
        }, [
          locateIcon('icon'),
          h('span', { key: 'label' }, t('filter.sidebarLocateShort')),
        ]),
      );

      const renderRow = (entry, globalIndex, offsetInPage, isActivePage) => {
        const badgeKey = pickerKeyForOffset(offsetInPage);
        const pendingLabels = entry.pending ? smkPendingLabels(t, entry.pending) : null;
        // A row without a resolved summary cannot show a title; never fall back to
        // the raw session id, which reads like corruption and cannot be opened.
        const label = entry.title || (entry.unresolved ? t('picker.unresolved') : entry.sessionId);
        return h('button', {
          key: entry.sessionId,
          type: 'button',
          role: 'option',
          'data-item-index': String(globalIndex),
          tabIndex: globalIndex === panelIndex ? 0 : -1,
          'aria-selected': globalIndex === panelIndex ? 'true' : 'false',
          className: `smk-picker-item${globalIndex === panelIndex ? ' smk-picker-item-active' : ''}`,
          onPointerDown: (event) => {
            if (event && typeof event.preventDefault === 'function') event.preventDefault();
          },
          onMouseEnter: (event) => handleRowPointer(entry.sessionId, event),
          onMouseMove: (event) => {
            if (previewSessionId !== entry.sessionId) handleRowPointer(entry.sessionId, event);
          },
          onClick: () => openRow(globalIndex),
        }, [
          badgeKey !== ''
            ? h('span', {
              key: 'badge',
              className: `smk-picker-badge${isActivePage ? '' : ' smk-picker-badge-muted'}`,
              'aria-hidden': isActivePage ? undefined : 'true',
            }, badgeKey)
            : null,
          h('span', {
            key: 'title',
            className: `smk-picker-item-title${entry.unresolved ? ' smk-picker-item-unresolved' : ''}`,
            title: entry.title || label,
          }, label),
          entry.pending ? h('span', {
            key: 'pending',
            className: 'smk-picker-pending',
            'data-pending-kind': entry.pending,
            title: pendingLabels.full,
          }, [
            warningDot('dot', 10),
            h('span', { key: 'label', className: 'smk-picker-pending-label' }, pendingLabels.short),
          ]) : null,
          entry.completed ? h('span', {
            key: 'done',
            className: 'smk-picker-done',
            title: t('picker.completed'),
          }, completedDot('dot', 10)) : null,
          entry.running ? h('span', {
            key: 'running',
            className: 'smk-picker-running',
            title: t('picker.running'),
          }, runningSpinner('spinner', 14)) : null,
          // The mark is the row's own flag rather than one more status: it sits
          // last so the live status group (waiting / done / running) stays put.
          entry.marked ? h('span', {
            key: 'marked',
            className: 'smk-picker-mark',
            title: t('picker.marked'),
          }, '⚑') : null,
        ]);
      };

      const availWidth = Math.max(260, viewportSize.width - left - 16);
      const availHeight = Math.max(220, viewportSize.height - (anchor === 'bottom' ? bottom : 48) - 16);
      const maxColumns = Math.max(
        1,
        Math.min(
          SMK_MAX_TILED_COLS,
          Math.floor((availWidth - SMK_PANEL_PAD + SMK_COL_GAP) / (SMK_COL_MIN_WIDTH + SMK_COL_GAP)),
        ),
      );
      // A list that can page keeps the column layout even when the active filters
      // fit on one page: the column head is part of that layout's height, so
      // switching between the plain list and the columns would resize the box.
      const paged = totalPages > 1;
      const visibleCols = paged ? Math.min(Math.max(totalPages, 1), maxColumns) : 1;
      const windowStart = paged
        ? clampPageWindowStart(windowStartRef.current, activePage, totalPages, visibleCols)
        : 0;
      windowStartRef.current = windowStart;
      const windowEnd = paged ? Math.min(totalPages, windowStart + visibleCols) : totalPages;

      const desiredWidth = visibleCols <= 1
        ? SMK_SINGLE_WIDTH
        : (visibleCols * SMK_COL_WIDTH + (visibleCols - 1) * SMK_COL_GAP + SMK_PANEL_PAD);
      const panelWidth = Math.min(desiredWidth, availWidth);

      // Tiling several pages means the panel is at least two columns wide, so the
      // pager can ride in the header row instead of claiming a line of its own.
      const pagerInline = visibleCols > 1;
      const pager = paged && totalPages > visibleCols
        ? h('div', {
          key: 'pager',
          className: `smk-picker-pager${pagerInline ? ' is-inline' : ''}`,
        }, [
          h('button', {
            key: 'prev',
            type: 'button',
            className: 'smk-picker-pager-nav',
            title: t('picker.pagePrev'),
            'aria-label': t('picker.pagePrev'),
            onPointerDown: (event) => {
              if (event && typeof event.preventDefault === 'function') event.preventDefault();
            },
            onClick: () => {
              if (controller.moveMarkPickerPage(-1)) syncPickerPreview();
              panelRef.current?.focus?.({ preventScroll: true });
            },
          }, '‹'),
          ...Array.from({ length: totalPages }, (_, pageIdx) => {
            const isCurrent = pageIdx === activePage;
            const isVisible = pageIdx >= windowStart && pageIdx < windowEnd;
            const pageKey = pickerPageKey(pageIdx) || String(pageIdx + 1);
            return h('button', {
              key: `p-${pageIdx}`,
              type: 'button',
              className: `smk-picker-pager-tab${isCurrent ? ' is-active' : ''}${isVisible ? ' is-visible' : ''}`,
              'data-pager-page': String(pageIdx),
              'aria-pressed': isCurrent ? 'true' : 'false',
              onPointerDown: (event) => {
                if (event && typeof event.preventDefault === 'function') event.preventDefault();
              },
              onClick: () => selectPage(pageIdx),
            }, pageKey);
          }),
          h('button', {
            key: 'next',
            type: 'button',
            className: 'smk-picker-pager-nav',
            title: t('picker.pageNext'),
            'aria-label': t('picker.pageNext'),
            onPointerDown: (event) => {
              if (event && typeof event.preventDefault === 'function') event.preventDefault();
            },
            onClick: () => {
              if (controller.moveMarkPickerPage(1)) syncPickerPreview();
              panelRef.current?.focus?.({ preventScroll: true });
            },
          }, '›'),
        ])
        : null;

      let list;
      if (panelItems.length === 0) {
        list = h('div', { key: 'empty', className: 'smk-attn-empty' }, t('attn.empty'));
      } else if (!paged) {
        list = h(
          'div',
          {
            key: 'list',
            className: 'smk-picker-list',
            role: 'listbox',
            onMouseLeave: () => setPreviewSessionId(null),
          },
          panelItems.map((entry, index) => renderRow(entry, index, index, true)),
        );
      } else {
        const columns = [];
        for (let pageIdx = windowStart; pageIdx < windowEnd; pageIdx += 1) {
          const { start, end } = pickerPageBounds(panelItems.length, pageIdx, SM_PAGE_SIZE);
          const pageItems = panelItems.slice(start, end);
          const isActivePage = pageIdx === activePage;
          const pageKey = pickerPageKey(pageIdx) || String(pageIdx + 1);
          const pageLabel = String(t('picker.page')).replace('{key}', pageKey);
          columns.push(h('div', {
            key: `col-${pageIdx}`,
            className: `smk-picker-col${isActivePage ? ' is-active' : ''}`,
            'data-page': String(pageIdx),
            'data-page-key': pageKey,
            'data-active-page': isActivePage ? 'true' : 'false',
          }, [
            h('button', {
              key: 'col-head',
              type: 'button',
              className: 'smk-picker-col-head',
              'data-page-header': String(pageIdx),
              'aria-pressed': isActivePage ? 'true' : 'false',
              onPointerDown: (event) => {
                if (event && typeof event.preventDefault === 'function') event.preventDefault();
              },
              onClick: () => selectPage(pageIdx),
            }, h('span', { className: 'smk-picker-col-title' }, pageLabel)),
            h(
              'div',
              {
                key: 'col-list',
                className: 'smk-picker-col-list',
                onMouseLeave: () => setPreviewSessionId(null),
              },
              pageItems.map((entry, offset) => renderRow(entry, start + offset, offset, isActivePage)),
            ),
          ]));
        }
        list = h('div', {
          key: 'columns',
          className: 'smk-picker-columns',
          role: 'listbox',
          'data-columns': String(visibleCols),
          'data-pages': String(totalPages),
          onMouseLeave: () => setPreviewSessionId(null),
        }, columns);
      }

      const baseHint = panelItems.length === 0
        ? t('picker.emptyHint')
        : totalPages > 1
          ? String(t('picker.hintPaged')).replace('{pages}', pickerPageKeyRange(totalPages))
          : panelItems.length >= SM_PAGE_SIZE
            ? t('picker.hintTen')
            : t('picker.hint');
      const hintText = filterHovered
        ? formatText(t, 'filter.soloFooter', { key: modifierKey })
        : locateHovered
          ? t('filter.sidebarLocateFooter')
          : filterFocused
            ? formatText(t, 'filter.soloKeyFooter', { key: modifierKey })
            : locateFocused
              ? t('filter.sidebarLocateKeyFooter')
              : baseHint;

      const hasVisibleChips = counts.marked > 0 || counts.pending > 0 || counts.completed > 0 || counts.running > 0;
      const summary = hasVisibleChips
        ? String(t('attn.summary'))
          .replace('{marked}', String(counts.marked))
          .replace('{pending}', String(counts.pending))
          .replace('{completed}', String(counts.completed))
          .replace('{running}', String(counts.running))
        : String(t('attn.summaryHidden')).replace('{hidden}', String(hiddenCount));

      const chip = (key, kind, count, label) => (count > 0 ? h('span', {
        key,
        className: `smk-attn-stat smk-attn-stat-${kind}`,
        'data-kind': kind,
        title: label,
      }, [
        kind === 'running'
          ? runningSpinner('icon', 10)
          : kind === 'pending'
            ? warningDot('icon', 10)
            : kind === 'completed'
              ? completedDot('icon', 10)
              : h('span', { key: 'glyph', 'aria-hidden': 'true' }, '⚑'),
        h('span', { key: 'count', className: 'smk-attn-stat-count' }, String(count)),
      ]) : null);

      const head = h('div', { key: 'head', className: 'smk-picker-head' }, [
        h('span', { key: 'title', className: 'smk-picker-title' }, t('picker.title')),
        filterRow,
        locatePill,
        // Placed after the pills so a pager appearing or leaving never shifts
        // them; it takes the remaining header width.
        pagerInline ? pager : null,
      ]);
      const hint = h('div', {
        key: 'hint',
        ref: hintRef,
        id: hintId,
        className: 'smk-picker-hint',
        style: hintMinHeight > 0 ? { minHeight: `${hintMinHeight}px` } : undefined,
      }, hintText);
      // A bottom-left dock pins the panel's bottom edge and lets it grow upward,
      // so the title/filter row belongs on that fixed edge: moving it to the top
      // would drag the pills away from the pointer whenever the list resizes.
      // The dock at the top-left grows downward, where the header already stands
      // still, so that layout keeps the reading order (header, list, hint).
      const pagerRow = pagerInline ? null : pager;
      const panelChildren = (anchor === 'bottom'
        ? [hint, list, pagerRow, head]
        : [head, pagerRow, list, hint]).filter(Boolean);

      return h('div', {
        ref: rootRef,
        className: 'smk-attn',
        style: anchor === 'bottom' ? { left: `${left}px`, bottom: `${bottom}px` } : { left: `${left}px` },
        'data-anchor': anchor,
        'data-open': open ? 'true' : 'false',
        'data-dsh-nav-history': 'attention-hud',
      }, [
        open ? null : h('button', {
          key: 'toggle',
          ref: toggleRef,
          type: 'button',
          className: `smk-attn-toggle${hasVisibleChips ? '' : ' smk-attn-toggle-muted'}`,
          'data-muted': hasVisibleChips ? 'false' : 'true',
          title: summary,
          'aria-label': summary,
          onClick: () => controller.openMarkPicker(),
        }, hasVisibleChips ? [
          chip('marked', 'marked', counts.marked, t('filter.marked')),
          chip('completed', 'completed', counts.completed, t('picker.completed')),
          chip('pending', 'pending', counts.pending, t('picker.pending')),
          chip('running', 'running', counts.running, t('picker.running')),
        ] : [
          mutedFilterIcon('muted'),
        ]),
        open ? h('div', {
          key: 'panel',
          ref: panelRef,
          className: `smk-attn-panel${paged ? ' is-paged' : ''}`,
          style: {
            width: `${panelWidth}px`,
            maxHeight: `${availHeight}px`,
          },
          tabIndex: -1,
          role: 'dialog',
          'aria-label': t('picker.title'),
          'aria-describedby': hintId,
          onBlur: (event) => {
            const next = event.relatedTarget;
            if (!next || event.currentTarget.contains(next)) return;
            restoreOnClose.current = false;
            controller.closeMarkPicker();
          },
          'data-shortcut-modal': SM_ATTENTION_ID,
          'data-dsh-nav-history': 'attention-list',
        }, panelChildren) : null,
      ]);
    };
  }

  /**
   * Build the client half of the plugin. React is injected instead of required
   * here so the whole module graph can be imported and tested without a bundler.
   *
   * The bundle ships several capabilities ("tools"). They share one plugin-detail
   * configuration slot — the host keys `plugins.bundle.config` by package name —
   * so the slot renders a toolset card that lists the tools and opens one page per
   * tool instead of stacking every field on the bundle page.
   */
  function createClientModule(React) {
    function apply(ctx) {
      // Hot-reloaded client bundles can leave a previous instance mounted. Tear
      // it down first so shortcut handlers and observers never run twice.
      try {
        if (typeof window !== 'undefined' && typeof window.__dshNavHistoryDispose === 'function') {
          window.__dshNavHistoryDispose();
        }
      } catch (error) {
        // ignore
      }
      const owned = [];
      const keep = (disposer) => {
        if (typeof disposer === 'function') owned.push(disposer);
        return disposer;
      };

      keep(ctx.effect(
        () => ctx.locale.register(NS, { zh: { ...zh, ...toolZh }, en: { ...en, ...toolEn } }),
        'nav-history: dictionaries',
      ));
      keep(ctx.effect(() => ctx.locale.register(MP_NS, { zh: mpZh, en: mpEn }), 'nav-history: model-presets dictionaries'));
      keep(ctx.effect(() => ctx.locale.register(SM_NS, { zh: marksZh, en: marksEn }), 'nav-history: session-marks dictionaries'));
      const fallbackT = (key) => {
        try {
          const t = ctx.locale.bind(NS);
          return t(key);
        } catch (error) {
          return key;
        }
      };
      const presetT = (key) => {
        try {
          const t = ctx.locale.bind(MP_NS);
          return t(key);
        } catch (error) {
          return key;
        }
      };
      const marksT = (key) => {
        try {
          const t = ctx.locale.bind(SM_NS);
          return t(key);
        } catch (error) {
          return key;
        }
      };

      keep(ctx.effect(() => {
        const style = document.createElement('style');
        style.setAttribute('data-dsh-nav-history', '');
        style.textContent = CSS + MP_CSS + SM_CSS + TS_CSS;
        document.head.appendChild(style);
        return () => style.remove();
      }, 'nav-history: styles'));

      const settings = loadSettings();
      const toolStore = createToolStore([TOOL_BASIC, TOOL_NAV, TOOL_PRESETS, TOOL_MARKS]);
      keep(ctx.effect(() => () => toolStore.dispose(), 'nav-history: tool store'));
      const controller = createNavHistory({
        limit: LIMIT,
        maxVisible: settings.maxVisible,
        entryWidth: settings.entryWidth,
        readLocation: () => readLocation(ctx),
        openSession: (sessionId) => {
          if (ctx.uiWorkspace && typeof ctx.uiWorkspace.openSession === 'function') {
            ctx.uiWorkspace.openSession(sessionId);
          }
        },
        selectPanel: (panelId) => {
          if (ctx.layout && typeof ctx.layout.selectPanel === 'function') {
            ctx.layout.selectPanel(panelId);
          }
        },
        panelLabel: (panelId) => resolvePanelLabel(ctx, panelId),
        sessionLabel: (sessionId) => resolveSessionLabel(ctx, sessionId),
        load: loadHistory,
        persist: saveHistory,
        persistSettings: saveSettings,
        onError: (error) => console.warn('[nav-history] restore dropped one entry:', error),
      });

      const composer = createComposerFocus(ctx);
      keep(ctx.effect(() => composer.install(), 'nav-history: composer focus'));
      const presets = createPresetController({
        ctx, composer,
        t: presetT,
        isEnabled: () => toolStore.getEnabled(TOOL_PRESETS),
      });
      const preferences = createShortcutPreferences(ctx.shortcuts);
      keep(ctx.effect(() => () => preferences.dispose(), 'nav-history: shortcut preferences'));
      const marks = createSessionMarks({ ctx, t: marksT });
      keep(ctx.effect(() => () => marks.dispose(), 'nav-history: session marks'));

      /** One gate per tool: every user-facing surface and shortcut checks it. */
      const navGate = {
        enabled: () => toolStore.getEnabled(TOOL_NAV),
        subscribe: (listener) => toolStore.subscribe(listener),
      };
      const presetsGate = {
        enabled: () => toolStore.getEnabled(TOOL_PRESETS),
        subscribe: (listener) => toolStore.subscribe(listener),
      };
      const marksGate = {
        enabled: () => toolStore.getEnabled(TOOL_MARKS),
        subscribe: (listener) => toolStore.subscribe(listener),
      };

      const countPresets = () => {
        try {
          return orderedPresetSlots(presets.getSnapshot()).length;
        } catch (error) {
          return 0;
        }
      };
      const countMarks = () => {
        try {
          return marks.getSnapshot().entries.length;
        } catch (error) {
          return 0;
        }
      };

      /** The preset tool can only act when the client's model directory exists. */
      const modelDirectoryAvailable = () => {
        try {
          return Boolean(ctx.get && ctx.get('modelDirectories'));
        } catch (error) {
          return false;
        }
      };

      const BasicSettings = createBasicSettings(React, fallbackT);
      const NavBar = createNavBar(React, controller, fallbackT, navGate, preferences);
      const NavSettings = createNavHistorySettings(React, controller, fallbackT);
      const PresetSettings = createPresetSettingsBlock(React, presets, presetT);
      const PresetMenuSurface = createPresetMenuSection(React, presets, presetT, ctx.shortcuts);
      const PresetMenu = createToolGate(React, PresetMenuSurface, presetsGate);
      const PresetToastSurface = createPresetToast(React, presets);
      const PresetToast = createToolGate(React, PresetToastSurface, presetsGate);
      const MarkSettings = createSessionMarksSettings(React, marks, marksT);
      const MarkMenuIcon = createSessionMarkMenuIcon(React);
      const MarkRowButton = createToolGate(React, createSessionMarkRowButton(React, marks, marksT), marksGate);
      const MarkIndicator = createToolGate(React, createSessionMarkIndicator(React, marks, marksT), marksGate);
      const MarkToast = createToolGate(React, createSessionMarkToast(React, marks), marksGate);
      const MarkAttentionHud = createToolGate(React, createSessionAttentionHud(React, marks, marksT, preferences, ctx.shortcuts), marksGate);

      const tools = [
        {
          id: TOOL_BASIC,
          order: 0,
          alwaysOn: true,
          Icon: createToolIcon(React, TOOL_BASIC),
          titleKey: 'tool.basic.title',
          descKey: 'tool.basic.desc',
          summaryKey: 'tool.basic.summary',
          status: () => STATUS_RUNNING,
          Settings: BasicSettings,
        },
        {
          id: TOOL_NAV,
          order: 10,
          Icon: createToolIcon(React, TOOL_NAV),
          titleKey: 'tool.nav.title',
          descKey: 'tool.nav.desc',
          summaryKey: 'tool.nav.summary',
          summaryVars: () => ({
            count: controller.getMaxVisible(),
            width: controller.getEntryWidth(),
          }),
          status: () => STATUS_RUNNING,
          subscribe: (listener) => controller.subscribe(listener),
          Settings: NavSettings,
        },
        {
          id: TOOL_PRESETS,
          order: 20,
          Icon: createToolIcon(React, TOOL_PRESETS),
          titleKey: 'tool.presets.title',
          descKey: 'tool.presets.desc',
          summaryKey: () => (countPresets() === 0 ? 'tool.presets.summaryEmpty' : 'tool.presets.summary'),
          summaryVars: () => ({ count: countPresets() }),
          status: () => {
            if (!modelDirectoryAvailable()) return STATUS_UNAVAILABLE;
            return countPresets() === 0 ? STATUS_NEEDS_CONFIG : STATUS_RUNNING;
          },
          subscribe: (listener) => presets.subscribe(listener),
          Settings: PresetSettings,
        },
        {
          id: TOOL_MARKS,
          order: 30,
          Icon: createToolIcon(React, TOOL_MARKS),
          titleKey: 'tool.marks.title',
          descKey: 'tool.marks.desc',
          summaryKey: () => (countMarks() === 0 ? 'tool.marks.summaryEmpty' : 'tool.marks.summary'),
          summaryVars: () => ({ count: countMarks() }),
          // The attention list also works before a session is manually marked.
          status: () => STATUS_RUNNING,
          subscribe: (listener) => marks.subscribe(listener),
          Settings: MarkSettings,
        },
      ];

      const ToolsetCard = createToolsetCard(React, { tools, store: toolStore, t: fallbackT, shortcutPreferences: preferences });

      // Same call the chat's own "load earlier" button makes: session.loadOlder().
      // Preferring the service over a guessed DOM button removes a whole class of
      // failures (button moved into another transcript, hidden, or re-rendered).
      setMessageNavigationHost({
        loadOlder: () => {
          try {
            const location = readLocation(ctx);
            const sessions = ctx.sessions;
            if (!location.sessionId) {
              console.info('[nav-history] loadOlder: no active session');
              return false;
            }
            if (!sessions || typeof sessions.binding !== 'function') {
              console.info('[nav-history] loadOlder: sessions.binding unavailable');
              return false;
            }
            const binding = sessions.binding(location.sessionId);
            const session = binding && binding.session;
            if (!session) {
              console.info('[nav-history] loadOlder: no session binding for', location.sessionId);
              return false;
            }
            if (typeof session.loadOlder !== 'function') {
              console.info('[nav-history] loadOlder: session has no loadOlder()');
              return false;
            }
            const result = session.loadOlder();
            if (result && typeof result.catch === 'function') result.catch(() => {});
            return true;
          } catch (error) {
            return false;
          }
        },
      });

      /** Register into an optional host seat without taking the plugin down if it is taken. */
      const registerIntoSlot = (name, options, component) => {
        try {
          return ctx.slots.register({ name, ...options }, component);
        } catch (error) {
          console.warn(`[nav-history] slot ${name} registration failed:`, error);
          return () => {};
        }
      };

      /**
       * Install a group of listeners/shortcuts atomically: when one installer
       * throws, the ones already installed are rolled back, so a half-applied
       * tool can never leave a live listener without a disposer.
       */
      const installSequence = (installers) => {
        const disposers = [];
        try {
          for (const install of installers) {
            const disposer = install();
            if (typeof disposer === 'function') disposers.push(disposer);
          }
        } catch (error) {
          for (const dispose of disposers.splice(0).reverse()) {
            try {
              dispose();
            } catch (failure) {
              // ignore
            }
          }
          throw error;
        }
        return () => {
          for (const dispose of disposers.splice(0)) {
            try {
              dispose();
            } catch (error) {
              // ignore
            }
          }
        };
      };

      /** Install a capability while its tool is on, dispose it while the tool is off. */
      const installGated = (gate, install) => {
        let dispose = null;
        const sync = () => {
          const wanted = gate.enabled();
          if (wanted && dispose === null) {
            try {
              dispose = install() || (() => {});
            } catch (error) {
              console.warn('[nav-history] tool install failed:', error);
              dispose = () => {};
            }
          } else if (!wanted && dispose !== null) {
            try {
              dispose();
            } catch (error) {
              // ignore
            }
            dispose = null;
          }
        };
        const offGate = gate.subscribe(sync);
        sync();
        return () => {
          try {
            offGate();
          } catch (error) {
            // ignore
          }
          if (dispose !== null) {
            try {
              dispose();
            } catch (error) {
              // ignore
            }
            dispose = null;
          }
        };
      };

      keep(ctx.slots.inject('shell.bottom', () =>
        registerIntoSlot('shell.bottom', { locale: NS, registrant: PKG }, NavBar),
      ));

      keep(ctx.slots.inject('plugins.bundle.config', () =>
        registerIntoSlot('plugins.bundle.config', { key: PKG, order: 10, locale: NS, registrant: PKG }, ToolsetCard),
      ));

      // Model presets live in the composer's model menu and in the frame-wide
      // overlay (its confirmation toast); both are owned by this same bundle.
      keep(ctx.slots.inject('conversation.input.model.options', () =>
        registerIntoSlot(
          'conversation.input.model.options',
          { id: 'nav-history.model-presets', locale: MP_NS },
          PresetMenu,
        ),
      ));
      keep(ctx.slots.inject('shell.overlay', () =>
        registerIntoSlot(
          'shell.overlay',
          { id: 'nav-history.model-presets.toast', locale: MP_NS },
          PresetToast,
        ),
      ));
      keep(ctx.slots.inject('shell.overlay', () =>
        registerIntoSlot(
          'shell.overlay',
          { id: 'nav-history.session-marks.toast', locale: SM_NS },
          MarkToast,
        ),
      ));
      keep(ctx.slots.inject('shell.overlay', () =>
        registerIntoSlot(
          'shell.overlay',
          { id: 'nav-history.session-marks.attention', locale: SM_NS },
          MarkAttentionHud,
        ),
      ));
      keep(ctx.slots.inject('contextMenu.icon', () =>
        registerIntoSlot(
          'contextMenu.icon',
          { name: 'contextMenu.icon', key: 'nav-history.session-mark' },
          MarkMenuIcon,
        ),
      ));
      keep(ctx.slots.inject('sidebar.workspaces.session.row.action', () =>
        registerIntoSlot(
          'sidebar.workspaces.session.row.action',
          { id: 'nav-history.session-mark-toggle', order: 50, locale: SM_NS },
          MarkRowButton,
        ),
      ));
      keep(ctx.slots.inject('sidebar.session.row.trailing', () =>
        registerIntoSlot(
          'sidebar.session.row.trailing',
          { id: 'nav-history.session-mark-indicator', order: 10, locale: SM_NS },
          MarkIndicator,
        ),
      ));

      keep(ctx.effect(() => {
        const disposers = [];
        try {
          if (ctx.layout && ctx.layout.panelInfo && typeof ctx.layout.panelInfo.subscribe === 'function') {
            disposers.push(ctx.layout.panelInfo.subscribe(() => controller.onChange()));
          }
        } catch (error) {
          console.warn('[nav-history] panel tracking unavailable:', error);
        }
        try {
          const selection = ctx.uiWorkspace && ctx.uiWorkspace.selection;
          if (selection && typeof selection.subscribe === 'function') {
            disposers.push(selection.subscribe(() => controller.onChange()));
          }
        } catch (error) {
          console.warn('[nav-history] session tracking unavailable:', error);
        }
        try {
          if (ctx.sessions && ctx.sessions.list && typeof ctx.sessions.list.subscribe === 'function') {
            disposers.push(ctx.sessions.list.subscribe(() => controller.refresh()));
            disposers.push(ctx.sessions.list.subscribe(() => marks.refresh()));
          }
        } catch (error) {
          console.warn('[nav-history] session labels unavailable:', error);
        }
        try {
          const workspaces = ctx.get && ctx.get('workspaces');
          if (workspaces && workspaces.list && typeof workspaces.list.subscribe === 'function') {
            disposers.push(workspaces.list.subscribe(() => marks.refresh()));
          }
        } catch (error) {
          console.warn('[nav-history] workspace tracking unavailable:', error);
        }
        // Basic tools own the always-on commands, including message navigation
        // and its Page-key/repeat layers; the navigation tool only owns the
        // history strip plus back/forward.
        disposers.push(registerBasicShortcuts(ctx, composer, fallbackT, preferences));
        disposers.push(installGated(navGate, () => installSequence([
          () => installMouseButtons(controller),
          () => registerShortcuts(ctx, controller, fallbackT, preferences),
        ])));
        disposers.push(installGated(
          presetsGate,
          () => registerPresetShortcuts(ctx.shortcuts, presets, presetT, preferences),
        ));
        disposers.push(installGated(
          marksGate,
          () => registerSessionMarkShortcuts(ctx.shortcuts, marks, marksT, preferences),
        ));
        /* Native session context-menu row: the shared menu supplies the row
           style, separators and keyboard handling, so the mark action matches
           the built-in entries and sits above Pin. */
        disposers.push(installGated(marksGate, () => {
          if (!ctx.contextMenus || typeof ctx.contextMenus.register !== 'function') return () => {};
          try {
            return ctx.contextMenus.register({
              id: 'nav-history.session-mark',
              target: 'session',
              order: 50,
              resolve: (target) => {
                const marked = marks.isMarked(target.sessionId);
                return [{
                  id: 'toggle',
                  label: marksT(marked ? 'menu.unmark' : 'menu.mark'),
                  commandId: SM_TOGGLE_ID,
                  icon: { key: 'nav-history.session-mark' },
                  run: () => { marks.toggle(target.sessionId); },
                }];
              },
            });
          } catch (error) {
            console.warn('[nav-history] session mark menu registration failed:', error);
            return () => {};
          }
        }));
        return () => {
          for (const dispose of disposers) {
            try {
              dispose();
            } catch (error) {
              // ignore
            }
          }
        };
      }, 'nav-history: tracking'));

      // The model-presets capability needs the active session's model directory;
      // both services belong to the same client root, so inject and follow the
      // workspace selection to rebind on every session switch.
      if (typeof ctx.inject === 'function') {
        keep(ctx.inject(['uiWorkspace', 'modelDirectories'], (scope) => {
          scope.effect(() => {
            presets.setScope(scope);
            let offSelection = null;
            try {
              const selection = scope.uiWorkspace.selection;
              if (selection && typeof selection.subscribe === 'function') {
                offSelection = selection.subscribe(() => presets.bind());
              }
            } catch (error) {
              console.warn('[nav-history] model presets session tracking unavailable:', error);
            }
            presets.bind();
            return () => {
              if (typeof offSelection === 'function') {
                try {
                  offSelection();
                } catch (error) {
                  // ignore
                }
              }
              presets.detach();
            };
          }, 'nav-history: model presets binding');
        }));
      } else {
        presets.setScope(ctx);
        presets.bind();
      }

      controller.start();
      console.info('[nav-history] ready', {
        version: VERSION,
        entries: controller.getSnapshot().length,
        maxVisible: controller.getMaxVisible(),
        entryWidth: controller.getEntryWidth(),
        tools: toolStore.snapshot(),
      });
      if (typeof window !== 'undefined') {
        try {
          // Read-only diagnostics for troubleshooting a reported navigation path.
          window.__dshNavHistory = {
            version: VERSION,
            dump: () => ({
              index: controller.index(),
              maxVisible: controller.getMaxVisible(),
              entryWidth: controller.getEntryWidth(),
              entries: controller.entries(),
            }),
            back: controller.back,
            forward: controller.forward,
            messageNav: (direction) => navigateUserMessage(direction),
            state: () => messageNavState(),
            tools: {
              snapshot: () => toolStore.snapshot(),
              set: (id, value) => toolStore.setEnabled(id, value),
            },
            presets: {
              dump: () => presets.getSnapshot(),
              diag: () => ({
                shortcuts: Boolean(ctx.get && ctx.get('shortcuts')),
                sessions: Boolean(ctx.get && ctx.get('sessions')),
                uiWorkspace: Boolean(ctx.get && ctx.get('uiWorkspace')),
                modelDirectories: Boolean(ctx.get && ctx.get('modelDirectories')),
                sessionId: presets.currentSessionId(),
              }),
              apply: (slot) => presets.applySlot(slot, { fromShortcut: true }),
              effortUp: () => presets.stepEffort(1),
              effortDown: () => presets.stepEffort(-1),
            },
            marks: {
              dump: () => marks.getSnapshot(),
              attentionData: () => marks.attentionSummary(),
              toggle: () => {
                const sessionId = marks.currentSessionId();
                return sessionId === null ? false : marks.toggle(sessionId);
              },
              attention: () => marks.openMarkPicker(),
              picker: () => marks.getMarkPicker(),
              pickerMove: (delta) => marks.moveMarkPicker(delta),
              pickerPage: (delta) => marks.moveMarkPickerPage(delta),
              pickerSelectPage: (page) => marks.selectMarkPickerPage(page),
              pickerPageKey: (key) => marks.selectMarkPickerPageKey(String(key)),
              pickerMark: () => marks.toggleMarkPickerItem(),
              pickerConfirm: (index) => marks.confirmMarkPicker(index),
              pickerNumber: (key) => marks.confirmMarkPickerNumber(String(key)),
              pickerCancel: () => marks.closeMarkPicker(),
              clear: () => marks.clear(),
            },
          };
        } catch (error) {
          // diagnostics are optional
        }
      }
      const cleanup = () => {
        setMessageNavigationHost(null);
        presets.dispose();
        for (const dispose of owned.splice(0)) {
          try {
            dispose();
          } catch (error) {
            // ignore
          }
        }
        try {
          if (typeof window !== 'undefined' && window.__dshNavHistoryDispose === cleanup) {
            delete window.__dshNavHistoryDispose;
          }
        } catch (error) {
          // ignore
        }
      };
      try {
        if (typeof window !== 'undefined') window.__dshNavHistoryDispose = cleanup;
      } catch (error) {
        // ignore
      }
    }

    return {
      name: PKG,
      inject: INJECT,
      apply,
      internals: {
        createNavHistory,
        readLocation,
        resolvePanelLabel,
        resolveSessionLabel,
        entryKey,
        clampVisible,
        clampEntryWidth,
        MIN_VISIBLE,
        MAX_VISIBLE,
        DEFAULT_VISIBLE,
        MIN_ENTRY_WIDTH,
        MAX_ENTRY_WIDTH,
        DEFAULT_ENTRY_WIDTH,
        zh,
        en,
      },
    };
  }
    return createClientModule(React);
  },
});
