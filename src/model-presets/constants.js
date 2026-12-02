/** Shared identifiers of the model-presets capability inside this bundle. */
export const MP_NS = 'model-presets';
/** localStorage key; bumped only when the stored shape changes incompatibly. */
export const MP_STORE_KEY = 'dsh.model-presets.v1';
export const MP_SLOT_MIN = 1;
export const MP_SLOT_MAX = 9;
export const MP_DEFAULT_REMEMBER = true;
export const MP_DEFAULT_TOAST = true;
/** Rows in the composer model menu and in the settings card share these slots. */
export const MP_SLOT_BADGES = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨'];
/** How long a switch confirmation stays on screen. */
export const MP_TOAST_MS = 1600;
/** Same two regions nav-history uses so shortcuts also fire from the composer. */
export const MP_REGIONS = ['page', 'editable'];
/** Physical-key defaults; users can rebind every one of them in Settings → Shortcuts. */
export const MP_MODIFIERS = ['alt', 'shift'];

/**
 * Host command id of one slot. Ids follow `nav-history.presets.<action>` so the
 * settings list (sorted by id) keeps the whole model-presets tool adjacent;
 * every dot-separated segment must start with a letter (host pattern
 * `/^[a-z][a-zA-Z0-9-]*(?:\.[a-zA-Z][a-zA-Z0-9-]*)+$/u`), so the slot number is
 * prefixed as `slotN`.
 */
export function presetCommandId(slot) {
  return `nav-history.presets.slot${Number(slot)}`;
}

/** Effort commands of the same tool. */
export const MP_EFFORT_UP_ID = 'nav-history.presets.effort.up';
export const MP_EFFORT_DOWN_ID = 'nav-history.presets.effort.down';

/** Opens DSH's native composer model menu, where the preset rows live. */
export const MP_MODEL_MENU_ID = 'nav-history.presets.model-menu';

/** Ids used before the per-tool prefix: their stored overrides are migrated once. */
export function legacyPresetCommandId(slot) {
  return `nav-history.preset.slot${Number(slot)}`;
}

export const MP_LEGACY_EFFORT_UP_ID = 'nav-history.effort.up';
export const MP_LEGACY_EFFORT_DOWN_ID = 'nav-history.effort.down';
