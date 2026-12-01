import test from 'node:test';
import assert from 'node:assert/strict';

import {
  clearPresets,
  compactPresetSlots,
  decidePresetSync,
  firstEmptyPresetSlot,
  matchPresetSlot,
  normalizePreset,
  normalizePresetState,
  neighborSlot,
  nextAppendSlot,
  nudgeEffort,
  orderedPresetSlots,
  swapPresetSlots,
  removePresetSlot,
  setPreset,
  presetSlotKey,
} from '../src/model-presets/engine.js';
import { effectiveEffort, filterCatalog, presetTitle, routeKey, slotBadge } from '../src/model-presets/utils.js';

/** A catalog model with three declared levels and a default. */
const model = {
  id: 'm1',
  name: 'Model 1',
  reasoning: {
    efforts: [
      { id: 'low', name: 'Low' },
      { id: 'medium', name: 'Medium' },
      { id: 'high', name: 'High' },
    ],
    defaultEffort: 'medium',
  },
};

test('presetSlotKey accepts 1..9 only', () => {
  assert.equal(presetSlotKey(1), '1');
  assert.equal(presetSlotKey('9'), '9');
  assert.equal(presetSlotKey(0), null);
  assert.equal(presetSlotKey(10), null);
  assert.equal(presetSlotKey('x'), null);
});

test('slotBadge maps the circle numbers', () => {
  assert.equal(slotBadge(1), '①');
  assert.equal(slotBadge(9), '⑨');
  assert.equal(slotBadge(12), '12');
});

test('normalizePresetState falls back to defaults for junk', () => {
  const state = normalizePresetState('nope');
  assert.deepEqual(state.slots, {});
  assert.deepEqual(state.memory, {});
  assert.equal(state.rememberEffort, true);
  assert.equal(state.showToast, true);
});

test('normalizePresetState drops unknown slots and incomplete presets', () => {
  const state = normalizePresetState({
    slots: {
      0: { provider: 'p', model: 'm' },
      1: { provider: 'p', model: 'm', effort: 'high', label: '  Fast  ' },
      2: { provider: 'p' },
      10: { provider: 'p', model: 'm' },
    },
    memory: { 'p/m': 'high', 'p/n': null, bad: 7 },
    rememberEffort: false,
    showToast: 'yes',
  });
  assert.deepEqual(Object.keys(state.slots), ['1']);
  assert.equal(state.slots['1'].label, 'Fast');
  assert.deepEqual(state.memory, { 'p/m': 'high', 'p/n': null });
  assert.equal(state.rememberEffort, false);
  assert.equal(state.showToast, true);
});

test('normalizePreset trims and caps the label', () => {
  const preset = normalizePreset({ provider: 'p', model: 'm', label: ` ${'x'.repeat(80)} ` });
  assert.equal(preset.label.length, 40);
  assert.equal(normalizePreset({ provider: '', model: 'm' }), null);
  assert.equal(normalizePreset({ provider: 'p', model: 'm' }).effort, undefined);
});

test('firstEmptyPresetSlot walks up to the first gap', () => {
  let state = normalizePresetState(null);
  assert.equal(firstEmptyPresetSlot(state), 1);
  state = setPreset(state, 1, { provider: 'p', model: 'a' });
  state = setPreset(state, 3, { provider: 'p', model: 'c' });
  assert.equal(firstEmptyPresetSlot(state), 2);
  for (let slot = 1; slot <= 9; slot += 1) state = setPreset(state, slot, { provider: 'p', model: `m${slot}` });
  assert.equal(firstEmptyPresetSlot(state), null);
});

test('orderedPresetSlots sorts numerically', () => {
  let state = normalizePresetState(null);
  state = setPreset(state, 9, { provider: 'p', model: 'i' });
  state = setPreset(state, 2, { provider: 'p', model: 'b' });
  assert.deepEqual(orderedPresetSlots(state), [2, 9]);
});

test('setPreset, removePresetSlot and clearPresets never mutate', () => {
  const base = normalizePresetState(null);
  const one = setPreset(base, 2, { provider: 'p', model: 'm', effort: 'high' });
  assert.deepEqual(Object.keys(base.slots), []);
  assert.equal(one.slots['2'].effort, 'high');
  const removed = removePresetSlot(one, 2);
  assert.equal(removed.slots['2'], undefined);
  assert.equal(one.slots['2'].effort, 'high');
  const cleared = clearPresets(one);
  assert.deepEqual(cleared.slots, {});
  assert.equal(clearPresets(cleared), cleared, 'empty clear returns the same reference');
  assert.equal(setPreset(base, 0, { provider: 'p', model: 'm' }), base);
  assert.equal(setPreset(base, 1, { provider: '', model: 'm' }), base);
});

test('matchPresetSlot compares route and effective effort', () => {
  let state = normalizePresetState(null);
  state = setPreset(state, 1, { provider: 'p', model: 'm', effort: 'high' });
  state = setPreset(state, 2, { provider: 'p', model: 'm' });
  const nativeDefault = { provider: 'p', model: 'm' };
  assert.equal(matchPresetSlot(state, nativeDefault, model), 2, 'no explicit effort matches the default preset');
  assert.equal(matchPresetSlot(state, nativeDefault, { id: 'm' }), 2, 'falls back to raw effort without catalog');
  assert.equal(matchPresetSlot(state, { provider: 'p', model: 'm', reasoningEffort: 'high' }, model), 1);
  assert.equal(matchPresetSlot(state, { provider: 'p', model: 'm', reasoningEffort: 'low' }, model), null);
  assert.equal(matchPresetSlot(state, { provider: 'q', model: 'm' }, model), null);
  assert.equal(matchPresetSlot(state, null, model), null);
});

test('nudgeEffort walks the declared levels', () => {
  const levels = model.reasoning.efforts;
  assert.deepEqual(nudgeEffort(levels, 'low', 1), { id: 'medium', atEnd: false, reason: '' });
  assert.deepEqual(nudgeEffort(levels, 'medium', 1), { id: 'high', atEnd: false, reason: '' });
  assert.deepEqual(nudgeEffort(levels, 'medium', -1), { id: 'low', atEnd: false, reason: '' });
  assert.equal(nudgeEffort(levels, 'high', 1).atEnd, true);
  assert.equal(nudgeEffort(levels, 'low', -1).atEnd, true);
  assert.equal(nudgeEffort(levels, 'high', 1).reason, 'edge');
  assert.deepEqual(nudgeEffort([], 'low', 1), { id: null, atEnd: true, reason: 'empty' });
  assert.deepEqual(nudgeEffort([{ id: 'only', name: 'Only' }], 'only', 1), { id: 'only', atEnd: true, reason: 'single' });
  assert.equal(nudgeEffort(levels, 'unknown', 1).id, 'low', 'unknown current steps from below the list');
  assert.equal(nudgeEffort(levels, 'unknown', -1).id, 'high', 'unknown current steps from above the list');
});

test('decidePresetSync restores a remembered effort on a route change', () => {
  const decision = decidePresetSync({
    lastRoute: 'p/other',
    lastEffort: null,
    selection: { provider: 'p', model: 'm' },
    memory: { 'p/m': 'high' },
    enabled: true,
  });
  assert.deepEqual(decision, { action: 'restore', route: 'p/m', effort: 'high', from: null });
});

test('decidePresetSync does not fight the default when nothing is remembered', () => {
  const decision = decidePresetSync({
    lastRoute: 'p/other',
    lastEffort: null,
    selection: { provider: 'p', model: 'm' },
    memory: {},
    enabled: true,
  });
  assert.equal(decision.action, 'none');
  assert.equal(decision.route, 'p/m');
});

test('decidePresetSync respects the remember switch and same-effort landings', () => {
  const base = { lastRoute: 'p/other', lastEffort: null, selection: { provider: 'p', model: 'm' }, memory: { 'p/m': 'high' } };
  assert.equal(decidePresetSync({ ...base, enabled: false }).action, 'none');
  const same = decidePresetSync({
    ...base,
    selection: { provider: 'p', model: 'm', reasoningEffort: 'high' },
  });
  assert.deepEqual(same, { action: 'none', route: 'p/m', effort: 'high' });
});

test('decidePresetSync remembers an explicit effort change on the same route', () => {
  const decision = decidePresetSync({
    lastRoute: 'p/m',
    lastEffort: 'low',
    selection: { provider: 'p', model: 'm', reasoningEffort: 'high' },
    memory: {},
    enabled: true,
  });
  assert.deepEqual(decision, { action: 'remember', route: 'p/m', effort: 'high' });
});

test('decidePresetSync records an explicit Default as null', () => {
  const decision = decidePresetSync({
    lastRoute: 'p/m',
    lastEffort: 'high',
    selection: { provider: 'p', model: 'm' },
    memory: {},
    enabled: true,
  });
  assert.deepEqual(decision, { action: 'remember', route: 'p/m', effort: null });
});

test('decidePresetSync is a no-op when nothing changed', () => {
  const decision = decidePresetSync({
    lastRoute: 'p/m',
    lastEffort: null,
    selection: { provider: 'p', model: 'm' },
    memory: {},
    enabled: true,
  });
  assert.equal(decision.action, 'none');
  assert.equal(decidePresetSync({ lastRoute: null, lastEffort: null, selection: null, memory: {}, enabled: true }).action, 'none');
});

test('effectiveEffort prefers the explicit value over the model default', () => {
  assert.equal(effectiveEffort(model, { reasoningEffort: 'low' }), 'low');
  assert.equal(effectiveEffort(model, {}), 'medium');
  assert.equal(effectiveEffort({}, {}), undefined);
});

test('routeKey requires both halves', () => {
  assert.equal(routeKey({ provider: 'p', model: 'm' }), 'p/m');
  assert.equal(routeKey({ provider: 'p' }), '');
  assert.equal(routeKey(null), '');
});

test('both dictionaries stay in sync and carry the slot placeholder', async () => {
  const { mpEn, mpZh } = await import('../src/model-presets/locales.js');
  assert.deepEqual(Object.keys(mpZh).sort(), Object.keys(mpEn).sort());
  assert.ok(mpZh['shortcut.preset'].includes('{slot}'));
  assert.ok(mpEn['shortcut.preset'].includes('{slot}'));
  for (const dict of [mpZh, mpEn]) {
    for (const [key, value] of Object.entries(dict)) {
      assert.equal(typeof value, 'string', key);
      assert.ok(value.length > 0, key);
    }
  }
});

test('neighborSlot walks occupied slots and stops at the edges', () => {
  let state = normalizePresetState(null);
  state = setPreset(state, 1, { provider: 'p', model: 'a' });
  state = setPreset(state, 4, { provider: 'p', model: 'd' });
  assert.equal(neighborSlot(state, 4, -1), 1);
  assert.equal(neighborSlot(state, 1, 1), 4);
  assert.equal(neighborSlot(state, 1, -1), null);
  assert.equal(neighborSlot(state, 4, 1), null);
  assert.equal(neighborSlot(state, 2, 1), null, 'empty slots are not rows');
});

test('swapPresetSlots swaps contents without mutating the input', () => {
  let state = normalizePresetState(null);
  state = setPreset(state, 1, { provider: 'p', model: 'a' });
  state = setPreset(state, 3, { provider: 'p', model: 'c' });
  const swapped = swapPresetSlots(state, 1, 3);
  assert.equal(swapped.slots['1'].model, 'c');
  assert.equal(swapped.slots['3'].model, 'a');
  assert.equal(state.slots['1'].model, 'a', 'the original state is untouched');
  const moved = swapPresetSlots(state, 2, 3);
  assert.equal(moved.slots['2'].model, 'c');
  assert.equal(moved.slots['3'], undefined, 'moving into a gap shifts the preset');
  assert.equal(swapPresetSlots(state, 1, 1), state);
  assert.equal(swapPresetSlots(state, 0, 3), state);
});
test('compactPresetSlots renumbers holes away and keeps order', () => {
  let state = normalizePresetState(null);
  state = setPreset(state, 1, { provider: 'p', model: 'a' });
  state = setPreset(state, 3, { provider: 'p', model: 'c' });
  state = setPreset(state, 7, { provider: 'p', model: 'g' });
  state = { ...state, memory: { 'p/x': 'high' }, rememberEffort: false };
  const compacted = compactPresetSlots(state);
  assert.deepEqual(orderedPresetSlots(compacted), [1, 2, 3]);
  assert.equal(compacted.slots['1'].model, 'a');
  assert.equal(compacted.slots['2'].model, 'c');
  assert.equal(compacted.slots['3'].model, 'g');
  assert.deepEqual(compacted.memory, { 'p/x': 'high' });
  assert.equal(compacted.rememberEffort, false);
  assert.equal(compactPresetSlots(compacted), compacted, 'a contiguous state is reused');
});

test('nextAppendSlot appends after the highest slot and never backfills a hole', () => {
  let state = normalizePresetState(null);
  assert.equal(nextAppendSlot(state), 1);
  state = setPreset(state, 1, { provider: 'p', model: 'a' });
  state = setPreset(state, 3, { provider: 'p', model: 'c' });
  assert.equal(nextAppendSlot(state), 4, 'a legacy hole is not reused by an append');
  state = setPreset(state, 9, { provider: 'p', model: 'z' });
  assert.equal(nextAppendSlot(state), 2, 'a full tail falls back to the first free slot');
  const full = normalizePresetState(null);
  let filled = full;
  for (let slot = 1; slot <= 9; slot += 1) filled = setPreset(filled, slot, { provider: 'p', model: `m${slot}` });
  assert.equal(nextAppendSlot(filled), null);
});

test('filterCatalog matches provider, model id and display name', () => {
  const groups = [
    { id: 'p1', name: 'DeepSeek', models: [
      { id: 'deepseek/deepseek-v4-flash', name: 'DeepSeek V4 Flash' },
      { id: 'deepseek/deepseek-v4-pro', name: 'V4 Pro' },
    ] },
    { id: 'p2', name: 'HE Gateway', models: [{ id: 'gemini/gemini-4-neon', name: 'Neon' }] },
  ];
  assert.equal(filterCatalog(groups, '').length, 2);
  const byProvider = filterCatalog(groups, 'deepseek');
  assert.equal(byProvider.length, 1);
  assert.equal(byProvider[0].models.length, 2, 'a provider hit keeps all its models');
  const byModel = filterCatalog(groups, 'NEON');
  assert.equal(byModel.length, 1);
  assert.equal(byModel[0].models[0].id, 'gemini/gemini-4-neon');
  const byName = filterCatalog(groups, 'v4 flash');
  assert.equal(byName.length, 1);
  assert.equal(byName[0].models.length, 1);
  assert.equal(filterCatalog(groups, 'nothing').length, 0);
  assert.deepEqual(filterCatalog(null, 'x'), []);
});
test('presetTitle mirrors the DSH model + effort trigger label', () => {
  const catalogModel = {
    id: 'deepseek/deepseek-v4-flash',
    name: 'deepseek/deepseek-v4-flash',
    reasoning: { efforts: [{ id: 'max', name: 'Max' }, { id: 'high', name: 'High' }], defaultEffort: 'max' },
  };
  assert.equal(
    presetTitle({ provider: 'p', model: 'deepseek/deepseek-v4-flash', effort: 'max' }, catalogModel),
    'deepseek/deepseek-v4-flash Max',
  );
  assert.equal(
    presetTitle({ provider: 'p', model: 'deepseek/deepseek-v4-flash', effort: 'high' }, catalogModel),
    'deepseek/deepseek-v4-flash High',
  );
  assert.equal(
    presetTitle({ provider: 'p', model: 'deepseek/deepseek-v4-flash' }, catalogModel),
    'deepseek/deepseek-v4-flash',
    'an unpinned effort leaves the model name alone',
  );
  assert.equal(
    presetTitle({ provider: 'p', model: 'unknown/model', effort: 'weird' }, null),
    'unknown/model weird',
    'an unknown model/level falls back to the stored ids',
  );
});