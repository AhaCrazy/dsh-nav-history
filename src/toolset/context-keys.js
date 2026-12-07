const HIDDEN_SHORTCUT_SURFACE = 'dialog:not([open]), dialog:not([open]) *, [hidden], [hidden] *, '
  + '[aria-hidden="true"], [aria-hidden="true"] *, [inert], [inert] *';
export const SHORTCUT_OVERLAY = ':is(dialog[open], [role="dialog"], [role="alertdialog"], [aria-modal="true"], '
  + `[role="menu"], [data-shortcut-modal="shortcut-edit"]):not(${HIDDEN_SHORTCUT_SURFACE})`;

/** A newly opened menu or dialog takes local input away from the surface beneath it. */
export function pageOwnsKeys(surface, event) {
  if (surface?.isConnected === false || surface?.matches?.(HIDDEN_SHORTCUT_SURFACE)) return false;
  const doc = surface?.ownerDocument ?? event?.target?.ownerDocument ?? globalThis.document;
  const layers = doc?.querySelectorAll?.(SHORTCUT_OVERLAY);
  const top = layers?.[layers.length - 1];
  if (!top) return true;
  const owner = surface?.closest?.(SHORTCUT_OVERLAY);
  const targetLayer = event?.target?.closest?.(SHORTCUT_OVERLAY);
  return owner === top && (!targetLayer || targetLayer === owner || targetLayer.contains?.(owner));
}

/** The open model menu and attention list interpret these unmodified keys locally. */
export function fixedPageKey(event) {
  if (!event || event.defaultPrevented || event.cancelBubble || event.isComposing || event.keyCode === 229
      || event.key === 'Dead' || event.key === 'Process' || event.getModifierState?.('AltGraph')
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;

  const code = event.code === 'Unidentified' ? '' : event.code;
  // A keypad digit can act as a navigation key when Num Lock is off.
  const key = code?.startsWith('Numpad') && event.key && event.key !== 'Unidentified' ? event.key : code || event.key;
  if (key === 'ArrowUp' || key === 'ArrowDown') return key;
  if (event.repeat) return null;
  if (key === 'Enter' || key === 'NumpadEnter') return 'Enter';
  if (key === 'Escape' || key === 'Esc') return 'Escape';
  if (key === 'KeyS' || key === 's' || key === 'S') return 's';
  return /^(?:Digit|Numpad)?([1-9])$/u.exec(key)?.[1] ?? null;
}

/** Windows and macOS intercept global bindings before DOM keydown. While this
 * surface is in front, let the DOM receive any of its keys bound by the user. */
export function useFixedPageKeys(React, shortcuts, scope, count, t, surfaceRef) {
  const limit = Math.min(count, 9);
  const instance = React.useId();
  const useLayoutEffect = React.useLayoutEffect ?? React.useEffect;
  useLayoutEffect(() => {
    if (!limit || shortcuts?.runtime !== 'desktop' || !['windows', 'macos'].includes(shortcuts.platform)
        || !shortcuts.registerFixed || !shortcuts.catalog) return undefined;
    const surface = surfaceRef.current;
    if (!surface) return undefined;
    const pageCodes = Array.from({ length: limit }, (_, index) => `Digit${index + 1}`);
    if (scope === 'attention') pageCodes.push('KeyS');
    const id = `nav-history.${scope}.fixed-${instance.replace(/[^a-zA-Z0-9-]/gu, '')}`;
    const label = () => t(scope === 'attention' ? 'picker.title' : 'presets.title');
    let overlaps = [];
    let registered = '';
    let release;
    const update = () => {
      const wanted = overlaps.length && pageOwnsKeys(surface) ? overlaps.join(' ') : '';
      if (wanted === registered) return;
      // registerFixed and its disposer both publish a new shortcut catalog synchronously.
      registered = wanted;
      release?.();
      release = undefined;
      if (wanted) {
        release = shortcuts.registerFixed({
          id, label, group: 'menus', keys: overlaps.map((code) => code.replace(/^(Digit|Key)/u, '')),
          bindings: overlaps.map((code) => ({ code, modifiers: [] })),
        });
      }
    };
    const observer = typeof MutationObserver === 'function' ? new MutationObserver(update) : null;
    const sync = () => {
      const used = new Set();
      for (const { binding, issue } of shortcuts.catalog.getSnapshot()) {
        if (!binding || binding.modifiers.length || issue) continue;
        used.add(binding.code);
        if (binding.secondCode) used.add(binding.secondCode);
      }
      const next = pageCodes.filter((code) => used.has(code));
      if (!overlaps.length && next.length && surface.ownerDocument?.documentElement) {
        observer?.observe(surface.ownerDocument.documentElement, { childList: true, subtree: true, attributes: true,
          attributeFilter: ['role', 'aria-modal', 'open', 'hidden', 'aria-hidden', 'inert', 'data-shortcut-modal'] });
      } else if (!next.length) observer?.disconnect();
      overlaps = next;
      update();
    };
    const off = shortcuts.catalog.subscribe(sync);
    sync();
    return () => { off(); observer?.disconnect(); release?.(); };
  }, [shortcuts, scope, limit, t, surfaceRef, instance]);
}
