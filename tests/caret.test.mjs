import test from 'node:test';
import assert from 'node:assert/strict';
import { createComposerFocus } from '../src/basic/composer-focus.js';

const EDITOR = '[data-composer-card] [data-composer-input][contenteditable="true"]';

function makeHarness(t) {
  const editors = [];
  const listeners = new Map();
  const restoreCalls = [];
  const scopeCalls = [];
  const previousDocument = globalThis.document;
  const selection = {
    rangeCount: 0,
    setBaseAndExtent: (...positions) => { restoreCalls.push(positions); },
  };
  const doc = {
    activeElement: null,
    getSelection: () => selection,
    querySelectorAll: (selector) => selector === EDITOR ? editors.filter((el) => el.editable) : [],
    addEventListener: (type, listener) => listeners.set(type, listener),
    removeEventListener: (type) => listeners.delete(type),
  };
  globalThis.document = doc;
  t.after(() => {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  });

  const state = { sessionId: 's1', panelId: null };
  const ctx = {
    uiWorkspace: { selection: { getSnapshot: () => ({ sessionId: state.sessionId }) } },
    layout: { panelInfo: { getSnapshot: () => ({ activePanelId: state.panelId }) } },
    sessions: {
      scope(sessionId) {
        scopeCalls.push(sessionId);
        const scope = {
          get(name) {
            assert.equal(name, 'conversation');
            return { input: { for(owner) {
              assert.equal(owner, scope);
              return { focus() { doc.activeElement = editors.find((el) => el.sessionId === sessionId); } };
            } } };
          },
        };
        return scope;
      },
    },
  };
  const composer = createComposerFocus(ctx);
  const dispose = composer.install();
  t.after(dispose);

  function addEditor(sessionId) {
    const editor = {
      sessionId,
      nodeType: 1,
      isConnected: true,
      editable: true,
      visible: true,
      domFocuses: 0,
      focus(options) {
        assert.equal(options.preventScroll, true);
        this.domFocuses++;
        doc.activeElement = this;
      },
      closest(selector) {
        if (selector === EDITOR) return this.editable ? this : null;
        if (selector === '[data-conversation-session]') return { getAttribute: () => this.sessionId };
        return null;
      },
      getClientRects() { return this.visible ? [{}] : []; },
    };
    editor.text = { nodeType: 3, parentElement: editor };
    editors.push(editor);
    return editor;
  }

  function remember(editor, anchor, focus) {
    doc.activeElement = editor;
    Object.assign(selection, {
      rangeCount: 1, anchorNode: editor.text, anchorOffset: anchor, focusNode: editor.text, focusOffset: focus,
    });
    listeners.get('selectionchange')?.();
  }

  function blur() {
    doc.activeElement = null;
    Object.assign(selection, { rangeCount: 0, anchorNode: null, focusNode: null });
    listeners.get('selectionchange')?.();
  }
  return { addEditor, remember, blur, composer, ctx, doc, dispose, listeners, restoreCalls, scopeCalls, state };
}

test('the scoped input restores its own backwards selection after another composer and an empty selection', async (t) => {
  const h = makeHarness(t);
  const sidebar = h.addEditor('sidebar');
  const main = h.addEditor('s1');
  h.remember(main, 8, 3);
  h.remember(sidebar, 2, 2);
  h.blur();
  assert.equal(h.composer.focus(), true);
  assert.deepEqual(h.scopeCalls, ['s1']);
  assert.equal(h.doc.activeElement, main);
  assert.equal(main.domFocuses + sidebar.domFocuses, 0, 'the host focused the addressed Session');
  assert.deepEqual(h.restoreCalls, [[main.text, 8, main.text, 3]]);
  await Promise.resolve();
  assert.deepEqual(h.restoreCalls[1], [main.text, 8, main.text, 3]);
});

test('a recycled composer and late menu callback cannot apply the previous session’s caret', async (t) => {
  const h = makeHarness(t);
  const editor = h.addEditor('s1');
  h.remember(editor, 4, 4);
  h.blur();
  assert.equal(h.composer.focus('s1'), true);
  h.state.sessionId = editor.sessionId = 's2';
  h.blur();
  assert.equal(h.composer.focus('s1'), false);
  assert.equal(h.composer.focus('s2'), true);
  await Promise.resolve();
  assert.equal(h.restoreCalls.length, 1);
  assert.deepEqual(h.scopeCalls, ['s1', 's2']);
});

test('an absent scoped service falls back to the unique visible draft of the current session', (t) => {
  const h = makeHarness(t);
  h.ctx.sessions.scope = () => { throw new Error('session service disposed'); };
  const other = h.addEditor('other');
  const hidden = h.addEditor('s1');
  hidden.visible = false;
  const mine = h.addEditor('s1');
  assert.equal(h.composer.focus(), true);
  assert.equal(mine.domFocuses, 1);
  assert.equal(hidden.domFocuses + other.domFocuses, 0);
  h.blur();
  hidden.visible = true;
  assert.equal(h.composer.focus(), false, 'two visible targets cannot be disambiguated without the host');
});

test('a missing or disabled composer, an absent session, or a whole-page panel leaves focus alone', (t) => {
  const h = makeHarness(t);
  const other = h.addEditor('other');
  h.doc.activeElement = other;
  assert.equal(h.composer.focus(), false);
  const target = h.addEditor('s1');
  target.editable = false;
  assert.equal(h.composer.focus(), false);
  target.editable = true;
  h.state.panelId = 'plugins';
  assert.equal(h.composer.focus(), false);
  h.state.panelId = null;
  h.state.sessionId = null;
  assert.equal(h.composer.focus(), false);
  assert.equal(h.doc.activeElement, other);
  assert.deepEqual(h.scopeCalls, []);
});

test('an already focused draft keeps its live caret, and detached text is never restored', async (t) => {
  const h = makeHarness(t);
  const editor = h.addEditor('s1');
  h.remember(editor, 3, 4);
  assert.equal(h.composer.focus(), true);
  assert.deepEqual(h.scopeCalls, []);
  editor.text.parentElement = null;
  h.blur();
  assert.equal(h.composer.focus(), true);
  await Promise.resolve();
  assert.equal(h.restoreCalls.length, 0);
});

test('disposal retires the tracking listener and pending caret restoration', async (t) => {
  const h = makeHarness(t);
  const editor = h.addEditor('s1');
  h.remember(editor, 7, 7);
  h.blur();
  assert.equal(h.composer.focus(), true);
  h.dispose();
  assert.equal(h.listeners.has('selectionchange'), false);
  h.blur();
  assert.equal(h.composer.focus(), false);
  await Promise.resolve();
  assert.equal(h.restoreCalls.length, 1);
});
