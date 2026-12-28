export const NS = 'nav-history';
export const PKG = 'dsh-nav-history';
export const VERSION = '1.5.2';
/** Prefix every shortcut title so the commands are easy to find in the shortcut list. */
export const LABEL_PREFIX = 'Nav History: ';
export const LIMIT = 100;
export const STORE_KEY = 'dsh.nav-history.v1';
export const SETTINGS_KEY = 'dsh.nav-history.settings.v1';
export const ENTRY_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** Bounded visible-entry count: at least the current page, at most a readable strip. */
export const MIN_VISIBLE = 1;
export const MAX_VISIBLE = 7;
export const DEFAULT_VISIBLE = 3;
/** Bounded per-entry width in CSS pixels, so one long title cannot swallow the strip. */
export const MIN_ENTRY_WIDTH = 64;
export const MAX_ENTRY_WIDTH = 320;
export const WIDTH_STEP = 8;
export const DEFAULT_ENTRY_WIDTH = 160;

// DSH 0.4 changed associated service keys; older hosts may omit the boot release.
const SESSION_STATUS_KEY = typeof window !== 'undefined' && window.__DSH_BOOT__?.release?.version?.startsWith('0.4.')
  ? 'uiSession:sessionStatus'
  : 'uiSession.sessionStatus';
export const INJECT = ['slots', 'locale', 'layout', 'uiWorkspace', 'sessions', 'workspaces', 'shortcuts', 'contextMenus', 'uiSession', SESSION_STATUS_KEY];

/**
 * Command ids follow `nav-history.<tool>.<action>`. The settings list sorts by
 * id, so the tool segment keeps every shortcut of one tool adjacent to the
 * others (navigation history first, then model presets).
 *
 * The two message commands keep their `history.*` segment even though the
 * always-on basic tool now owns and edits them: the id is the key for DSH's
 * stored bindings, so renaming would drop existing rebinds.
 */
export const COMMAND_IDS = {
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
export const LEGACY_COMMAND_IDS = {
  back: 'nav-history.back',
  forward: 'nav-history.forward',
  prevMessage: 'nav-history.prev-message',
  nextMessage: 'nav-history.next-message',
};
