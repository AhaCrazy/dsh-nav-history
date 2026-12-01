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
  seed({ 1: { provider: 'p', model: 'a' }, 3: { provider: 'p', model: 'c' } });
  const controller = makeController(createShortcutsStub().shortcuts);
  assert.equal(controller.moveSlot(3, -1), true);
  const state = controller.getSnapshot();
  assert.deepEqual(Object.keys(state.slots).sort(), ['1', '3']);
  assert.equal(state.slots['1'].model, 'c');
  assert.equal(state.slots['3'].model, 'a');
  assert.equal(JSON.parse(storage.get(MP_STORE_KEY)).slots['1'].model, 'c');
  controller.dispose();
});

test('moveSlot ignores edges and unknown slots', () => {
  resetStorage();
  seed({ 2: { provider: 'p', model: 'b' }, 4: { provider: 'p', model: 'd' } });
  const controller = makeController(createShortcutsStub().shortcuts);
  assert.equal(controller.moveSlot(2, -1), false);
  assert.equal(controller.moveSlot(4, 1), false);
  assert.equal(controller.moveSlot(9, 1), false);
  assert.equal(controller.getSnapshot().slots['2'].model, 'b');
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
    id: 'nav-history.preset.slot2',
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
    edit: { type: 'set', id: 'nav-history.preset.slot2', binding: { code: 'KeyX', modifiers: ['alt'] } },
    revision: 'rev-1',
  });
  await controller.clearSlotShortcut(2);
  assert.equal(stub.edits[1].edit.binding, null);
  assert.equal(stub.edits[1].edit.id, 'nav-history.preset.slot2');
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

test('describeShortcut delegates to the host validator', () => {
  resetStorage();
  const controller = makeController(createShortcutsStub().shortcuts);
  const info = controller.describeShortcut({ code: 'KeyX', modifiers: ['alt'] });
  assert.equal(info.binding.code, 'KeyX');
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
