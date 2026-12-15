/**
 * Slot shortcut commands are registered from the controller state, not once for
 * all nine slots: only occupied slots may appear in Settings → Shortcuts, and
 * adding or removing a slot updates the catalog live.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { registerBasicShortcuts } from '../src/basic/shortcuts.js';
import { COMMAND_IDS } from '../src/constants.js';
import { createPresetController } from '../src/model-presets/controller.js';
import { presetCommandId } from '../src/model-presets/constants.js';
import { createShortcutPreferences } from '../src/toolset/shortcut-preferences.js';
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

function makeKeyboard(t) {
  const doc = new EventTarget();
  const win = new EventTarget();
  doc.defaultView = win;
  doc.querySelector = () => null;
  doc.querySelectorAll = () => [];
  for (const [name, target] of [['document', doc], ['window', win]]) {
    const previous = globalThis[name];
    globalThis[name] = target;
    t.after(() => {
      if (previous === undefined) delete globalThis[name];
      else globalThis[name] = previous;
    });
  }
  function key(target, code, options = {}) {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { code, ...options });
    target.dispatchEvent(event);
    return event.defaultPrevented;
  }
  return { doc, win, key };
}

function basicHarness(runtime, platform) {
  const shortcuts = createShortcuts();
  const overrides = new Map();
  const opened = [];
  const focuses = [];
  shortcuts.runtime = runtime;
  shortcuts.platform = platform;
  shortcuts.catalog = { getSnapshot: () => shortcuts.ids().map((id) => ({
    id, label: id, modified: overrides.has(id), issue: null, conflicts: [],
    binding: overrides.has(id) ? overrides.get(id) : shortcuts.get(id).defaults[`${runtime}:${platform}`] ?? null,
  })) };
  shortcuts.edit = async (edit) => {
    if (edit.type === 'reset') overrides.delete(edit.id);
    else overrides.set(edit.id, edit.binding);
    return { status: 'saved' };
  };
  const ctx = {
    shortcuts,
    sessions: { list: { getSnapshot: () => ({ ids: ['s1', 's2', 's3'], byId: { s1: {}, s2: {}, s3: {} } }) } },
    workspaces: { list: { getSnapshot: () => ({ items: [{ sessionIds: ['s1', 's2', 's3'] }] }) } },
    uiWorkspace: { selection: { getSnapshot: () => ({ sessionId: 's2' }) }, openSession: (id) => opened.push(id) },
    get(name) { return this[name]; },
  };
  const preferences = createShortcutPreferences(shortcuts, (key) => key);
  const dispose = registerBasicShortcuts(ctx, { focus: () => focuses.push('focus') }, (key) => key, preferences);
  return { opened, focuses, overrides, shortcuts, preferences, dispose() { dispose(); preferences.dispose(); } };
}

test('basic defaults select the exact keys on all six profiles and keep the original command ids', (t) => {
  makeKeyboard(t);
  assert.equal(COMMAND_IDS.prevSession, 'nav-history.session.prev');
  assert.equal(COMMAND_IDS.nextSession, 'nav-history.session.next');
  // The message commands moved here but keep the ids their stored bindings use.
  assert.equal(COMMAND_IDS.prevMessage, 'nav-history.history.prev-message');
  assert.equal(COMMAND_IDS.nextMessage, 'nav-history.history.next-message');
  for (const runtime of ['desktop', 'web']) {
    for (const platform of ['windows', 'macos', 'linux']) {
      const h = basicHarness(runtime, platform);
      assert.deepEqual(h.shortcuts.ids(), [
        COMMAND_IDS.prevMessage,
        COMMAND_IDS.nextMessage,
        COMMAND_IDS.prevSession,
        COMMAND_IDS.nextSession,
        COMMAND_IDS.focusInput,
      ]);
      for (const [id, binding] of [
        [COMMAND_IDS.prevSession, { code: 'ArrowUp', modifiers: ['control'] }],
        [COMMAND_IDS.nextSession, { code: 'ArrowDown', modifiers: ['control'] }],
        [COMMAND_IDS.focusInput, { code: 'KeyI', modifiers: ['alt'] }],
      ]) {
        const native = runtime === 'desktop' && (platform !== 'linux' || id === COMMAND_IDS.focusInput);
        const entry = h.preferences.entry(id);
        assert.deepEqual(entry.binding, binding, `${runtime}:${platform} ${id}`);
        assert.equal(entry.local, !native);
        assert.deepEqual(h.shortcuts.get(id).defaults[`${runtime}:${platform}`], native ? binding : undefined);
      }
      h.dispose();
      assert.deepEqual(h.shortcuts.ids(), []);
    }
  }
});

test('basic local dispatch honors host rebinds, clears, scope guards and exact modifiers', async (t) => {
  const { doc, win, key } = makeKeyboard(t);
  const h = basicHarness('web', 'windows');
  t.after(h.dispose);
  const ctrl = { ctrlKey: true };
  const alt = { altKey: true };
  assert.equal(key(win, 'ArrowUp', ctrl), true);
  assert.equal(key(win, 'ArrowDown', ctrl), true);
  assert.deepEqual(h.opened, ['s1', 's3']);
  assert.equal(key(win, 'KeyI', alt), true);
  assert.equal(key(win, 'KeyI', { ...alt, shiftKey: true }), false);
  assert.equal(key(win, 'KeyJ', alt), false);
  h.overrides.set(COMMAND_IDS.focusInput, { code: 'KeyJ', modifiers: ['control', 'shift'] });
  assert.equal(key(win, 'KeyI', alt), false, 'the old default yields as soon as DSH has an override');
  assert.equal(key(win, 'KeyJ', { ctrlKey: true, shiftKey: true }), false, 'the host owns the new chord');
  await h.preferences.set(COMMAND_IDS.focusInput, null);
  assert.equal(key(win, 'KeyI', alt), false);
  await h.preferences.reset(COMMAND_IDS.focusInput);
  assert.equal(key(win, 'KeyI', alt), true);
  doc.activeElement = { closest: (selector) => selector === '.xterm' ? {} : null };
  assert.equal(key(win, 'KeyI', alt), false);
  doc.activeElement = null;
  await h.preferences.recording(true);
  assert.equal(key(win, 'KeyI', alt), false);
  assert.equal(h.shortcuts.get(COMMAND_IDS.focusInput).resolve({ region: 'editable' }).status, 'pass');
  await h.preferences.recording(false);
  const command = h.shortcuts.get(COMMAND_IDS.prevSession);
  assert.equal(command.resolve({ region: 'terminal' }).status, 'pass');
  assert.equal(command.resolve({ region: 'page', modal: 'settings' }).status, 'pass');
  assert.equal(key(win, 'KeyI', { ...alt, isComposing: true }), false);
  assert.deepEqual(h.focuses, ['focus', 'focus']);
  h.dispose();
  assert.equal(key(win, 'ArrowUp', ctrl), false);
});

test('the model menu uses fixed digits and returns focus on native Escape', async (t) => {
  const { doc, key } = makeKeyboard(t);
  const shortcuts = createShortcuts();
  const controller = createController({ 2: preset(2) });
  const picked = [];
  const focused = [];
  let recording = false;
  let open = true;
  let owner = 'source';
  const row = { disabled: false, click: () => picked.push(2) };
  const section = {
    closest: () => ({}), getAttribute: () => owner,
    querySelector: (selector) => selector === '[data-preset-slot="2"]' ? row : null,
  };
  doc.querySelector = () => open ? section : null;
  controller.currentSessionId = () => 'main';
  controller.focusComposer = (id) => focused.push(id);
  const preferences = {
    isRecording: () => recording,
    entry: () => assert.fail('fixed menu keys must not look up shortcut bindings'),
  };
  t.after(registerPresetShortcuts(shortcuts, controller, (value) => value, preferences));

  assert.equal(key(doc, 'Digit2', { key: '2' }), true);
  assert.equal(key(doc, 'Digit1', { key: '1' }), false, 'a missing slot leaves its digit free');
  row.disabled = true;
  assert.equal(key(doc, 'Digit2', { key: '2' }), false);
  row.disabled = false;
  assert.equal(key(doc, 'Digit2', { key: '2', repeat: true }), false);
  assert.equal(key(doc, 'KeyS', { key: 's' }), false);
  assert.equal(key(doc, 'KeyP', { key: 'P', shiftKey: true }), false);
  for (const nativeKey of ['ArrowUp', 'ArrowDown', 'Enter']) {
    assert.equal(key(doc, nativeKey, { key: nativeKey }), false, `${nativeKey} reaches the native menu`);
  }

  recording = true;
  assert.equal(key(doc, 'Digit2', { key: '2' }), false);
  assert.equal(key(doc, 'Escape', { key: 'Escape' }), false);
  recording = false;
  open = false;
  assert.equal(key(doc, 'Digit2', { key: '2' }), false);
  assert.equal(key(doc, 'Escape', { key: 'Escape' }), false);
  open = true;
  assert.equal(key(doc, 'Escape', { key: 'Escape' }), false, 'the native menu still receives Escape');
  owner = 'other';
  await tick();
  assert.deepEqual(picked, [2]);
  assert.deepEqual(focused, ['source']);
});

test('a global model pick hands the original Session to the shared focus operation after selection', async () => {
  const shortcuts = createShortcuts();
  const controller = createController({ 2: preset(2) });
  let current = 'original';
  let settle;
  const focused = [];
  controller.currentSessionId = () => current;
  controller.applySlot = () => new Promise((resolve) => { settle = resolve; });
  controller.focusComposer = (id) => focused.push(id);
  const dispose = registerPresetShortcuts(shortcuts, controller, (key) => key);
  const task = shortcuts.get(presetCommandId(2)).resolve({ region: 'editable' }).run();
  current = 'new';
  settle(true);
  await task;
  assert.deepEqual(focused, ['original']);
  dispose();
});

test('a two-key custom slot binding that starts with its position follows the preset on reorder', async (t) => {
  const shortcuts = createShortcuts();
  const pair = { code: 'Digit1', secondCode: 'KeyC', modifiers: ['alt', 'shift'] };
  shortcuts.catalog = { getSnapshot: () => [{ id: presetCommandId(1), binding: pair }, { id: presetCommandId(2), binding: null }] };
  const controller = createPresetController({ ctx: { get: () => shortcuts }, t: (key) => key });
  t.after(() => controller.dispose());
  controller.addSlot({ provider: 'p', model: 'a' });
  controller.addSlot({ provider: 'p', model: 'b' });
  shortcuts.edits.length = 0;
  controller.moveSlotTo(1, 2);
  await tick();
  assert.deepEqual(shortcuts.edits.map(({ edit }) => edit), [
    { type: 'set', id: presetCommandId(1), binding: null },
    { type: 'set', id: presetCommandId(2), binding: pair },
  ]);
});
