/** localStorage persistence for the independent session-mark list. */
import { SM_STORE_KEY } from './constants.js';
import { markEmptyState, normalizeMarkState } from './engine.js';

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

export { loadMarkState, saveMarkState };
