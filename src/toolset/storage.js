import { TOOLS_KEY } from './constants.js';

/**
 * Raw enable map, or null when nothing was stored yet / storage is unusable.
 * Shape validation happens in the store, which knows the tool ids.
 */
export function loadToolState() {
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

export function saveToolState(state) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(TOOLS_KEY, JSON.stringify(state));
  } catch (error) {
    // storage quota / privacy mode: the toggle stays in memory for this session
  }
}
