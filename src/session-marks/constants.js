/**
 * Session marks: a local, independent list of sessions the user wants to jump
 * between. This is deliberately separate from the third-party archive
 * manager's favorites; the plugin stays self-contained.
 */
export const SM_NS = 'session-marks';
export const SM_STORE_KEY = 'dsh.nav-history.marks.v1';
export const SM_VERSION = 1;
export const SM_MAX_MARKS = 200;
export const SM_PAGE_SIZE = 10;
export const SM_PAGE_KEYS = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];

export const SM_TOGGLE_ID = 'nav-history.marks.toggle';
export const SM_ATTENTION_ID = 'nav-history.marks.attention';
export const SM_SHORTCUT_IDS = [SM_TOGGLE_ID, SM_ATTENTION_ID];
export const SM_REGIONS = ['page', 'editable'];
export const SM_TOAST_MS = 1800;
