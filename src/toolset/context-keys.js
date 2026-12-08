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

const REPEATABLE_PAGE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown']);
const PAGE_LETTER_CODES = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'];

/** The open model menu and attention list interpret these unmodified keys locally. */
export function fixedPageKey(event) {
  if (!event || event.defaultPrevented || event.cancelBubble || event.isComposing || event.keyCode === 229
      || event.key === 'Dead' || event.key === 'Process' || event.getModifierState?.('AltGraph')
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;

  const code = event.code === 'Unidentified' ? '' : event.code;
  // A keypad digit can act as a navigation key when Num Lock is off.
  const key = code?.startsWith('Numpad') && event.key && event.key !== 'Unidentified' ? event.key : code || event.key;
  if (REPEATABLE_PAGE_KEYS.has(key)) return key;
  if (event.repeat) return null;
  if (key === 'Enter' || key === 'NumpadEnter') return 'Enter';
  if (key === 'Escape' || key === 'Esc') return 'Escape';
  if (key === 'KeyS' || key === 's' || key === 'S') return 's';
  const pageLetter = /^(?:Key)?([QWERTYUIOP])$/iu.exec(key);
  if (pageLetter) return pageLetter[1].toLowerCase();
  return /^(?:Digit|Numpad)?([0-9])$/u.exec(key)?.[1] ?? null;
}

const FIXED_KEY_LABELS = {
  ArrowLeft: '←',
  ArrowRight: '→',
  PageUp: 'PgUp',
  PageDown: 'PgDn',
};

/** Windows and macOS intercept global bindings before DOM keydown. While this
 * surface is in front, let the DOM receive any of its keys bound by the user. */
export function useFixedPageKeys(React, shortcuts, scope, count, t, surfaceRef, extra) {
  const maxDigits = scope === 'attention' ? 10 : 9;
  const limit = Math.min(Math.max(0, count || 0), maxDigits);
  const pageCount = scope === 'attention' ? Math.max(0, Math.floor(Number(extra?.pages) || 0)) : 0;
  const paged = pageCount > 1;
  const pageLetterCount = paged ? Math.min(pageCount, PAGE_LETTER_CODES.length) : 0;
  const instance = React.useId();
  const useLayoutEffect = React.useLayoutEffect ?? React.useEffect;
  useLayoutEffect(() => {
    if (!limit || shortcuts?.runtime !== 'desktop' || !['windows', 'macos'].includes(shortcuts.platform)
        || !shortcuts.registerFixed || !shortcuts.catalog) return undefined;
    const surface = surfaceRef.current;
    if (!surface) return undefined;
    const pageCodes = Array.from({ length: Math.min(limit, 9) }, (_, index) => `Digit${index + 1}`);
    if (limit >= 10) pageCodes.push('Digit0');
    if (scope === 'attention') pageCodes.push('KeyS');
    if (paged) {
      for (let index = 0; index < pageLetterCount; index += 1) pageCodes.push(PAGE_LETTER_CODES[index]);
      pageCodes.push('ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown');
    }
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
          id,
          label,
          group: 'menus',
          keys: overlaps.map((code) => FIXED_KEY_LABELS[code] || code.replace(/^(Digit|Key)/u, '')),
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
  }, [shortcuts, scope, limit, paged, pageLetterCount, t, surfaceRef, instance]);
}
