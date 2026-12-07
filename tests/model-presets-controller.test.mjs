/**
 * Unit tests for the preset controller's reorder and per-slot shortcut API.
 * The settings page only renders buttons; the behaviour lives here.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { createPresetController } from '../src/model-presets/controller.js';
import { MP_STORE_KEY, presetCommandId } from '../src/model-presets/constants.js';
import { resetStorage, storage } from './support.mjs';

function seed(slots) {
  storage.set(MP_STORE_KEY, JSON.stringify({
    version: 1,
    slots,
    memory: {},
    rememberEffort: true,
    showToast: true,
  }));
}

function createShortcutsStub() {
  const edits = [];
  const recordings = [];
  const rows = [];
  const shortcuts = {
    catalog: { getSnapshot: () => rows, subscribe: () => () => {} },
    config: { getSnapshot: () => ({ revision: 'rev-1' }) },
    describeBinding: (binding) => ({ binding, keys: ['Alt'], issue: null, conflicts: [] }),
    edit: async (edit, revision) => {
      edits.push({ edit, revision });
      return { status: 'saved', snapshot: {} };
    },
    recording: async (active) => {
      recordings.push(active);
    },
  };
  return { shortcuts, rows, edits, recordings };
}

function makeController(shortcuts) {
  const ctx = { get: (name) => (name === 'shortcuts' ? shortcuts : undefined) };
  return createPresetController({ ctx, t: (key) => key });
}

test('moveSlot swaps a preset with its occupied neighbour and persists', () => {
  resetStorage();
  seed({ 1: { provider: 'p', model: 'a' }, 2: { provider: 'p', model: 'c' } });
  const controller = makeController(createShortcutsStub().shortcuts);
  assert.equal(controller.moveSlot(2, -1), true);
  const state = controller.getSnapshot();
  assert.deepEqual(Object.keys(state.slots).sort(), ['1', '2']);
  assert.equal(state.slots['1'].model, 'c');
  assert.equal(state.slots['2'].model, 'a');
  assert.equal(JSON.parse(storage.get(MP_STORE_KEY)).slots['1'].model, 'c');
  controller.dispose();
});

test('moveSlot ignores edges and unknown slots', () => {
  resetStorage();
  seed({ 1: { provider: 'p', model: 'b' }, 2: { provider: 'p', model: 'd' } });
  const controller = makeController(createShortcutsStub().shortcuts);
  assert.equal(controller.moveSlot(1, -1), false);
  assert.equal(controller.moveSlot(2, 1), false);
  assert.equal(controller.moveSlot(9, 1), false);
  assert.equal(controller.getSnapshot().slots['1'].model, 'b');
  controller.dispose();
});

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function seedShortcutRows(stub, entries) {
  for (const [slot, binding] of entries) {
    stub.rows.push({
      id: presetCommandId(slot),
      binding,
      keys: binding ? ['Alt'] : [],
      issue: null,
      conflicts: [],
      modified: binding !== null,
    });
  }
}

test('reordering moves custom slot shortcuts together with their presets', async () => {
  resetStorage();
  seed({ 1: { provider: 'p', model: 'a' }, 2: { provider: 'p', model: 'b' } });
  const stub = createShortcutsStub();
  seedShortcutRows(stub, [
    [1, { code: 'KeyQ', modifiers: ['alt'] }],
    [2, { code: 'KeyW', modifiers: ['alt'] }],
  ]);
  const controller = makeController(stub.shortcuts);
  assert.equal(controller.moveSlotTo(1, 2), true);
  await tick();
  assert.deepEqual(stub.edits.map((entry) => entry.edit), [
    { type: 'set', id: presetCommandId(1), binding: { code: 'KeyW', modifiers: ['alt'] } },
    { type: 'set', id: presetCommandId(2), binding: { code: 'KeyQ', modifiers: ['alt'] } },
  ]);
  controller.dispose();
});

test('a follow-the-slot shortcut becomes the destination slot chord', async () => {
  resetStorage();
  seed({ 1: { provider: 'p', model: 'a' }, 2: { provider: 'p', model: 'b' } });
  const stub = createShortcutsStub();
  seedShortcutRows(stub, [
    [1, null],
    [2, { code: 'Digit2', modifiers: ['alt', 'shift'] }],
  ]);
  const controller = makeController(stub.shortcuts);
  assert.equal(controller.moveSlotTo(2, 1), true);
  await tick();
  assert.deepEqual(stub.edits.map((entry) => entry.edit), [
    { type: 'set', id: presetCommandId(2), binding: null },
    { type: 'set', id: presetCommandId(1), binding: { code: 'Digit1', modifiers: ['alt', 'shift'] } },
  ]);
  controller.dispose();
});

test('deleting a slot carries shortcuts down with the remaining presets', async () => {
  resetStorage();
  seed({
    1: { provider: 'p', model: 'a' },
    2: { provider: 'p', model: 'b' },
    3: { provider: 'p', model: 'c' },
  });
  const stub = createShortcutsStub();
  seedShortcutRows(stub, [
    [1, { code: 'KeyQ', modifiers: ['alt'] }],
    [2, { code: 'Digit2', modifiers: ['alt', 'shift'] }],
    [3, { code: 'KeyE', modifiers: ['alt'] }],
  ]);
  const controller = makeController(stub.shortcuts);
  controller.deleteSlot(1);
  await tick();
  assert.equal(controller.getSnapshot().slots['1'].model, 'b');
  assert.equal(controller.getSnapshot().slots['2'].model, 'c');
  assert.deepEqual(stub.edits.map((entry) => entry.edit), [
    { type: 'set', id: presetCommandId(1), binding: { code: 'Digit1', modifiers: ['alt', 'shift'] } },
    { type: 'set', id: presetCommandId(2), binding: { code: 'KeyE', modifiers: ['alt'] } },
  ]);
  controller.dispose();
});

test('a legacy sparse document is compacted when it loads', () => {
  resetStorage();
  seed({ 1: { provider: 'p', model: 'a' }, 3: { provider: 'p', model: 'c' } });
  const controller = makeController(createShortcutsStub().shortcuts);
  assert.deepEqual(Object.keys(controller.getSnapshot().slots).sort(), ['1', '2']);
  assert.equal(controller.getSnapshot().slots['2'].model, 'c');
  controller.dispose();
});

test('deleteSlot keeps positions contiguous and the next add appends', () => {
  resetStorage();
  seed({
    1: { provider: 'p', model: 'a' },
    2: { provider: 'p', model: 'b' },
    3: { provider: 'p', model: 'c' },
  });
  const controller = makeController(createShortcutsStub().shortcuts);
  controller.deleteSlot(2);
  assert.deepEqual(Object.keys(controller.getSnapshot().slots).sort(), ['1', '2']);
  assert.equal(controller.getSnapshot().slots['1'].model, 'a');
  assert.equal(controller.getSnapshot().slots['2'].model, 'c');
  const added = controller.addSlot({ provider: 'p', model: 'd' });
  assert.deepEqual(added, { ok: true, slot: 3 }, 'the add appends after the highest slot');
  controller.dispose();
});

test('moveSlotTo exchanges two arbitrary slots', () => {
  resetStorage();
  seed({
    1: { provider: 'p', model: 'a' },
    2: { provider: 'p', model: 'b' },
    3: { provider: 'p', model: 'c' },
  });
  const controller = makeController(createShortcutsStub().shortcuts);
  assert.equal(controller.moveSlotTo(1, 3), true);
  assert.equal(controller.getSnapshot().slots['1'].model, 'c');
  assert.equal(controller.getSnapshot().slots['3'].model, 'a');
  assert.equal(controller.moveSlotTo(1, 1), false);
  assert.equal(controller.moveSlotTo(1, 9), false);
  controller.dispose();
});

test('slotShortcut maps the host catalog row', () => {
  resetStorage();
  const stub = createShortcutsStub();
  stub.rows.push({
    id: presetCommandId(2),
    binding: { code: 'KeyX', modifiers: ['alt'] },
    keys: ['Alt', '+', 'Shift', '+', '2'],
    issue: null,
    conflicts: [],
    modified: true,
  });
  const controller = makeController(stub.shortcuts);
  assert.deepEqual(controller.slotShortcut(2), {
    id: 'nav-history.presets.slot2',
    binding: { code: 'KeyX', modifiers: ['alt'] },
    keys: ['Alt', '+', 'Shift', '+', '2'],
    issue: null,
    conflicts: [],
    modified: true,
  });
  assert.equal(controller.slotShortcut(1), null);
  controller.dispose();
});

test('set, clear and reset write host edits with the accepted revision', async () => {
  resetStorage();
  const stub = createShortcutsStub();
  const controller = makeController(stub.shortcuts);
  await controller.setSlotShortcut(2, { code: 'KeyX', modifiers: ['alt'] });
  assert.deepEqual(stub.edits[0], {
    edit: { type: 'set', id: 'nav-history.presets.slot2', binding: { code: 'KeyX', modifiers: ['alt'] } },
    revision: 'rev-1',
  });
  await controller.clearSlotShortcut(2);
  assert.equal(stub.edits[1].edit.binding, null);
  assert.equal(stub.edits[1].edit.id, 'nav-history.presets.slot2');
  await controller.resetSlotShortcut(2);
  assert.deepEqual(stub.edits[2].edit, { type: 'reset', id: presetCommandId(2) });
  controller.dispose();
});

test('shortcut recording asks the host to suppress dispatch', async () => {
  resetStorage();
  const stub = createShortcutsStub();
  const controller = makeController(stub.shortcuts);
  controller.beginShortcutRecording();
  controller.endShortcutRecording();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(stub.recordings, [true, false]);
  controller.dispose();
});

test('shortcut editing excludes the current command and names remaining conflicts', () => {
  resetStorage();
  const { shortcuts, rows } = createShortcutsStub();
  const self = presetCommandId(1);
  rows.push({ id: 'test.next', label: 'Next session' });
  shortcuts.fixedCatalog = { getSnapshot: () => [{ id: 'test.find', label: 'Find' }] };
  shortcuts.describeBinding = (binding) => ({ binding, conflicts: [self, 'test.next', 'test.find'] });
  const controller = makeController(shortcuts);
  const binding = { code: 'KeyX', modifiers: ['alt'] };
  assert.equal(controller.describeShortcut(binding).binding, binding);
  assert.deepEqual(controller.describeShortcut(binding, self).conflicts, ['Next session', 'Find']);
  controller.dispose();
});

test('the API degrades quietly without a shortcut service', async () => {
  resetStorage();
  const controller = makeController(undefined);
  assert.equal(controller.slotShortcut(1), null);
  assert.deepEqual(await controller.setSlotShortcut(1, { code: 'KeyX', modifiers: ['alt'] }), { status: 'unavailable' });
  assert.doesNotThrow(() => controller.beginShortcutRecording());
  assert.doesNotThrow(() => controller.endShortcutRecording());
  assert.equal(controller.describeShortcut({ code: 'KeyX', modifiers: ['alt'] }), null);
  controller.dispose();
});

test('addSlot appends to the first free slot and persists', () => {
  resetStorage();
  seed({ 1: { provider: 'p', model: 'a' } });
  const controller = makeController(createShortcutsStub().shortcuts);
  const result = controller.addSlot({ provider: 'p', model: 'b', effort: 'high' });
  assert.deepEqual(result, { ok: true, slot: 2 });
  assert.equal(controller.getSnapshot().slots['2'].model, 'b');
  assert.equal(controller.getSnapshot().slots['2'].effort, 'high');
  assert.equal(JSON.parse(storage.get(MP_STORE_KEY)).slots['2'].model, 'b');
  controller.dispose();
});

test('addSlot rejects duplicates, invalid input and a full rack', () => {
  resetStorage();
  const slots = {};
  for (let slot = 1; slot <= 9; slot += 1) slots[String(slot)] = { provider: 'p', model: `m${slot}` };
  seed(slots);
  const controller = makeController(createShortcutsStub().shortcuts);
  assert.deepEqual(controller.addSlot({ provider: 'p', model: 'm1' }), { ok: false, reason: 'exists', slot: 1 });
  assert.deepEqual(controller.addSlot({ provider: 'p', model: 'x' }), { ok: false, reason: 'full' });
  assert.deepEqual(controller.addSlot({ provider: '', model: 'x' }), { ok: false, reason: 'invalid' });
  assert.deepEqual(controller.addSlot(null), { ok: false, reason: 'invalid' });
  controller.dispose();
});

test('loadCatalog asks the active session directory to load', async () => {
  resetStorage();
  const calls = [];
  const directory = {
    store: { getSnapshot: () => ({ current: null, groups: [], status: 'idle' }), subscribe: () => () => {} },
    load: async () => { calls.push('load'); return {}; },
  };
  const ctx = {
    get: (name) => {
      if (name === 'uiWorkspace') return { selection: { getSnapshot: () => ({ sessionId: 's1' }) } };
      if (name === 'modelDirectories') return { directoryFor: () => directory };
      return undefined;
    },
  };
  const controller = createPresetController({ ctx, t: (key) => key });
  await controller.loadCatalog();
  assert.deepEqual(calls, ['load']);
  controller.dispose();
});

test('currentSessionId falls back to the retained main-view session', () => {
  resetStorage();
  const ctx = {
    get: (name) => {
      if (name === 'uiWorkspace') return { selection: { getSnapshot: () => ({ sessionId: null }) } };
      if (name === 'sessions') {
        return {
          list: {
            getSnapshot: () => ({
              byId: {
                s2: { id: 's2', retainedBy: { mainView: 0 } },
                s3: { id: 's3', retainedBy: { mainView: 2 } },
              },
            }),
          },
        };
      }
      return undefined;
    },
  };
  const controller = createPresetController({ ctx, t: (key) => key });
  assert.equal(controller.currentSessionId(), 's3');
  controller.dispose();
});

test('addSlot drops a stored slot shortcut override so the slot starts unbound', async () => {
  resetStorage();
  const stub = createShortcutsStub();
  const controller = makeController(stub.shortcuts);
  const result = controller.addSlot({ provider: 'p', model: 'a' });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(result.ok, true);
  const reset = stub.edits.find((entry) => entry.edit.type === 'reset');
  assert.ok(reset, 'a fresh slot asks the host to drop any stored override');
  assert.equal(reset.edit.id, presetCommandId(result.slot));
  controller.dispose();
});

test('followSlotShortcut binds the slot-number chord for the current runtime', async () => {
  resetStorage();
  const desktop = createShortcutsStub();
  desktop.shortcuts.runtime = 'desktop';
  desktop.shortcuts.platform = 'windows';
  const controller = makeController(desktop.shortcuts);
  await controller.followSlotShortcut(3);
  const desktopEdit = desktop.edits.find((entry) => entry.edit.id === presetCommandId(3));
  assert.deepEqual(desktopEdit.edit, {
    type: 'set',
    id: presetCommandId(3),
    binding: { code: 'Digit3', modifiers: ['alt', 'shift'] },
  });
  controller.dispose();

  resetStorage();
  const web = createShortcutsStub();
  web.shortcuts.runtime = 'web';
  web.shortcuts.platform = 'windows';
  const webController = makeController(web.shortcuts);
  await webController.followSlotShortcut(2);
  const webEdit = web.edits.find((entry) => entry.edit.id === presetCommandId(2));
  assert.deepEqual(webEdit.edit.binding, { code: 'Digit2', modifiers: ['control', 'alt'] });
  webController.dispose();
});
