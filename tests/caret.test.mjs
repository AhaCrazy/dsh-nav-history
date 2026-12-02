/**
 * Composer caret memory: the model menu takes focus, so the plugin remembers the
 * native selection while it is inside a composer and re-applies it when the
 * keyboard returns.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { installCaretTracking, restoreCaret, returnToComposer } from '../src/model-presets/caret.js';

const CARD = '[data-composer-card]';
const EDITOR = '[contenteditable="true"]';
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function makeComposer() {
  const card = { nodeType: 1 };
  const editor = {
    nodeType: 1,
    isConnected: true,
    contains: (element) => element === editor,
    closest: (selector) => (selector === EDITOR ? editor : selector === CARD ? card : null),
  };
  const text = { nodeType: 3, parentElement: editor };
  const outside = { nodeType: 1, closest: () => null };
  const outsideText = { nodeType: 3, parentElement: outside };
  return { card, editor, text, outsideText };
}

function makeDom(composer) {
  const listeners = new Map();
  let currentRange = null;
  let added = null;
  const selection = {
    rangeCount: 1,
    getRangeAt: () => currentRange,
    removeAllRanges() {},
    addRange(range) { added = range; },
  };
  const document = {
    activeElement: composer.editor,
    addEventListener: (type, listener) => { listeners.set(type, listener); },
    removeEventListener: (type) => { listeners.delete(type); },
  };
  const window = { getSelection: () => selection };
  const rangeOf = (start, end = start) => ({
    startContainer: start,
    endContainer: end,
    cloneRange() {
      return { startContainer: start, endContainer: end, cloned: true };
    },
  });
  return {
    document,
    window,
    selection,
    listeners,
    rangeOf,
    setRange(range) { currentRange = range; },
    added: () => added,
    resetAdded() { added = null; },
  };
}

function withDom(dom, run) {
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  globalThis.document = dom.document;
  globalThis.window = dom.window;
  try {
    return run();
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
}

test('a composer selection is remembered and re-applied on restore', () => {
  const composer = makeComposer();
  const dom = makeDom(composer);
  let dispose = () => {};
  withDom(dom, () => {
    dispose = installCaretTracking();
    dom.setRange(dom.rangeOf(composer.text));
    dom.listeners.get('selectionchange')();
    // A selection outside the composer must not replace the remembered one.
    dom.setRange(dom.rangeOf(composer.outsideText));
    dom.listeners.get('selectionchange')();
    assert.equal(restoreCaret(), true);
    assert.ok(dom.added() && dom.added().cloned === true);
  });
  dispose();
});

test('restore only applies while the remembered editor holds focus', () => {
  const composer = makeComposer();
  const dom = makeDom(composer);
  let dispose = () => {};
  withDom(dom, () => {
    dispose = installCaretTracking();
    dom.setRange(dom.rangeOf(composer.text));
    dom.listeners.get('selectionchange')();
    dom.document.activeElement = {};
    assert.equal(restoreCaret(), false);
    assert.equal(dom.added(), null);
  });
  dispose();
});

test('the disposer drops the listener and the remembered selection', () => {
  const composer = makeComposer();
  const dom = makeDom(composer);
  withDom(dom, () => {
    const dispose = installCaretTracking();
    dom.setRange(dom.rangeOf(composer.text));
    dom.listeners.get('selectionchange')();
    dispose();
    assert.equal(dom.listeners.has('selectionchange'), false);
    assert.equal(restoreCaret(), false);
  });
});

test('returnToComposer focuses the composer and then restores the caret', async () => {
  const composer = makeComposer();
  const dom = makeDom(composer);
  let dispose = () => {};
  await withDom(dom, async () => {
    dispose = installCaretTracking();
    dom.setRange(dom.rangeOf(composer.text));
    dom.listeners.get('selectionchange')();
    const focuses = [];
    const controller = { focusComposer: () => { focuses.push('focus'); return true; } };
    assert.equal(returnToComposer(controller), true);
    assert.deepEqual(focuses, ['focus']);
    assert.ok(dom.added() && dom.added().cloned === true);
    await tick();
  });
  dispose();
});
