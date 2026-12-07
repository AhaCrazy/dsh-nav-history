import { COMMAND_IDS, LABEL_PREFIX, LEGACY_COMMAND_IDS } from './constants.js';
import { navigateUserMessage } from './conversation.js';
import { migrateLegacyCommandIds } from './shortcut-migration.js';
import { SHORTCUT_OVERLAY } from './toolset/context-keys.js';

function installMouseButtons(controller) {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {};
  const onDown = (event) => {
    if (event.button === 3 || event.button === 4) {
      try {
        event.preventDefault();
      } catch (error) {
        // ignore
      }
    }
  };
  const onUp = (event) => {
    if (event.button === 3) {
      try {
        event.preventDefault();
      } catch (error) {
        // ignore
      }
      controller.back();
    } else if (event.button === 4) {
      try {
        event.preventDefault();
      } catch (error) {
        // ignore
      }
      controller.forward();
    }
  };
  window.addEventListener('mousedown', onDown, true);
  window.addEventListener('mouseup', onUp, true);
  return () => {
    window.removeEventListener('mousedown', onDown, true);
    window.removeEventListener('mouseup', onUp, true);
  };
}

/** Keep the command editable if a different extension already owns its default on one profile. */
export function registerPluginShortcut(shortcuts, definition) {
  const defaults = { ...definition.defaults };
  for (;;) {
    try {
      return shortcuts.register({ ...definition, defaults });
    } catch (error) {
      const profile = /^Conflicting shortcut defaults: .* \((desktop:(?:windows|macos|linux)|web:(?:windows|macos|linux))\)$/u.exec(error?.message)?.[1];
      if (!profile || !Object.hasOwn(defaults, profile)) throw error;
      delete defaults[profile];
    }
  }
}

function registerShortcuts(ctx, controller, t, preferences) {
  const shortcuts = ctx.shortcuts;
  if (!shortcuts || typeof shortcuts.register !== 'function') return () => {};
  const disposers = [];
  const bindings = [
    {
      id: COMMAND_IDS.back,
      labelKey: 'back',
      aliases: ['back', 'go back', 'previous page', 'nav history back'],
      win: { code: 'ArrowLeft', modifiers: ['alt'] },
      mac: { code: 'BracketLeft', modifiers: ['primary'] },
      run: () => controller.back(),
    },
    {
      id: COMMAND_IDS.forward,
      labelKey: 'forward',
      aliases: ['forward', 'go forward', 'next page', 'nav history forward'],
      win: { code: 'ArrowRight', modifiers: ['alt'] },
      mac: { code: 'BracketRight', modifiers: ['primary'] },
      run: () => controller.forward(),
    },
    {
      id: COMMAND_IDS.prevMessage,
      labelKey: 'prevMessage',
      aliases: ['previous message', 'prev message', '上一条用户消息', '上一条消息', 'nav history previous message'],
      defaults: {},
      run: () => navigateUserMessage('up'),
    },
    {
      id: COMMAND_IDS.nextMessage,
      labelKey: 'nextMessage',
      aliases: ['next message', '下一条用户消息', '下一条消息', 'nav history next message'],
      defaults: {},
      run: () => navigateUserMessage('down'),
    },
  ];
  for (const binding of bindings) {
    const defaults = binding.defaults || {
      'desktop:windows': binding.win,
      'desktop:macos': binding.mac,
    };
    try {
      disposers.push(
        registerPluginShortcut(shortcuts, {
          id: binding.id,
          label: () => `${LABEL_PREFIX}${t(binding.labelKey)}`,
          aliases: binding.aliases,
          defaults,
          regions: ['page', 'editable'],
          modals: [],
          resolve: (context) => shortcutContextAllowsNavigation(preferences, context)
            ? { status: 'handled', run: binding.run }
            : { status: 'pass' },
        }),
      );
    } catch (error) {
      console.warn(`[nav-history] shortcut ${binding.id} registration failed:`, error);
    }
  }
  /* One-time copy of overrides saved under the pre-tool-prefix ids. */
  disposers.push(migrateLegacyCommandIds(shortcuts, [
    [LEGACY_COMMAND_IDS.back, COMMAND_IDS.back],
    [LEGACY_COMMAND_IDS.forward, COMMAND_IDS.forward],
    [LEGACY_COMMAND_IDS.prevMessage, COMMAND_IDS.prevMessage],
    [LEGACY_COMMAND_IDS.nextMessage, COMMAND_IDS.nextMessage],
  ]));
  return () => {
    for (const dispose of disposers) {
      try {
        dispose();
      } catch (error) {
        // ignore
      }
    }
  };
}

const REPEAT_INTERVAL_MS = 90;
const NAV_MESSAGE_DIRECTIONS = new Map([[COMMAND_IDS.prevMessage, 'up'], [COMMAND_IDS.nextMessage, 'down']]);
const NAV_SHORTCUT_CAPTURE = { capture: true };
const shortcutCompositions = new WeakMap();

/** Native repeats have no isComposing flag. All listeners in a document share its composition state. */
function observeShortcutComposition(doc) {
  if (!doc?.addEventListener) return () => {};
  let state = shortcutCompositions.get(doc);
  if (!state) {
    state = { active: false, users: 0 };
    const start = () => { state.active = true; };
    const end = () => { state.active = false; };
    doc.addEventListener('compositionstart', start, NAV_SHORTCUT_CAPTURE);
    doc.addEventListener('compositionend', end, NAV_SHORTCUT_CAPTURE);
    const view = doc.defaultView ?? window;
    view.addEventListener?.('blur', end);
    state.dispose = () => {
      doc.removeEventListener('compositionstart', start, NAV_SHORTCUT_CAPTURE);
      doc.removeEventListener('compositionend', end, NAV_SHORTCUT_CAPTURE);
      view.removeEventListener?.('blur', end);
      shortcutCompositions.delete(doc);
    };
    shortcutCompositions.set(doc, state);
  }
  state.users += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--state.users === 0) state.dispose();
  };
}

/** Desktop's priority bindings bypass their declared regions and modals before resolve(). */
export function shortcutContextAllowsNavigation(preferences, context = {}) {
  if (preferences?.isRecording?.() || context?.region === 'terminal' || context?.modal != null) return false;
  const doc = context?.target?.ownerDocument ?? (typeof document === 'undefined' ? null : document);
  if (shortcutCompositions.get(doc)?.active || context?.target?.closest?.('.xterm')) return false;
  for (let active = doc?.activeElement; active; active = active.shadowRoot?.activeElement) {
    if (active.closest?.('.xterm')) return false;
  }
  return !doc?.querySelector?.(SHORTCUT_OVERLAY);
}

function shortcutInputGuarded(input) {
  return !input || input.defaultPrevented || input.isComposing || input.composing || input.keyCode === 229
    || input.key === 'Dead' || input.key === 'Process' || input.getModifierState?.('AltGraph');
}

function bindingMatchesInput(binding, input) {
  if (!binding) return false;
  const sameKeys = binding.code === input.code && binding.secondCode === input.secondCode;
  const reversedPair = binding.secondCode !== undefined && binding.secondCode === input.code && binding.code === input.secondCode;
  if (!sameKeys && !reversedPair) return false;
  const modifiers = ['control', 'alt', 'shift', 'meta'].filter((name) => input[name]);
  const expected = binding.modifiers || [];
  return modifiers.length === expected.length && modifiers.every((name) => expected.includes(name));
}

function shortcutEntryMatches(entry, input) {
  return entry && entry.available !== false && !entry.issue && !entry.conflicts?.length
    && bindingMatchesInput(entry.binding, input);
}

function makeMessageRepeatGate() {
  let lastAt = -Infinity;
  return (repeat) => {
    const now = Date.now();
    if (repeat && now - lastAt < REPEAT_INTERVAL_MS) return false;
    lastAt = now;
    return true;
  };
}

/** Single physical keys which the host cannot register. Actions are keyed by command id. */
export function installLocalShortcutKeys(preferences, actions, { repeat = false } = {}) {
  if (typeof window === 'undefined' || !window.addEventListener || !preferences?.entry) return () => {};
  const view = window;
  const commands = Object.entries(actions);
  const allowRepeat = makeMessageRepeatGate();
  const offComposition = observeShortcutComposition(typeof document === 'undefined' ? null : document);
  let deadKey = false;
  const resetDeadKey = () => { deadKey = false; };
  const onKeyDown = (event) => {
    const afterDeadKey = deadKey;
    deadKey = event.key === 'Dead';
    if (afterDeadKey || shortcutInputGuarded(event)) return;
    const input = { code: event.code, control: event.ctrlKey, alt: event.altKey, shift: event.shiftKey, meta: event.metaKey };
    for (const [id, run] of commands) {
      if (preferences.candidate) {
        const candidate = preferences.candidate(id);
        if (candidate?.local === false || !bindingMatchesInput(candidate?.binding, input)) continue;
      }
      const entry = preferences.entry(id);
      if (!entry?.local || !shortcutEntryMatches(entry, input)) continue;
      const target = event.composedPath?.().find((node) => node?.closest) ?? event.target;
      if (!shortcutContextAllowsNavigation(preferences, { target })) return;
      event.preventDefault();
      event.stopPropagation();
      if ((!event.repeat || repeat) && allowRepeat(event.repeat)) run();
      return;
    }
  };
  view.addEventListener('keydown', onKeyDown, NAV_SHORTCUT_CAPTURE);
  view.addEventListener('blur', resetDeadKey);
  return () => {
    view.removeEventListener('keydown', onKeyDown, NAV_SHORTCUT_CAPTURE);
    view.removeEventListener('blur', resetDeadKey);
    offComposition();
  };
}

/** Pure classifier of the original defaults. Runtime dispatch reads the effective bindings. */
function messagePageDirection(event) {
  if (shortcutInputGuarded(event) || !event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return null;
  if (event.code === 'PageUp') return 'up';
  if (event.code === 'PageDown') return 'down';
  return null;
}

function installPageMessageNavigation(preferences) {
  return installLocalShortcutKeys(preferences, {
    [COMMAND_IDS.prevMessage]: () => navigateUserMessage('up'),
    [COMMAND_IDS.nextMessage]: () => navigateUserMessage('down'),
  }, { repeat: true });
}

/** Classify an exact, active host-managed message binding on repeated input. */
export function repeatDirection(rows, input) {
  if (input?.kind !== 'keyboard' || input.repeat !== true || shortcutInputGuarded(input)) return null;
  for (const row of Array.isArray(rows) ? rows : []) {
    const direction = NAV_MESSAGE_DIRECTIONS.get(row?.id);
    if (direction && !row.local && shortcutEntryMatches(row, input)) return direction;
  }
  return null;
}

/** DSH consumes repeated host bindings without running their command. Only one adapter owns each repeat. */
export function installRepeatNavigation(ctx, preferences) {
  if (typeof window === 'undefined' || !ctx?.shortcuts) return () => {};
  const shortcuts = ctx.shortcuts;
  const allowRepeat = makeMessageRepeatGate();
  const handle = (input, context, consume) => {
    if (input?.kind !== 'keyboard' || !input.repeat || shortcuts.config?.getSnapshot?.()?.status === 'loading') return;
    const rows = preferences?.entry
      ? Array.from(NAV_MESSAGE_DIRECTIONS.keys(), (id) => ({ ...preferences.entry(id), id }))
      : shortcuts.catalog?.getSnapshot?.();
    const direction = repeatDirection(rows, input);
    if (!direction || !shortcutContextAllowsNavigation(preferences, context)) return;
    consume?.();
    if (allowRepeat(true)) navigateUserMessage(direction);
  };
  const keyboard = window.dshDesktop?.keyboard;
  if (keyboard?.subscribe && shortcuts.runtime !== 'web' && shortcuts.platform !== 'linux') {
    const unsubscribe = keyboard.subscribe((input) => {
      if (input.revision === shortcuts.config?.getSnapshot?.()?.revision) handle(input);
    });
    const offComposition = observeShortcutComposition(typeof document === 'undefined' ? null : document);
    return () => { unsubscribe(); offComposition(); };
  }
  // Web and Linux deliver configurable shortcuts after the focused control has handled the DOM event.
  return shortcuts.observeFixedInput?.((input) => {
    if (input.type === 'keydown') handle({ ...input.gesture, kind: 'keyboard' }, input.context, input.consume);
  }) ?? (() => {});
}

/** Explain a binding in the editor using the same command names as DSH settings. */
export function describeShortcutEdit(shortcuts, binding, commandId) {
  if (!shortcuts || typeof shortcuts.describeBinding !== 'function') return null;
  try {
    const info = shortcuts.describeBinding(binding);
    if (!commandId || !info?.conflicts?.length) return info;
    const labels = new Map();
    for (const catalog of [shortcuts.catalog, shortcuts.fixedCatalog]) {
      for (const row of catalog?.getSnapshot?.() || []) labels.set(row.id, row.label);
    }
    const conflicts = info.conflicts.filter((id) => id !== commandId);
    return { ...info, conflicts: conflicts.map((id) => labels.get(id) || id) };
  } catch (error) {
    return null;
  }
}

export { installMouseButtons, installPageMessageNavigation, messagePageDirection, registerShortcuts };
