import { TOOL_BASIC, TOOLS_KEY } from './constants.js';
import { loadToolState, saveToolState } from './storage.js';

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
export function createToolStore(toolIds) {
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
