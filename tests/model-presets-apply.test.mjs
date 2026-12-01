/**
 * End-to-end check of the model-presets capability inside the nav-history
 * bundle: it must register its surfaces, expose its shortcut commands, drive
 * `directory.select`, restore remembered efforts, and add its settings block to
 * the existing plugin-detail card.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBundle, resetStorage, storage } from './support.mjs';

const groups = [{
  id: 'p',
  name: 'Provider',
  models: [
    { id: 'm', name: 'Model', reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], defaultEffort: 'low' } },
    { id: 'm2', name: 'Model 2', reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], defaultEffort: 'low' } },
  ],
}];

function readySnapshot(current) {
  return { current, groups, status: 'ready', pending: null, error: null, failures: [], routable: true };
}

function makeSnapshotStore(initial) {
  let snapshot = initial;
  const listeners = new Set();
  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    push(next) {
      snapshot = next;
      for (const listener of Array.from(listeners)) listener();
    },
  };
}

/** A client context just complete enough for the whole bundle. */
function makeContext(initial) {
  const selectionState = { panelId: null, sessionId: 's1' };
  const selections = [];
  const registeredSlots = [];
  const registeredShortcuts = [];
  const effectLabels = [];
  const store = makeSnapshotStore(initial);

  const directory = {
    store,
    load: async () => {},
    select: async (selection) => {
      selections.push(selection);
      store.push(readySnapshot(selection));
      return { ok: true, value: undefined };
    },
  };

  const services = {};
  const ctx = {
    effect(callback, label) {
      effectLabels.push(label);
      const dispose = callback();
      return typeof dispose === 'function' ? dispose : () => {};
    },
    get(name) {
      return services[name];
    },
    inject(deps, callback) {
      const scope = Object.create(ctx);
      scope.effect = ctx.effect;
      for (const dep of deps) {
        if (services[dep] !== undefined) scope[dep] = services[dep];
      }
      callback(scope);
      return () => {};
    },
    locale: {
      register() {},
      bind: () => (key) => key,
    },
    slots: {
      inject(name, callback) {
        callback();
      },
      register(options, component) {
        registeredSlots.push({ options, component });
        return () => {};
      },
    },
    shortcuts: {
      register(options) {
        registeredShortcuts.push(options);
        return () => {};
      },
    },
    layout: {
      panelInfo: { getSnapshot: () => ({ activePanelId: selectionState.panelId }), subscribe: () => () => {} },
      selectPanel() {},
    },
    uiWorkspace: {
      selection: {
        getSnapshot: () => ({ sessionId: selectionState.sessionId }),
        subscribe: () => () => {},
      },
      openSession() {},
    },
    sessions: {
      subagentAddress: () => undefined,
      list: { getSnapshot: () => ({ byId: {} }), subscribe: () => () => {} },
    },
  };

  services.shortcuts = ctx.shortcuts;
  services.uiWorkspace = ctx.uiWorkspace;
  services.sessions = ctx.sessions;
  services.layout = ctx.layout;
  services.modelDirectories = { directoryFor: () => directory };

  return { ctx, selections, registeredSlots, registeredShortcuts, effectLabels, store };
}

function applyBundle(initial) {
  const { plugin } = loadBundle();
  const harness = makeContext(initial || readySnapshot({ provider: 'p', model: 'm2', reasoningEffort: 'low' }));
  plugin.apply(harness.ctx);
  return harness;
}

function shortcut(harness, id) {
  const command = harness.registeredShortcuts.find((item) => item.id === id);
  assert.ok(command, `shortcut ${id} must be registered`);
  return command;
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test('the bundle registers both capabilities and the preset surfaces', () => {
  resetStorage();
  const harness = applyBundle();
  const names = harness.registeredSlots.map((item) => item.options.name).sort();
  assert.deepEqual(names, [
    'conversation.input.model.options',
    'plugins.bundle.config',
    'shell.bottom',
    'shell.overlay',
  ]);
  assert.ok(harness.effectLabels.includes('nav-history: tracking'));
  assert.ok(harness.effectLabels.includes('nav-history: model presets binding'));
  assert.ok(harness.effectLabels.includes('nav-history: model-presets dictionaries'));
});

/** Desktop bridge validation: every segment starts with a letter. */
const HOST_COMMAND_PATTERN = /^[a-z][a-zA-Z0-9-]*(?:\.[a-zA-Z][a-zA-Z0-9-]*)+$/u;

test('every shortcut id satisfies the desktop bridge pattern', () => {
  resetStorage();
  const harness = applyBundle();
  for (const command of harness.registeredShortcuts) {
    assert.match(command.id, HOST_COMMAND_PATTERN, `${command.id} must be accepted by the host`);
  }
});
test('preset shortcuts are ordinary nav-history commands with default bindings', () => {
  resetStorage();
  const harness = applyBundle();
  const ids = harness.registeredShortcuts.map((item) => item.id);
  for (let slot = 1; slot <= 9; slot += 1) assert.ok(ids.includes(`nav-history.preset.slot${slot}`));
  assert.ok(ids.includes('nav-history.effort.up'));
  assert.ok(ids.includes('nav-history.effort.down'));
  assert.equal(new Set(ids).size, ids.length, 'command ids stay unique');

  const first = shortcut(harness, 'nav-history.preset.slot1');
  const ninth = shortcut(harness, 'nav-history.preset.slot9');
  const up = shortcut(harness, 'nav-history.effort.up');
  assert.match(first.label(), /^Nav History: /);
  assert.match(ninth.label(), /^Nav History: /);
  assert.match(up.label(), /^Nav History: /);
  assert.deepEqual(first.defaults['desktop:windows'], { code: 'Digit1', modifiers: ['alt', 'shift'] });
  assert.deepEqual(up.defaults['desktop:windows'], { code: 'ArrowUp', modifiers: ['alt', 'shift'] });
  for (const command of [first, ninth, up, shortcut(harness, 'nav-history.effort.down')]) {
    assert.ok(command.defaults['desktop:macos']);
  }
});

test('a preset shortcut switches the session model and effort', async () => {
  resetStorage();
  storage.set('dsh.model-presets.v1', JSON.stringify({
    version: 1,
    slots: { 1: { provider: 'p', model: 'm', effort: 'high', label: 'Fast' } },
    memory: {},
    rememberEffort: true,
    showToast: true,
  }));
  const harness = applyBundle();
  const command = shortcut(harness, 'nav-history.preset.slot1');
  assert.equal(command.resolve({ region: 'editable' }).status, 'handled');
  command.resolve({ region: 'page' }).run();
  await tick();
  assert.deepEqual(JSON.parse(JSON.stringify(harness.selections[0])), {
    provider: 'p',
    model: 'm',
    reasoningEffort: 'high',
  });
});

test('effort shortcuts walk the declared levels and stop at the edge', async () => {
  resetStorage();
  const harness = applyBundle();
  shortcut(harness, 'nav-history.effort.up').resolve({ region: 'editable' }).run();
  await tick();
  assert.deepEqual(JSON.parse(JSON.stringify(harness.selections[0])), {
    provider: 'p',
    model: 'm2',
    reasoningEffort: 'high',
  });
  shortcut(harness, 'nav-history.effort.up').resolve({ region: 'editable' }).run();
  await tick();
  assert.equal(harness.selections.length, 1, 'already at the highest level');
});

test('a remembered effort is restored after a model switch', async () => {
  resetStorage();
  storage.set('dsh.model-presets.v1', JSON.stringify({
    version: 1,
    slots: {},
    memory: { 'p/m2': 'high' },
    rememberEffort: true,
    showToast: true,
  }));
  const harness = applyBundle(readySnapshot({ provider: 'p', model: 'm', reasoningEffort: 'low' }));
  assert.deepEqual(harness.selections, [], 'binding alone must not select');
  harness.store.push(readySnapshot({ provider: 'p', model: 'm2' }));
  await tick();
  assert.deepEqual(JSON.parse(JSON.stringify(harness.selections[0])), {
    provider: 'p',
    model: 'm2',
    reasoningEffort: 'high',
  });
});

test('the plugin-detail card carries the preset settings block', () => {
  resetStorage();
  storage.set('dsh.model-presets.v1', JSON.stringify({
    version: 1,
    slots: { 1: { provider: 'p', model: 'm', effort: 'high', label: 'Fast' } },
    memory: {},
    rememberEffort: true,
    showToast: true,
  }));
  const harness = applyBundle();
  const config = harness.registeredSlots.find((item) => item.options.name === 'plugins.bundle.config');
  const tree = config.component({ t: (key) => key, view: 'page' });
  const element = tree[tree.length - 1];
  assert.ok(Array.isArray(element), 'the preset block is contributed as an element');
  assert.equal(typeof element[0], 'function', 'it renders through a component');
  const block = element[0](element[1]);
  assert.equal(block[0], 'div');
  assert.equal(block[1].className, 'dmp-settings');
  assert.equal(block[1]['data-dsh-nav-history'], 'model-presets-settings');
  let children = block.slice(2);
  if (children.length === 1 && Array.isArray(children[0])) children = children[0];
  const list = children.find((child) => Array.isArray(child) && child[1] && child[1].className === 'dmp-cfg-list');
  assert.ok(list, 'a saved preset renders a list row');
});

test('the composer model menu renders the preset section', () => {
  resetStorage();
  storage.set('dsh.model-presets.v1', JSON.stringify({
    version: 1,
    slots: { 1: { provider: 'p', model: 'm', effort: 'high', label: 'Fast' } },
    memory: {},
    rememberEffort: true,
    showToast: true,
  }));
  const harness = applyBundle();
  const menu = harness.registeredSlots.find((item) => item.options.name === 'conversation.input.model.options');
  assert.equal(menu.options.locale, 'model-presets');
  const tree = menu.component({ t: (key) => key, sessionId: 's1', dismiss() {}, locked: false });
  assert.equal(tree[0], 'div');
  assert.equal(tree[1].className, 'dmp-section');
  let children = tree.slice(2);
  if (children.length === 1 && Array.isArray(children[0])) children = children[0];
  const row = children.find((child) => Array.isArray(child) && child[1] && String(child[1].className || '').includes('dmp-row'));
  assert.ok(row, 'a preset row renders inside the menu section');
  const badge = (row[2] || []).find((child) => Array.isArray(child) && child[1] && child[1].className === 'dmp-badge');
  assert.ok(badge, 'the row shows its slot badge');
});
