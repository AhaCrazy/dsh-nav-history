/**
 * Legacy command-id migration: a renamed shortcut must keep the user's stored
 * rebind by copying the old-id override onto the new id exactly once.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { migrateLegacyCommandIds } from '../src/shortcut-migration.js';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function readyDocument(overrides) {
  return { schemaVersion: 2, profiles: { 'desktop:windows': overrides } };
}

function createShortcuts(options) {
  const edits = [];
  const listeners = new Set();
  let snapshot = {
    status: options && options.status ? options.status : 'ready',
    revision: options && options.revision ? options.revision : 'rev-1',
    document: readyDocument(options && options.overrides ? options.overrides : {}),
  };
  const shortcuts = {
    runtime: 'desktop',
    platform: 'windows',
    config: {
      getSnapshot: () => snapshot,
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    },
    edit: async (edit, revision) => {
      edits.push({ edit, revision });
      return { status: 'saved' };
    },
  };
  return {
    shortcuts,
    edits,
    listeners,
    publish(next) {
      snapshot = next;
      for (const listener of [...listeners]) listener();
    },
  };
}

test('a legacy override moves onto the current id', async () => {
  const harness = createShortcuts({
    overrides: { 'nav-history.back': { code: 'KeyB', modifiers: ['alt'] } },
  });
  migrateLegacyCommandIds(harness.shortcuts, [['nav-history.back', 'nav-history.history.back']]);
  await tick();
  assert.equal(harness.edits.length, 1);
  assert.deepEqual(harness.edits[0], {
    edit: { type: 'set', id: 'nav-history.history.back', binding: { code: 'KeyB', modifiers: ['alt'] } },
    revision: 'rev-1',
  });
});

test('an existing current-id override wins over the legacy one', async () => {
  const harness = createShortcuts({
    overrides: {
      'nav-history.back': { code: 'KeyB', modifiers: ['alt'] },
      'nav-history.history.back': { code: 'KeyC', modifiers: ['alt'] },
    },
  });
  migrateLegacyCommandIds(harness.shortcuts, [['nav-history.back', 'nav-history.history.back']]);
  await tick();
  assert.equal(harness.edits.length, 0);
});

test('an explicit unbind migrates as null', async () => {
  const harness = createShortcuts({ overrides: { 'nav-history.effort.up': null } });
  migrateLegacyCommandIds(harness.shortcuts, [['nav-history.effort.up', 'nav-history.presets.effort.up']]);
  await tick();
  assert.deepEqual(harness.edits[0].edit, {
    type: 'set',
    id: 'nav-history.presets.effort.up',
    binding: null,
  });
});

test('the migration waits for a ready configuration snapshot', async () => {
  const harness = createShortcuts({
    status: 'loading',
    overrides: { 'nav-history.back': { code: 'KeyB', modifiers: ['alt'] } },
  });
  migrateLegacyCommandIds(harness.shortcuts, [['nav-history.back', 'nav-history.history.back']]);
  await tick();
  assert.equal(harness.edits.length, 0, 'nothing is written while the config loads');

  harness.publish({
    status: 'ready',
    revision: 'rev-2',
    document: readyDocument({ 'nav-history.back': { code: 'KeyB', modifiers: ['alt'] } }),
  });
  await tick();
  assert.equal(harness.edits.length, 1);
  assert.equal(harness.edits[0].revision, 'rev-2');
});

test('a non-ready or absent service degrades quietly', async () => {
  assert.equal(typeof migrateLegacyCommandIds(undefined, [['a', 'b']]), 'function');
  assert.equal(typeof migrateLegacyCommandIds({}, [['a', 'b']]), 'function');
  const harness = createShortcuts({ overrides: {} });
  const dispose = migrateLegacyCommandIds(harness.shortcuts, [['a', 'b']]);
  assert.equal(typeof dispose, 'function');
  dispose();
  await tick();
  assert.equal(harness.edits.length, 0);
});

test('the disposer stops waiting before the config becomes ready', async () => {
  const harness = createShortcuts({
    status: 'loading',
    overrides: { 'nav-history.back': { code: 'KeyB', modifiers: ['alt'] } },
  });
  const dispose = migrateLegacyCommandIds(harness.shortcuts, [['nav-history.back', 'nav-history.history.back']]);
  dispose();
  harness.publish({
    status: 'ready',
    revision: 'rev-2',
    document: readyDocument({ 'nav-history.back': { code: 'KeyB', modifiers: ['alt'] } }),
  });
  await tick();
  assert.equal(harness.edits.length, 0);
});
