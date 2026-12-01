import test from 'node:test';
import assert from 'node:assert/strict';

import { loadPresetState, savePresetState } from '../src/model-presets/storage.js';
import { MP_STORE_KEY } from '../src/model-presets/constants.js';

/** Minimal localStorage double; `fail` simulates quota/privacy failures. */
function installStorage(options) {
  const opts = options || {};
  const map = new Map();
  globalThis.localStorage = {
    getItem(key) {
      if (opts.failRead) throw new Error('denied');
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      if (opts.failWrite) throw new Error('quota');
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
  };
  return map;
}

test.afterEach(() => {
  delete globalThis.localStorage;
});

test('loadPresetState returns defaults without storage', () => {
  delete globalThis.localStorage;
  const state = loadPresetState();
  assert.deepEqual(state.slots, {});
  assert.equal(state.rememberEffort, true);
});

test('savePresetState round-trips through loadPresetState', () => {
  installStorage();
  savePresetState({ version: 1, slots: { 1: { provider: 'p', model: 'm', effort: 'high' } }, memory: {}, rememberEffort: false, showToast: false });
  const state = loadPresetState();
  assert.equal(state.slots['1'].effort, 'high');
  assert.equal(state.rememberEffort, false);
  assert.equal(state.showToast, false);
});

test('loadPresetState falls back on corrupt JSON', () => {
  const map = installStorage();
  map.set(MP_STORE_KEY, '{ not json');
  const state = loadPresetState();
  assert.deepEqual(state.slots, {});
});

test('loadPresetState normalizes a hand-edited document', () => {
  const map = installStorage();
  map.set(MP_STORE_KEY, JSON.stringify({ slots: { 3: { provider: 'p', model: 'm' }, 20: { provider: 'p', model: 'x' } } }));
  const state = loadPresetState();
  assert.deepEqual(Object.keys(state.slots), ['3']);
});

test('storage failures never throw', () => {
  installStorage({ failRead: true, failWrite: true });
  assert.doesNotThrow(() => savePresetState({ version: 1, slots: {}, memory: {}, rememberEffort: true, showToast: true }));
  assert.doesNotThrow(() => loadPresetState());
});
