import { COMMAND_IDS } from '../constants.js';

const shortcutModifiers = ['control', 'alt', 'shift', 'meta'];
const shortcutSymbols = { control: 'Ctrl', alt: 'Alt', shift: 'Shift', meta: 'Meta' };
const macShortcutSymbols = { control: '⌃', alt: '⌥', shift: '⇧', meta: '⌘' };
const shortcutCodeNames = {
  PageUp: 'PgUp', PageDown: 'PgDn', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\',
  Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Escape: 'Esc',
};

function keycapsFor(binding, platform) {
  if (!binding) return [];
  const symbols = platform === 'macos' ? macShortcutSymbols : shortcutSymbols;
  const name = (code) => shortcutCodeNames[code] || code.replace(/^(Key|Digit)/, '');
  const keys = [...binding.modifiers.map((modifier) => symbols[modifier]), name(binding.code)];
  const parts = platform === 'macos' ? keys : keys.flatMap((key, i) => i ? ['+', key] : [key]);
  if (binding.secondCode) parts.push(name(binding.secondCode));
  return parts;
}

function bindingsOverlap(left, right) {
  if (!left || !right || left.modifiers.length !== right.modifiers.length
      || !left.modifiers.every((modifier) => right.modifiers.includes(modifier))) return false;
  const common = (code) => code === right.code || code === right.secondCode;
  return left.secondCode && right.secondCode ? common(left.code) && common(left.secondCode)
    : common(left.code) || Boolean(left.secondCode && common(left.secondCode));
}

/** DSH owns global bindings. Supplement its catalog for physical keys it cannot register. */
export function createShortcutPreferences(shortcuts) {
  const platform = shortcuts?.platform || 'windows';
  const runtime = shortcuts?.runtime || 'desktop';
  const profile = `${runtime}:${platform}`;
  const prefix = `dsh.nav-history.shortcuts.v1.${profile}.`;
  const listeners = new Set();
  const pendingLocal = new Set();
  const cachedLocal = new Map();
  const fallbacks = new Map([
    [COMMAND_IDS.prevMessage, { code: 'PageUp', modifiers: ['control'] }],
    [COMMAND_IDS.nextMessage, { code: 'PageDown', modifiers: ['control'] }],
  ]);
  if (runtime === 'web' || platform === 'linux') {
    fallbacks.set(COMMAND_IDS.prevSession, { code: 'ArrowUp', modifiers: ['control'] });
    fallbacks.set(COMMAND_IDS.nextSession, { code: 'ArrowDown', modifiers: ['control'] });
  }
  if (runtime === 'web') fallbacks.set(COMMAND_IDS.focusInput, { code: 'KeyI', modifiers: ['alt'] });
  let recorders = 0;
  let nativeRecording = Promise.resolve();

  const hostRows = () => shortcuts?.catalog?.getSnapshot?.() || [];
  const hostConfig = () => shortcuts?.config?.getSnapshot?.();
  const ready = () => {
    const status = hostConfig()?.status;
    return !status || status === 'ready';
  };
  const publish = () => { for (const listener of [...listeners]) listener(); };

  function readStored(id) {
    try {
      const raw = localStorage.getItem(prefix + id);
      if (raw === null) return undefined;
      const binding = JSON.parse(raw);
      if (binding === null) return null;
      if (!binding || typeof binding.code !== 'string' || !Array.isArray(binding.modifiers)
          || !binding.modifiers.every((name) => shortcutModifiers.includes(name)) || binding.secondCode) return undefined;
      return binding;
    } catch { return undefined; }
  }

  function readLocal(id) {
    if (!cachedLocal.has(id)) cachedLocal.set(id, readStored(id));
    return cachedLocal.get(id);
  }

  function writeLocal(id, binding) {
    if (binding === undefined && readLocal(id) === undefined) return;
    if (binding === undefined) localStorage.removeItem(prefix + id);
    else localStorage.setItem(prefix + id, JSON.stringify(binding));
    cachedLocal.set(id, binding);
  }

  function current(id) {
    const row = hostRows().find((item) => item.id === id);
    if (!row) return { id, binding: null, modified: false, local: false, keys: [], available: false };
    // Explicit native overrides (including null) always supersede the plugin default.
    if (row.modified || row.binding || !fallbacks.has(id)) return { ...row, local: false, available: ready() };
    const override = readLocal(id);
    const binding = override === undefined ? fallbacks.get(id) : override;
    return { ...row, binding, keys: keycapsFor(binding, platform), modified: override !== undefined, local: true, available: ready() };
  }

  function conflictNames(id, binding) {
    if (!binding) return [];
    const names = new Set();
    for (const row of hostRows()) {
      if (row.id === id) continue;
      const effective = fallbacks.has(row.id) ? current(row.id) : row;
      if (bindingsOverlap(binding, effective.binding)) names.add(row.label || row.id);
    }
    for (const row of shortcuts?.fixedCatalog?.getSnapshot?.() || []) {
      if (row.bindings.some((reserved) => bindingsOverlap(binding, reserved))) names.add(row.label || row.id);
    }
    return [...names];
  }

  function entry(id) {
    const row = current(id);
    if (!row.binding || !row.available) return row;
    if (row.local) return { ...row, conflicts: conflictNames(id, row.binding) };
    if (!row.conflicts?.length) return row;
    const rows = [...hostRows(), ...(shortcuts.fixedCatalog?.getSnapshot?.() || [])];
    return { ...row, conflicts: row.conflicts.map((other) => rows.find((item) => item.id === other)?.label || other) };
  }

  function describe(id, candidate) {
    if (!candidate || typeof candidate.code !== 'string' || !Array.isArray(candidate.modifiers)) return null;
    const binding = { ...candidate, modifiers: shortcutModifiers.filter((name) => candidate.modifiers.includes(name)) };
    const pageKey = (id === COMMAND_IDS.prevMessage || id === COMMAND_IDS.nextMessage) && /^Page(?:Up|Down)$/.test(binding.code);
    const ownDefault = !binding.secondCode && bindingsOverlap(binding, fallbacks.get(id));
    if (pageKey || ownDefault) {
      return { binding, local: true, issue: binding.secondCode ? 'unsupported-key' : null, conflicts: conflictNames(id, binding) };
    }
    let result;
    try { result = shortcuts?.describeBinding?.(binding); } catch { return null; }
    if (!result?.binding) return null;
    return { binding: result.binding, local: false, issue: result.issue || null, conflicts: conflictNames(id, result.binding) };
  }

  async function hostEdit(edit) {
    const revision = hostConfig()?.revision;
    if (!revision || !shortcuts?.edit) return { status: 'not-ready' };
    return shortcuts.edit(edit, revision);
  }

  // Stage a supplemental value while a native override still masks it. If the
  // revision check fails, roll back only our own write, preserving later edits.
  async function localEdit(id, next, nativeEdit) {
    if (pendingLocal.has(id)) return { status: 'stale' };
    const previous = readLocal(id);
    pendingLocal.add(id);
    try {
      writeLocal(id, next);
      const result = nativeEdit ? await hostEdit(nativeEdit) : { status: 'saved' };
      if (result.status !== 'saved' && JSON.stringify(readStored(id)) === JSON.stringify(next)) writeLocal(id, previous);
      return result;
    } catch {
      if (JSON.stringify(readStored(id)) === JSON.stringify(next)) {
        try { writeLocal(id, previous); } catch { /* storage remains unavailable */ }
      }
      return { status: 'write-failed' };
    } finally {
      pendingLocal.delete(id);
      publish();
    }
  }

  async function set(id, candidate) {
    if (!current(id).available) return { status: 'not-ready' };
    const info = candidate && describe(id, candidate);
    if (candidate && (!info || info.issue || info.conflicts.length)) return { status: 'conflict', issue: info?.issue, conflicts: info?.conflicts || [] };
    const binding = info?.binding || null;
    if (info?.local) {
      const row = hostRows().find((item) => item.id === id);
      const next = bindingsOverlap(binding, fallbacks.get(id)) ? undefined : binding;
      return localEdit(id, next, row?.modified ? { type: 'reset', id } : null);
    }
    return localEdit(id, undefined, { type: 'set', id, binding });
  }

  function reset(id) {
    if (!current(id).available) return Promise.resolve({ status: 'not-ready' });
    const localDefault = fallbacks.get(id);
    if (localDefault) {
      const conflicts = conflictNames(id, localDefault);
      if (conflicts.length) return Promise.resolve({ status: 'conflict', conflicts });
    }
    const native = !localDefault || hostRows().find((row) => row.id === id)?.modified;
    return localEdit(id, undefined, native ? { type: 'reset', id } : null);
  }

  function hostChanged() {
    // A rebind/clear in DSH's own settings replaces an earlier Page-key override.
    for (const id of [COMMAND_IDS.prevMessage, COMMAND_IDS.nextMessage]) {
      if (!pendingLocal.has(id) && hostRows().some((row) => row.id === id && row.modified)) {
        try { writeLocal(id, undefined); } catch { /* the native binding still takes precedence */ }
      }
    }
    publish();
  }
  const unsubscribe = shortcuts?.catalog?.subscribe?.(hostChanged);
  const unsubscribeFixed = shortcuts?.fixedCatalog?.subscribe?.(publish);
  const storageChange = (event) => {
    if (event.key === null) {
      cachedLocal.clear();
    } else {
      if (!event.key?.startsWith(prefix)) return;
      const id = event.key.slice(prefix.length);
      if (!fallbacks.has(id)) return;
      cachedLocal.delete(id);
    }
    publish();
  };
  const win = typeof window === 'undefined' ? null : window;
  win?.addEventListener?.('storage', storageChange);
  hostChanged();
  function recording(active) {
    const previous = recorders;
    recorders = Math.max(0, recorders + (active ? 1 : -1));
    if (Boolean(previous) !== Boolean(recorders) && shortcuts?.recording) {
      const enable = recorders > 0;
      nativeRecording = nativeRecording.catch(() => {}).then(() => shortcuts.recording(enable));
    }
    return nativeRecording;
  }
  return {
    entry, candidate: current, describe, set, reset, recording,
    isRecording: () => recorders > 0,
    allowsPlain: () => runtime === 'desktop' && platform !== 'linux',
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    dispose() {
      unsubscribe?.();
      unsubscribeFixed?.();
      win?.removeEventListener?.('storage', storageChange);
      if (recorders > 0) { recorders = 1; Promise.resolve(recording(false)).catch(() => {}); }
      listeners.clear();
    },
  };
}
