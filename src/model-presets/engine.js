/**
 * Pure logic for stored presets, remembered efforts and the directory-sync
 * decision. Nothing here touches React, the DOM, localStorage or Cordis, so the
 * whole table is directly unit-testable with `node --test`.
 */
import { MP_DEFAULT_REMEMBER, MP_DEFAULT_TOAST, MP_SLOT_MAX, MP_SLOT_MIN } from './constants.js';
import { defaultEffort, effectiveEffort, isNonEmptyString, routeKey } from './utils.js';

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

export {
  presetEmptyState,
  presetSlotKey,
  normalizePreset,
  normalizePresetState,
  firstEmptyPresetSlot,
  nextAppendSlot,
  compactPresetSlots,
  orderedPresetSlots,
  neighborSlot,
  swapPresetSlots,
  setPreset,
  removePresetSlot,
  clearPresets,
  matchPresetSlot,
  nudgeEffort,
  decidePresetSync,
};
