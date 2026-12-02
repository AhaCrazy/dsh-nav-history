/**
 * Model-preset shortcut commands. Every command is an ordinary editable DSH
 * shortcut, so it appears in Settings → Shortcuts, can be rebound or cleared
 * there, and follows the device's binding file like the rest of the app.
 *
 * Slot commands exist only for slots that hold a preset: the catalog is kept in
 * step with the controller, so an empty slot never shows a shortcut row and a
 * removed slot disappears from Settings → Shortcuts immediately.
 */
import { LABEL_PREFIX } from '../constants.js';
import { migrateLegacyCommandIds } from '../shortcut-migration.js';
import {
  MP_EFFORT_DOWN_ID,
  MP_EFFORT_UP_ID,
  MP_LEGACY_EFFORT_DOWN_ID,
  MP_LEGACY_EFFORT_UP_ID,
  MP_MODEL_MENU_ID,
  MP_MODIFIERS,
  MP_REGIONS,
  presetCommandId,
} from './constants.js';
import { installCaretTracking, returnToComposer } from './caret.js';
import { orderedPresetSlots } from './engine.js';
import { slotBadge } from './utils.js';

/**
 * Command ids must satisfy the host's pattern
 * `/^[a-z][a-zA-Z0-9-]*(?:\.[a-zA-Z][a-zA-Z0-9-]*)+$/u`: every dot-separated
 * segment starts with a letter. A digit-leading segment (e.g. "...preset.1")
 * makes the whole catalog fail validation in the desktop bridge, which marks
 * the shortcut configuration unreadable and disables EVERY configurable
 * shortcut - so slots are named "slot1".."slot9".
 */

/** Physical default for one command: Alt+Shift+<code> on both desktop systems. */
function presetDefaultBinding(code) {
  return {
    'desktop:windows': { code, modifiers: MP_MODIFIERS.slice() },
    'desktop:macos': { code, modifiers: MP_MODIFIERS.slice() },
  };
}

/**
 * Browser default for a slot: Ctrl+Alt+<code> (Command+Option on macOS). The
 * host only admits a two-modifier browser chord that includes the platform
 * primary (Ctrl/Cmd), and Alt+Shift alone is the OS input-language chord, so
 * the desktop Alt+Shift default cannot be reused on the web runtime.
 */
function presetWebBinding(code) {
  const binding = { code, modifiers: ['primary', 'alt'] };
  /* The host resolves browser profiles for `windows` and `macos` only; a
     `web:linux` default would fail validation and drop the whole command. */
  return {
    'web:windows': { ...binding, modifiers: binding.modifiers.slice() },
    'web:macos': { ...binding, modifiers: binding.modifiers.slice() },
  };
}

/** Slot commands carry both the desktop and the browser default. */
function presetSlotBinding(code) {
  return {
    ...presetDefaultBinding(code),
    ...presetWebBinding(code),
  };
}

/**
 * The model menu is opened by activating DSH's own composer trigger, so its
 * state and keyboard handling stay native. The renderer guarantees a stable
 * `[data-slot="<key>"]` wrapper around every slot render site; the trigger is
 * the menu button inside the `conversation.input.model` slot.
 */
const MODEL_TRIGGER_SELECTOR = '[data-slot="conversation.input.model"] button[aria-haspopup="menu"]';
const PRESET_MENU_SELECTOR = '[data-dsh-nav-history="model-presets-menu"]';

/** The visible model-menu section while it is open, or null when it is not mounted. */
function presetMenuSection(doc) {
  if (doc === null || typeof doc.querySelector !== 'function') return null;
  try {
    return doc.querySelector(PRESET_MENU_SELECTOR);
  } catch (error) {
    return null;
  }
}

/**
 * Highlight the row the menu opens on: the current preset when the active model
 * matches one, else the first saved preset. An empty list leaves the native
 * trigger focus alone. The menu is portaled, so a row focus also scrolls it into
 * view.
 */
function focusActivePresetRow(doc) {
  const section = presetMenuSection(doc);
  if (section === null || typeof section.querySelector !== 'function') return false;
  let row = null;
  try {
    /* Scope to preset rows: the switch row below also carries aria-checked. */
    row = section.querySelector('[data-preset-slot][aria-checked="true"]');
  } catch (error) {
    row = null;
  }
  if (row === null && typeof section.querySelectorAll === 'function') {
    try {
      row = section.querySelectorAll('[data-preset-slot]')[0] || null;
    } catch (error) {
      row = null;
    }
  }
  if (row === null || typeof row.focus !== 'function') return false;
  try {
    row.focus();
    verifyPresetRowFocus(doc, row);
    return true;
  } catch (error) {
    return false;
  }
}

/** DSH may focus a menu cell in its own layout effect right after opening. */
function verifyPresetRowFocus(doc, row) {
  if (!doc || typeof doc.activeElement === 'undefined' || typeof setTimeout !== 'function') return;
  const focusRow = () => {
    try {
      if (!row || row.isConnected === false) return;
      if (doc.activeElement !== row && typeof row.focus === 'function') row.focus();
    } catch (error) {
      /* ignore */
    }
  };
  setTimeout(focusRow, 0);
  setTimeout(focusRow, 50);
  setTimeout(focusRow, 150);
}

/** Retry the initial row focus until the portaled section has mounted. */
function scheduleFocusPresetRow(doc) {
  const attempt = (remaining) => {
    if (focusActivePresetRow(doc)) return;
    if (remaining <= 0) return;
    const later = () => { attempt(remaining - 1); };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(later);
    else if (typeof setTimeout === 'function') setTimeout(later, 16);
  };
  attempt(4);
}

/** Click the visible native model trigger, then park the keyboard on the active preset. */
function openModelMenu(controller, t) {
  const doc = typeof document === 'undefined' ? null : document;
  const trigger = findModelTrigger(doc);
  if (trigger === null) {
    if (controller && typeof controller.notifyUser === 'function') {
      controller.notifyUser(t('toast.noComposer'));
    }
    return;
  }
  let wasOpen = false;
  try {
    wasOpen = typeof trigger.getAttribute === 'function'
      && trigger.getAttribute('aria-expanded') === 'true';
  } catch (error) {
    wasOpen = false;
  }
  if (!wasOpen) wasOpen = presetMenuSection(doc) !== null;
  try {
    trigger.click();
  } catch (error) {
    console.warn('[nav-history] model menu shortcut failed:', error);
    return;
  }
  if (wasOpen) {
    /* The same shortcut closes an open menu: return the keyboard to the draft. */
    if (typeof setTimeout === 'function') {
      setTimeout(() => { returnToComposer(controller); }, 0);
    }
    return;
  }
  scheduleFocusPresetRow(doc);
}

/** The first visible trigger of the active composer, or null when there is none. */
function findModelTrigger(doc) {
  if (doc === null || typeof doc.querySelectorAll !== 'function') return null;
  let fallback = null;
  try {
    const anchors = doc.querySelectorAll('[data-slot="conversation.input.model"]');
    for (const anchor of anchors) {
      if (anchor === null || typeof anchor.querySelectorAll !== 'function') continue;
      for (const candidate of anchor.querySelectorAll('button[aria-haspopup="menu"]')) {
        if (candidate === null || typeof candidate.click !== 'function') continue;
        if (fallback === null) fallback = candidate;
        const rects = typeof candidate.getClientRects === 'function' ? candidate.getClientRects() : null;
        if (rects === null || rects.length > 0) return candidate;
      }
    }
  } catch (error) {
    return fallback;
  }
  return fallback;
}

/** Desktop Alt+M; the Web runtime needs a primary-modifier chord. */
function presetModelMenuBinding() {
  return {
    'desktop:windows': { code: 'KeyM', modifiers: ['alt'] },
    'desktop:macos': { code: 'KeyM', modifiers: ['alt'] },
    'web:windows': { code: 'KeyM', modifiers: ['primary', 'shift'] },
    'web:macos': { code: 'KeyM', modifiers: ['primary', 'shift'] },
  };
}

const DIGIT_CODE = /^(?:Digit|Numpad)([1-9])$/u;

/** The preset row a bare digit selects while the menu section is open, or null. */
function menuDigitRow(event, doc) {
  if (!event || event.defaultPrevented || event.isComposing) return null;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;
  const match = DIGIT_CODE.exec(typeof event.code === 'string' ? event.code : '');
  if (match === null) return null;
  const section = presetMenuSection(doc);
  if (section === null || typeof section.querySelector !== 'function') return null;
  /* Only intercept inside an open menu: the section is portaled with it. */
  if (typeof section.closest === 'function' && section.closest('[role="menu"]') === null) return null;
  let row = null;
  try {
    row = section.querySelector(`[data-preset-slot="${match[1]}"]`);
  } catch (error) {
    row = null;
  }
  return row !== null && typeof row.click === 'function' ? row : null;
}

/**
 * Keys owned by the open menu: bare digits 1–9 pick the preset with that slot
 * number, and Escape closes the menu through the native path while returning
 * the keyboard to the draft afterwards. Neither needs a global slot shortcut.
 */
function installMenuKeys(controller) {
  const doc = typeof document === 'undefined' ? null : document;
  if (doc === null || typeof doc.addEventListener !== 'function') return () => {};
  const onKeyDown = (event) => {
    if (!event || event.isComposing) return;
    const section = presetMenuSection(doc);
    if (section === null) return;
    if (typeof section.closest === 'function' && section.closest('[role="menu"]') === null) return;
    if (event.key === 'Escape' || event.code === 'Escape') {
      if (event.defaultPrevented) return;
      /* Let the native menu close, then restore the composer caret. */
      if (typeof setTimeout === 'function') {
        setTimeout(() => { returnToComposer(controller); }, 0);
      }
      return;
    }
    const row = menuDigitRow(event, doc);
    if (row === null) return;
    event.preventDefault();
    if (typeof event.stopPropagation === 'function') event.stopPropagation();
    row.click();
  };
  doc.addEventListener('keydown', onKeyDown, true);
  return () => {
    try {
      doc.removeEventListener('keydown', onKeyDown, true);
    } catch (error) {
      /* ignore */
    }
  };
}

/** Occupied slots of one controller snapshot, ascending; empty when unreadable. */
function occupiedSlots(snapshot) {
  if (!snapshot || typeof snapshot !== 'object' || !snapshot.slots || typeof snapshot.slots !== 'object') {
    return [];
  }
  return orderedPresetSlots(snapshot);
}

/** Register the preset commands for the slots that currently exist. */
function registerPresetShortcuts(shortcuts, controller, t) {
  if (!shortcuts || typeof shortcuts.register !== 'function') return () => {};
  const disposers = [];
  const slotDisposers = new Map();

  const add = (id, label, aliases, defaults, run) => {
    try {
      disposers.push(shortcuts.register({
        id,
        label,
        aliases,
        defaults,
        regions: MP_REGIONS,
        modals: [],
        resolve: () => ({ status: 'handled', run }),
      }));
    } catch (error) {
      console.warn(`[nav-history] preset shortcut ${id} registration failed:`, error);
    }
  };

  const runSlot = (slot) => {
    const task = controller.applySlot(slot, { fromShortcut: true });
    if (task && typeof task.catch === 'function') {
      task.catch((error) => console.warn('[nav-history] preset switch failed:', error));
    }
  };
  const runEffort = (delta) => {
    const task = controller.stepEffort(delta);
    if (task && typeof task.catch === 'function') {
      task.catch((error) => console.warn('[nav-history] effort switch failed:', error));
    }
  };

  const registerSlot = (slot) => {
    if (slotDisposers.has(slot)) return;
    try {
      slotDisposers.set(slot, shortcuts.register({
        id: presetCommandId(slot),
        label: () => `${LABEL_PREFIX}${t('shortcut.preset').split('{slot}').join(slotBadge(slot))}`,
        aliases: ['model preset', 'switch model preset', 'preset', '常用配置', '模型常用配置', '常用模型配置', 'model presets', `preset ${slot}`],
        defaults: presetSlotBinding(`Digit${slot}`),
        regions: MP_REGIONS,
        modals: [],
        resolve: () => ({ status: 'handled', run: () => runSlot(slot) }),
      }));
    } catch (error) {
      console.warn(`[nav-history] preset shortcut ${presetCommandId(slot)} registration failed:`, error);
    }
  };

  const unregisterSlot = (slot) => {
    const dispose = slotDisposers.get(slot);
    if (dispose === undefined) return;
    slotDisposers.delete(slot);
    try {
      dispose();
    } catch (error) {
      /* ignore */
    }
  };

  /** Keep the command set equal to the occupied slots of the controller. */
  const sync = () => {
    let snapshot = null;
    try {
      snapshot = typeof controller.getSnapshot === 'function' ? controller.getSnapshot() : null;
    } catch (error) {
      snapshot = null;
    }
    const wanted = new Set(occupiedSlots(snapshot));
    for (const slot of Array.from(slotDisposers.keys())) {
      if (!wanted.has(slot)) unregisterSlot(slot);
    }
    for (const slot of wanted) registerSlot(slot);
  };

  add(
    MP_EFFORT_UP_ID,
    () => `${LABEL_PREFIX}${t('shortcut.effortUp')}`,
    ['raise effort', 'effort up', 'thinking effort', '提高思考档位', '思考档位'],
    presetDefaultBinding('ArrowDown'),
    () => runEffort(1),
  );

  add(
    MP_EFFORT_DOWN_ID,
    () => `${LABEL_PREFIX}${t('shortcut.effortDown')}`,
    ['lower effort', 'effort down', 'thinking effort', '降低思考档位', '思考档位'],
    presetDefaultBinding('ArrowUp'),
    () => runEffort(-1),
  );

  add(
    MP_MODEL_MENU_ID,
    () => `${LABEL_PREFIX}${t('shortcut.modelMenu')}`,
    ['model menu', 'open model menu', 'switch model', 'model selection', '模型菜单', '切换模型', '选择模型', '常用模型配置'],
    presetModelMenuBinding(),
    () => openModelMenu(controller, t),
  );

  /* One-time copy of overrides saved under the pre-tool-prefix ids of the
     always-present effort commands. Slots are only registered once they exist,
     so their development-only legacy ids are left alone: a freshly created
     slot must start on its default binding. */
  disposers.push(migrateLegacyCommandIds(shortcuts, [
    [MP_LEGACY_EFFORT_UP_ID, MP_EFFORT_UP_ID],
    [MP_LEGACY_EFFORT_DOWN_ID, MP_EFFORT_DOWN_ID],
  ]));

  /* Track the composer caret while the menu takes the keyboard. */
  disposers.push(installCaretTracking());

  /* Bare digits pick preset rows and Escape restores the draft focus. */
  disposers.push(installMenuKeys(controller));

  sync();

  if (typeof controller.subscribe === 'function') {
    disposers.push(controller.subscribe(sync));
  }

  return () => {
    for (const slot of Array.from(slotDisposers.keys())) unregisterSlot(slot);
    for (const dispose of disposers) {
      try {
        dispose();
      } catch (error) {
        /* ignore */
      }
    }
  };
}

export { registerPresetShortcuts };
