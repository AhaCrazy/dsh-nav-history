/**
 * Session marks: a local, independent list of sessions the user wants to jump
 * between. This is deliberately separate from the third-party archive
 * manager's favorites; the plugin stays self-contained.
 */
export const SM_NS = 'session-marks';
export const SM_STORE_KEY = 'dsh.nav-history.marks.v1';
export const SM_VERSION = 1;
export const SM_MAX_MARKS = 200;

export const SM_TOGGLE_ID = 'nav-history.marks.toggle';
export const SM_NEXT_ID = 'nav-history.marks.next';
export const SM_PREV_ID = 'nav-history.marks.prev';
export const SM_ATTENTION_ID = 'nav-history.marks.attention';
export const SM_SHORTCUT_IDS = [SM_TOGGLE_ID, SM_NEXT_ID, SM_PREV_ID, SM_ATTENTION_ID];
export const SM_ATTENTION_HOLD_MS = 1000;
export const SM_REGIONS = ['page', 'editable'];
export const SM_TOAST_MS = 1800;
