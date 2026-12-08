import test from 'node:test';
import assert from 'node:assert/strict';
import { fixedPageKey, pageOwnsKeys, useFixedPageKeys } from '../src/toolset/context-keys.js';
import { createHookRuntime } from './hook-harness.mjs';

test('the fixed page controls recognize physical digits 0–9 and the S key', () => {
  for (let position = 0; position <= 9; position++) {
    const key = String(position);
    assert.equal(fixedPageKey({ code: `Digit${position}` }), key);
    assert.equal(fixedPageKey({ code: `Numpad${position}`, key }), key);
    assert.equal(fixedPageKey({ key }), key);
  }
  assert.equal(fixedPageKey({ code: 'KeyS' }), 's');
  assert.equal(fixedPageKey({ key: 'S' }), 's');
  assert.equal(fixedPageKey({ code: 'KeyQ' }), 'q');
  assert.equal(fixedPageKey({ key: 'W' }), 'w');
  assert.equal(fixedPageKey({ code: 'KeyP' }), 'p');
  assert.equal(fixedPageKey({ code: 'KeyX', key: 's' }), null);
  assert.equal(fixedPageKey(null), null);
});

test('keypad navigation follows Num Lock and paging, Enter and Escape keep their meanings', () => {
  assert.equal(fixedPageKey({ code: 'Numpad2', key: 'ArrowDown' }), 'ArrowDown');
  assert.equal(fixedPageKey({ code: 'Numpad4', key: 'ArrowLeft' }), 'ArrowLeft');
  assert.equal(fixedPageKey({ code: 'Numpad6', key: 'ArrowRight' }), 'ArrowRight');
  assert.equal(fixedPageKey({ code: 'Numpad1', key: 'End' }), null);
  assert.equal(fixedPageKey({ code: 'NumpadEnter' }), 'Enter');
  assert.equal(fixedPageKey({ key: 'Escape' }), 'Escape');
  assert.equal(fixedPageKey({ key: 'Tab' }), null);
  assert.equal(fixedPageKey({ key: 'ArrowLeft' }), 'ArrowLeft');
  assert.equal(fixedPageKey({ key: 'ArrowRight' }), 'ArrowRight');
  assert.equal(fixedPageKey({ key: 'PageUp' }), 'PageUp');
  assert.equal(fixedPageKey({ key: 'PageDown' }), 'PageDown');
});

test('held navigation keys repeat, while selecting, marking and dismissing run once', () => {
  for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown']) {
    assert.equal(fixedPageKey({ key, repeat: true }), key);
  }
  for (const code of ['Digit0', 'Digit3', 'KeyS', 'KeyQ', 'Enter', 'Escape']) {
    assert.equal(fixedPageKey({ code, repeat: true }), null);
  }
});

test('modified keys, text composition and consumed events do not trigger page controls', () => {
  for (const flags of [
    { ctrlKey: true }, { altKey: true }, { shiftKey: true }, { metaKey: true },
    { defaultPrevented: true }, { cancelBubble: true }, { isComposing: true }, { keyCode: 229 },
    { key: 'Process' }, { key: 'Dead' }, { getModifierState: (name) => name === 'AltGraph' },
  ]) {
    assert.equal(fixedPageKey({ code: 'KeyS', ...flags }), null);
    assert.equal(fixedPageKey({ code: 'Digit1', ...flags }), null);
  }
});

test('only the foremost visible overlay owns the fixed controls', () => {
  const menu = {};
  const dialog = {};
  const ownerDocument = { querySelectorAll: () => [menu, dialog] };
  const section = { ownerDocument, closest: () => menu };
  const panel = { ownerDocument, closest: () => dialog };
  assert.equal(pageOwnsKeys(section), false);
  assert.equal(pageOwnsKeys(panel), true);
  assert.equal(pageOwnsKeys({ ...panel, isConnected: false }), false);
  assert.equal(pageOwnsKeys({ ...panel, matches: () => true }), false, 'an inert or hidden panel yields its keys');
});

test('a desktop menu temporarily releases only overlapping native chords to its visible rows', (t) => {
  const runtime = createHookRuntime();
  const rows = [];
  const listeners = new Set();
  const notify = () => { for (const listener of listeners) listener(); };
  let fixed = null;
  let writes = 0;
  let onLayersChanged;
  const PreviousObserver = globalThis.MutationObserver;
  globalThis.MutationObserver = class {
    constructor(callback) { onLayersChanged = callback; }
    observe() {}
    disconnect() {}
  };
  t.after(() => {
    runtime.unmount();
    if (PreviousObserver) globalThis.MutationObserver = PreviousObserver;
    else delete globalThis.MutationObserver;
  });
  const shortcuts = {
    runtime: 'desktop', platform: 'windows',
    catalog: { getSnapshot: () => rows, subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); } },
    registerFixed(command) {
      assert.equal(fixed, null);
      assert.match(command.id, /^[a-z][\w-]*(?:\.[a-zA-Z][a-zA-Z0-9-]*)+$/u);
      writes++;
      fixed = command;
      notify();
      return () => { fixed = null; notify(); };
    },
  };
  const layer = {};
  const layers = [layer];
  const surface = { current: { ownerDocument: { documentElement: {}, querySelectorAll: () => layers }, closest: () => layer } };
  const tKey = (key) => key;
  const mount = (scope, count, extra) => runtime.mount(
    () => useFixedPageKeys(runtime.React, shortcuts, scope, count, tKey, surface, extra),
  );
  mount('preset-menu', 2);
  assert.equal(writes, 0, 'with ordinary global defaults there is no additional catalog entry');
  rows.push({ binding: { code: 'Digit1', modifiers: [] } }, { binding: { code: 'KeyJ', secondCode: 'Digit2', modifiers: [] } },
    { binding: { code: 'Digit9', modifiers: [] } }, { binding: { code: 'Digit0', modifiers: [] } },
    { binding: { code: 'KeyQ', modifiers: [] } }, { binding: { code: 'KeyW', modifiers: [] } },
    { binding: { code: 'KeyE', modifiers: [] } },
    { binding: { code: 'ArrowRight', modifiers: [] } }, { binding: { code: 'KeyS', modifiers: [] } });
  notify();
  assert.deepEqual(fixed.keys, ['1', '2']);
  assert.equal(writes, 1, 'publishing a fixed row does not register it again');
  layers.push({});
  onLayersChanged();
  assert.equal(fixed, null, 'a newer dialog gets its original shortcuts');
  layers.pop();
  onLayersChanged();
  assert.deepEqual(fixed.keys, ['1', '2']);
  rows[1].binding = { code: 'Digit2', modifiers: ['alt'] };
  notify();
  assert.deepEqual(fixed.keys, ['1'], 'modified global shortcuts can run in the menu');
  runtime.unmount();
  assert.equal(fixed, null);
  mount('attention', 1);
  assert.deepEqual(fixed.keys, ['1', 'S']);
  runtime.unmount();
  mount('attention', 10, { pages: 2 });
  assert.deepEqual(fixed.keys, ['1', '9', '0', 'S', 'Q', 'W', '→'], 'two-page attention list releases Q/W but leaves unused E alone');
  runtime.unmount();
  mount('attention', 0);
  assert.equal(fixed, null, 'a closed or empty list makes no reservations');
  runtime.unmount();
  shortcuts.runtime = 'web';
  mount('attention', 1);
  assert.equal(fixed, null, 'the browser already arbitrates keyboard input locally');
});
