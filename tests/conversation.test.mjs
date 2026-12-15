import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activeTurnOf,
  adjacentTurn,
  currentTurnOf,
  currentTurnRow,
  findChatSurface,
  findLoadOlderButton,
  findTurnRail,
  navigateUserMessage,
  pickAdjacentMark,
  pickTurnRow,
  readingTurnOf,
  scrollToTurnRow,
  setMessageNavigationHost,
  turnAtAnchor,
  turnStartAboveTop,
} from '../src/conversation.js';
import { COMMAND_IDS } from '../src/constants.js';
import { registerBasicShortcuts } from '../src/basic/shortcuts.js';
import {
  installLocalShortcutKeys,
  installPageMessageNavigation,
  installRepeatNavigation,
  messagePageDirection,
  registerShortcuts,
  repeatDirection,
} from '../src/shortcuts.js';

const rect = (top, bottom, width = 800, height = bottom - top) => ({
  top,
  bottom,
  left: 0,
  right: width,
  width,
  height,
});

function fakeMark(index, active = false) {
  return {
    clicked: 0,
    getAttribute: (name) => {
      if (name === 'data-index') return String(index);
      if (name === 'aria-current') return active ? 'true' : null;
      return null;
    },
    getBoundingClientRect: () => rect(0, 400, 20),
    click() {
      this.clicked += 1;
    },
  };
}

function fakeNav(marks, visible = true) {
  return {
    getBoundingClientRect: () => (visible ? rect(0, 400, 20) : rect(0, 0, 0)),
    querySelectorAll: () => marks,
  };
}

function fakeRow(turn, top, bottom = top + 100) {
  return {
    getAttribute: () => String(turn),
    getBoundingClientRect: () => rect(top, bottom),
  };
}

function fakeScrollport(rows, options = {}) {
  return {
    scrollTop: options.scrollTop ?? 0,
    clientHeight: options.clientHeight ?? 600,
    scrollHeight: options.scrollHeight ?? 2000,
    lastScroll: null,
    getBoundingClientRect: () => rect(0, 600),
    querySelectorAll: (selector) => {
      if (selector === '[data-chat-flow]') return options.flows ?? [];
      if (selector === 'button' || selector.includes('_older')) return [];
      return rows;
    },
    scrollTo(settings) {
      this.lastScroll = settings;
    },
  };
}

function fakeDoc({ navs = [], ports = [], flows = [] } = {}) {
  return {
    querySelectorAll: (selector) => {
      if (selector === 'nav') return navs;
      if (selector === '[data-chat-flow]') return flows;
      if (selector === 'button' || selector.includes('_older')) return [];
      return ports;
    },
  };
}

function fakeOlderButton(disabled = false) {
  return {
    tagName: 'BUTTON',
    disabled,
    clicked: 0,
    click() {
      this.clicked += 1;
    },
  };
}

function fakeFlow(button) {
  const older = {
    tagName: 'DIV',
    children: [button],
    hasAttribute: () => false,
  };
  return { children: [older] };
}

test('pickAdjacentMark steps one index and stops at both ends', () => {
  assert.equal(pickAdjacentMark([0, 1, 2], 1, 'up'), 0);
  assert.equal(pickAdjacentMark([0, 1, 2], 1, 'down'), 2);
  assert.equal(pickAdjacentMark([0, 1, 2], 0, 'up'), null);
  assert.equal(pickAdjacentMark([0, 1, 2], 2, 'down'), null);
  assert.equal(pickAdjacentMark([], 0, 'down'), null);
});

test('findTurnRail returns the marks of the painted rail in index order', () => {
  const marks = [fakeMark(2), fakeMark(0), fakeMark(1, true)];
  const rail = findTurnRail(fakeDoc({ navs: [fakeNav(marks)] }));
  assert.ok(rail);
  assert.deepEqual(rail.marks.map((mark) => mark.index), [0, 1, 2]);
});

test('navigateUserMessage clicks the adjacent mark like a mouse click on the rail', () => {
  const up = fakeMark(0);
  const active = fakeMark(1, true);
  const down = fakeMark(2);
  const doc = fakeDoc({ navs: [fakeNav([up, active, down])] });

  assert.equal(navigateUserMessage('down', doc), true);
  assert.equal(down.clicked, 1);
  assert.equal(up.clicked, 0);
  assert.equal(active.clicked, 0);

  assert.equal(navigateUserMessage('up', doc), true);
  assert.equal(up.clicked, 1);
});

test('a hidden rail (narrow layout) falls back to transcript scrolling', () => {
  const hiddenNav = fakeNav([fakeMark(0, true), fakeMark(1)], false);
  const rows = [fakeRow(1, 0), fakeRow(2, 150, 400)];
  const scrollport = fakeScrollport(rows);
  const doc = fakeDoc({ navs: [hiddenNav], ports: [scrollport] });

  // The rail is display:none in a narrow container, so findTurnRail sees nothing.
  assert.equal(findTurnRail(doc), null);
  assert.equal(navigateUserMessage('down', doc), true);
  assert.deepEqual(scrollport.lastScroll, { top: 126, behavior: 'smooth' });
  assert.equal(navigateUserMessage('up', doc), false);
});

test('the reading line, the top edge and the highlighted turn can disagree', () => {
  const scrollport = fakeScrollport([
    fakeRow(1, -2000, -1500),
    fakeRow(2, -100, 40),
    fakeRow(3, 40, 400),
  ], { scrollTop: 1200 });
  const surface = findChatSurface(fakeDoc({ ports: [scrollport] }));
  assert.equal(currentTurnRow(surface).turn, 2);
  assert.equal(readingTurnOf(surface), 3);
  assert.equal(activeTurnOf(surface), 3);
  assert.equal(turnStartAboveTop(surface), true);

  // At the tail DSH pins the latest turn even when the reading line is higher.
  const bottomRows = [
    fakeRow(1, -2000, -1500),
    fakeRow(2, -300, 300),
    fakeRow(3, 300, 600),
  ];
  const atBottom = findChatSurface(fakeDoc({
    ports: [fakeScrollport(bottomRows, { scrollTop: 1000, scrollHeight: 1600 })],
  }));
  assert.equal(readingTurnOf(atBottom), 2);
  assert.equal(activeTurnOf(atBottom), 3);

  const aligned = fakeScrollport([
    fakeRow(1, -2000, -1500),
    fakeRow(2, -1500, -600),
    fakeRow(3, 24, 500),
  ], { scrollTop: 1200 });
  assert.equal(turnStartAboveTop(findChatSurface(fakeDoc({ ports: [aligned] }))), false);
});

test('Up first returns to the start of the turn already in progress', () => {
  const first = fakeMark(1);
  const second = fakeMark(2);
  const active = fakeMark(3, true);
  const scrollport = fakeScrollport([
    fakeRow(1, -2000, -1500),
    fakeRow(2, -1500, -600),
    fakeRow(3, -600, 300),
  ], { scrollTop: 1200 });
  const doc = fakeDoc({ navs: [fakeNav([first, second, active])], ports: [scrollport] });

  assert.equal(navigateUserMessage('up', doc), true);
  assert.equal(active.clicked, 1, 'the active mark snaps to its own start');
  assert.equal(first.clicked + second.clicked, 0);
});

test('without a rail, Up aligns the current turn start before stepping back', () => {
  const scrollport = fakeScrollport([
    fakeRow(1, -2000, -1500),
    fakeRow(2, -1500, -600),
    fakeRow(3, -600, 300),
  ], { scrollTop: 1200 });
  const doc = fakeDoc({ ports: [scrollport] });

  assert.equal(navigateUserMessage('up', doc), true);
  assert.deepEqual(scrollport.lastScroll, { top: 576, behavior: 'smooth' });
});

test('a short top turn is revealed instead of jumping to the next turn', () => {
  const active = fakeMark(3, true);
  const scrollport = fakeScrollport([
    fakeRow(1, -2000, -1500),
    fakeRow(2, -100, 40),
    fakeRow(3, 40, 400),
  ], { scrollTop: 1200 });
  const doc = fakeDoc({ navs: [fakeNav([fakeMark(1), fakeMark(2), active])], ports: [scrollport] });

  assert.equal(navigateUserMessage('up', doc), true);
  assert.deepEqual(scrollport.lastScroll, { top: 1076, behavior: 'smooth' });
  assert.equal(active.clicked, 0, 'the active mark belongs to the next turn');
});

test('a short last turn does not make Up scroll down to the highlighted turn', () => {
  const active = fakeMark(3, true);
  const scrollport = fakeScrollport([
    fakeRow(1, -2000, -1500),
    fakeRow(2, -300, 300),
    fakeRow(3, 300, 600),
  ], { scrollTop: 1000, scrollHeight: 1600 });
  const doc = fakeDoc({ navs: [fakeNav([fakeMark(1), fakeMark(2), active])], ports: [scrollport] });

  assert.equal(navigateUserMessage('up', doc), true);
  assert.deepEqual(scrollport.lastScroll, { top: 676, behavior: 'smooth' });
  assert.equal(active.clicked, 0, 'the highlighted latest turn is below the viewport');
});

test('Up steps to the previous turn once the current start is aligned', () => {
  const previous = fakeMark(2);
  const active = fakeMark(3, true);
  const scrollport = fakeScrollport([
    fakeRow(1, -2000, -1500),
    fakeRow(2, -1500, -600),
    fakeRow(3, 24, 500),
  ], { scrollTop: 1200 });
  const doc = fakeDoc({ navs: [fakeNav([fakeMark(1), previous, active])], ports: [scrollport] });

  assert.equal(navigateUserMessage('up', doc), true);
  assert.equal(previous.clicked, 1);
  assert.equal(active.clicked, 0);
});

test('Down from a short top turn lands on the next turn start', () => {
  const scrollport = fakeScrollport([
    fakeRow(1, -2000, -1500),
    fakeRow(2, -100, 40),
    fakeRow(3, 40, 400),
  ], { scrollTop: 1200 });
  const doc = fakeDoc({ ports: [scrollport] });

  assert.equal(navigateUserMessage('down', doc), true);
  assert.deepEqual(scrollport.lastScroll, { top: 1216, behavior: 'smooth' });
});

test('turnAtAnchor and adjacentTurn pick the visible and neighbouring turns', () => {
  const rows = [
    { turn: 1, top: 0, bottom: 100 },
    { turn: 2, top: 150, bottom: 400 },
    { turn: 3, top: 450, bottom: 600 },
  ];
  assert.equal(turnAtAnchor(rows, 20), 1);
  assert.equal(turnAtAnchor(rows, 160), 2);
  assert.equal(turnAtAnchor(rows, 420), 3);
  assert.equal(turnAtAnchor(rows, 900), 3);
  assert.equal(turnAtAnchor([], 10), null);

  assert.equal(adjacentTurn([1, 2, 3], 2, 'up'), 1);
  assert.equal(adjacentTurn([1, 2, 3], 2, 'down'), 3);
  assert.equal(adjacentTurn([1, 2, 3], 1, 'up'), null);
  assert.equal(adjacentTurn([1, 2, 3], 3, 'down'), null);
});

test('findChatSurface dedupes rows; pickTurnRow and scrollToTurnRow align the target', () => {
  const rows = [fakeRow(2, 150, 400), fakeRow(1, 0), fakeRow(2, 150, 400)];
  const scrollport = fakeScrollport(rows, { scrollTop: 100 });
  const surface = findChatSurface(fakeDoc({ ports: [scrollport] }));
  assert.ok(surface);
  assert.deepEqual(surface.rows.map((item) => item.turn), [1, 2]);
  assert.equal(currentTurnOf(surface), 1);

  const next = pickTurnRow(surface, 'down');
  assert.equal(next.turn, 2);
  assert.equal(scrollToTurnRow(surface, next), true);
  assert.deepEqual(scrollport.lastScroll, { top: 226, behavior: 'smooth' });
});

test('at the earliest loaded turn, Up prefers the session loadOlder bridge', () => {
  let calls = 0;
  setMessageNavigationHost({
    loadOlder: () => {
      calls += 1;
      return true;
    },
  });
  try {
    const button = fakeOlderButton();
    const scrollport = fakeScrollport([fakeRow(5, 0, 100)], { flows: [fakeFlow(button)] });
    const doc = fakeDoc({ ports: [scrollport] });
    assert.equal(navigateUserMessage('up', doc), true);
    assert.equal(calls, 1);
    // The DOM fallback is not touched when the session bridge accepted the call.
    assert.equal(button.clicked, 0);
  } finally {
    setMessageNavigationHost(null);
  }
});

test('at the earliest loaded turn, Up clicks the chat load-older control', () => {
  const button = fakeOlderButton();
  const scrollport = fakeScrollport([fakeRow(5, 0, 100)], { flows: [fakeFlow(button)] });
  const doc = fakeDoc({ ports: [scrollport] });

  assert.equal(findLoadOlderButton(doc, scrollport), button);
  assert.equal(navigateUserMessage('up', doc), true);
  assert.equal(button.clicked, 1);

  // While loading (disabled) or when no more history exists, it is a no-op.
  const disabledScrollport = fakeScrollport([fakeRow(5, 0, 100)], { flows: [fakeFlow(fakeOlderButton(true))] });
  const disabledDoc = fakeDoc({ ports: [disabledScrollport] });
  assert.equal(navigateUserMessage('up', disabledDoc), false);
  assert.equal(navigateUserMessage('up', fakeDoc({ ports: [fakeScrollport([fakeRow(5, 0, 100)])] })), false);
});

test('repeatDirection only accepts key repeats of the message shortcuts', () => {
  const rows = [
    { id: 'nav-history.history.prev-message', binding: { code: 'ArrowUp', modifiers: ['alt'] } },
    { id: 'nav-history.history.next-message', binding: { code: 'ArrowDown', modifiers: ['alt'] } },
  ];
  assert.equal(repeatDirection(rows, { kind: 'keyboard', repeat: true, code: 'ArrowUp', alt: true }), 'up');
  assert.equal(repeatDirection(rows, { kind: 'keyboard', repeat: true, code: 'ArrowDown', alt: true }), 'down');
  assert.equal(repeatDirection(rows, { kind: 'keyboard', repeat: false, code: 'ArrowUp', alt: true }), null);
  assert.equal(repeatDirection(rows, { kind: 'keyboard', repeat: true, code: 'ArrowUp' }), null);
  assert.equal(repeatDirection(rows, { kind: 'keyboard', repeat: true, code: 'ArrowUp', alt: true, shift: true }), null);
  assert.equal(repeatDirection(rows, { kind: 'keyboard', repeat: true, code: 'KeyA', alt: true }), null);
  assert.equal(repeatDirection([], { kind: 'keyboard', repeat: true, code: 'ArrowUp', alt: true }), null);
});

test('navigateUserMessage reports false without a rail or transcript', () => {
  assert.equal(navigateUserMessage('down', fakeDoc({})), false);
  assert.equal(navigateUserMessage('down', { querySelectorAll: () => [] }), false);
  assert.equal(navigateUserMessage('down', null), false);
});

test('Ctrl+PageUp/PageDown are the message-navigation defaults', () => {
  const gesture = (code, overrides = {}) => ({ code, ctrlKey: true, altKey: false, shiftKey: false, metaKey: false, ...overrides });
  assert.equal(messagePageDirection(gesture('PageUp')), 'up');
  assert.equal(messagePageDirection(gesture('PageDown')), 'down');
  assert.equal(messagePageDirection(gesture('PageUp', { altKey: true })), null);
  assert.equal(messagePageDirection(gesture('PageDown', { shiftKey: true })), null);
  assert.equal(messagePageDirection({ code: 'PageUp' }), null);
  assert.equal(messagePageDirection(gesture('PageUp', { defaultPrevented: true })), null);
  assert.equal(messagePageDirection(gesture('PageUp', { isComposing: true })), null);
});

function shortcutPage(t) {
  const view = new EventTarget();
  const previous = fakeMark(0);
  const next = fakeMark(2);
  const rail = fakeNav([previous, fakeMark(1, true), next]);
  const doc = Object.assign(new EventTarget(), fakeDoc({ navs: [rail] }), {
    activeElement: null,
    overlay: false,
    querySelector(selector) {
      return this.overlay && selector.includes('[role="dialog"]') ? {} : null;
    },
  });
  view.document = doc;
  const oldWindow = globalThis.window;
  const oldDocument = globalThis.document;
  globalThis.window = view;
  globalThis.document = doc;
  t.after(() => {
    if (oldWindow === undefined) delete globalThis.window;
    else globalThis.window = oldWindow;
    if (oldDocument === undefined) delete globalThis.document;
    else globalThis.document = oldDocument;
  });
  const rows = new Map();
  const preferences = { entry: (id) => rows.get(id), recording: false, isRecording() { return this.recording; } };
  const bind = (id, binding, local = true, extra = {}) => rows.set(id, { binding, local, available: true, ...extra });
  bind(COMMAND_IDS.prevMessage, { code: 'PageUp', modifiers: ['control'] });
  bind(COMMAND_IDS.nextMessage, { code: 'PageDown', modifiers: ['control'] });
  const press = (code, props = {}) => {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { code, ...props });
    view.dispatchEvent(event);
    return event.defaultPrevented;
  };
  return { view, doc, previous, next, preferences, bind, press };
}

test('message dispatch follows rebind, clear and reset without retaining the old Page shortcut', (t) => {
  const { preferences, bind, press, previous, next } = shortcutPage(t);
  // The basic tool owns the message commands and their Page-key layer.
  const registered = new Map();
  const shortcuts = { register(command) { registered.set(command.id, command); return () => registered.delete(command.id); } };
  const dispose = registerBasicShortcuts({ shortcuts }, { focus() {} }, (key) => key, preferences);
  t.after(dispose);
  assert.equal(press('PageUp', { ctrlKey: true }), true);
  assert.equal(previous.clicked, 1);
  bind(COMMAND_IDS.prevMessage, { code: 'KeyK', modifiers: ['control', 'alt'] }, false);
  assert.equal(press('PageUp', { ctrlKey: true }), false);
  assert.equal(press('KeyK', { ctrlKey: true, altKey: true }), false);
  assert.equal(previous.clicked, 1);
  registered.get(COMMAND_IDS.prevMessage).resolve({ region: 'editable', modal: null }).run();
  assert.equal(previous.clicked, 2);
  assert.equal(press('PageDown', { ctrlKey: true }), true);
  assert.equal(next.clicked, 1);

  bind(COMMAND_IDS.prevMessage, { code: 'PageDown', modifiers: ['alt'] });
  assert.equal(press('PageDown', { ctrlKey: true, altKey: true }), false);
  assert.equal(press('PageDown', { altKey: true }), true);
  bind(COMMAND_IDS.prevMessage, null);
  assert.equal(press('PageUp', { ctrlKey: true }), false);
  assert.equal(press('PageDown', { altKey: true }), false);
  assert.equal(previous.clicked, 3);

  bind(COMMAND_IDS.prevMessage, { code: 'PageUp', modifiers: ['control'] });
  assert.equal(press('PageUp', { ctrlKey: true }), true);
  assert.equal(previous.clicked, 4);
  dispose();
  assert.equal(press('PageUp', { ctrlKey: true }), false);
});

test('registered navigation and local keys respect recording, composition, terminal focus and open dialogs', (t) => {
  const { preferences, press, doc, previous } = shortcutPage(t);
  t.after(installPageMessageNavigation(preferences));
  const commands = new Map();
  const shortcuts = { register(command) { commands.set(command.id, command); return () => commands.delete(command.id); } };
  t.after(registerShortcuts({ shortcuts }, {}, (key) => key, preferences));
  assert.deepEqual([...commands.keys()], [COMMAND_IDS.back, COMMAND_IDS.forward]);
  const back = commands.get(COMMAND_IDS.back);
  const checkBlocked = () => {
    assert.equal(press('PageUp', { ctrlKey: true }), false);
    assert.equal(back.resolve({ region: 'page', modal: null }).status, 'pass');
  };
  preferences.recording = true;
  checkBlocked();
  preferences.recording = false;
  doc.dispatchEvent(new Event('compositionstart'));
  checkBlocked();
  doc.dispatchEvent(new Event('compositionend'));
  const terminal = { closest: (selector) => selector === '.xterm' ? {} : null };
  doc.activeElement = { shadowRoot: { activeElement: terminal } };
  checkBlocked();
  doc.activeElement = null;
  doc.overlay = true;
  checkBlocked();
  doc.overlay = false;
  for (const props of [{ isComposing: true }, { keyCode: 229 }, { getModifierState: (key) => key === 'AltGraph' },
    { key: 'Dead' }, {}, { composedPath: () => [terminal] }]) {
    assert.equal(press('PageUp', { ctrlKey: true, ...props }), false);
  }
  assert.equal(back.resolve({ region: 'terminal' }).status, 'pass');
  assert.equal(back.resolve({ region: 'editable', modal: 'shortcuts' }).status, 'pass');
  assert.equal(back.resolve({ region: 'editable', modal: null }).status, 'handled');
  assert.equal(previous.clicked, 0);
  assert.equal(press('PageUp', { ctrlKey: true }), true);
  assert.equal(previous.clicked, 1);
});

test('shared local keys run a basic command once and ignore disabled, conflicting or host-owned bindings', (t) => {
  const { preferences, bind, press } = shortcutPage(t);
  const id = COMMAND_IDS.prevSession;
  const binding = { code: 'ArrowUp', modifiers: ['control'] };
  let moves = 0;
  let lookups = 0;
  preferences.candidate = preferences.entry;
  preferences.entry = (commandId) => { lookups += 1; return preferences.candidate(commandId); };
  t.after(installLocalShortcutKeys(preferences, { [id]: () => { moves += 1; } }));
  bind(id, binding);
  assert.equal(press('KeyA'), false);
  assert.equal(lookups, 0, 'ordinary typing skips the catalog conflict check');
  assert.equal(press('ArrowUp', { ctrlKey: true }), true);
  assert.equal(press('ArrowUp', { ctrlKey: true, repeat: true }), true);
  assert.equal(press('ArrowUp', { ctrlKey: true, shiftKey: true }), false);
  for (const extra of [{ available: false }, { issue: 'reserved' }, { conflicts: ['another.command'] }, { local: false }]) {
    bind(id, binding, true, extra);
    assert.equal(press('ArrowUp', { ctrlKey: true }), false);
  }
  bind(id, null);
  assert.equal(press('ArrowUp', { ctrlKey: true }), false);
  assert.equal(moves, 1);
});

test('native repeats check the live binding and revision, and never replay a local Page key', (t) => {
  const { preferences, bind, press, view, doc, previous } = shortcutPage(t);
  let nativeInput;
  view.dshDesktop = { keyboard: { subscribe(fn) { nativeInput = fn; return () => { nativeInput = null; }; } } };
  const shortcuts = { runtime: 'desktop', platform: 'windows', config: { getSnapshot: () => ({ revision: 'current', status: 'ready' }) } };
  let time = 1000;
  t.mock.method(Date, 'now', () => time);
  t.after(installPageMessageNavigation(preferences));
  const dispose = installRepeatNavigation({ shortcuts }, preferences);
  t.after(dispose);
  const send = (code, props = {}) => nativeInput({ kind: 'keyboard', repeat: true, revision: 'current', code, control: true, ...props });
  press('PageUp', { ctrlKey: true });
  for (const elapsed of [20, 100]) {
    time += elapsed;
    press('PageUp', { ctrlKey: true, repeat: true });
    send('PageUp');
  }
  assert.equal(previous.clicked, 2);
  const binding = { code: 'KeyJ', modifiers: ['control'] };
  bind(COMMAND_IDS.prevMessage, binding, false);
  send('PageUp');
  send('KeyJ', { revision: 'earlier' });
  send('KeyJ', { repeat: false });
  send('KeyJ', { alt: true });
  send('KeyJ', { kind: 'menu' });
  preferences.recording = true;
  send('KeyJ');
  preferences.recording = false;
  doc.dispatchEvent(new Event('compositionstart'));
  send('KeyJ');
  doc.dispatchEvent(new Event('compositionend'));
  doc.activeElement = { closest: () => ({}) };
  send('KeyJ');
  doc.activeElement = null;
  doc.overlay = true;
  send('KeyJ');
  doc.overlay = false;
  assert.equal(previous.clicked, 2);
  send('KeyJ');
  send('KeyJ');
  assert.equal(previous.clicked, 3);
  time += 100;
  bind(COMMAND_IDS.prevMessage, { ...binding, secondCode: 'KeyK' }, false);
  send('KeyJ');
  send('KeyK', { secondCode: 'KeyJ' });
  assert.equal(previous.clicked, 4);
  time += 100;
  bind(COMMAND_IDS.prevMessage, null, false);
  send('KeyK', { secondCode: 'KeyJ' });
  assert.equal(previous.clicked, 4);
  dispose();
  assert.equal(nativeInput, null);
});

test('Web host repeats respect the focused control, current preferences and modal context', (t) => {
  const { preferences, bind, next } = shortcutPage(t);
  let listener;
  let consumed = 0;
  const shortcuts = { runtime: 'web', platform: 'windows', observeFixedInput(fn) { listener = fn; return () => { listener = null; }; } };
  const dispose = installRepeatNavigation({ shortcuts }, preferences);
  t.after(dispose);
  bind(COMMAND_IDS.nextMessage, { code: 'KeyN', modifiers: ['control', 'alt'] }, false);
  const send = (props = {}, context = {}) => listener({ type: 'keydown',
    gesture: { code: 'KeyN', control: true, alt: true, repeat: true, ...props }, context, consume() { consumed += 1; } });
  listener({ type: 'reset' });
  send({ repeat: false });
  send({ composing: true });
  send({ defaultPrevented: true });
  send({}, { region: 'terminal' });
  send({}, { modal: 'confirmation' });
  assert.equal(consumed, 0);
  send({}, { region: 'editable', modal: null });
  assert.equal(consumed, 1);
  assert.equal(next.clicked, 1);
  bind(COMMAND_IDS.nextMessage, null, false);
  send();
  assert.equal(consumed, 1);
  dispose();
  assert.equal(listener, null);
});
