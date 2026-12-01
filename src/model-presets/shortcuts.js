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
  MP_MODIFIERS,
  MP_REGIONS,
  presetCommandId,
} from './constants.js';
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

  /* One-time copy of overrides saved under the pre-tool-prefix ids of the
     always-present effort commands. Slots are only registered once they exist,
     so their development-only legacy ids are left alone: a freshly created
     slot must start on its default binding. */
  disposers.push(migrateLegacyCommandIds(shortcuts, [
    [MP_LEGACY_EFFORT_UP_ID, MP_EFFORT_UP_ID],
    [MP_LEGACY_EFFORT_DOWN_ID, MP_EFFORT_DOWN_ID],
  ]));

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
