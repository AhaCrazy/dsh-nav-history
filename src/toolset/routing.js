import {
  STATUS_DISABLED,
  STATUS_NEEDS_CONFIG,
  STATUS_RUNNING,
  STATUS_UNAVAILABLE,
} from './constants.js';

/** The card always opens on the toolset list; a tool page needs an explicit open. */
export const LIST_VIEW = Object.freeze({ kind: 'list' });

/**
 * Pure navigation reducer for the toolset card. Keeping it here (instead of in
 * the component) makes the two-state UI testable without a React renderer.
 */
export function nextView(view, action) {
  if (!action || typeof action !== 'object') return view;
  if (action.type === 'back') return LIST_VIEW;
  if (action.type === 'open' && typeof action.id === 'string' && action.id !== '') {
    return { kind: 'tool', id: action.id };
  }
  return view;
}

export function isToolView(view) {
  return Boolean(view && view.kind === 'tool' && typeof view.id === 'string');
}

/** Enabled state wins over the tool's own readiness: a disabled tool is just off. */
export function resolveStatus(tool, enabled) {
  if (!enabled) return STATUS_DISABLED;
  const status = tool && typeof tool.status === 'function' ? tool.status() : STATUS_RUNNING;
  return status || STATUS_RUNNING;
}

/** Locale key of a status label, so the card never hardcodes product copy. */
export function statusLabelKey(status) {
  if (status === STATUS_DISABLED) return 'tools.status.disabled';
  if (status === STATUS_NEEDS_CONFIG) return 'tools.status.needsConfig';
  if (status === STATUS_UNAVAILABLE) return 'tools.status.unavailable';
  return 'tools.status.running';
}

/** `{name}` placeholders are replaced by hand: no locale interpolation contract. */
export function formatText(t, key, values) {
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
