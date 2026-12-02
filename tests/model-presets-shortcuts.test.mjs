/**
 * Slot shortcut commands are registered from the controller state, not once for
 * all nine slots: only occupied slots may appear in Settings → Shortcuts, and
 * adding or removing a slot updates the catalog live.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { presetCommandId } from '../src/model-presets/constants.js';
import { registerPresetShortcuts } from '../src/model-presets/shortcuts.js';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const preset = (slot) => ({ provider: 'p', model: `m${slot}`, effort: 'high' });

function createController(slots) {
  let state = { version: 1, slots: { ...slots }, memory: {}, rememberEffort: true, showToast: true };
  const listeners = new Set();
  const notify = () => {
    for (const listener of [...listeners]) listener();
  };
  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async applySlot() {},
    async stepEffort() {},
    add(slot) {
      state = { ...state, slots: { ...state.slots, [slot]: preset(slot) } };
      notify();
    },
    remove(slot) {
      const next = { ...state.slots };
      delete next[slot];
      state = { ...state, slots: next };
      notify();
    },
    listenerCount: () => listeners.size,
  };
}

function createShortcuts(overrides) {
  const commands = new Map();
  const edits = [];
  const editListeners = new Set();
  const snapshot = {
    status: 'ready',
    revision: 'rev-1',
    document: { schemaVersion: 2, profiles: { 'desktop:windows': overrides || {} } },
  };
  return {
    runtime: 'desktop',
    platform: 'windows',
    edits,
    ids: () => [...commands.keys()],
    get: (id) => commands.get(id),
    config: {
      getSnapshot: () => snapshot,
      subscribe(listener) {
        editListeners.add(listener);
        return () => editListeners.delete(listener);
      },
    },
    register(options) {
      if (commands.has(options.id)) throw new Error(`duplicate shortcut command id: ${options.id}`);
      commands.set(options.id, options);
      return () => {
        commands.delete(options.id);
      };
    },
    async edit(edit, revision) {
      edits.push({ edit, revision });
      return { status: 'saved' };
    },
  };
}

test('slot commands follow the occupied slots and update live', () => {
  const shortcuts = createShortcuts();
  const controller = createController({ 1: preset(1), 3: preset(3) });
  const dispose = registerPresetShortcuts(shortcuts, controller, (key) => key);

  assert.deepEqual(shortcuts.ids().sort(), [
    'nav-history.presets.effort.down',
    'nav-history.presets.effort.up',
    'nav-history.presets.model-menu',
    'nav-history.presets.slot1',
    'nav-history.presets.slot3',
  ]);
  assert.deepEqual(shortcuts.get(presetCommandId(1)).defaults, {}, 'slots register unbound');

  controller.add(2);
  assert.ok(shortcuts.ids().includes(presetCommandId(2)), 'a new slot registers a command');

  controller.remove(1);
  assert.equal(shortcuts.ids().includes(presetCommandId(1)), false, 'a removed slot unregisters its command');

  controller.add(1);
  assert.ok(shortcuts.ids().includes(presetCommandId(1)), 're-adding the slot restores the command');

  dispose();
  assert.deepEqual(shortcuts.ids(), [], 'disposing removes every command');
  controller.add(4);
  assert.deepEqual(shortcuts.ids(), [], 'the controller subscription stops with the disposer');
  assert.equal(controller.listenerCount(), 0);
});

test('a slot command resolves to its own slot', async () => {
  const shortcuts = createShortcuts();
  const controller = createController({ 2: preset(2) });
  controller.applySlot = async () => {};
  const calls = [];
  const originalApply = controller.applySlot;
  controller.applySlot = (slot, options) => {
    calls.push([slot, options]);
    return originalApply(slot, options);
  };
  registerPresetShortcuts(shortcuts, controller, (key) => key);

  const command = shortcuts.get(presetCommandId(2));
  assert.ok(command, 'the occupied slot has a command');
  assert.equal(command.resolve({ region: 'editable' }).status, 'handled');
  command.resolve({ region: 'page' }).run();
  await tick();
  assert.deepEqual(calls, [[2, { fromShortcut: true }]]);
});

test('legacy effort overrides still migrate to the current commands', async () => {
  const shortcuts = createShortcuts({
    'nav-history.effort.up': { code: 'KeyU', modifiers: ['alt'] },
  });
  const controller = createController({});
  registerPresetShortcuts(shortcuts, controller, (key) => key);
  await tick();

  assert.equal(shortcuts.edits.length, 1);
  assert.deepEqual(shortcuts.edits[0].edit, {
    type: 'set',
    id: 'nav-history.presets.effort.up',
    binding: { code: 'KeyU', modifiers: ['alt'] },
  });
  assert.equal(shortcuts.edits[0].revision, 'rev-1');
  assert.equal(
    shortcuts.edits.some(({ edit }) => edit.id.startsWith('nav-history.presets.slot')),
    false,
    'a fresh slot must not inherit a development-only legacy binding',
  );
});

test('the model-menu command uses Alt+M and activates the native trigger', () => {
  const shortcuts = createShortcuts();
  const controller = createController({});
  registerPresetShortcuts(shortcuts, controller, (key) => key);
  const command = shortcuts.get('nav-history.presets.model-menu');
  assert.ok(command, 'the model-menu opener is registered without any saved slot');
  assert.deepEqual(command.defaults['desktop:windows'], { code: 'KeyM', modifiers: ['alt'] });
  assert.deepEqual(command.defaults['desktop:macos'], { code: 'KeyM', modifiers: ['alt'] });
  assert.deepEqual(command.defaults['web:windows'], { code: 'KeyM', modifiers: ['primary', 'shift'] });

  const clicks = [];
  const focused = [];
  let opened = false;
  const trigger = {
    click: () => { clicks.push('click'); opened = true; },
    getClientRects: () => [{ width: 80, height: 20 }],
  };
  const activeRow = { focus: () => { focused.push('active'); } };
  const section = {
    closest: () => ({}),
    querySelector: () => activeRow,
    querySelectorAll: () => [activeRow],
  };
  const originalDocument = globalThis.document;
  globalThis.document = {
    querySelectorAll: () => [{ querySelectorAll: () => [trigger] }],
    querySelector: () => (opened ? section : null),
  };
  try {
    command.resolve({ region: 'editable' }).run();
  } finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
  assert.deepEqual(clicks, ['click'], 'the shortcut opens the menu through its real trigger');
  assert.deepEqual(focused, ['active'], 'the keyboard starts on the active preset row');
});

test('the menu falls back to the first preset when the current model is not saved', () => {
  const shortcuts = createShortcuts();
  const controller = createController({});
  registerPresetShortcuts(shortcuts, controller, (key) => key);
  const focused = [];
  const first = { focus: () => { focused.push('first'); } };
  const second = { focus: () => { focused.push('second'); } };
  let opened = false;
  const trigger = { click: () => { opened = true; }, getClientRects: () => [{ width: 80, height: 20 }] };
  const section = {
    closest: () => ({}),
    querySelector: () => null,
    querySelectorAll: () => [first, second],
  };
  const originalDocument = globalThis.document;
  globalThis.document = {
    querySelectorAll: () => [{ querySelectorAll: () => [trigger] }],
    querySelector: () => (opened ? section : null),
  };
  try {
    shortcuts.get('nav-history.presets.model-menu').resolve({ region: 'editable' }).run();
  } finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
  assert.deepEqual(focused, ['first'], 'the first saved preset takes the keyboard');
});

test('the model-menu command reports a missing composer instead of throwing', () => {
  const shortcuts = createShortcuts();
  const controller = createController({});
  const messages = [];
  controller.notifyUser = (text) => { messages.push(text); };
  registerPresetShortcuts(shortcuts, controller, (key) => key);
  const originalDocument = globalThis.document;
  globalThis.document = { querySelectorAll: () => [] };
  try {
    shortcuts.get('nav-history.presets.model-menu').resolve({ region: 'page' }).run();
  } finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
  assert.deepEqual(messages, ['toast.noComposer']);
});
