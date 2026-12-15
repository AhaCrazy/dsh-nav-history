/**
 * Pure logic of the toolset card, the per-tool enable store, and the two
 * surfaces that must react to it. Rendering through the real dictionaries also
 * guards the regression that made the settings page show raw `config.*` keys.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LIST_VIEW,
  formatText,
  isToolView,
  nextView,
  resolveStatus,
  statusLabelKey,
} from '../src/toolset/routing.js';
import { createToolStore } from '../src/toolset/store.js';
import { TOOL_BASIC, TOOL_MARKS, TOOL_NAV, TOOL_PRESETS, TOOLS_KEY } from '../src/toolset/constants.js';
import { toolEn, toolZh } from '../src/toolset/locales.js';
import { zh, en } from '../src/locales.js';
import { mpEn, mpZh } from '../src/model-presets/locales.js';
import { marksEn, marksZh } from '../src/session-marks/locales.js';
import { COMMAND_IDS } from '../src/constants.js';
import { createBasicSettings, createNavBar, createNavHistorySettings } from '../src/view.js';
import { createToolGate, createToolsetCard } from '../src/toolset/view.js';
import { createHookRuntime } from './hook-harness.mjs';
import { ReactStub, findAll, resetStorage, storage, windowStub } from './support.mjs';

/** Collect every rendered text node (i18n leaks show up here as raw keys). */
function texts(tree, out = []) {
  if (typeof tree === 'string') {
    out.push(tree);
    return out;
  }
  if (!Array.isArray(tree)) return out;
  for (const child of tree) {
    if (typeof child === 'string' || Array.isArray(child)) texts(child, out);
  }
  return out;
}

test('nextView opens one tool page and returns to the list', () => {
  const opened = nextView(LIST_VIEW, { type: 'open', id: TOOL_NAV });
  assert.deepEqual(opened, { kind: 'tool', id: TOOL_NAV });
  assert.equal(isToolView(opened), true);
  assert.equal(nextView(opened, { type: 'open', id: TOOL_PRESETS }).id, TOOL_PRESETS);
  assert.deepEqual(nextView(opened, { type: 'back' }), LIST_VIEW);
  assert.equal(isToolView(LIST_VIEW), false);
});

test('nextView ignores unknown actions instead of losing the current page', () => {
  const opened = { kind: 'tool', id: TOOL_NAV };
  assert.equal(nextView(opened, null), opened);
  assert.equal(nextView(opened, { type: 'open' }), opened);
  assert.equal(nextView(opened, { type: 'open', id: '' }), opened);
  assert.equal(nextView(opened, { type: 'explode' }), opened);
});

test('resolveStatus lets the tool switch win over tool readiness', () => {
  const tool = { status: () => 'needs-config' };
  assert.equal(resolveStatus(tool, false), 'disabled');
  assert.equal(resolveStatus(tool, true), 'needs-config');
  assert.equal(resolveStatus({}, true), 'running');
  assert.equal(resolveStatus({ status: () => undefined }, true), 'running');
});

test('every status maps to a locale key that both dictionaries provide', () => {
  const statuses = ['running', 'disabled', 'needs-config', 'unavailable'];
  for (const status of statuses) {
    const key = statusLabelKey(status);
    assert.ok(key in toolZh, `${key} missing from zh`);
    assert.ok(key in toolEn, `${key} missing from en`);
  }
});

/**
 * The host's locale contract is a flat `Record<key, string>` map: `lookup()`
 * does `dict[key]` and never flattens nested objects. A nested dictionary entry
 * silently renders as its own key, which is how the old card displayed
 * `config.title`. This test is the regression guard for that whole class.
 */
test('every locale dictionary is a flat key -> string map', () => {
  const dicts = { zh, en, mpZh, mpEn, marksZh, marksEn, toolZh, toolEn };
  for (const [name, dict] of Object.entries(dicts)) {
    for (const [key, value] of Object.entries(dict)) {
      assert.equal(typeof value, 'string', `${name}['${key}'] must be a string, not a nested object`);
    }
  }
});

test('the toolset and session-marks dictionaries stay in sync', () => {
  assert.deepEqual(Object.keys(toolZh).sort(), Object.keys(toolEn).sort());
  assert.deepEqual(Object.keys(marksZh).sort(), Object.keys(marksEn).sort());
  assert.equal(formatText((k) => marksZh[k], 'filter.soloHint', { key: 'Ctrl' }), 'Ctrl+点击仅开启此项');
  assert.equal(formatText((k) => marksZh[k], 'filter.soloFooter', { key: '⌘' }), '点击切换 · ⌘+点击仅开启此项');
  assert.equal(formatText((k) => marksZh[k], 'filter.soloKeyFooter', { key: 'Ctrl' }), 'Enter 切换 · Ctrl+Enter 仅开启此项 · Esc 关闭');
  assert.equal(formatText((k) => marksEn[k], 'filter.soloHint', { key: 'Ctrl' }), 'Ctrl+click to enable only this');
  assert.equal(formatText((k) => marksEn[k], 'filter.soloFooter', { key: '⌘' }), 'Click to toggle · ⌘+click for solo');
  assert.equal(formatText((k) => marksEn[k], 'filter.soloKeyFooter', { key: 'Ctrl' }), 'Enter toggle · Ctrl+Enter solo · Esc close');
});

test('formatText fills the placeholders the card passes', () => {
  const t = (key) => (key === 'tools.count' ? '{count} tools · {enabled} running' : key);
  assert.equal(formatText(t, 'tools.count', { count: 2, enabled: 1 }), '2 tools · 1 running');
  assert.equal(formatText(t, 'tools.title'), 'tools.title');
});

test('the navigation settings page renders real copy, never raw i18n keys', () => {
  const dictionary = { ...toolZh, ...zh };
  const t = (key) => (Object.prototype.hasOwnProperty.call(dictionary, key) ? dictionary[key] : key);
  const controller = {
    getMaxVisible: () => 3,
    getEntryWidth: () => 160,
    subscribe: () => () => {},
    setMaxVisible() {},
    setEntryWidth() {},
  };
  const Settings = createNavHistorySettings(ReactStub, controller, t);
  const rendered = texts(Settings({}));
  assert.ok(rendered.length > 5, 'the page renders its copy');
  assert.deepEqual(
    rendered.filter((line) => line.startsWith('config.')),
    [],
    'no raw key may reach the DOM',
  );
  assert.ok(rendered.includes('显示'), 'group heading is translated');
  assert.ok(rendered.includes('恢复默认'), 'reset control is translated');
});

test('the basic settings page owns the message shortcuts and their hint', () => {
  const dictionary = { ...toolZh, ...zh };
  const t = (key) => (Object.prototype.hasOwnProperty.call(dictionary, key) ? dictionary[key] : key);
  const entries = new Map([
    [COMMAND_IDS.prevMessage, { binding: { code: 'PageUp', modifiers: ['control'] }, keys: ['Ctrl', '+', 'PgUp'] }],
    [COMMAND_IDS.nextMessage, { binding: { code: 'PageDown', modifiers: ['control'] }, keys: ['Ctrl', '+', 'PgDn'] }],
    [COMMAND_IDS.prevSession, { binding: { code: 'ArrowUp', modifiers: ['control'] }, keys: ['Ctrl', '+', '↑'] }],
    [COMMAND_IDS.nextSession, { binding: { code: 'ArrowDown', modifiers: ['control'] }, keys: ['Ctrl', '+', '↓'] }],
    [COMMAND_IDS.focusInput, { binding: { code: 'KeyI', modifiers: ['alt'] }, keys: ['Alt', '+', 'I'] }],
  ]);
  const preferences = { entry: (id) => entries.get(id), subscribe: () => () => {} };
  const Settings = createBasicSettings(ReactStub, t);
  const rendered = Settings({ shortcutPreferences: preferences });
  const ids = findAll(rendered, (node) => node[1]?.['data-shortcut-id'])
    .map((node) => node[1]['data-shortcut-id']);
  assert.deepEqual(ids, [
    COMMAND_IDS.prevMessage,
    COMMAND_IDS.nextMessage,
    COMMAND_IDS.prevSession,
    COMMAND_IDS.nextSession,
    COMMAND_IDS.focusInput,
  ]);
  const copy = texts(rendered);
  assert.ok(copy.includes('上一条用户消息'), 'the moved row keeps its label');
  assert.ok(copy.includes('Ctrl+PgUp'), 'the Page-key chord renders as one key label');
  assert.ok(copy.some((line) => line.includes('切换标签页')), 'the browser-conflict hint follows the rows');
});

test('the tool store defaults to enabled and persists a toggle', () => {
  resetStorage();
  const first = createToolStore([TOOL_NAV, TOOL_PRESETS]);
  assert.equal(first.getEnabled(TOOL_NAV), true);
  assert.equal(first.getEnabled(TOOL_PRESETS), true);
  assert.equal(first.enabledCount(), 2);

  first.setEnabled(TOOL_PRESETS, false);
  assert.equal(first.getEnabled(TOOL_PRESETS), false);
  assert.equal(first.enabledCount(), 1);
  assert.deepEqual(JSON.parse(storage.get(TOOLS_KEY)), {
    [TOOL_NAV]: true,
    [TOOL_PRESETS]: false,
  });

  const second = createToolStore([TOOL_NAV, TOOL_PRESETS]);
  assert.equal(second.getEnabled(TOOL_PRESETS), false);
  second.dispose();
  first.dispose();
});

test('basic stays on with stale settings, all other tools off and external writes', () => {
  resetStorage();
  const ids = [TOOL_BASIC, TOOL_NAV, TOOL_PRESETS, TOOL_MARKS];
  const off = Object.fromEntries(ids.map((id) => [id, false]));
  storage.set(TOOLS_KEY, JSON.stringify(off));
  const store = createToolStore(ids);
  assert.deepEqual(store.snapshot(), { ...off, [TOOL_BASIC]: true });
  store.setEnabled(TOOL_BASIC, false);
  assert.equal(store.enabledCount(), 1);
  storage.set(TOOLS_KEY, JSON.stringify({ ...off, [TOOL_BASIC]: 'false', [TOOL_NAV]: true }));
  windowStub.dispatch('storage', { key: TOOLS_KEY });
  assert.equal(store.getEnabled(TOOL_NAV), true);
  assert.equal(store.getEnabled(TOOL_BASIC), true);
  store.dispose();
});

test('the store normalises a stale map and ignores unknown ids', () => {
  resetStorage();
  storage.set(TOOLS_KEY, JSON.stringify({ 'removed-tool': false, [TOOL_NAV]: false }));
  const store = createToolStore([TOOL_NAV, TOOL_PRESETS]);
  assert.deepEqual(store.snapshot(), { [TOOL_NAV]: false, [TOOL_PRESETS]: true });
  store.setEnabled('removed-tool', true);
  assert.deepEqual(store.snapshot(), { [TOOL_NAV]: false, [TOOL_PRESETS]: true });
  store.dispose();
});

test('a hand-edited string "false" still counts as disabled, corrupt JSON as enabled', () => {
  resetStorage();
  storage.set(TOOLS_KEY, JSON.stringify({ [TOOL_NAV]: 'false', [TOOL_PRESETS]: 'yes' }));
  const store = createToolStore([TOOL_NAV, TOOL_PRESETS]);
  assert.equal(store.getEnabled(TOOL_NAV), false);
  assert.equal(store.getEnabled(TOOL_PRESETS), true);
  store.dispose();

  resetStorage();
  storage.set(TOOLS_KEY, 'not-json{');
  const fallback = createToolStore([TOOL_NAV, TOOL_PRESETS]);
  assert.equal(fallback.getEnabled(TOOL_NAV), true);
  assert.equal(fallback.getEnabled(TOOL_PRESETS), true);
  fallback.dispose();
});

test('the store adopts a write from another DSH window', () => {
  const original = globalThis.window;
  const listeners = new Map();
  globalThis.window = {
    addEventListener: (type, listener) => listeners.set(type, listener),
    removeEventListener: (type) => listeners.delete(type),
  };
  try {
    resetStorage();
    const store = createToolStore([TOOL_NAV, TOOL_PRESETS]);
    storage.set(TOOLS_KEY, JSON.stringify({ [TOOL_NAV]: false, [TOOL_PRESETS]: true }));
    listeners.get('storage')({ key: TOOLS_KEY });
    assert.equal(store.getEnabled(TOOL_NAV), false);
    store.dispose();
    assert.equal(listeners.has('storage'), false, 'dispose detaches the storage listener');
  } finally {
    globalThis.window = original;
  }
});

test('the store notifies subscribers and unsubscribes cleanly', () => {
  resetStorage();
  const store = createToolStore([TOOL_NAV, TOOL_PRESETS]);
  let calls = 0;
  const off = store.subscribe(() => {
    calls += 1;
  });
  store.setEnabled(TOOL_NAV, false);
  store.setEnabled(TOOL_NAV, false);
  assert.equal(calls, 1, 'a no-op write must not notify');
  off();
  store.setEnabled(TOOL_NAV, true);
  assert.equal(calls, 1);
  store.dispose();
});

test('a broken listener cannot stop the others', () => {
  resetStorage();
  const store = createToolStore([TOOL_NAV, TOOL_PRESETS]);
  let reached = 0;
  store.subscribe(() => {
    throw new Error('boom');
  });
  store.subscribe(() => {
    reached += 1;
  });
  store.setEnabled(TOOL_PRESETS, false);
  assert.equal(reached, 1);
  store.dispose();
});

test('a gated surface hides and returns with its tool switch', () => {
  const runtime = createHookRuntime();
  let enabled = true;
  const listeners = new Set();
  const gate = {
    enabled: () => enabled,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const Inner = () => ['div', { className: 'inner' }];
  const Gated = createToolGate(runtime.React, Inner, gate);
  runtime.mount(Gated, {});
  assert.ok(runtime.tree, 'renders while the tool is on');

  enabled = false;
  for (const listener of [...listeners]) listener();
  assert.equal(runtime.tree, null, 'goes away without unregistering the slot');

  enabled = true;
  for (const listener of [...listeners]) listener();
  assert.ok(runtime.tree, 'comes back when the tool is switched on again');
  runtime.unmount();
});

test('the bottom bar follows its tool switch through the gate subscription', () => {
  const runtime = createHookRuntime();
  let enabled = true;
  const listeners = new Set();
  const gate = {
    enabled: () => enabled,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const controller = {
    getSnapshot: () => ({
      items: [],
      index: 0,
      canBack: false,
      canForward: false,
      entryWidth: 160,
      label: 'page',
      kind: 'session',
    }),
    subscribe: () => () => {},
    back() {},
    forward() {},
    jumpTo() {},
  };
  const NavBar = createNavBar(runtime.React, controller, (key) => key, gate);
  runtime.mount(NavBar, { t: (key) => key });
  assert.ok(runtime.tree, 'bar renders while the navigation tool is on');

  enabled = false;
  for (const listener of [...listeners]) listener();
  assert.equal(runtime.tree, null, 'bar disappears with the tool');

  enabled = true;
  for (const listener of [...listeners]) listener();
  assert.ok(runtime.tree, 'bar returns with the tool');
  runtime.unmount();
});

/** One tool, so the two card pages can be exercised without the plugin context. */
function buildCard(runtime) {
  const store = {
    snapshot: () => ({ alpha: true }),
    getEnabled: () => true,
    setEnabled() {},
    subscribe: () => () => {},
  };
  const tool = {
    id: 'alpha',
    order: 1,
    titleKey: 'tool.alpha.title',
    descKey: 'tool.alpha.desc',
    summaryKey: 'tool.alpha.summary',
    summaryVars: () => ({ count: 2 }),
    status: () => 'running',
    Settings: () => ['div', { className: 'alpha-settings' }],
  };
  return createToolsetCard(runtime.React, { tools: [tool], store, t: (key) => key });
}

test('the card opens a tool page and comes back to the list', () => {
  const runtime = createHookRuntime();
  runtime.mount(buildCard(runtime), {});
  assert.equal(runtime.tree[1]['data-view'], 'list');

  const row = findAll(runtime.tree, (node) => node[1] && node[1].className === 'dnt-row-main')[0];
  assert.ok(row, 'the tool row renders');
  row[1].onClick({ stopPropagation() {} });
  assert.equal(runtime.tree[1]['data-view'], 'tool');
  assert.equal(
    findAll(runtime.tree, (node) => node[1] && node[1].className === 'dnt-back').length,
    1,
    'the tool page offers a way back',
  );

  const back = findAll(runtime.tree, (node) => node[1] && node[1].className === 'dnt-back')[0];
  back[1].onClick();
  assert.equal(runtime.tree[1]['data-view'], 'list');
  runtime.unmount();
});

test('a tool page lets its controls consume Escape before navigating back', () => {
  const runtime = createHookRuntime();
  runtime.mount(buildCard(runtime), { initialView: { kind: 'tool', id: 'alpha' } });
  const bubble = (extra) => runtime.tree[1].onKeyDown({
    key: 'Escape',
    preventDefault() {},
    stopPropagation() {},
    ...extra,
  });

  bubble({ nativeEvent: { isComposing: true } });
  assert.equal(runtime.tree[1]['data-view'], 'tool', 'IME composition keeps Escape');
  bubble({ defaultPrevented: true });
  assert.equal(runtime.tree[1]['data-view'], 'tool', 'closing a nested picker keeps the tool page open');

  let blurred = false;
  bubble({ target: { closest: () => ({}), blur() { blurred = true; } } });
  assert.equal(blurred, true, 'the field commits before leaving the page');
  assert.equal(runtime.tree[1]['data-view'], 'list');
  assert.equal(runtime.tree[1].onKeyDown, undefined, 'the tools list leaves Escape to the host');
  runtime.unmount();
});
