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
import { registerPluginShortcut } from '../shortcuts.js';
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
import { fixedPageKey, pageOwnsKeys } from '../toolset/context-keys.js';
import { composerSessionOf } from '../basic/composer-focus.js';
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
 * The model menu is opened by activating DSH's own composer trigger, so its
 * state and keyboard handling stay native. The renderer guarantees a stable
 * `[data-slot="<key>"]` wrapper around every slot render site; the trigger is
 * the menu button inside the `conversation.input.model` slot.
 */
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
    // Let this mount's layout effects settle before the next user input.
    const menu = section.closest?.('[role="menu"]');
    if (menu?.contains) queueMicrotask(() => {
      if (row.isConnected && doc.activeElement !== row && menu.contains(doc.activeElement)) row.focus();
    });
    return true;
  } catch (error) {
    return false;
  }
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

/** Capture the portaled menu's owner before the host unmounts it. */
function presetMenuSession(section, controller) {
  return section?.getAttribute?.('data-preset-session') || controller.currentSessionId?.();
}

function focusAfterPresetMenuCloses(controller, sessionId) {
  if (!sessionId) return;
  setTimeout(() => { controller.focusComposer?.(sessionId); }, 0);
}

/** Click the visible native model trigger, then park the keyboard on the active preset. */
function openModelMenu(controller, t) {
  const doc = typeof document === 'undefined' ? null : document;
  const section = presetMenuSection(doc);
  const sessionId = presetMenuSession(section, controller);
  const trigger = findModelTrigger(doc, sessionId);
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
  if (!wasOpen) wasOpen = section !== null;
  try {
    trigger.click();
  } catch (error) {
    console.warn('[nav-history] model menu shortcut failed:', error);
    return;
  }
  if (wasOpen) {
    /* The same shortcut closes an open menu: return the keyboard to the draft. */
    focusAfterPresetMenuCloses(controller, sessionId);
    return;
  }
  scheduleFocusPresetRow(doc);
}

/** The first visible trigger of the active composer, or null when there is none. */
function findModelTrigger(doc, sessionId) {
  if (!doc || sessionId === null || typeof doc.querySelectorAll !== 'function') return null;
  const anchors = doc.querySelectorAll('[data-slot="conversation.input.model"]');
  for (const anchor of anchors) {
    if (sessionId && typeof anchor.closest === 'function' && composerSessionOf(anchor) !== sessionId) continue;
    for (const candidate of anchor.querySelectorAll('button[aria-haspopup="menu"]')) {
      if (!candidate.disabled && typeof candidate.click === 'function'
        && (!candidate.getClientRects || candidate.getClientRects().length > 0)) return candidate;
    }
  }
  return null;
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

/** Digits activate visible preset rows. The native menu closes on Escape before focus returns. */
function installMenuKeys(controller, preferences) {
  const doc = typeof document === 'undefined' ? null : document;
  if (doc === null || typeof doc.addEventListener !== 'function') return () => {};
  const onKeyDown = (event) => {
    if (preferences?.isRecording?.()) return;
    const key = fixedPageKey(event);
    if (key !== 'Escape' && !/^[1-9]$/u.test(key)) return;
    const section = presetMenuSection(doc);
    if (section === null) return;
    if (typeof section.closest === 'function' && section.closest('[role="menu"]') === null) return;
    if (!pageOwnsKeys(section, event)) return;
    if (key === 'Escape') {
      focusAfterPresetMenuCloses(controller, presetMenuSession(section, controller));
      return;
    }
    const row = section.querySelector?.(`[data-preset-slot="${key}"]`);
    if (!row || row.disabled || typeof row.click !== 'function') return;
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
function registerPresetShortcuts(shortcuts, controller, t, preferences) {
  if (!shortcuts || typeof shortcuts.register !== 'function') return () => {};
  const disposers = [];
  const slotDisposers = new Map();

  const add = (id, label, aliases, defaults, run) => {
    try {
      disposers.push(registerPluginShortcut(shortcuts, {
        id,
        label,
        aliases,
        defaults,
        regions: MP_REGIONS,
        modals: [],
        resolve: () => preferences?.isRecording?.() ? { status: 'pass' } : { status: 'handled', run },
      }));
    } catch (error) {
      console.warn(`[nav-history] preset shortcut ${id} registration failed:`, error);
    }
  };

  const runSlot = async (slot) => {
    const sessionId = controller.currentSessionId?.();
    try {
      const applied = await controller.applySlot(slot, { fromShortcut: true });
      if (applied && sessionId) controller.focusComposer?.(sessionId);
    } catch (error) {
      console.warn('[nav-history] preset switch failed:', error);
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
        /* Slots start unbound: Alt+M and the bare digits select them without a
           global chord, and a user can still record one per slot. */
        defaults: {},
        regions: MP_REGIONS,
        modals: [],
        resolve: () => preferences?.isRecording?.()
          ? { status: 'pass' }
          : { status: 'handled', run: () => runSlot(slot) },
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

  disposers.push(installMenuKeys(controller, preferences));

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
