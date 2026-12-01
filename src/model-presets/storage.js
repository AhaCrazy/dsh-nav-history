/**
 * localStorage persistence. The document is validated on the way out through
 * `normalizePresetState`, so a hand-edited or future-version value never crashes the
 * plugin; it simply falls back to defaults.
 */
import { MP_STORE_KEY } from './constants.js';
import { normalizePresetState } from './engine.js';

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

export { presetReadRaw, loadPresetState, savePresetState };
