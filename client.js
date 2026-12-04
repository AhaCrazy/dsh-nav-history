/* Generated file - do not edit. Edit src/*.js and run `npm run build`. */
window.__ModuleLoader__.load({
  id: 'dsh-nav-history',
  factory(require) {
    const React = require('react');
  const NS = 'nav-history';
  const PKG = 'dsh-nav-history';
  const VERSION = '1.1.0';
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

  /** Client services this plugin reads; kept next to the constants for one place to change. */
  const INJECT = ['slots', 'locale', 'layout', 'uiWorkspace', 'sessions', 'workspaces', 'shortcuts', 'contextMenus', 'uiSession'];

  /**
   * Command ids follow `nav-history.<tool>.<action>`. The settings list sorts by
   * id, so the tool segment keeps every shortcut of one tool adjacent to the
   * others (navigation history first, then model presets).
   */
  const COMMAND_IDS = {
    back: 'nav-history.history.back',
    forward: 'nav-history.history.forward',
    prevMessage: 'nav-history.history.prev-message',
    nextMessage: 'nav-history.history.next-message',
    prevSession: 'nav-history.session.prev',
    nextSession: 'nav-history.session.next',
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

    'config.title': '导航历史',
    'config.groupDisplay': '显示',
    'config.groupShortcuts': '快捷键',
    'config.reset': '恢复默认',
    'config.maxVisible': '最多显示条目数',
    'config.hint': '设为 1 时只显示当前页面；大于 1 时显示当前页面前后的页面，可直接点击跳转。可选范围 1–7。',
    'config.entryWidth': '每个页面的最大宽度',
    'config.widthValue': '{width} px',
    'config.widthHint': '限制每个页面记录在导航条中的最大宽度，超出部分省略。可选范围 64–320 像素。',
    'config.shortcuts': '「后退 / 前进 / 工作区会话切换」快捷键可在 设置 → 通用 → 快捷键 中查看和修改；上一条 / 下一条用户消息默认使用 Ctrl+PgUp / Ctrl+PgDn（桌面插件内置，Web 浏览器可能保留该组合键）。',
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

    'config.title': 'Navigation history',
    'config.groupDisplay': 'Display',
    'config.groupShortcuts': 'Shortcuts',
    'config.reset': 'Restore defaults',
    'config.maxVisible': 'Maximum visible entries',
    'config.hint': 'Set to 1 to show only the current page. Above 1 the strip also shows neighbouring pages you can click. Allowed range: 1–7.',
    'config.entryWidth': 'Maximum width per page',
    'config.widthValue': '{width} px',
    'config.widthHint': 'Caps how wide one page entry may grow in the strip; longer titles are truncated. Allowed range: 64–320 px.',
    'config.shortcuts': 'Back / Forward / workspace session switching can be viewed and rebound in Settings → General → Shortcuts; Previous/Next user message default to Ctrl+PgUp / Ctrl+PgDn (desktop plugin layer; web browsers may reserve that chord).',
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
    .dnh-cfg-choices {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      padding: 2px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 8px;
      background: var(--dsw-alias-bg-base);
    }
    .dnh-choice {
      appearance: none;
      width: 28px;
      height: 26px;
      padding: 0;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--dsw-alias-label-secondary);
      font: inherit;
      font-size: 12px;
      line-height: 1;
      cursor: pointer;
      font-variant-numeric: tabular-nums;
    }
    .dnh-choice:hover {
      background: var(--dsw-alias-bg-layer-2);
      color: var(--dsw-alias-label-primary);
    }
    .dnh-choice-active {
      background: var(--dsw-alias-bg-layer-2);
      color: var(--dsw-alias-label-primary);
      font-weight: 650;
    }
    .dnh-choice:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
    }
    .dnh-cfg-width {
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }
    .dnh-cfg-width input[type='range'] {
      width: 170px;
      accent-color: var(--dsw-alias-brand-primary);
      cursor: pointer;
    }
    .dnh-cfg-value {
      min-width: 54px;
      text-align: right;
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
    'tools.desc': '本插件的每项能力都可以单独开关与配置',
    'tools.count': '{count} 个工具 · {enabled} 个运行中',
    'tools.back': '工具集',
    'tools.open': '打开配置',
    'tools.switchNamed': '启用「{name}」',

    'tools.status.running': '运行中',
    'tools.status.disabled': '已停用',
    'tools.status.needsConfig': '待配置',
    'tools.status.unavailable': '不可用',

    'tool.nav.title': '导航历史',
    'tool.nav.desc': '底栏前进/后退与页面历史，Alt+↑/↓ 在用户消息之间定位',
    'tool.nav.summary': '显示 {count} 条 · 宽 {width} px',

    'tool.presets.title': '常用模型配置',
    'tool.presets.desc': '把「模型 + 思考档位」存成槽位，Alt+Shift+1…9 一键切换',
    'tool.presets.summary': '已存 {count} 个',
    'tool.presets.summaryEmpty': '尚未配置 · 在模型菜单里保存',

    'tool.marks.title': '会话标记',
    'tool.marks.desc': '给侧栏会话打标记，并在未读完成 / 标记会话之间用 Alt+~ 跳转',
    'tool.marks.summary': '已标记 {count} 个会话',
    'tool.marks.summaryEmpty': '尚未标记 · 从会话行菜单或悬停旗帜开始',
  };

  const toolEn = {
    'tools.title': 'Tools',
    'tools.desc': 'Every capability in this plugin can be configured and switched separately',
    'tools.count': '{count} tools · {enabled} running',
    'tools.back': 'Tools',
    'tools.open': 'Open settings',
    'tools.switchNamed': 'Enable “{name}”',

    'tools.status.running': 'Running',
    'tools.status.disabled': 'Off',
    'tools.status.needsConfig': 'Needs setup',
    'tools.status.unavailable': 'Unavailable',

    'tool.nav.title': 'Navigation history',
    'tool.nav.desc': 'Back/forward and page history in the bottom bar; Alt+↑/↓ jumps between user messages',
    'tool.nav.summary': 'Showing {count} · {width} px wide',

    'tool.presets.title': 'Model presets',
    'tool.presets.desc': 'Save model + thinking-effort pairs as slots and switch with Alt+Shift+1…9',
    'tool.presets.summary': '{count} saved',
    'tool.presets.summaryEmpty': 'Nothing saved — add one from the model menu',

    'tool.marks.title': 'Session marks',
    'tool.marks.desc': 'Mark sidebar sessions and jump between unread completions and marks with Alt+~',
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
        next[id] = stored === false || stored === 'false' ? false : true;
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
      if (!has(id)) return;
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

  /**
   * Toolset card styles. Everything inherits the host theme through the
   * `--dsw-alias-*` tokens; only layout lives here.
   */
  const TS_CSS = `
    .dnt-card {
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 14px 16px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 10px;
      background: var(--dsw-alias-bg-layer-1);
    }
    .dnt-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .dnt-title {
      margin: 0;
      font-size: 14px;
      line-height: 1.3;
      font-weight: 600;
      color: var(--dsw-alias-label-primary);
    }
    .dnt-count {
      font-size: 12px;
      font-variant-numeric: tabular-nums;
      color: var(--dsw-alias-label-tertiary);
    }
    .dnt-desc {
      margin: 0;
      font-size: 12px;
      line-height: 1.6;
      color: var(--dsw-alias-label-secondary);
    }
    .dnt-list {
      display: flex;
      flex-direction: column;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .dnt-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 2px;
      border-top: 1px solid var(--dsw-alias-border-l1);
      border-radius: 8px;
      cursor: pointer;
    }
    .dnt-row:first-child {
      border-top: 0;
    }
    .dnt-row:hover {
      background: var(--dsw-alias-interactive-bg-hover);
    }
    .dnt-row-main {
      appearance: none;
      display: flex;
      align-items: center;
      gap: 12px;
      flex: 1 1 auto;
      min-width: 0;
      padding: 2px 4px;
      margin: 0 -4px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      text-align: left;
      font: inherit;
      color: inherit;
      cursor: pointer;
    }
    .dnt-row-main:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
    }
    .dnt-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
      width: 28px;
      height: 28px;
      border-radius: 8px;
      border: 1px solid var(--dsw-alias-border-l1);
      background: var(--dsw-alias-bg-base);
      color: var(--dsw-alias-label-secondary);
    }
    .dnt-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .dnt-name {
      font-size: 13.5px;
      line-height: 1.35;
      font-weight: 550;
      color: var(--dsw-alias-label-primary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .dnt-summary {
      font-size: 12px;
      line-height: 1.4;
      color: var(--dsw-alias-label-secondary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .dnt-aside {
      display: flex;
      align-items: center;
      gap: 10px;
      flex: none;
    }
    .dnt-status {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 12px;
      line-height: 1;
      color: var(--dsw-alias-label-tertiary);
      white-space: nowrap;
    }
    .dnt-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--dsw-alias-label-tertiary);
    }
    .dnt-status-running .dnt-dot {
      background: var(--dsw-alias-brand-primary);
    }
    .dnt-status-needs-config .dnt-dot {
      background: var(--dsw-alias-label-secondary);
    }
    .dnt-status-unavailable .dnt-dot {
      background: var(--dsw-alias-label-tertiary);
    }
    .dnt-status-unavailable .dnt-status-text {
      opacity: 0.7;
    }
    .dnt-status-disabled {
      opacity: 0.7;
    }
    .dnt-chev {
      width: 12px;
      font-size: 14px;
      line-height: 1;
      color: var(--dsw-alias-label-tertiary);
      opacity: 0.8;
    }
    .dnt-switch {
      appearance: none;
      position: relative;
      flex: none;
      width: 28px;
      height: 16px;
      padding: 0;
      border: 0;
      border-radius: 999px;
      background: var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
      cursor: pointer;
      transition: background 150ms ease;
    }
    .dnt-switch:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 2px;
    }
    /* The switch sits next to a clickable row: widen its hit area so a slightly
       off-centre tap still toggles instead of opening the tool page. */
    .dnt-switch::before {
      content: '';
      position: absolute;
      inset: -7px;
      border-radius: 999px;
    }
    .dnt-switch-on {
      background: var(--dsw-alias-brand-primary);
    }
    .dnt-knob {
      position: absolute;
      top: 2px;
      left: 2px;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: var(--dsw-alias-switch-thumb, var(--dsw-alias-bg-base));
      transition: transform 150ms ease;
    }
    .dnt-switch-on .dnt-knob {
      transform: translateX(12px);
      background: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-base));
    }
    .dnt-body {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .dnt-crumb {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .dnt-back {
      appearance: none;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 6px;
      margin-left: -6px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--dsw-alias-label-secondary);
      font: inherit;
      font-size: 12px;
      line-height: 1.4;
      cursor: pointer;
    }
    .dnt-back:hover {
      background: var(--dsw-alias-interactive-bg-hover);
      color: var(--dsw-alias-label-primary);
    }
    .dnt-back:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
    }
    .dnt-tool-head {
      display: flex;
      align-items: flex-start;
      gap: 12px;
    }
    .dnt-tool-text {
      display: flex;
      flex-direction: column;
      gap: 3px;
      flex: 1 1 auto;
      min-width: 0;
    }
    .dnt-tool-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex: none;
    }
    .dnt-settings {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .dnt-group {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-top: 12px;
      border-top: 1px solid var(--dsw-alias-border-l1);
    }
    .dnt-group:first-child {
      padding-top: 0;
      border-top: 0;
    }
    .dnt-group-title {
      margin: 0;
      font-size: 12px;
      line-height: 1.4;
      font-weight: 600;
      letter-spacing: 0.02em;
      color: var(--dsw-alias-label-tertiary);
    }
    .dnt-row-inline {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .dnt-label {
      font-size: 12.5px;
      color: var(--dsw-alias-label-primary);
    }
    .dnt-hint {
      margin: 0;
      font-size: 12px;
      line-height: 1.6;
      color: var(--dsw-alias-label-secondary);
      opacity: 0.85;
    }
    .dnt-footer {
      display: flex;
      justify-content: flex-start;
    }
    .dnt-link {
      appearance: none;
      padding: 2px 0;
      border: 0;
      background: transparent;
      color: var(--dsw-alias-label-secondary);
      font: inherit;
      font-size: 12px;
      line-height: 1.5;
      cursor: pointer;
      text-decoration: underline;
      text-underline-offset: 2px;
    }
    .dnt-link:hover {
      color: var(--dsw-alias-label-primary);
    }
    .dnt-link:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
    }
    @media (max-width: 520px) {
      .dnt-aside .dnt-status-text,
      .dnt-tool-actions .dnt-status-text {
        display: none;
      }
      .dnt-chev {
        display: none;
      }
    }
  `;

  /**
   * Toolset card: the single configuration slot a bundle gets, rendered as a list
   * of tools plus one page per tool.
   *
   * The host keys `plugins.bundle.config` by package name, so a bundle cannot
   * register one card per capability. This card owns the extra level instead:
   * list ⇄ tool page, with every tool described by a definition object
   * (`{ id, titleKey, descKey, summaryKey, summaryVars, status, subscribe, Settings }`).
   */

  /** Accessible switch built from a button, matching the model-presets switch. */
  function createToolSwitch(React) {
    const h = React.createElement;
    return function ToolSwitch(props) {
      const checked = Boolean(props && props.checked);
      const label = props && props.label ? props.label : undefined;
      return h(
        'button',
        {
          type: 'button',
          role: 'switch',
          'aria-checked': checked,
          'aria-label': label,
          className: `dnt-switch${checked ? ' dnt-switch-on' : ''}`,
          disabled: Boolean(props && props.disabled),
          onClick: (event) => {
            // The switch sits inside a clickable row: toggling must not navigate.
            if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
            if (props && typeof props.onChange === 'function') props.onChange(!checked);
          },
        },
        h('span', { className: 'dnt-knob', 'aria-hidden': 'true' }),
      );
    };
  }

  const ICON_PATHS = {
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

  const TOOLSET_SELECTOR = '[data-dsh-nav-history="toolset"]';

  function createToolsetCard(React, options) {
    const h = React.createElement;
    const opts = options || {};
    const tools = sortTools(opts.tools);
    const store = opts.store || null;
    const fallbackT = typeof opts.t === 'function' ? opts.t : (key) => key;
    const ToolSwitch = createToolSwitch(React);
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

      // Esc returns to the list from a real tool page only, while focus is inside
      // the card; composing text (IME) and editable fields keep their Esc.
      React.useEffect(() => {
        if (activeTool === null) return undefined;
        if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
          return undefined;
        }
        const onKeyDown = (event) => {
          if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
          if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
          const target = event.target;
          if (!target || typeof target.closest !== 'function') return;
          if (target.closest(TOOLSET_SELECTOR) === null) return;
          const editable = typeof target.closest === 'function'
            ? target.closest('input, textarea, [contenteditable="true"]')
            : null;
          /* Blur first: the model-preset name field commits on blur, and removing
           * the node would skip that event and drop the edit. */
          if (editable && typeof target.blur === 'function') target.blur();
          event.preventDefault();
          event.stopPropagation();
          setView(LIST_VIEW);
        };
        document.addEventListener('keydown', onKeyDown, true);
        return () => {
          try {
            document.removeEventListener('keydown', onKeyDown, true);
          } catch (error) {
            // ignore
          }
        };
      }, [activeTool]);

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
        label: formatText(t, 'tools.switchNamed', { name: formatText(t, tool.titleKey) }),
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
            'aria-label': formatText(t, 'tools.title'),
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
              `‹ ${formatText(t, 'tools.back')}`,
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
              h(Settings, { store, toolId: activeTool.id }),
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
          'div',
          { className: 'dnt-head' },
          h('h3', { className: 'dnt-title' }, formatText(t, 'tools.title')),
          h(
            'span',
            { className: 'dnt-count' },
            formatText(t, 'tools.count', { count, enabled: runningCount }),
          ),
        ),
        h('p', { className: 'dnt-desc' }, formatText(t, 'tools.desc')),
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
                h('span', { className: 'dnt-chev', 'aria-hidden': 'true' }, '›'),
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

  /** Align one turn row below the scrollport's top edge. */
  function scrollToTurnRow(surface, target) {
    if (surface === null || surface === undefined || target === null || target === undefined) return false;
    const port = surface.scrollport;
    const portRect = rectOf(port);
    const rowRect = rectOf(target.row);
    if (portRect === null || rowRect === null) return false;
    const top = Math.max(0, port.scrollTop + rowRect.top - portRect.top - ALIGN_OFFSET);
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
   * Shortcut action: move to the previous/next user message. Prefers the native
   * turn-navigator path; falls back to transcript scrolling when the rail is
   * hidden by a narrow layout (for example with a sidebar open).
   */
  function navigateUserMessage(direction, doc) {
    const step = direction === 'up' ? 'up' : 'down';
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

  function registerShortcuts(ctx, controller, t) {  const shortcuts = ctx.shortcuts;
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
      {
        id: COMMAND_IDS.prevMessage,
        labelKey: 'prevMessage',
        aliases: ['previous message', 'prev message', '上一条用户消息', '上一条消息', 'nav history previous message'],
        defaults: {},
        run: () => navigateUserMessage('up'),
      },
      {
        id: COMMAND_IDS.nextMessage,
        labelKey: 'nextMessage',
        aliases: ['next message', '下一条用户消息', '下一条消息', 'nav history next message'],
        defaults: {},
        run: () => navigateUserMessage('down'),
      },
      {
        id: COMMAND_IDS.prevSession,
        labelKey: 'prevSession',
        aliases: ['previous session', 'prev session', '上一条会话', '上一个会话', '工作区上一个会话'],
        win: { code: 'ArrowUp', modifiers: ['alt'] },
        mac: { code: 'ArrowUp', modifiers: ['alt'] },
        run: () => navigateWorkspaceSession(ctx, -1),
      },
      {
        id: COMMAND_IDS.nextSession,
        labelKey: 'nextSession',
        aliases: ['next session', '下一条会话', '下一个会话', '工作区下一个会话'],
        win: { code: 'ArrowDown', modifiers: ['alt'] },
        mac: { code: 'ArrowDown', modifiers: ['alt'] },
        run: () => navigateWorkspaceSession(ctx, 1),
      },
    ];
    for (const binding of bindings) {
      const defaults = binding.defaults || {
        'desktop:windows': binding.win,
        'desktop:macos': binding.mac,
      };
      try {
        disposers.push(
          shortcuts.register({
            id: binding.id,
            label: () => `${LABEL_PREFIX}${t(binding.labelKey)}`,
            aliases: binding.aliases,
            defaults,
            regions: ['page', 'editable'],
            modals: [],
            resolve: (context) => {
              if (binding.id === COMMAND_IDS.prevMessage || binding.id === COMMAND_IDS.nextMessage) {
                try {
                  console.info('[nav-history] shortcut dispatched', binding.id, context && context.region);
                } catch (error) {
                  // diagnostics are optional
                }
              }
              return { status: 'handled', run: binding.run };
            },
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
      [LEGACY_COMMAND_IDS.prevMessage, COMMAND_IDS.prevMessage],
      [LEGACY_COMMAND_IDS.nextMessage, COMMAND_IDS.nextMessage],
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

  function bindingMatchesInput(binding, input) {
    if (!binding || binding.code !== input.code || binding.secondCode !== undefined) return false;
    const modifiers = ['control', 'alt', 'shift', 'meta'].filter((name) => input[name]);
    const expected = binding.modifiers || [];
    return modifiers.length === expected.length && modifiers.every((name) => expected.includes(name));
  }

  /** Direction for one native key-repeat input, or null when it is not ours. */
  function repeatDirection(rows, input) {
    if (!input || input.repeat !== true || input.kind !== 'keyboard') return null;
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!row || !row.binding) continue;
      if (!bindingMatchesInput(row.binding, input)) continue;
      if (row.id === COMMAND_IDS.prevMessage) return 'up';
      if (row.id === COMMAND_IDS.nextMessage) return 'down';
    }
    return null;
  }

  /**
   * The shortcut registry suppresses `run` for key repeats, so holding the key
   * would step exactly once. The native keyboard bridge still delivers those
   * repeats; subscribe to it and step again, throttled so a held key walks the
   * transcript instead of racing through it.
   */
  function installRepeatNavigation(ctx) {
    if (typeof window === 'undefined') return () => {};
    const keyboard = window.dshDesktop && window.dshDesktop.keyboard;
    if (!keyboard || typeof keyboard.subscribe !== 'function') return () => {};
    const catalog = ctx && ctx.shortcuts && ctx.shortcuts.catalog;
    if (!catalog || typeof catalog.getSnapshot !== 'function') return () => {};
    let rows = catalog.getSnapshot() || [];
    const offCatalog = typeof catalog.subscribe === 'function'
      ? catalog.subscribe(() => {
          rows = catalog.getSnapshot() || [];
        })
      : null;
    let lastAt = 0;
    const unsubscribe = keyboard.subscribe((input) => {
      const direction = repeatDirection(rows, input);
      if (direction === null) return;
      const now = Date.now();
      if (now - lastAt < REPEAT_INTERVAL_MS) return;
      lastAt = now;
      navigateUserMessage(direction);
    });
    return () => {
      if (typeof offCatalog === 'function') {
        try {
          offCatalog();
        } catch (error) {
          // ignore
        }
      }
      if (typeof unsubscribe === 'function') {
        try {
          unsubscribe();
        } catch (error) {
          // ignore
        }
      }
    };
  }

  /** Direction for Ctrl+PageUp/PageDown message navigation, or null. */
  function messagePageDirection(event) {
    if (!event || event.defaultPrevented || event.isComposing) return null;
    if (!event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return null;
    if (event.code === 'PageUp') return 'up';
    if (event.code === 'PageDown') return 'down';
    return null;
  }

  /**
   * DSH's shortcut registry does not accept PageUp/PageDown physical codes, so
   * the message-navigation defaults are handled by this local layer instead.
   * It intentionally runs in capture so a local editor cannot consume the chord.
   */
  function installPageMessageNavigation() {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {};
    const onKeyDown = (event) => {
      const direction = messagePageDirection(event);
      if (direction === null) return;
      const target = event.target;
      if (target && typeof target.closest === 'function' && target.closest('.xterm')) return;
      try {
        if (document && typeof document.querySelector === 'function'
          && document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      } catch (error) {
        // a missing document is only possible outside the browser harness
      }
      event.preventDefault();
      event.stopPropagation();
      navigateUserMessage(direction);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      try {
        window.removeEventListener('keydown', onKeyDown, true);
      } catch (error) {
        // ignore
      }
    };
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

      const choices = [];
      for (let value = MIN_VISIBLE; value <= MAX_VISIBLE; value += 1) choices.push(value);

      return h(
        'div',
        {
          className: 'dnt-settings',
          'data-dsh-nav-history-config': '',
          'aria-label': t('config.title'),
        },
        h(
          'div',
          { className: 'dnt-group' },
          h('h4', { className: 'dnt-group-title' }, t('config.groupDisplay')),
          h(
            'div',
            { className: 'dnt-row-inline' },
            h('span', { className: 'dnt-label' }, t('config.maxVisible')),
            h(
              'div',
              { className: 'dnh-cfg-choices', role: 'radiogroup', 'aria-label': t('config.maxVisible') },
              ...choices.map((value) =>
                h(
                  'button',
                  {
                    key: String(value),
                    type: 'button',
                    role: 'radio',
                    'aria-checked': value === maxVisible,
                    className: `dnh-choice${value === maxVisible ? ' dnh-choice-active' : ''}`,
                    onClick: () => controller.setMaxVisible(value),
                  },
                  String(value),
                ),
              ),
            ),
          ),
          h('p', { className: 'dnt-hint' }, t('config.hint')),
          h(
            'div',
            { className: 'dnt-row-inline' },
            h('span', { className: 'dnt-label' }, t('config.entryWidth')),
            h(
              'div',
              { className: 'dnh-cfg-width' },
              h('input', {
                type: 'range',
                min: MIN_ENTRY_WIDTH,
                max: MAX_ENTRY_WIDTH,
                step: WIDTH_STEP,
                value: entryWidth,
                'aria-label': t('config.entryWidth'),
                onChange: (event) => controller.setEntryWidth(Number(event.target.value)),
              }),
              h('span', { className: 'dnh-cfg-value' }, t('config.widthValue').replace('{width}', String(entryWidth))),
            ),
          ),
          h('p', { className: 'dnt-hint' }, t('config.widthHint')),
        ),
        h(
          'div',
          { className: 'dnt-group' },
          h('h4', { className: 'dnt-group-title' }, t('config.groupShortcuts')),
          h('p', { className: 'dnt-hint' }, t('config.shortcuts')),
        ),
        h(
          'div',
          { className: 'dnt-footer' },
          h(
            'button',
            {
              type: 'button',
              className: 'dnt-link',
              onClick: () => {
                controller.setMaxVisible(DEFAULT_VISIBLE);
                controller.setEntryWidth(DEFAULT_ENTRY_WIDTH);
              },
            },
            t('config.reset'),
          ),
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
  function createNavBar(React, controller, fallbackT, gate) {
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
      React.useEffect(() => {
        let alive = true;
        const refresh = () => {
          if (alive) setSnapshot(controller.getSnapshot());
        };
        const off = controller.subscribe(refresh);
        const offGate = gate ? gate.subscribe(() => setEnabled(gate.enabled())) : null;
        refresh();
        return () => {
          alive = false;
          off();
          if (typeof offGate === 'function') offGate();
        };
      }, []);

      if (!enabled) return null;

      const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || '');
      const backKey = mac ? '⌘[' : 'Alt+←';
      const forwardKey = mac ? '⌘]' : 'Alt+→';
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
            title: `${t('back')} (${backKey})`,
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
            title: `${t('forward')} (${forwardKey})`,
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

  /**
   * Composer caret memory for menu interactions.
   *
   * Opening the model menu blurs the draft editor. Lexical restores its stored
   * selection when the editor is focused again, but the stored selection can be
   * stale or absent depending on when the editor last had focus. Track the native
   * selection while it sits in a composer and re-apply that exact range after the
   * keyboard is returned, so a menu pick resumes where the caret was left.
   */
  const COMPOSER_CARD = '[data-composer-card]';
  const EDITOR = '[contenteditable="true"]';

  let saved = null;
  let target = null;
  let installed = false;

  function documentOf() {
    return typeof document === 'undefined' ? null : document;
  }

  function windowOf() {
    return typeof window === 'undefined' ? null : window;
  }

  /** The composer editor element a node belongs to, or null outside composers. */
  function editorOf(node) {
    if (node === null || node === undefined) return null;
    const element = node.nodeType === 1 ? node : node.parentElement;
    if (!element || typeof element.closest !== 'function') return null;
    let editor = null;
    try {
      editor = element.closest(EDITOR);
    } catch (error) {
      return null;
    }
    if (!editor || typeof editor.closest !== 'function') return null;
    try {
      return editor.closest(COMPOSER_CARD) === null ? null : editor;
    } catch (error) {
      return null;
    }
  }

  function currentSelection() {
    const view = windowOf();
    if (!view || typeof view.getSelection !== 'function') return null;
    let selection = null;
    try {
      selection = view.getSelection();
    } catch (error) {
      return null;
    }
    return selection && selection.rangeCount > 0 ? selection : null;
  }

  function onSelectionChange() {
    const selection = currentSelection();
    if (selection === null) return;
    let range = null;
    try {
      range = selection.getRangeAt(0);
    } catch (error) {
      return;
    }
    const editor = editorOf(range.startContainer);
    if (editor === null || editor !== editorOf(range.endContainer)) return;
    try {
      saved = { editor, range: range.cloneRange() };
    } catch (error) {
      /* a detached range is simply not remembered */
    }
  }

  /** Remember the composer caret while a selection moves through it. */
  function installCaretTracking() {
    if (installed) return () => {};
    const document = documentOf();
    if (document === null || typeof document.addEventListener !== 'function') return () => {};
    installed = true;
    document.addEventListener('selectionchange', onSelectionChange);
    return () => {
      installed = false;
      saved = null;
      target = null;
      if (typeof document.removeEventListener !== 'function') return;
      try {
        document.removeEventListener('selectionchange', onSelectionChange);
      } catch (error) {
        /* ignore */
      }
    };
  }

  /** Freeze the last remembered caret so focus changes cannot overwrite it. */
  function freezeCaret() {
    target = saved;
  }

  /** Re-apply the remembered caret when the saved editor currently holds focus. */
  function restoreCaret() {
    const frozen = target !== null ? target : saved;
    if (frozen === null) return false;
    const document = documentOf();
    const view = windowOf();
    if (document === null || view === null) return false;
    const { editor, range } = frozen;
    if (!editor || editor.isConnected === false) return false;
    const active = document.activeElement;
    const focused = active === editor
      || (active !== null && active !== undefined
        && typeof editor.contains === 'function' && editor.contains(active));
    if (!focused) return false;
    const selection = currentSelection();
    if (selection === null) return false;
    try {
      selection.removeAllRanges();
      selection.addRange(range);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Focus the session composer and re-apply its remembered caret. Lexical may
   * settle its own selection asynchronously after focus, so retry once on the
   * next tick; the retry is harmless when the caret already matches.
   * @returns whether the composer was focused.
   */
  function returnToComposer(controller) {
    if (!controller || typeof controller.focusComposer !== 'function') return false;
    freezeCaret();
    let focused = false;
    try {
      focused = controller.focusComposer() === true;
    } catch (error) {
      focused = false;
    }
    if (!focused) return false;
    restoreCaret();
    if (typeof setTimeout === 'function') {
      setTimeout(() => { restoreCaret(); }, 0);
    }
    return true;
  }

  /**
   * Bilingual copy. Keys are read through `ctx.locale.bind('model-presets')`;
   * `{slot}`, `{label}`, `{effort}` and `{message}` are replaced by the caller so
   * the dictionary never depends on the locale service's interpolation rules.
   */
  const mpZh = {
    'presets.title': '常用模型配置',
    'presets.empty': '还没有常用模型配置',
    'presets.save': '保存当前设置为常用模型配置',
    'presets.savedAs': '已保存为 {slot}',
    'presets.defaultEffort': '默认',
    'presets.remember': '切换模型时恢复各自档位',

    'config.title': '常用模型配置',
    'config.groupSlots': '槽位',
    'config.groupBehavior': '行为',
    'config.none': '暂无配置。先选好模型和档位，再在输入框的模型菜单里点「保存当前设置为常用配置」。',
    'config.clear': '清空全部配置',
    'config.clearConfirm': '再点一次确认清空',
    'config.delete': '删除',
    'config.remember': '切换模型时恢复该模型上次的档位',
    'config.rememberHint': '开启后，从一个模型切回来会恢复你上次为该模型显式选择的档位；关闭则一律使用模型的默认档位（DSH 原生行为）。',
    'config.toast': '快捷键切换后显示提示',
    'config.shortcutsHint': '每行可以单独录制快捷键（默认未绑定，可不配；菜单里可用 Alt+M + 数字选择），✕ 清除、↺ 跟随槽位（使用该槽位号的组合键）；拖动排序时自定义绑定随槽位移动，跟随槽位的绑定改为新槽位号；也能在「设置 → 通用 → 快捷键」里搜索 Nav History 统一修改。',
    'config.dragHint': '拖动排序',
    'config.shortcutRecord': '点击修改快捷键',
    'config.recording': '按下快捷键…',
    'config.recordingHint': '按 Esc 取消',
    'config.unbound': '未绑定',
    'config.clearShortcut': '清除快捷键',
    'config.followSlot': '跟随槽位（使用该槽位号的组合键）',
    'config.needModifier': '需要至少一个修饰键（Ctrl / Alt / Shift）',
    'config.shortcutUnavailable': '这个组合不可用',
    'config.shortcutConflict': '与 {names} 冲突',
    'config.shortcutFailed': '快捷键保存失败，请重试',
    'config.issue.reserved': '这个组合被系统保留',
    'config.issue.unsupported-browser': '浏览器不支持这个组合',
    'config.issue.modifier-required': '需要至少一个修饰键',
    'config.issue.unsupported-key': '这个键不支持组合',
    'config.addSlot': '添加槽位',
    'config.addFull': '槽位已满（最多 9 个）',
    'config.addHint': '从模型目录里选一个模型和思考档位',
    'config.addModel': '模型',
    'config.addEffort': '思考档位',
    'config.addConfirm': '添加',
    'config.addCancel': '取消',
    'config.addNoSession': '读不到模型目录：先打开一个会话，或直接用当前模型添加',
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
    'presets.empty': 'No model presets yet',
    'presets.save': 'Save current settings as a model preset',
    'presets.savedAs': 'Saved as {slot}',
    'presets.defaultEffort': 'Default',
    'presets.remember': 'Restore each model\'s effort',

    'config.title': 'Model presets',
    'config.groupSlots': 'Slots',
    'config.groupBehavior': 'Behaviour',
    'config.none': 'No presets yet. Pick a model and effort, then choose "Save current settings as a preset" in the composer model menu.',
    'config.clear': 'Clear all presets',
    'config.clearConfirm': 'Click again to clear',
    'config.delete': 'Delete',
    'config.remember': 'Restore the last effort of each model when switching',
    'config.rememberHint': 'When on, switching back to a model restores the effort you explicitly chose for it last time. When off, every switch uses the model default (native DSH behaviour).',
    'config.toast': 'Show a toast after a shortcut switch',
    'config.shortcutsHint': 'Record per-slot shortcuts right here (unbound by default; Alt+M plus a digit picks them from the menu); ✕ clears one, ↺ follows the slot number. Reordering carries custom bindings with the slot and re-resolves follow bindings to the new number. Search "Nav History" in Settings → General → Shortcuts to edit them all in one place.',
    'config.dragHint': 'Drag to reorder',
    'config.shortcutRecord': 'Change shortcut',
    'config.recording': 'Press a shortcut…',
    'config.recordingHint': 'Press Esc to cancel',
    'config.unbound': 'Unbound',
    'config.clearShortcut': 'Clear shortcut',
    'config.followSlot': 'Follow the slot number',
    'config.needModifier': 'Hold at least one modifier (Ctrl / Alt / Shift)',
    'config.shortcutUnavailable': 'That combination is not available',
    'config.shortcutConflict': 'Conflicts with {names}',
    'config.shortcutFailed': 'Saving the shortcut failed — try again',
    'config.issue.reserved': 'That combination is reserved by the system',
    'config.issue.unsupported-browser': 'The browser does not deliver that combination',
    'config.issue.modifier-required': 'At least one modifier is required',
    'config.issue.unsupported-key': 'That key cannot be combined',
    'config.addSlot': 'Add slot',
    'config.addFull': 'All nine slots are full',
    'config.addHint': 'Pick a model and thinking effort from the catalog',
    'config.addModel': 'Model',
    'config.addEffort': 'Thinking effort',
    'config.addConfirm': 'Add',
    'config.addCancel': 'Cancel',
    'config.addNoSession': 'The model catalog is unavailable — open a session first, or add the current model',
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
    .dmp-hint {
      margin: 0;
      font-size: 12px;
      line-height: 1.6;
      color: var(--dsw-alias-label-secondary);
    }
    .dmp-hint {
      opacity: 0.85;
    }
    .dmp-cfg-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .dmp-cfg-item {
      display: flex;
      align-items: center;
      gap: 8px;
      row-gap: 6px;
      flex-wrap: wrap;
      padding: 4px 2px;
    }
    .dmp-cfg-name {
      flex: 1 1 220px;
      min-width: 120px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 12.5px;
      color: var(--dsw-alias-label-primary);
    }
    .dmp-link {
      appearance: none;
      padding: 2px 6px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--dsw-alias-label-secondary);
      font: inherit;
      font-size: 12px;
      cursor: pointer;
    }
    .dmp-link:hover {
      background: var(--dsw-alias-interactive-bg-hover);
      color: var(--dsw-alias-label-primary);
    }
    .dmp-link:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
    }
    .dmp-cfg-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .dmp-cfg-label {
      font-size: 12.5px;
      color: var(--dsw-alias-label-primary);
    }
    /* Per-slot shortcut chip and its clear / reset / reorder controls. */
    .dmp-shortcut {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex: 0 0 auto;
    }
    .dmp-key {
      appearance: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 24px;
      padding: 0 8px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 6px;
      background: var(--dsw-alias-bg-base);
      color: var(--dsw-alias-label-secondary);
      font: inherit;
      font-size: 11.5px;
      line-height: 1;
      white-space: nowrap;
      cursor: pointer;
    }
    .dmp-key:hover {
      background: var(--dsw-alias-bg-layer-2);
      color: var(--dsw-alias-label-primary);
    }
    .dmp-key-recording {
      border-color: var(--dsw-alias-brand-primary);
      color: var(--dsw-alias-label-primary);
    }
    .dmp-icon-btn {
      appearance: none;
      width: 22px;
      height: 22px;
      padding: 0;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--dsw-alias-label-tertiary);
      font: inherit;
      font-size: 12px;
      line-height: 1;
      cursor: pointer;
    }
    .dmp-icon-btn:hover:not(:disabled) {
      background: var(--dsw-alias-bg-layer-2);
      color: var(--dsw-alias-label-primary);
    }
    .dmp-icon-btn:disabled {
      opacity: 0.35;
      cursor: default;
    }
    .dmp-key:focus-visible,
    .dmp-icon-btn:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
    }
    .dmp-grip {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 14px;
      height: 22px;
      flex: 0 0 auto;
      color: var(--dsw-alias-label-tertiary);
      font-size: 10px;
      letter-spacing: -2px;
      line-height: 1;
      cursor: grab;
      user-select: none;
    }
    .dmp-grip:active {
      cursor: grabbing;
    }
    .dmp-cfg-item-dragging {
      opacity: 0.45;
    }
    .dmp-cfg-item-dragover {
      border-radius: 8px;
      outline: 2px dashed var(--dsw-alias-brand-primary);
      outline-offset: 2px;
    }
    .dmp-error {
      margin: 0;
      padding: 2px 2px 0;
      font-size: 11.5px;
      line-height: 1.5;
      color: var(--dsw-alias-label-error, #d9534f);
    }
    /* Inline add-slot form on the tool settings page. */
    .dmp-add {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      padding-top: 8px;
    }
    .dmp-add-hint {
      font-size: 11.5px;
      line-height: 1.5;
      color: var(--dsw-alias-label-tertiary);
    }
    /* Searchable model picker inside the add-slot form. */
    .dmp-picker {
      display: flex;
      flex: 1 1 240px;
      flex-direction: column;
      gap: 4px;
      min-width: 180px;
      max-width: 320px;
      padding: 6px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 8px;
      background: var(--dsw-alias-bg-base);
    }
    .dmp-picker-search {
      width: 100%;
      box-sizing: border-box;
      padding: 4px 8px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 6px;
      background: var(--dsw-alias-bg-base);
      color: var(--dsw-alias-label-primary);
      font: inherit;
      font-size: 12.5px;
    }
    .dmp-picker-trigger {
      text-align: left;
      cursor: pointer;
    }
    .dmp-picker-search:focus-visible,
    .dmp-picker-trigger:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
    }
    .dmp-picker-list {
      display: flex;
      flex-direction: column;
      gap: 1px;
      max-height: 220px;
      overflow-y: auto;
    }
    .dmp-picker-group {
      padding: 6px 6px 2px;
      font-size: 11px;
      line-height: 1.4;
      color: var(--dsw-alias-label-tertiary);
    }
    .dmp-picker-item {
      appearance: none;
      padding: 4px 6px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--dsw-alias-label-primary);
      font: inherit;
      font-size: 12.5px;
      line-height: 1.5;
      text-align: left;
      cursor: pointer;
    }
    .dmp-picker-item:hover,
    .dmp-picker-item-active {
      background: var(--dsw-alias-bg-layer-2);
    }
    .dmp-picker-item-selected {
      color: var(--dsw-alias-brand-primary);
    }
    .dmp-picker-empty {
      margin: 0;
      padding: 6px;
      font-size: 12px;
      color: var(--dsw-alias-label-tertiary);
    }
    .dmp-select {
      flex: 0 1 190px;
      min-width: 130px;
      max-width: 240px;
      padding: 4px 8px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 6px;
      background: var(--dsw-alias-bg-base);
      color: var(--dsw-alias-label-primary);
      font: inherit;
      font-size: 12.5px;
    }
    .dmp-select:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
    }
    .dmp-primary {
      appearance: none;
      padding: 4px 10px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 6px;
      background: var(--dsw-alias-bg-layer-2);
      color: var(--dsw-alias-label-primary);
      font: inherit;
      font-size: 12px;
      line-height: 1.4;
      cursor: pointer;
    }
    .dmp-primary:hover:not(:disabled) {
      background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-2));
    }
    .dmp-primary:disabled {
      opacity: 0.45;
      cursor: default;
    }
    .dmp-primary:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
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
    async function applySelection(selection, describe) {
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

      lastRoute = route;
      lastEffort = effort === undefined ? null : effort;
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

    /** Bindings compare by code plus modifier set, regardless of order. */
    function sameShortcutBinding(left, right) {
      const leftBinding = left === undefined ? null : left;
      const rightBinding = right === undefined ? null : right;
      if (leftBinding === null || rightBinding === null) return leftBinding === rightBinding;
      if (leftBinding.code !== rightBinding.code) return false;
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

    /**
     * Return the keyboard to the session composer. The composer restores its last
     * caret, so a menu pick that took focus leaves the caret where the user had
     * it instead of parking it on the model trigger.
     * @returns whether a session composer was reached.
     */
    function focusComposer() {
      const sessionId = currentSessionId();
      const sessions = service('sessions');
      if (!sessionId || !sessions || typeof sessions.scope !== 'function') return false;
      let actx = null;
      try {
        actx = sessions.scope(sessionId);
      } catch (error) {
        actx = null;
      }
      if (!actx || typeof actx.get !== 'function') return false;
      try {
        const conversation = actx.get('conversation');
        const input = conversation && conversation.input;
        if (!input || typeof input.for !== 'function') return false;
        input.for(actx).focus();
        return true;
      } catch (error) {
        return false;
      }
    }

    /** Validate a candidate physical binding through the host (issues/conflicts). */
    function describeShortcut(binding) {
      const shortcuts = shortcutsService();
      if (!shortcuts || typeof shortcuts.describeBinding !== 'function') return null;
      try {
        return shortcuts.describeBinding(binding);
      } catch (error) {
        return null;
      }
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
      focusComposer,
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
  const MODEL_TRIGGER_SELECTOR = '[data-slot="conversation.input.model"] button[aria-haspopup="menu"]';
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
      verifyPresetRowFocus(doc, row);
      return true;
    } catch (error) {
      return false;
    }
  }

  /** DSH may focus a menu cell in its own layout effect right after opening. */
  function verifyPresetRowFocus(doc, row) {
    if (!doc || typeof doc.activeElement === 'undefined' || typeof setTimeout !== 'function') return;
    const focusRow = () => {
      try {
        if (!row || row.isConnected === false) return;
        if (doc.activeElement !== row && typeof row.focus === 'function') row.focus();
      } catch (error) {
        /* ignore */
      }
    };
    setTimeout(focusRow, 0);
    setTimeout(focusRow, 50);
    setTimeout(focusRow, 150);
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

  /** Click the visible native model trigger, then park the keyboard on the active preset. */
  function openModelMenu(controller, t) {
    const doc = typeof document === 'undefined' ? null : document;
    const trigger = findModelTrigger(doc);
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
    if (!wasOpen) wasOpen = presetMenuSection(doc) !== null;
    try {
      trigger.click();
    } catch (error) {
      console.warn('[nav-history] model menu shortcut failed:', error);
      return;
    }
    if (wasOpen) {
      /* The same shortcut closes an open menu: return the keyboard to the draft. */
      if (typeof setTimeout === 'function') {
        setTimeout(() => { returnToComposer(controller); }, 0);
      }
      return;
    }
    scheduleFocusPresetRow(doc);
  }

  /** The first visible trigger of the active composer, or null when there is none. */
  function findModelTrigger(doc) {
    if (doc === null || typeof doc.querySelectorAll !== 'function') return null;
    let fallback = null;
    try {
      const anchors = doc.querySelectorAll('[data-slot="conversation.input.model"]');
      for (const anchor of anchors) {
        if (anchor === null || typeof anchor.querySelectorAll !== 'function') continue;
        for (const candidate of anchor.querySelectorAll('button[aria-haspopup="menu"]')) {
          if (candidate === null || typeof candidate.click !== 'function') continue;
          if (fallback === null) fallback = candidate;
          const rects = typeof candidate.getClientRects === 'function' ? candidate.getClientRects() : null;
          if (rects === null || rects.length > 0) return candidate;
        }
      }
    } catch (error) {
      return fallback;
    }
    return fallback;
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

  const DIGIT_CODE = /^(?:Digit|Numpad)([1-9])$/u;

  /** The preset row a bare digit selects while the menu section is open, or null. */
  function menuDigitRow(event, doc) {
    if (!event || event.defaultPrevented || event.isComposing) return null;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;
    const match = DIGIT_CODE.exec(typeof event.code === 'string' ? event.code : '');
    if (match === null) return null;
    const section = presetMenuSection(doc);
    if (section === null || typeof section.querySelector !== 'function') return null;
    /* Only intercept inside an open menu: the section is portaled with it. */
    if (typeof section.closest === 'function' && section.closest('[role="menu"]') === null) return null;
    let row = null;
    try {
      row = section.querySelector(`[data-preset-slot="${match[1]}"]`);
    } catch (error) {
      row = null;
    }
    return row !== null && typeof row.click === 'function' ? row : null;
  }

  /**
   * Keys owned by the open menu: bare digits 1–9 pick the preset with that slot
   * number, and Escape closes the menu through the native path while returning
   * the keyboard to the draft afterwards. Neither needs a global slot shortcut.
   */
  function installMenuKeys(controller) {
    const doc = typeof document === 'undefined' ? null : document;
    if (doc === null || typeof doc.addEventListener !== 'function') return () => {};
    const onKeyDown = (event) => {
      if (!event || event.isComposing) return;
      const section = presetMenuSection(doc);
      if (section === null) return;
      if (typeof section.closest === 'function' && section.closest('[role="menu"]') === null) return;
      if (event.key === 'Escape' || event.code === 'Escape') {
        if (event.defaultPrevented) return;
        /* Let the native menu close, then restore the composer caret. */
        if (typeof setTimeout === 'function') {
          setTimeout(() => { returnToComposer(controller); }, 0);
        }
        return;
      }
      const row = menuDigitRow(event, doc);
      if (row === null) return;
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
  function registerPresetShortcuts(shortcuts, controller, t) {
    if (!shortcuts || typeof shortcuts.register !== 'function') return () => {};
    const disposers = [];
    const slotDisposers = new Map();

    const add = (id, label, aliases, defaults, run) => {
      try {
        disposers.push(shortcuts.register({
          id,
          label,
          aliases,
          defaults,
          regions: MP_REGIONS,
          modals: [],
          resolve: () => ({ status: 'handled', run }),
        }));
      } catch (error) {
        console.warn(`[nav-history] preset shortcut ${id} registration failed:`, error);
      }
    };

    const runSlot = (slot) => {
      const task = controller.applySlot(slot, { fromShortcut: true });
      if (task && typeof task.catch === 'function') {
        task.catch((error) => console.warn('[nav-history] preset switch failed:', error));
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
          resolve: () => ({ status: 'handled', run: () => runSlot(slot) }),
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

    /* Track the composer caret while the menu takes the keyboard. */
    disposers.push(installCaretTracking());

    /* Bare digits pick preset rows and Escape restores the draft focus. */
    disposers.push(installMenuKeys(controller));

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
  function createPresetMenuSection(React, controller, t) {
    const h = React.createElement;
    const PresetSwitch = createPresetSwitch(React);

    return function ModelPresetsMenu(props) {
      const tr = props && typeof props.t === 'function' ? props.t : t;
      const sessionId = props && props.sessionId;
      const store = controller.directoryStore(sessionId);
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

      const pick = (slot) => {
        try {
          if (props && typeof props.dismiss === 'function') props.dismiss();
        } catch (error) {
          /* the menu may already be closing */
        }
        const restoreFocus = () => {
          try {
            returnToComposer(controller);
          } catch (error) {
            /* focus restoration is best effort */
          }
        };
        /* fromShortcut: the menu pick gets the same confirmation toast as a
           global preset shortcut. */
        const task = controller.applySlot(slot, { fromShortcut: true });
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
          h('span', { key: 'badge', className: 'dmp-badge' }, slotBadge(slot)),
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
        className: 'dmp-section',
        role: 'group',
        'aria-label': tr('presets.title'),
        'data-dsh-nav-history': 'model-presets-menu',
      }, [
        h('div', { key: 'head', className: 'dmp-head' }, tr('presets.title')),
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
    const PresetSwitch = createPresetSwitch(React);

    return function ModelPresetsCard(props) {
      const tr = props && typeof props.t === 'function' ? props.t : t;
      const [, bump] = React.useState(0);
      const [confirming, setConfirming] = React.useState(false);
      const [recording, setRecording] = React.useState(null);
      const [recordError, setRecordError] = React.useState('');
      const [adding, setAdding] = React.useState(false);
      const [addRoute, setAddRoute] = React.useState('');
      const [addEffort, setAddEffort] = React.useState('');
      const [dragSource, setDragSource] = React.useState(null);
      const [dragOver, setDragOver] = React.useState(null);
      const [pickerOpen, setPickerOpen] = React.useState(false);
      const [pickerQuery, setPickerQuery] = React.useState('');
      const [pickerActive, setPickerActive] = React.useState(0);
      const sessionId = controller.currentSessionId();
      const catalogStore = sessionId ? controller.directoryStore(sessionId) : null;
      const [catalog, setCatalog] = React.useState(catalogStore ? catalogStore.getSnapshot() : null);

      React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);
      React.useEffect(() => controller.subscribeShortcuts(() => bump((value) => value + 1)), []);

      /* The add-slot picker reads the same live catalog the composer uses. */
      React.useEffect(() => {
        if (!catalogStore || typeof catalogStore.subscribe !== 'function') return undefined;
        setCatalog(catalogStore.getSnapshot());
        return catalogStore.subscribe(() => setCatalog(catalogStore.getSnapshot()));
      }, [catalogStore]);

      React.useEffect(() => {
        if (!confirming) return undefined;
        const timer = setTimeout(() => setConfirming(false), 4000);
        return () => clearTimeout(timer);
      }, [confirming]);

      /* Keyboard recorder. While it is active the host suppresses its own
       * shortcut dispatch, so the next complete chord is captured here instead of
       * firing the action it is currently bound to. */
      React.useEffect(() => {
        if (recording === null) return undefined;
        const slot = recording;
        const stop = () => {
          setRecording(null);
          setRecordError('');
        };
        controller.beginShortcutRecording();
        const onKeyDown = (event) => {
          if (!event || typeof event !== 'object') return;
          const code = typeof event.code === 'string' ? event.code : '';
          if (event.key === 'Escape') {
            if (event.preventDefault) event.preventDefault();
            if (event.stopPropagation) event.stopPropagation();
            stop();
            return;
          }
          if (!code || /^(Control|Alt|Shift|Meta)(Left|Right)$/.test(code)) return;
          if (event.isComposing || event.defaultPrevented) return;
          if (event.preventDefault) event.preventDefault();
          if (event.stopPropagation) event.stopPropagation();
          const modifiers = [];
          if (event.ctrlKey) modifiers.push('control');
          if (event.altKey) modifiers.push('alt');
          if (event.shiftKey) modifiers.push('shift');
          if (event.metaKey) modifiers.push('meta');
          if (modifiers.length === 0) {
            setRecordError(tr('config.needModifier'));
            return;
          }
          const info = controller.describeShortcut({ code, modifiers });
          if (!info || !info.binding) {
            setRecordError(tr('config.shortcutUnavailable'));
            return;
          }
          if (info.issue) {
            setRecordError(tr(`config.issue.${info.issue}`));
            return;
          }
          const conflicts = Array.isArray(info.conflicts) ? info.conflicts : [];
          if (conflicts.length > 0) {
            setRecordError(mpWithVars(tr, 'config.shortcutConflict', { names: conflicts.join(', ') }));
            return;
          }
          stop();
          const task = controller.setSlotShortcut(slot, info.binding);
          if (task && typeof task.then === 'function') {
            task.then((result) => {
              if (!result || result.status !== 'saved') controller.notify(tr('config.shortcutFailed'));
            }, () => controller.notify(tr('config.shortcutFailed')));
          }
        };
        const onBlur = () => stop();
        const dom = typeof document !== 'undefined' ? document : null;
        const win = typeof window !== 'undefined' ? window : null;
        if (dom && typeof dom.addEventListener === 'function') dom.addEventListener('keydown', onKeyDown, true);
        if (win && typeof win.addEventListener === 'function') win.addEventListener('blur', onBlur);
        return () => {
          if (dom && typeof dom.removeEventListener === 'function') dom.removeEventListener('keydown', onKeyDown, true);
          if (win && typeof win.removeEventListener === 'function') win.removeEventListener('blur', onBlur);
          controller.endShortcutRecording();
        };
      }, [recording]);

      const state = controller.getSnapshot();
      const slots = orderedPresetSlots(state);

      /* Add-slot picker data: provider-grouped models plus the picked model's
       * declared reasoning levels, so the slot can be created without switching
       * the session's current model first. */
      const groups = catalog && Array.isArray(catalog.groups) ? catalog.groups : [];
      const currentSelection = catalog && catalog.current ? catalog.current : null;
      const routeOf = (selection) => (selection
        && typeof selection.provider === 'string' && selection.provider !== ''
        && typeof selection.model === 'string' && selection.model !== ''
        ? `${selection.provider}/${selection.model}`
        : '');
      const fallbackRoute = () => {
        if (routeOf(currentSelection) !== '') return routeOf(currentSelection);
        for (const group of groups) {
          if (group && Array.isArray(group.models) && group.models.length > 0) return `${group.id}/${group.models[0].id}`;
        }
        return '';
      };
      const pickedRoute = addRoute !== '' ? addRoute : fallbackRoute();
      const pickedCut = pickedRoute.indexOf('/');
      const pickedModel = pickedCut > 0
        ? findModel(groups, pickedRoute.slice(0, pickedCut), pickedRoute.slice(pickedCut + 1))
        : null;
      const pickedLevels = effortLevels(pickedModel);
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
        if (pickedCut <= 0) {
          controller.notify(tr('config.addNoModel'));
          return;
        }
        const result = controller.addSlot({
          provider: pickedRoute.slice(0, pickedCut),
          model: pickedRoute.slice(pickedCut + 1),
          effort: addEffort === '' ? undefined : addEffort,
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
      const pickerRows = adding && pickerOpen ? filterCatalog(groups, pickerQuery) : [];
      const pickerFlat = [];
      for (const row of pickerRows) {
        for (const model of row.models) pickerFlat.push({ group: row.group, model });
      }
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
        const flat = [];
        for (const row of filterCatalog(groups, '')) {
          for (const model of row.models) flat.push({ group: row.group, model });
        }
        const index = flat.findIndex((entry) => `${entry.group.id}/${entry.model.id}` === pickedRoute);
        setPickerQuery('');
        setPickerActive(index >= 0 ? index : 0);
        setPickerOpen(true);
      };
      const pickerKeyDown = (event) => {
        if (!event) return;
        if (event.key === 'ArrowDown') {
          if (typeof event.preventDefault === 'function') event.preventDefault();
          setPickerActive((index) => Math.min(pickerFlat.length - 1, index + 1));
        } else if (event.key === 'ArrowUp') {
          if (typeof event.preventDefault === 'function') event.preventDefault();
          setPickerActive((index) => Math.max(0, index - 1));
        } else if (event.key === 'Enter') {
          const entry = pickerFlat[pickerActive];
          if (entry) {
            if (typeof event.preventDefault === 'function') event.preventDefault();
            chooseModel(entry.group, entry.model);
          }
        } else if (event.key === 'Escape') {
          if (typeof event.preventDefault === 'function') event.preventDefault();
          closePicker();
        }
      };

      /** The slot's current binding as the host reports it (keys, default state). */
      const shortcutValue = (slot) => {
        const row = controller.slotShortcut(slot);
        if (!row) return null;
        const keys = Array.isArray(row.keys) ? row.keys.join('') : '';
        return { row, keys };
      };

      /** Whether a binding already is the slot-number chord for this runtime. */
      const followsSlotChord = (binding, chord) => {
        if (!binding || !chord) return false;
        if (binding.code !== chord.code) return false;
        const modifiers = Array.isArray(binding.modifiers) ? binding.modifiers : [];
        return modifiers.length === chord.modifiers.length
          && chord.modifiers.every((modifier) => modifiers.includes(modifier));
      };

      const shortcutControl = (slot) => {
        const value = shortcutValue(slot);
        const isRecording = recording === slot;
        const bound = value !== null && value.keys !== '';
        const chord = typeof controller.slotChord === 'function' ? controller.slotChord(slot) : null;
        const following = value !== null && followsSlotChord(value.row.binding, chord);
        const children = [
          h('button', {
            key: 'keys',
            type: 'button',
            className: `dmp-key${isRecording ? ' dmp-key-recording' : ''}`,
            title: isRecording ? tr('config.recordingHint') : tr('config.shortcutRecord'),
            'aria-label': tr('config.shortcutRecord'),
            'aria-pressed': isRecording ? 'true' : undefined,
            onClick: () => {
              setRecordError('');
              setRecording(isRecording ? null : slot);
            },
          }, isRecording ? tr('config.recording') : (bound ? value.keys : tr('config.unbound'))),
        ];
        if (bound && !isRecording) {
          children.push(h('button', {
            key: 'clear',
            type: 'button',
            className: 'dmp-icon-btn',
            title: tr('config.clearShortcut'),
            'aria-label': tr('config.clearShortcut'),
            onClick: () => {
              const task = controller.clearSlotShortcut(slot);
              if (task && typeof task.catch === 'function') task.catch(() => {});
            },
          }, '✕'));
        }
        if (!isRecording && chord !== null && !following) {
          children.push(h('button', {
            key: 'follow',
            type: 'button',
            className: 'dmp-icon-btn',
            title: tr('config.followSlot'),
            'aria-label': tr('config.followSlot'),
            onClick: () => {
              const task = controller.followSlotShortcut(slot);
              if (task && typeof task.catch === 'function') task.catch(() => {});
            },
          }, '↺'));
        }
        return h('span', { key: 'shortcut', className: 'dmp-shortcut' }, children);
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

      const items = slots.map((slot) => {
        const preset = state.slots[String(slot)];
        const model = findModel(groups, preset.provider, preset.model);
        const title = presetTitle(preset, model);
        const className = 'dmp-cfg-item'
          + (dragSource === slot ? ' dmp-cfg-item-dragging' : '')
          + (dragOver === slot ? ' dmp-cfg-item-dragover' : '');
        return h('div', { key: String(slot), className, ...dragHandlers(slot) }, [
          h('span', {
            key: 'grip',
            className: 'dmp-grip',
            draggable: true,
            role: 'button',
            tabIndex: 0,
            title: tr('config.dragHint'),
            'aria-label': tr('config.dragHint'),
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
          shortcutControl(slot),
          h('button', {
            key: 'delete',
            type: 'button',
            className: 'dmp-link',
            onClick: () => controller.deleteSlot(slot),
          }, tr('config.delete')),
        ]);
      });

      const clearRow = slots.length > 0
        ? h('div', { key: 'clear', className: 'dnt-footer' }, [
          h('button', {
            key: 'button',
            type: 'button',
            className: 'dnt-link',
            onClick: () => {
              if (confirming) {
                setConfirming(false);
                controller.clearAll();
              } else {
                setConfirming(true);
              }
            },
          }, confirming ? tr('config.clearConfirm') : tr('config.clear')),
        ])
        : null;

      return h('div', {
        className: 'dnt-settings',
        'data-dsh-nav-history': 'model-presets-settings',
        'aria-label': tr('config.title'),
      }, [
        h('div', { key: 'slots', className: 'dnt-group' }, [
          h('h4', { key: 'title', className: 'dnt-group-title' }, tr('config.groupSlots')),
          slots.length === 0
            ? h('p', { key: 'none', className: 'dmp-hint' }, tr('config.none'))
            : h('div', { key: 'list', className: 'dmp-cfg-list' }, items),
          recordError === ''
            ? null
            : h('p', { key: 'recordError', className: 'dmp-error', role: 'status' }, recordError),
          adding
            ? (groups.length === 0
              ? h('div', { key: 'add', className: 'dmp-add' }, [
                h('span', { key: 'hint', className: 'dmp-add-hint' }, tr('config.addNoSession')),
                h('button', {
                  key: 'current',
                  type: 'button',
                  className: 'dmp-primary',
                  onClick: () => {
                    const slot = controller.saveCurrent();
                    if (slot !== null) setAdding(false);
                  },
                }, tr('config.addCurrent')),
                h('button', {
                  key: 'cancel',
                  type: 'button',
                  className: 'dmp-link',
                  onClick: () => setAdding(false),
                }, tr('config.addCancel')),
              ])
              : h('div', { key: 'add', className: 'dmp-add' }, [
                pickerOpen
                  ? h('div', { key: 'model', className: 'dmp-picker' }, [
                    h('input', {
                      key: 'search',
                      className: 'dmp-picker-search',
                      type: 'search',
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
                      className: 'dmp-picker-list',
                      role: 'listbox',
                      'aria-label': tr('config.addModel'),
                    },
                    pickerFlat.length === 0
                      ? h('p', { key: 'empty', className: 'dmp-picker-empty' }, tr('config.noModelMatch'))
                      : pickerRows.map((row) => h('div', { key: row.group.id, className: 'dmp-picker-group-block' }, [
                        h('div', { key: 'label', className: 'dmp-picker-group' }, row.group.name || row.group.id),
                        ...row.models.map((model) => {
                          const route = `${row.group.id}/${model.id}`;
                          const index = pickerFlat.findIndex((entry) => entry.group === row.group && entry.model === model);
                          const active = index >= 0 && index === pickerActive;
                          return h('button', {
                            key: route,
                            type: 'button',
                            role: 'option',
                            className: `dmp-picker-item${route === pickedRoute ? ' dmp-picker-item-selected' : ''}${active ? ' dmp-picker-item-active' : ''}`,
                            'aria-selected': route === pickedRoute,
                            onClick: () => chooseModel(row.group, model),
                          }, model.name || model.id);
                        }),
                      ]))),
                  ])
                  : h('button', {
                    key: 'model',
                    type: 'button',
                    className: 'dmp-select dmp-picker-trigger',
                    'aria-label': tr('config.addModel'),
                    'aria-haspopup': 'listbox',
                    onClick: openPicker,
                  }, pickedModel ? (pickedModel.name || pickedModel.id) : tr('config.selectModel')),
                h('select', {
                  key: 'effort',
                  className: 'dmp-select',
                  'aria-label': tr('config.addEffort'),
                  value: addEffort,
                  onChange: (event) => setAddEffort(event.currentTarget.value),
                }, [
                  h('option', { key: 'default', value: '' }, tr('presets.defaultEffort')),
                  ...pickedLevels.map((level) => h('option', { key: level.id, value: level.id }, level.name || level.id)),
                ]),
                h('button', {
                  key: 'confirm',
                  type: 'button',
                  className: 'dmp-primary',
                  onClick: submitAdd,
                }, tr('config.addConfirm')),
                h('button', {
                  key: 'cancel',
                  type: 'button',
                  className: 'dmp-link',
                  onClick: () => {
                    setAdding(false);
                    setAddEffort('');
                    closePicker();
                  },
                }, tr('config.addCancel')),
              ]))
            : h('div', { key: 'add', className: 'dmp-add' }, [
              h('button', {
                key: 'open',
                type: 'button',
                className: 'dmp-primary',
                disabled: slotsFull,
                onClick: openAdd,
              }, slotsFull ? tr('config.addFull') : tr('config.addSlot')),
              slotsFull ? null : h('span', { key: 'hint', className: 'dmp-add-hint' }, tr('config.addHint')),
            ]),
        ]),
        h('div', { key: 'behavior', className: 'dnt-group' }, [
          h('h4', { key: 'title', className: 'dnt-group-title' }, tr('config.groupBehavior')),
          h('div', { key: 'remember', className: 'dmp-cfg-row' }, [
            h('span', { key: 'label', className: 'dmp-cfg-label' }, tr('config.remember')),
            h(PresetSwitch, {
              key: 'switch',
              checked: state.rememberEffort,
              label: tr('config.remember'),
              onChange: (value) => controller.setRemember(value),
            }),
          ]),
          h('p', { key: 'rememberHint', className: 'dmp-hint' }, tr('config.rememberHint')),
          h('div', { key: 'toast', className: 'dmp-cfg-row' }, [
            h('span', { key: 'label', className: 'dmp-cfg-label' }, tr('config.toast')),
            h(PresetSwitch, {
              key: 'switch',
              checked: state.showToast,
              label: tr('config.toast'),
              onChange: (value) => controller.setShowToast(value),
            }),
          ]),
          h('p', { key: 'hint', className: 'dmp-hint' }, tr('config.shortcutsHint')),
        ]),
        clearRow,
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

  const SM_TOGGLE_ID = 'nav-history.marks.toggle';
  const SM_NEXT_ID = 'nav-history.marks.next';
  const SM_PREV_ID = 'nav-history.marks.prev';
  const SM_ATTENTION_ID = 'nav-history.marks.attention';
  const SM_SHORTCUT_IDS = [SM_TOGGLE_ID, SM_NEXT_ID, SM_PREV_ID, SM_ATTENTION_ID];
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
        includeRunning: state.includeRunning === true,
        includeCompleted: state.includeCompleted !== false,
        anchor: state.anchor === 'top' ? 'top' : 'bottom',
      }));
    } catch (error) {
      /* quota/privacy mode: marks stay in memory only */
    }
  }

  /** Session-marks copy. Toolset list copy lives in toolset/locales.js. */
  const marksZh = {
    'shortcut.toggle': '会话标记：标记 / 取消标记当前会话',
    'shortcut.next': '会话标记：打开关注列表',
    'shortcut.prev': '会话标记：打开关注列表',
    'shortcut.attention': '关注：打开详情列表',

    'attn.title': '关注会话',
    'attn.summary': '关注会话：已标记 {marked}，进行中 {running}，已完成 {completed}',
    'attn.completed': '已完成（{count}）',
    'attn.marked': '已标记（{count}）',
    'attn.empty': '没有符合当前筛选的会话',
    'attn.open': '打开会话',

    'picker.title': '关注会话',
    'picker.hint': '↑↓ 选择 · S 标记/取消标记 · 1–9 快速打开 · Enter 打开 · Esc 取消',
    'picker.completed': '有未读完成标记',
    'picker.marked': '已标记会话',
    'picker.running': '进行中',

    'filter.running': '包含进行中的会话',
    'filter.completed': '包含已完成的会话',
    'filter.runningShort': '进行中',
    'filter.completedShort': '已完成',
    'filter.marked': '已标记会话',

    'menu.mark': '标记会话',
    'menu.unmark': '取消标记',
    'row.mark': '标记会话',
    'row.unmark': '取消标记会话',
    'row.marked': '已标记会话',

    'config.hint': '在侧栏会话行的「…」菜单或悬停旗帜上标记会话。标记跳转命令和 Alt+~ 都会打开同一个「关注会话」详情列表：按实际显示顺序列出主会话的已标记会话（已归档会话不显示），并可在标题栏右侧切换「进行中」「已完成」筛选；用 ↑↓ 选择、S 标记/取消标记当前行、1–9 直接打开对应行、Enter 打开、Esc 取消，确认前不会切换会话，也不会清掉其它会话的完成标记。标记当前会话默认 Ctrl+Alt+S，可在工具页或「设置 → 通用 → 快捷键」中搜索「会话标记」修改。',
    'config.showRowButton': '在会话行悬停时显示标记按钮',
    'config.showRowButtonHint': '关闭后仍可通过会话右键菜单标记，只是会话行悬停时不再显示旗帜按钮。',
    'config.anchor': '关注列表按钮位置',
    'config.anchorTop': '左上角',
    'config.anchorBottom': '左下角',
    'config.anchorHint': '左上角时按钮在左上方，列表向下展开；左下角时按钮在左下方，列表向上展开，两者上下镜像。',
    'config.shortcuts': '快捷键',
    'config.shortcutHint': '点按键胶囊开始录制；Esc 取消。这里修改的是插件自己的命令，与「设置 → 通用 → 快捷键」同步。「关注」以及两个标记列表命令都会打开同一个详情列表。',
    'shortcut.record': '点击录制快捷键',
    'shortcut.recording': '按下组合键…',
    'shortcut.recordingHint': '按 Esc 取消',
    'shortcut.unbound': '未绑定',
    'shortcut.bound': '已绑定',
    'shortcut.clear': '清除快捷键',
    'shortcut.reset': '恢复默认快捷键',
    'shortcut.needModifier': '需要至少一个修饰键（Ctrl / Alt / Shift）',
    'shortcut.unavailable': '这个组合键当前不可用',
    'shortcut.issue': '这个组合键不可用',
    'shortcut.conflict': '与 {names} 冲突',
    'shortcut.failed': '快捷键保存失败',
    'config.empty': '还没有标记任何会话。',
    'config.markCurrent': '标记当前会话',
    'config.unmarkCurrent': '取消标记当前会话',
    'config.clear': '清空标记',
    'config.clearConfirm': '再次点击清空全部',
    'config.remove': '取消标记',
    'config.open': '打开会话',
    'config.count': '已标记 {count} 个会话',

    'toast.none': '还没有标记的会话',
    'toast.noAttention': '没有待关注的会话',
    'toast.noCurrent': '没有打开的会话',
    'toast.marked': '已标记会话',
    'toast.unmarked': '已取消标记',
    'toast.cleared': '已清空会话标记',
  };

  const marksEn = {
    'shortcut.toggle': 'Session marks: mark / unmark the current session',
    'shortcut.next': 'Session marks: open the attention list',
    'shortcut.prev': 'Session marks: open the attention list',
    'shortcut.attention': 'Attention: open the details list',

    'attn.title': 'Sessions needing attention',
    'attn.summary': 'Attention: {marked} marked, {running} running, {completed} completed',
    'attn.completed': 'Completed ({count})',
    'attn.marked': 'Marked ({count})',
    'attn.empty': 'No sessions match these filters',
    'attn.open': 'Open session',

    'picker.title': 'Sessions needing attention',
    'picker.hint': '↑↓ choose · S mark/unmark · 1–9 quick open · Enter open · Esc cancel',
    'picker.completed': 'Has an unread completion',
    'picker.marked': 'Marked session',
    'picker.running': 'Running',

    'filter.running': 'Include running sessions',
    'filter.completed': 'Include completed sessions',
    'filter.runningShort': 'Running',
    'filter.completedShort': 'Completed',
    'filter.marked': 'Marked sessions',

    'menu.mark': 'Mark session',
    'menu.unmark': 'Unmark session',
    'row.mark': 'Mark session',
    'row.unmark': 'Unmark session',
    'row.marked': 'Marked session',

    'config.hint': 'Mark sessions from the sidebar row menu or hover flag. The mark-jump commands and Alt+~ open the same attention detail list: marked main sessions in actual display order (archived sessions are hidden), with Running / Completed filters on the title bar; running rows use the same status spinner as the DSH sidebar; use ↑↓ to choose, S to mark/unmark the highlighted row, 1–9 to open a numbered row, Enter to open, Esc to cancel. Nothing switches or clears another session’s completion marker until you confirm. Marking the current session defaults to Ctrl+Alt+S and can be changed here or under Settings → General → Shortcuts by searching “Session marks”.',
    'config.showRowButton': 'Show the mark button when hovering a session row',
    'config.showRowButtonHint': 'Off: marking stays available from the session context menu; the hover flag is hidden.',
    'config.anchor': 'Attention list button position',
    'config.anchorTop': 'Top left',
    'config.anchorBottom': 'Bottom left',
    'config.anchorHint': 'Top left anchors the button above and expands the list downward; bottom left anchors below and expands upward, mirroring the two layouts vertically.',
    'config.shortcuts': 'Shortcuts',
    'config.shortcutHint': 'Click a key chip to record; Esc cancels. These are the plugin’s own commands and stay in sync with Settings → General → Shortcuts. The attention command and both mark-list commands open the same details list.',
    'shortcut.record': 'Record shortcut',
    'shortcut.recording': 'Press keys…',
    'shortcut.recordingHint': 'Press Esc to cancel',
    'shortcut.unbound': 'Unbound',
    'shortcut.bound': 'Bound',
    'shortcut.clear': 'Clear shortcut',
    'shortcut.reset': 'Restore default shortcut',
    'shortcut.needModifier': 'Hold at least one modifier (Ctrl / Alt / Shift)',
    'shortcut.unavailable': 'That chord is unavailable',
    'shortcut.issue': 'That chord is unavailable',
    'shortcut.conflict': 'Conflicts with {names}',
    'shortcut.failed': 'Could not save the shortcut',
    'config.empty': 'No marked sessions yet.',
    'config.markCurrent': 'Mark current session',
    'config.unmarkCurrent': 'Unmark current session',
    'config.clear': 'Clear marks',
    'config.clearConfirm': 'Click again to clear all',
    'config.remove': 'Unmark',
    'config.open': 'Open session',
    'config.count': '{count} marked sessions',

    'toast.none': 'No marked sessions yet',
    'toast.noAttention': 'Nothing needs attention right now',
    'toast.noCurrent': 'No session is open',
    'toast.marked': 'Session marked',
    'toast.unmarked': 'Session unmarked',
    'toast.cleared': 'Session marks cleared',
  };

  /** Inline CSS for the session-mark settings, row controls and toast. */
  const SM_CSS = `
    .smk-hint {
      margin: 0 0 10px;
      font-size: 12px;
      line-height: 1.5;
      color: var(--dsw-alias-label-secondary);
    }
    .smk-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 10px;
    }
    .smk-item .smk-cwd {
      flex: 1 1 160px;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 11.5px;
      color: var(--dsw-alias-label-tertiary);
    }
    .smk-item .smk-open {
      appearance: none;
      border: 0;
      padding: 0;
      background: none;
      text-align: left;
      cursor: pointer;
      color: var(--dsw-alias-label-primary);
      font: inherit;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .smk-item .smk-open:hover {
      text-decoration: underline;
    }
    .smk-item .smk-open:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 2px;
      border-radius: 4px;
    }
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
    .smk-attn-panel {
      position: absolute;
      left: 0;
      bottom: 36px;
      z-index: 2300;
      width: min(340px, 80vw);
      max-height: min(400px, 60vh);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 12px;
      background: var(--dsw-alias-bg-layer-2);
      box-shadow: var(--dsw-elevation-prominent);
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
    .smk-anchor-options {
      display: inline-flex;
      gap: 2px;
      padding: 2px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 8px;
      background: var(--dsw-alias-bg-layer-1);
    }
    .smk-anchor-option {
      appearance: none;
      border: 0;
      border-radius: 6px;
      padding: 4px 9px;
      background: none;
      color: var(--dsw-alias-label-secondary);
      font: inherit;
      font-size: 11.5px;
      cursor: pointer;
    }
    .smk-anchor-option:hover {
      background: var(--dsw-alias-interactive-bg-hover);
    }
    .smk-anchor-option.is-active {
      background: var(--dsw-alias-bg-layer-2);
      color: var(--dsw-alias-label-primary);
      box-shadow: var(--dsw-elevation-inset, none);
    }
    .smk-anchor-option:focus-visible {
      outline: 2px solid var(--dsw-alias-brand-primary);
      outline-offset: 1px;
    }
    .smk-attn-filters {
      display: flex;
      flex-wrap: nowrap;
      gap: 5px;
      margin-left: auto;
      padding: 0;
    }
    .smk-attn-filter-pill {
      appearance: none;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      height: 24px;
      padding: 0 9px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 999px;
      background: transparent;
      color: var(--dsw-alias-label-tertiary);
      font: inherit;
      font-size: 11px;
      line-height: 1;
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
    .smk-attn-filter-ring {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      flex: 0 0 auto;
      border: 1.5px solid var(--dsw-alias-brand-primary);
    }
    .smk-attn-empty {
      padding: 12px;
      color: var(--dsw-alias-label-tertiary);
      font-size: 12px;
      text-align: center;
    }
    .smk-picker-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      min-height: 38px;
      padding: 8px 12px;
    }
    .smk-picker-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--dsw-alias-label-primary);
    }
    .smk-picker-list {
      flex: 1 1 auto;
      min-height: 0;
      max-height: min(340px, 48vh);
      overflow: auto;
      padding: 0 6px 6px;
    }
    .smk-picker-item {
      appearance: none;
      width: 100%;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 9px;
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
      color: var(--dsw-alias-label-tertiary);
      font-size: 10.5px;
      font-weight: 600;
      line-height: 18px;
      text-align: center;
    }
    .smk-picker-item-title {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 12.5px;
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
      padding: 8px 14px 11px;
      border-top: 1px solid var(--dsw-alias-border-l1);
      color: var(--dsw-alias-label-tertiary);
      font-size: 11px;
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
          if (!status || status.completionUnread !== true) return false;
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
     * Sessions DSH reports as running right now, in sidebar order. The official
     * status wins over the summary fallback.
     */
    function runningEntries() {
      const statuses = statusMap();
      const list = sessionList();
      const sessionIds = list && Array.isArray(list.ids) ? list.ids : [];
      return sessionIds
        .filter((sessionId) => {
          const status = statuses.get(sessionId);
          const running = status && typeof status.running === 'boolean'
            ? status.running
            : summaryOf(sessionId)?.running === true;
          if (running !== true) return false;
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

    function describeShortcut(binding) {
      const shortcuts = shortcutsService();
      if (!shortcuts || typeof shortcuts.describeBinding !== 'function') return null;
      try {
        return shortcuts.describeBinding(binding);
      } catch (error) {
        return null;
      }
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

  /** Shortcut commands for session marks. Every command starts unbound. */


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

  function registerSessionMarkShortcuts(shortcuts, controller, t) {
    if (!shortcuts || typeof shortcuts.register !== 'function') return () => {};
    const disposers = [];

    const add = (id, labelKey, aliases, run, defaults = {}) => {
      try {
        disposers.push(shortcuts.register({
          id,
          label: () => `${LABEL_PREFIX}${t(labelKey)}`,
          aliases,
          defaults,
          regions: SM_REGIONS,
          modals: [],
          resolve: () => ({ status: 'handled', run }),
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

    add(SM_NEXT_ID, 'shortcut.next', [
      'next marked session', 'next session mark', '下一个标记会话', '会话标记下一个', '标记会话下一个',
    ], () => { controller.toggleMarkPicker(); });

    add(SM_PREV_ID, 'shortcut.prev', [
      'previous marked session', 'prev marked session', '上一个标记会话', '会话标记上一个', '标记会话上一个',
    ], () => { controller.toggleMarkPicker(); });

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

  function useMarked(React, controller, sessionId) {
    const [marked, setMarked] = React.useState(() => controller.isMarked(sessionId));
    React.useEffect(() => {
      const unsubscribe = controller.subscribe(() => setMarked(controller.isMarked(sessionId)));
      setMarked(controller.isMarked(sessionId));
      return unsubscribe;
    }, [sessionId]);
    return marked;
  }

  /** The tool page: completion switch, current-session toggle, marked list, shortcuts. */
  function createSessionMarksSettings(React, controller, t, SwitchComponent) {
    const h = React.createElement;
    const Switch = typeof SwitchComponent === 'function'
      ? SwitchComponent
      : function EmptySwitch() { return null; };
    const shortcutLabelKeys = {
      'nav-history.marks.toggle': 'shortcut.toggle',
      'nav-history.marks.next': 'shortcut.next',
      'nav-history.marks.prev': 'shortcut.prev',
      'nav-history.marks.attention': 'shortcut.attention',
    };

    return function SessionMarksSettings(props) {
      const tr = props && typeof props.t === 'function' ? props.t : t;
      const [, bump] = React.useState(0);
      const [confirming, setConfirming] = React.useState(false);
      const [recording, setRecording] = React.useState(null);
      const [recordError, setRecordError] = React.useState('');
      React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);
      React.useEffect(() => controller.subscribeShortcuts(() => bump((value) => value + 1)), []);

      React.useEffect(() => {
        if (!confirming) return undefined;
        const timer = setTimeout(() => setConfirming(false), 4000);
        return () => clearTimeout(timer);
      }, [confirming]);

      React.useEffect(() => {
        if (recording === null) return undefined;
        const commandId = recording;
        const stop = () => {
          setRecording(null);
          setRecordError('');
        };
        controller.beginShortcutRecording();
        const onKeyDown = (event) => {
          if (!event || typeof event !== 'object') return;
          const code = typeof event.code === 'string' ? event.code : '';
          if (event.key === 'Escape') {
            if (event.preventDefault) event.preventDefault();
            if (event.stopPropagation) event.stopPropagation();
            stop();
            return;
          }
          if (!code || /^(Control|Alt|Shift|Meta)(Left|Right)$/.test(code)) return;
          if (event.isComposing || event.defaultPrevented) return;
          if (event.preventDefault) event.preventDefault();
          if (event.stopPropagation) event.stopPropagation();
          const modifiers = [];
          if (event.ctrlKey) modifiers.push('control');
          if (event.altKey) modifiers.push('alt');
          if (event.shiftKey) modifiers.push('shift');
          if (event.metaKey) modifiers.push('meta');
          if (modifiers.length === 0) {
            setRecordError(tr('shortcut.needModifier'));
            return;
          }
          const info = controller.describeShortcut({ code, modifiers });
          if (!info || !info.binding) {
            setRecordError(tr('shortcut.unavailable'));
            return;
          }
          if (info.issue) {
            setRecordError(tr(`shortcut.issue.${info.issue}`) === `shortcut.issue.${info.issue}`
              ? tr('shortcut.issue')
              : tr(`shortcut.issue.${info.issue}`));
            return;
          }
          const conflicts = Array.isArray(info.conflicts) ? info.conflicts : [];
          if (conflicts.length > 0) {
            setRecordError(String(tr('shortcut.conflict')).replace('{names}', conflicts.join(', ')));
            return;
          }
          stop();
          const task = controller.setShortcut(commandId, info.binding);
          if (task && typeof task.then === 'function') {
            task.then((result) => {
              if (!result || result.status !== 'saved') controller.notify(tr('shortcut.failed'));
            }, () => controller.notify(tr('shortcut.failed')));
          }
        };
        const onBlur = () => stop();
        const dom = typeof document !== 'undefined' ? document : null;
        const win = typeof window !== 'undefined' ? window : null;
        if (dom && typeof dom.addEventListener === 'function') dom.addEventListener('keydown', onKeyDown, true);
        if (win && typeof win.addEventListener === 'function') win.addEventListener('blur', onBlur);
        return () => {
          if (dom && typeof dom.removeEventListener === 'function') dom.removeEventListener('keydown', onKeyDown, true);
          if (win && typeof win.removeEventListener === 'function') win.removeEventListener('blur', onBlur);
          controller.endShortcutRecording();
        };
      }, [recording]);

      const entries = controller.entries();
      const currentId = controller.currentSessionId();
      const currentMarked = currentId !== null && controller.isMarked(currentId);
      const countText = String(tr('config.count')).replace('{count}', String(entries.length));

      const toggleCurrent = () => {
        if (currentId === null) {
          controller.notify(tr('toast.noCurrent'));
          return;
        }
        const marked = controller.toggle(currentId);
        controller.notify(tr(marked ? 'toast.marked' : 'toast.unmarked'));
      };

      const clearAll = () => {
        if (!confirming) {
          setConfirming(true);
          return;
        }
        controller.clear();
        controller.notify(tr('toast.cleared'));
        setConfirming(false);
      };

      const rows = entries.map((entry, index) => h('div', {
        key: entry.sessionId,
        className: 'dmp-cfg-item smk-item',
        'data-session-mark': entry.sessionId,
      }, [
        h('span', { key: 'badge', className: 'dmp-badge' }, String(index + 1)),
        h('button', {
          key: 'title',
          type: 'button',
          className: 'dmp-cfg-name smk-open',
          title: tr('config.open'),
          onClick: () => controller.open(entry.sessionId),
        }, entry.title || entry.sessionId),
        h('span', {
          key: 'cwd',
          className: 'smk-cwd',
          title: entry.cwd || '',
        }, entry.cwd || ''),
        h('button', {
          key: 'remove',
          type: 'button',
          className: 'dmp-icon-btn',
          title: tr('config.remove'),
          'aria-label': tr('config.remove'),
          onClick: () => controller.toggle(entry.sessionId),
        }, '✕'),
      ]));

      const shortcutRows = controller.shortcutEntries().map((entry) => {
        const isRecording = recording === entry.id;
        const keys = Array.isArray(entry.keys) ? entry.keys.join('') : '';
        const bound = keys !== '' || entry.binding !== null;
        const children = [
          h('button', {
            key: 'keys',
            type: 'button',
            className: `dmp-key${isRecording ? ' dmp-key-recording' : ''}`,
            title: isRecording ? tr('shortcut.recordingHint') : tr('shortcut.record'),
            'aria-label': tr('shortcut.record'),
            'aria-pressed': isRecording ? 'true' : undefined,
            onClick: () => {
              setRecordError('');
              setRecording(isRecording ? null : entry.id);
            },
          }, isRecording ? tr('shortcut.recording') : (keys !== '' ? keys : (bound ? tr('shortcut.bound') : tr('shortcut.unbound')))),
        ];
        if (bound && !isRecording) {
          children.push(h('button', {
            key: 'clear',
            type: 'button',
            className: 'dmp-icon-btn',
            title: tr('shortcut.clear'),
            'aria-label': tr('shortcut.clear'),
            onClick: () => {
              const task = controller.clearShortcut(entry.id);
              if (task && typeof task.catch === 'function') task.catch(() => {});
            },
          }, '✕'));
        }
        if (entry.modified && !isRecording) {
          children.push(h('button', {
            key: 'reset',
            type: 'button',
            className: 'dmp-icon-btn',
            title: tr('shortcut.reset'),
            'aria-label': tr('shortcut.reset'),
            onClick: () => {
              const task = controller.resetShortcut(entry.id);
              if (task && typeof task.catch === 'function') task.catch(() => {});
            },
          }, '↺'));
        }
        return h('div', { key: entry.id, className: 'dmp-cfg-row smk-shortcut-row' }, [
          h('span', { key: 'label', className: 'dmp-cfg-label' }, tr(shortcutLabelKeys[entry.id] || 'config.shortcuts')),
          h('span', { key: 'keys', className: 'dmp-shortcut' }, children),
        ]);
      });

      return h('div', { 'data-dsh-nav-history': 'session-marks' }, [
        h('p', { key: 'hint', className: 'smk-hint' }, tr('config.hint')),
        h('div', { key: 'row-button-setting', className: 'dmp-cfg-row smk-setting-row' }, [
          h('span', { key: 'label', className: 'dmp-cfg-label' }, tr('config.showRowButton')),
          h(Switch, {
            key: 'switch',
            checked: controller.showRowButton(),
            label: tr('config.showRowButton'),
            onChange: (value) => controller.setShowRowButton(value),
          }),
        ]),
        h('p', { key: 'row-button-hint', className: 'dmp-hint' }, tr('config.showRowButtonHint')),
        h('div', { key: 'anchor-setting', className: 'dmp-cfg-row smk-setting-row' }, [
          h('span', { key: 'label', className: 'dmp-cfg-label' }, tr('config.anchor')),
          h('span', { key: 'options', className: 'smk-anchor-options' }, [
            h('button', {
              key: 'top',
              type: 'button',
              className: `smk-anchor-option${controller.anchor() === 'top' ? ' is-active' : ''}`,
              'aria-pressed': controller.anchor() === 'top' ? 'true' : 'false',
              onClick: () => controller.setAnchor('top'),
            }, tr('config.anchorTop')),
            h('button', {
              key: 'bottom',
              type: 'button',
              className: `smk-anchor-option${controller.anchor() === 'bottom' ? ' is-active' : ''}`,
              'aria-pressed': controller.anchor() === 'bottom' ? 'true' : 'false',
              onClick: () => controller.setAnchor('bottom'),
            }, tr('config.anchorBottom')),
          ]),
        ]),
        h('p', { key: 'anchor-hint', className: 'dmp-hint' }, tr('config.anchorHint')),
        h('div', { key: 'actions', className: 'smk-actions' }, [
          h('button', {
            key: 'toggle',
            type: 'button',
            className: 'dmp-primary',
            disabled: currentId === null,
            onClick: toggleCurrent,
          }, currentMarked ? tr('config.unmarkCurrent') : tr('config.markCurrent')),
          entries.length > 0 ? h('button', {
            key: 'clear',
            type: 'button',
            className: 'dmp-link',
            onClick: clearAll,
          }, confirming ? tr('config.clearConfirm') : tr('config.clear')) : null,
          h('span', { key: 'count', className: 'dmp-hint' }, countText),
        ]),
        entries.length === 0
          ? h('p', { key: 'empty', className: 'dmp-hint' }, tr('config.empty'))
          : h('div', { key: 'list', className: 'dmp-cfg-list' }, rows),
        h('div', { key: 'shortcuts', className: 'dmp-section smk-shortcuts' }, [
          h('div', { key: 'head', className: 'dmp-head' }, tr('config.shortcuts')),
          h('p', { key: 'hint', className: 'dmp-hint' }, tr('config.shortcutHint')),
          ...shortcutRows,
          recordError ? h('p', { key: 'error', className: 'dmp-error', role: 'status' }, recordError) : null,
        ]),
      ]);
    };
  }

  /** Hover action for one session row: a flag that toggles the mark. */
  function createSessionMarkRowButton(React, controller, t) {
    const h = React.createElement;

    return function SessionMarkRowButton(props) {
      const sessionId = props && typeof props.sessionId === 'string' ? props.sessionId : null;
      const marked = useMarked(React, controller, sessionId);
      if (!controller.showRowButton()) return null;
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
  function createSessionAttentionHud(React, controller, t) {
    const h = React.createElement;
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

    return function SessionAttentionHud() {
      const [, bump] = React.useState(0);
      const [left, setLeft] = React.useState(12);
      const [bottom, setBottom] = React.useState(48);
      const rootRef = React.useRef(null);
      React.useEffect(() => controller.subscribe(() => bump((value) => value + 1)), []);
      const picker = controller.getMarkPicker();
      const open = picker !== null;
      const anchor = controller.anchor();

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
          const composer = dom.querySelector('[data-composer-card]') || dom.querySelector('[data-composer-seat]');
          const bottomBar = dom.querySelector('[data-shell-bottom]');
          observe(sidebar);
          observe(composer);
          observe(bottomBar);
          const viewport = win && typeof win.innerHeight === 'number' ? win.innerHeight : 0;
          if (!composer || typeof composer.getBoundingClientRect !== 'function' || viewport <= 0) {
            setBottom(48);
            return;
          }
          const rect = composer.getBoundingClientRect();
          // A transient/hidden composer can report a stale or zero box during startup;
          // only trust a visible card in the lower part of the viewport.
          if (!(rect.width > 0 && rect.height > 0 && rect.bottom > viewport * 0.4)) {
            setBottom(48);
            return;
          }
          // The shell's bottom row (footer / status bar) is not part of the main area.
          let floor = viewport;
          if (bottomBar && typeof bottomBar.getBoundingClientRect === 'function') {
            const barRect = bottomBar.getBoundingClientRect();
            if (barRect && barRect.height > 0 && barRect.top > rect.bottom && barRect.top < viewport) {
              floor = barRect.top;
            }
          }
          if (!(floor > rect.bottom)) {
            setBottom(48);
            return;
          }
          // Center the 30px entry bar between the composer's bottom edge and the
          // main-area floor, then convert that center into a viewport-bottom offset.
          const center = (rect.bottom + floor) / 2;
          const raw = Math.round(viewport - center - 15);
          setBottom(Math.min(Math.max(8, raw), Math.max(8, viewport - 40)));
        };
        measure();
        // On desktop restart the shell, composer and footer can mount after this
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
          controller.closeMarkPicker();
        };
        dom.addEventListener('pointerdown', onPointerDown, true);
        return () => dom.removeEventListener('pointerdown', onPointerDown, true);
      }, [open]);

      React.useEffect(() => {
        if (!picker) return undefined;
        const dom = typeof document !== 'undefined' ? document : null;
        if (dom === null || typeof dom.addEventListener !== 'function') return undefined;
        const onKeyDown = (event) => {
          if (!event || event.defaultPrevented || event.isComposing) return;
          const plain = !event.ctrlKey && !event.altKey && !event.metaKey;
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            controller.closeMarkPicker();
            return;
          }
          if (event.key === 'ArrowUp') {
            event.preventDefault();
            event.stopPropagation();
            controller.moveMarkPicker(-1);
            return;
          }
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            event.stopPropagation();
            controller.moveMarkPicker(1);
            return;
          }
          if (!plain) return;
          if ((event.key === 's' || event.key === 'S') && !event.shiftKey) {
            event.preventDefault();
            event.stopPropagation();
            controller.toggleMarkPickerItem();
            return;
          }
          const numberIndex = pickerNumberIndex(event.key);
          if (numberIndex !== null) {
            event.preventDefault();
            event.stopPropagation();
            if (numberIndex < picker.items.length) controller.confirmMarkPickerNumber(event.key);
            return;
          }
          if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation();
            controller.confirmMarkPicker();
          }
        };
        dom.addEventListener('keydown', onKeyDown, true);
        return () => dom.removeEventListener('keydown', onKeyDown, true);
      }, [picker ? `${picker.index}:${picker.items.length}` : 'closed']);

      const entries = controller.attentionEntries();
      if (entries.length === 0 && !open) return null;
      const panelItems = picker ? picker.items : [];
      const panelIndex = picker ? picker.index : 0;
      const filterRow = h('div', { key: 'filters', className: 'smk-attn-filters' }, [
        h('button', {
          key: 'running',
          type: 'button',
          className: 'smk-attn-filter-pill',
          'data-filter': 'running',
          'aria-pressed': controller.includeRunning() ? 'true' : 'false',
          title: t('filter.running'),
          onClick: () => controller.setIncludeRunning(!controller.includeRunning()),
        }, [
          h('span', { key: 'icon', className: 'smk-attn-filter-ring', 'aria-hidden': 'true' }),
          h('span', { key: 'label' }, t('filter.runningShort')),
        ]),
        h('button', {
          key: 'completed',
          type: 'button',
          className: 'smk-attn-filter-pill',
          'data-filter': 'completed',
          'aria-pressed': controller.includeCompleted() ? 'true' : 'false',
          title: t('filter.completed'),
          onClick: () => controller.setIncludeCompleted(!controller.includeCompleted()),
        }, [
          completedDot('icon', 10),
          h('span', { key: 'label' }, t('filter.completedShort')),
        ]),
      ]);
      const list = panelItems.length === 0
        ? h('div', { key: 'empty', className: 'smk-attn-empty' }, t('attn.empty'))
        : h('div', { key: 'list', className: 'smk-picker-list', role: 'listbox' }, panelItems.map((entry, index) => h('button', {
          key: entry.sessionId,
          type: 'button',
          role: 'option',
          'aria-selected': index === panelIndex ? 'true' : 'false',
          className: `smk-picker-item${index === panelIndex ? ' smk-picker-item-active' : ''}`,
          onPointerDown: (event) => {
            if (event && typeof event.preventDefault === 'function') event.preventDefault();
          },
          onClick: () => controller.confirmMarkPicker(index),
        }, [
          h('span', { key: 'badge', className: 'smk-picker-badge' }, String(index + 1)),
          h('span', { key: 'title', className: 'smk-picker-item-title' }, entry.title || entry.sessionId),
          entry.marked ? h('span', {
            key: 'marked',
            className: 'smk-picker-mark',
            title: t('picker.marked'),
          }, '⚑') : null,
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
        ])));
      const markedCount = entries.filter((entry) => entry.marked).length;
      const completedCount = entries.filter((entry) => entry.completed).length;
      const runningCount = entries.filter((entry) => entry.running).length;
      const summary = String(t('attn.summary'))
        .replace('{marked}', String(markedCount))
        .replace('{running}', String(runningCount))
        .replace('{completed}', String(completedCount));
      const chip = (key, kind, count, label) => (count > 0 ? h('span', {
        key,
        className: `smk-attn-stat smk-attn-stat-${kind}`,
        'data-kind': kind,
        title: label,
      }, [
        kind === 'running'
          ? runningSpinner('icon', 10)
          : kind === 'completed'
            ? completedDot('icon', 10)
            : h('span', { key: 'glyph', 'aria-hidden': 'true' }, '⚑'),
        h('span', { key: 'count', className: 'smk-attn-stat-count' }, String(count)),
      ]) : null);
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
          type: 'button',
          className: 'smk-attn-toggle',
          title: summary,
          'aria-label': summary,
          onClick: () => controller.openMarkPicker(),
        }, [
          chip('marked', 'marked', markedCount, t('filter.marked')),
          chip('completed', 'completed', completedCount, t('picker.completed')),
          chip('running', 'running', runningCount, t('picker.running')),
        ]),
        open ? h('div', {
          key: 'panel',
          className: 'smk-attn-panel',
          role: 'dialog',
          'aria-label': t('picker.title'),
          'data-dsh-nav-history': 'attention-list',
        }, [
          h('div', { key: 'head', className: 'smk-picker-head' }, [
            h('span', { key: 'title', className: 'smk-picker-title' }, t('picker.title')),
            filterRow,
          ]),
          list,
          h('div', { key: 'hint', className: 'smk-picker-hint' }, t('picker.hint')),
        ]) : null,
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
      const toolStore = createToolStore([TOOL_NAV, TOOL_PRESETS, TOOL_MARKS]);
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

      const presets = createPresetController({
        ctx,
        t: presetT,
        isEnabled: () => toolStore.getEnabled(TOOL_PRESETS),
      });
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

      const NavBar = createNavBar(React, controller, fallbackT, navGate);
      const NavSettings = createNavHistorySettings(React, controller, fallbackT);
      const PresetSettings = createPresetSettingsBlock(React, presets, presetT);
      const PresetMenuSurface = createPresetMenuSection(React, presets, presetT);
      const PresetMenu = createToolGate(React, PresetMenuSurface, presetsGate);
      const PresetToastSurface = createPresetToast(React, presets);
      const PresetToast = createToolGate(React, PresetToastSurface, presetsGate);
      const MarkSettings = createSessionMarksSettings(React, marks, marksT, createPresetSwitch(React));
      const MarkMenuIcon = createSessionMarkMenuIcon(React);
      const MarkRowButton = createToolGate(React, createSessionMarkRowButton(React, marks, marksT), marksGate);
      const MarkIndicator = createToolGate(React, createSessionMarkIndicator(React, marks, marksT), marksGate);
      const MarkToast = createToolGate(React, createSessionMarkToast(React, marks), marksGate);
      const MarkAttentionHud = createToolGate(React, createSessionAttentionHud(React, marks, marksT), marksGate);

      const tools = [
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
          status: () => (countMarks() === 0 ? STATUS_NEEDS_CONFIG : STATUS_RUNNING),
          subscribe: (listener) => marks.subscribe(listener),
          Settings: MarkSettings,
        },
      ];

      const ToolsetCard = createToolsetCard(React, { tools, store: toolStore, t: fallbackT });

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
        disposers.push(installGated(navGate, () => installSequence([
          () => installMouseButtons(controller),
          () => installRepeatNavigation(ctx),
          () => installPageMessageNavigation(),
          () => registerShortcuts(ctx, controller, fallbackT),
        ])));
        disposers.push(installGated(
          presetsGate,
          () => registerPresetShortcuts(ctx.shortcuts, presets, presetT),
        ));
        disposers.push(installGated(
          marksGate,
          () => registerSessionMarkShortcuts(ctx.shortcuts, marks, marksT),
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
              toggle: () => {
                const sessionId = marks.currentSessionId();
                return sessionId === null ? false : marks.toggle(sessionId);
              },
              next: () => marks.openMarkPicker(),
              prev: () => marks.openMarkPicker(),
              attention: () => marks.openMarkPicker(),
              picker: () => marks.getMarkPicker(),
              pickerMove: (delta) => marks.moveMarkPicker(delta),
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
