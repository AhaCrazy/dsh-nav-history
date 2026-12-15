/**
 * End-to-end check of the model-presets capability inside the nav-history
 * bundle: it must register its surfaces, expose its shortcut commands, drive
 * `directory.select`, restore remembered efforts, and add its settings block to
 * the existing plugin-detail card.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { documentStub, findAll, loadBundle, renderComponent, renderNode, resetStorage, storage } from './support.mjs';
import { createHookRuntime } from './hook-harness.mjs';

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
  const openedSessions = [];
  const composerFocuses = [];
  const registeredSlots = [];
  const registeredShortcuts = [];
  const contextMenuContributions = [];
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
  const shortcutEdits = [];
  const shortcutRecordings = [];
  const shortcutRows = [];
  const statusListeners = new Set();
  let statuses = new Map();
  let projectionsBySession = {};
  const workspaceListeners = new Set();
  const sessionListeners = new Set();
  let archivedSessionIds = [];
  let sessionIds = ['s1', 's2', 's3', 'sub1'];
  // Mirrors SessionListState.phase: 'pending' until the first Host pull lands.
  let sessionPhase = 'ready';
  let sessionById = {
    s1: { displayTitle: 'Session One', cwd: 'C:/one' },
    s2: { displayTitle: 'Session Two', cwd: 'C:/two' },
    s3: { displayTitle: 'Session Three', cwd: 'C:/three' },
    sub1: { displayTitle: 'Subagent One', cwd: 'C:/sub', origin: 'subagent' },
  };
  let workspaceSessionIds = ['s1', 's2', 's3'];
  const setStatuses = (next) => {
    statuses = next;
    for (const listener of Array.from(statusListeners)) listener();
  };
  const setProjections = (next) => {
    projectionsBySession = next && typeof next === 'object' ? next : {};
  };
  const setArchived = (next) => {
    archivedSessionIds = Array.isArray(next) ? [...next] : [];
    for (const listener of Array.from(workspaceListeners)) listener();
  };
  const setSessions = (ids) => {
    sessionIds = [...ids, 'sub1'];
    sessionById = { sub1: { displayTitle: 'Subagent One', cwd: 'C:/sub', origin: 'subagent' } };
    for (const id of ids) sessionById[id] = { displayTitle: `Session ${id}`, cwd: `C:/${id}` };
    workspaceSessionIds = [...ids];
    for (const listener of Array.from(sessionListeners)) listener();
    for (const listener of Array.from(workspaceListeners)) listener();
  };
  /** Flip SessionListState.phase and notify, like the first Host list pull. */
  const setSessionPhase = (next) => {
    sessionPhase = next === 'pending' ? 'pending' : 'ready';
    for (const listener of Array.from(sessionListeners)) listener();
  };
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
        const binding = options.defaults && options.defaults['desktop:windows'];
        shortcutRows.push({
          id: options.id,
          binding: binding || null,
          keys: binding ? ['Alt', '+', 'Shift', '+', String(binding.code).replace(/^(Digit|Key)/, '')] : [],
          issue: null,
          conflicts: [],
          modified: false,
        });
        return () => {};
      },
      catalog: {
        getSnapshot: () => shortcutRows,
        subscribe: () => () => {},
      },
      config: { getSnapshot: () => ({ revision: 'rev-1' }) },
      describeBinding: (binding) => ({ binding, keys: ['Alt', '+', 'X'], issue: null, conflicts: [] }),
      edit: async (edit, revision) => {
        shortcutEdits.push({ edit, revision });
        const row = shortcutRows.find((item) => item.id === edit.id);
        if (row) {
          row.modified = edit.type === 'set';
          row.binding = row.modified ? edit.binding : registeredShortcuts.find((item) => item.id === edit.id)?.defaults?.['desktop:windows'] || null;
          row.keys = [];
        }
        return { status: 'saved', snapshot: {} };
      },
      recording: async (active) => {
        shortcutRecordings.push(active);
      },
    },
    contextMenus: {
      register(contribution) {
        contextMenuContributions.push(contribution);
        return () => {
          const index = contextMenuContributions.indexOf(contribution);
          if (index >= 0) contextMenuContributions.splice(index, 1);
        };
      },
    },
    uiSession: {
      sessionStatus: {
        getSnapshot: () => statuses,
        subscribe: (listener) => {
          statusListeners.add(listener);
          return () => statusListeners.delete(listener);
        },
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
      openSession(id) { openedSessions.push(id); },
    },
    sessions: {
      subagentAddress: () => undefined,
      list: {
        getSnapshot: () => ({
          ids: sessionIds,
          byId: sessionById,
          phase: sessionPhase,
          projectionsBySession,
        }),
        subscribe: (listener) => {
          sessionListeners.add(listener);
          return () => sessionListeners.delete(listener);
        },
      },
      scope: () => ({
        get: (name) => (name === 'conversation'
          ? { input: { for: () => ({ focus: () => composerFocuses.push('focus') }) } }
          : undefined),
      }),
    },
    workspaces: {
      list: {
        getSnapshot: () => ({
          items: [{ workspaceId: 'w1', sessionIds: workspaceSessionIds }],
          pinnedSessionIds: [],
          archivedSessionIds,
        }),
        subscribe: (listener) => {
          workspaceListeners.add(listener);
          return () => workspaceListeners.delete(listener);
        },
      },
    },
  };

  services.shortcuts = ctx.shortcuts;
  services.uiWorkspace = ctx.uiWorkspace;
  services.sessions = ctx.sessions;
  services.uiSession = ctx.uiSession;
  services.workspaces = ctx.workspaces;
  services.layout = ctx.layout;
  services.modelDirectories = { directoryFor: () => directory };

  return { ctx, selections, openedSessions, selectionState, composerFocuses, registeredSlots, registeredShortcuts, contextMenuContributions, effectLabels, store, shortcutEdits, shortcutRecordings, shortcutRows, setStatuses, setProjections, setArchived, setSessions, setSessionPhase };
}

function applyBundle(initial, React) {
  const { plugin, window: bundleWindow } = loadBundle(React);
  const harness = makeContext(initial || readySnapshot({ provider: 'p', model: 'm2', reasoningEffort: 'low' }));
  plugin.apply(harness.ctx);
  harness.bundleWindow = bundleWindow;
  return harness;
}

function shortcut(harness, id) {
  const command = harness.registeredShortcuts.find((item) => item.id === id);
  assert.ok(command, `shortcut ${id} must be registered`);
  return command;
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function mountToolSettings(runtime, harness, id) {
  const config = harness.registeredSlots.find((item) => item.options.name === 'plugins.bundle.config');
  const page = runtime.mount(config.component, { initialView: { kind: 'tool', id } });
  const settings = findAll(page, (node) => node[1]?.toolId === id)[0];
  runtime.unmount();
  return runtime.mount(settings[0], settings[1]);
}

test('the bundle registers the toolset and the preset surfaces', () => {
  resetStorage();
  const harness = applyBundle();
  const names = harness.registeredSlots.map((item) => item.options.name).sort();
  assert.deepEqual(names, [
    'contextMenu.icon',
    'conversation.input.model.options',
    'plugins.bundle.config',
    'shell.bottom',
    'shell.overlay',
    'shell.overlay',
    'shell.overlay',
    'sidebar.session.row.trailing',
    'sidebar.workspaces.session.row.action',
  ]);
  assert.ok(harness.effectLabels.includes('nav-history: tracking'));
  assert.ok(harness.effectLabels.includes('nav-history: model presets binding'));
  assert.ok(harness.effectLabels.includes('nav-history: model-presets dictionaries'));
  assert.ok(harness.effectLabels.includes('nav-history: session-marks dictionaries'));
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
test('only occupied slots register preset shortcut commands', () => {
  resetStorage();
  const empty = applyBundle();
  const emptyIds = empty.registeredShortcuts.map((item) => item.id);
  assert.equal(
    emptyIds.filter((id) => id.startsWith('nav-history.presets.slot')).length,
    0,
    'an empty preset list must not show any slot shortcut',
  );
  assert.ok(emptyIds.includes('nav-history.presets.effort.up'));
  assert.ok(emptyIds.includes('nav-history.presets.effort.down'));
  assert.ok(emptyIds.includes('nav-history.presets.model-menu'), 'the menu opener does not depend on saved slots');

  resetStorage();
  storage.set('dsh.model-presets.v1', JSON.stringify({
    version: 1,
    slots: {
      1: { provider: 'p', model: 'm', effort: 'high' },
      2: { provider: 'p', model: 'm2', effort: 'low' },
    },
    memory: {},
    rememberEffort: true,
    showToast: true,
  }));
  const harness = applyBundle();
  const ids = harness.registeredShortcuts.map((item) => item.id);
  assert.ok(ids.includes('nav-history.presets.slot1'));
  assert.ok(ids.includes('nav-history.presets.slot2'));
  assert.equal(ids.includes('nav-history.presets.slot3'), false, 'only existing slots register commands');
  assert.equal(ids.includes('nav-history.presets.slot9'), false);
});

test('new slots start unbound while effort and menu keep their defaults', () => {
  resetStorage();
  storage.set('dsh.model-presets.v1', JSON.stringify({
    version: 1,
    slots: {
      1: { provider: 'p', model: 'm', effort: 'high' },
      2: { provider: 'p', model: 'm2', effort: 'low' },
    },
    memory: {},
    rememberEffort: true,
    showToast: true,
  }));
  const harness = applyBundle();
  const first = shortcut(harness, 'nav-history.presets.slot1');
  const second = shortcut(harness, 'nav-history.presets.slot2');
  const up = shortcut(harness, 'nav-history.presets.effort.up');
  const down = shortcut(harness, 'nav-history.presets.effort.down');
  const menu = shortcut(harness, 'nav-history.presets.model-menu');
  assert.equal(new Set(harness.registeredShortcuts.map((item) => item.id)).size, harness.registeredShortcuts.length, 'command ids stay unique');

  assert.match(first.label(), /^Nav History: /);
  assert.match(second.label(), /^Nav History: /);
  assert.match(up.label(), /^Nav History: /);
  assert.match(menu.label(), /^Nav History: /);
  /* Slots are picked from the Alt+M menu (or its digits) and carry no global
     chord until the user records one. */
  assert.deepEqual(first.defaults, {});
  assert.deepEqual(second.defaults, {});
  /* The effort keys follow the catalog's list direction: the effort menu runs
     low → high top to bottom, so Down raises and Up lowers. */
  assert.deepEqual(up.defaults['desktop:windows'], { code: 'ArrowDown', modifiers: ['alt', 'shift'] });
  assert.deepEqual(down.defaults['desktop:windows'], { code: 'ArrowUp', modifiers: ['alt', 'shift'] });
  assert.deepEqual(menu.defaults['desktop:windows'], { code: 'KeyM', modifiers: ['alt'] });
  assert.deepEqual(menu.defaults['web:windows'], { code: 'KeyM', modifiers: ['primary', 'shift'] });
  assert.equal(up.defaults['web:windows'], undefined, 'effort keeps its desktop-only default');
  for (const command of [up, down, menu]) {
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
  const command = shortcut(harness, 'nav-history.presets.slot1');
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
  shortcut(harness, 'nav-history.presets.effort.up').resolve({ region: 'editable' }).run();
  await tick();
  assert.deepEqual(JSON.parse(JSON.stringify(harness.selections[0])), {
    provider: 'p',
    model: 'm2',
    reasoningEffort: 'high',
  });
  shortcut(harness, 'nav-history.presets.effort.up').resolve({ region: 'editable' }).run();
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
  // The toolset card opens the preset tool's page; the settings live inside it.
  const detail = config.component({ view: 'page', initialView: { kind: 'tool', id: 'model-presets' } });
  const settingsNode = findAll(
    detail,
    (node) => typeof node[0] === 'function' && node[1] && node[1].toolId === 'model-presets',
  )[0];
  assert.ok(settingsNode, 'the preset tool page carries its settings');
  const block = renderNode(settingsNode);
  assert.equal(block[0], 'div');
  assert.equal(block[1].className, 'dnt-settings');
  assert.equal(block[1]['data-dsh-nav-history'], 'model-presets-settings');
  const list = findAll(block, (child) => child[1] && child[1].className === 'dmp-cfg-list')[0];
  assert.ok(list, 'a saved preset renders a list row');
});

test('add a preset from the settings picker using the keyboard', () => {
  resetStorage();
  const runtime = createHookRuntime();
  const harness = applyBundle(readySnapshot({ provider: 'p', model: 'm' }), runtime.React);
  mountToolSettings(runtime, harness, 'model-presets');
  const button = (text) => findAll(runtime.tree, (node) => node[0] === 'button' && node[2] === text)[0];
  const search = () => findAll(runtime.tree, (node) => node[1]?.role === 'combobox')[0];
  const option = (name) => findAll(runtime.tree, (node) => node[1]?.role === 'option' && node[2] === name)[0];
  const modelButton = () => findAll(runtime.tree, (node) => node[1]?.['aria-haspopup'] === 'listbox')[0];
  try {
    button('config.addSlot')[1].onClick();
    modelButton()[1].onClick();
    const picker = findAll(runtime.tree, (node) => node[1]?.className === 'dmp-picker')[0];
    let consumed = false;
    picker[1].onKeyDown({ key: 'Escape', preventDefault() { consumed = true; } });
    assert.ok(consumed && modelButton()[1].autoFocus, 'Escape closes the picker and returns focus inside the form');
    modelButton()[1].onClick();
    const list = findAll(runtime.tree, (node) => node[1]?.role === 'listbox')[0];
    assert.ok(list[1].id);
    assert.equal(search()[1]['aria-controls'], list[1].id);
    assert.equal(search()[1]['aria-activedescendant'], option('Model')[1].id);
    search()[1].onKeyDown({ key: 'ArrowDown', preventDefault() {} });
    assert.equal(search()[1]['aria-activedescendant'], option('Model 2')[1].id);
    search()[1].onKeyDown({ key: 'Enter', preventDefault() {} });
    assert.equal(search(), undefined);
    const effort = findAll(runtime.tree, (node) => node[0] === 'select')[0];
    effort[1].onChange({ currentTarget: { value: 'high' } });
    button('config.addConfirm')[1].onClick();
    const saved = JSON.parse(storage.get('dsh.model-presets.v1')).slots['1'];
    assert.equal(saved.provider, 'p');
    assert.equal(saved.model, 'm2');
    assert.equal(saved.effort, 'high');
  } finally {
    runtime.unmount();
  }
});

test('a message shortcut can be recorded, cleared and restored on the basic settings page', async () => {
  resetStorage();
  const runtime = createHookRuntime();
  const harness = applyBundle(undefined, runtime.React);
  mountToolSettings(runtime, harness, 'basic');
  const control = () => findAll(runtime.tree, (node) => node[1]?.['data-shortcut-id'] === 'nav-history.history.prev-message')[0];
  const action = (name) => findAll(control(), (node) => node[1]?.['data-shortcut-action'] === name)[0];
  const gesture = () => ({ code: 'PageDown', key: 'PageDown', ctrlKey: true, shiftKey: true, preventDefault() {}, stopPropagation() {} });
  try {
    assert.equal(action('record')[2], 'Ctrl+PgUp');
    action('record')[1].onClick();
    await tick();
    documentStub.dispatch('keydown', gesture());
    documentStub.dispatch('keyup', gesture());
    await tick();
    assert.equal(action('record')[2], 'Ctrl+Shift+PgDn');
    assert.deepEqual(harness.shortcutRecordings, [true, false]);
    action('clear')[1].onClick();
    await tick();
    assert.deepEqual(harness.shortcutEdits.at(-1).edit, { type: 'set', id: 'nav-history.history.prev-message', binding: null });
    assert.equal(action('record')[2], 'keys.unbound');
    action('reset')[1].onClick();
    await tick();
    assert.equal(action('record')[2], 'Ctrl+PgUp');
  } finally {
    runtime.unmount();
  }
});

test('record Back and Forward directly on the tool page and show the new keys on the history bar', async () => {
  resetStorage();
  const runtime = createHookRuntime();
  const harness = applyBundle(undefined, runtime.React);
  mountToolSettings(runtime, harness, 'nav-history');
  assert.equal(
    findAll(runtime.tree, (node) => node[1]?.['data-shortcut-id'] === 'nav-history.history.prev-message').length,
    0,
    'message shortcuts moved to the basic tool page',
  );
  const commands = [['back', 'KeyJ'], ['forward', 'KeyK']];
  try {
    for (const [action, code] of commands) {
      const id = `nav-history.history.${action}`;
      const group = findAll(runtime.tree, (node) => node[1]?.['data-shortcut-id'] === id)[0];
      findAll(group, (node) => node[1]?.['data-shortcut-action'] === 'record')[0][1].onClick();
      await tick();
      assert.equal(shortcut(harness, 'nav-history.marks.toggle').resolve({ region: 'page' }).status, 'pass');
      const event = { key: code.slice(-1), code, ctrlKey: true, altKey: true, preventDefault() {}, stopPropagation() {} };
      documentStub.dispatch('keydown', event);
      documentStub.dispatch('keyup', event);
      await tick();
      assert.deepEqual(harness.shortcutEdits.at(-1).edit, { type: 'set', id, binding: { code, modifiers: ['control', 'alt'] } });
    }
    runtime.unmount();
    const bar = harness.registeredSlots.find((item) => item.options.name === 'shell.bottom');
    runtime.mount(bar.component, {});
    for (const [action, code] of commands) {
      const button = findAll(runtime.tree, (node) => node[1]?.['aria-label'] === action)[0];
      assert.equal(button[1].title, `${action} (Ctrl+Alt+${code.slice(-1)})`);
    }
  } finally {
    runtime.unmount();
  }
});

test('disabled tools explain why shortcut editing is unavailable', () => {
  resetStorage();
  const toolIds = ['model-presets', 'session-marks'];
  storage.set('dsh.nav-history.tools.v1', JSON.stringify(Object.fromEntries(toolIds.map((id) => [id, false]))));
  storage.set('dsh.model-presets.v1', JSON.stringify({ version: 1, slots: { 1: { provider: 'p', model: 'm' } } }));
  const harness = applyBundle();
  const config = harness.registeredSlots.find((item) => item.options.name === 'plugins.bundle.config');
  for (const id of toolIds) {
    const page = config.component({ initialView: { kind: 'tool', id } });
    const settings = renderNode(findAll(page, (node) => node[1]?.toolId === id)[0]);
    const recordButtons = findAll(settings, (node) => node[1]?.className === 'dnt-key');
    assert.ok(recordButtons.length > 0);
    assert.ok(recordButtons.every((button) => button[1].disabled === true));
    assert.ok(findAll(settings, (node) => node[2] === 'tools.disabledShortcuts').length > 0);
  }
});

test('a disabled preset tool keeps remembering but never restores', async () => {
  resetStorage();
  storage.set('dsh.nav-history.tools.v1', JSON.stringify({ 'nav-history': true, 'model-presets': false }));
  storage.set('dsh.model-presets.v1', JSON.stringify({
    version: 1,
    slots: {},
    memory: { 'p/m2': 'high' },
    rememberEffort: true,
    showToast: true,
  }));
  const harness = applyBundle(readySnapshot({ provider: 'p', model: 'm', reasoningEffort: 'low' }));
  assert.deepEqual(harness.selections, [], 'binding alone must not select');

  // An explicit effort change on the current route is still recorded, so a
  // re-enabled tool restores the latest choice rather than a staler one.
  harness.store.push(readySnapshot({ provider: 'p', model: 'm', reasoningEffort: 'high' }));
  await tick();
  assert.equal(JSON.parse(storage.get('dsh.model-presets.v1')).memory['p/m'], 'high');

  // Switching to a model whose memory asks for "high" must not touch the
  // selection while the tool is off.
  harness.store.push(readySnapshot({ provider: 'p', model: 'm2' }));
  await tick();
  assert.deepEqual(harness.selections, [], 'a disabled tool must not restore an effort');

  // The host republishes the model's resolved default when it re-syncs inputs.
  // That resolution is not an explicit choice: it must not overwrite memory.
  harness.store.push(readySnapshot({ provider: 'p', model: 'm2', reasoningEffort: 'low' }));
  await tick();
  assert.equal(JSON.parse(storage.get('dsh.model-presets.v1')).memory['p/m2'], 'high');
  assert.deepEqual(harness.selections, [], 'the resolution does not select either');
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
  const tree = renderComponent(menu.component, { t: (key) => key, sessionId: 's1', dismiss() {}, locked: false });
  assert.equal(tree[0], 'div');
  assert.equal(tree[1].className, 'dmp-section');
  const heading = findAll(tree, (node) => node[1]?.className === 'dmp-head')[0];
  assert.match(heading.slice(2).join(''), /presets\.numberHint/);
  let children = tree.slice(2);
  if (children.length === 1 && Array.isArray(children[0])) children = children[0];
  const row = children.find((child) => Array.isArray(child) && child[1] && String(child[1].className || '').includes('dmp-row'));
  assert.ok(row, 'a preset row renders inside the menu section');
  assert.equal(row[1].role, 'menuitemradio', 'the native menu keyboard traversal must reach preset rows');
  assert.equal(row[1]['aria-checked'], 'false');
  const badge = (row[2] || []).find((child) => Array.isArray(child) && child[1] && child[1].className === 'dmp-badge');
  assert.ok(badge, 'the row shows its slot badge');
  const saveRow = children.find((child) => Array.isArray(child) && child[1] && child[1].role === 'menuitem');
  assert.ok(saveRow, 'the save row is a menu item too');
});

test('the model-menu shortcut activates the native composer trigger', () => {
  resetStorage();
  const clicks = [];
  const focused = [];
  let opened = false;
  const trigger = {
    click: () => { clicks.push('click'); opened = true; },
    getClientRects: () => [{ width: 80, height: 20 }],
  };
  const anchor = { querySelectorAll: () => [trigger] };
  const activeRow = { focus: () => { focused.push('active'); } };
  const section = {
    closest: () => ({}),
    querySelector: (selector) => (selector === '[data-preset-slot][aria-checked="true"]' ? activeRow : null),
    querySelectorAll: () => [activeRow],
  };
  const originalQuerySelectorAll = globalThis.document.querySelectorAll;
  const originalQuerySelector = globalThis.document.querySelector;
  globalThis.document.querySelectorAll = (selector) => (
    selector === '[data-slot="conversation.input.model"]' ? [anchor] : []
  );
  globalThis.document.querySelector = (selector) => (
    selector === '[data-dsh-nav-history="model-presets-menu"]' && opened ? section : null
  );
  try {
    const harness = applyBundle();
    const command = shortcut(harness, 'nav-history.presets.model-menu');
    command.resolve({ region: 'editable' }).run();
    assert.deepEqual(clicks, ['click'], 'the shortcut opens the menu through its real trigger');
    assert.deepEqual(focused, ['active'], 'the keyboard starts on the active preset row');
  } finally {
    if (originalQuerySelectorAll === undefined) delete globalThis.document.querySelectorAll;
    else globalThis.document.querySelectorAll = originalQuerySelectorAll;
    if (originalQuerySelector === undefined) delete globalThis.document.querySelector;
    else globalThis.document.querySelector = originalQuerySelector;
  }
});

test('bare digits pick open preset rows even with a previously saved menu override', () => {
  resetStorage();
  storage.set('dsh.nav-history.shortcuts.v1.desktop:windows.nav-history.presets.menu-slot2', JSON.stringify({ code: 'KeyP', modifiers: [] }));
  storage.set('dsh.model-presets.v1', JSON.stringify({ version: 1, slots: {
    1: { provider: 'p', model: 'm' }, 2: { provider: 'p', model: 'm2' },
  } }));
  applyBundle();
  const clicks = [];
  const row = { click: () => { clicks.push('row'); } };
  const section = {
    closest: () => ({}),
    querySelector: (selector) => (selector === '[data-preset-slot="2"]' ? row : null),
  };
  const originalQuerySelector = globalThis.document.querySelector;
  globalThis.document.querySelector = (selector) => (
    selector === '[data-dsh-nav-history="model-presets-menu"]' ? section : null
  );
  const event = {
    code: 'Digit2',
    defaultPrevented: false,
    isComposing: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    preventDefault() { this.defaultPrevented = true; },
    stopPropagation() {},
  };
  try {
    const oldKey = { ...event, code: 'KeyP' };
    documentStub.dispatch('keydown', oldKey);
    assert.equal(oldKey.defaultPrevented, false);
    documentStub.dispatch('keydown', event);
  } finally {
    if (originalQuerySelector === undefined) delete globalThis.document.querySelector;
    else globalThis.document.querySelector = originalQuerySelector;
  }
  assert.deepEqual(clicks, ['row'], 'the digit clicks the matching preset row');
  assert.equal(event.defaultPrevented, true, 'the menu does not also handle the digit');
});

test('closing the menu with Escape returns focus to the composer', async () => {
  resetStorage();
  const harness = applyBundle();
  const section = { closest: () => ({}) };
  const originalQuerySelector = globalThis.document.querySelector;
  globalThis.document.querySelector = (selector) => (
    selector === '[data-dsh-nav-history="model-presets-menu"]' ? section : null
  );
  const event = {
    key: 'Escape',
    code: 'Escape',
    defaultPrevented: false,
    isComposing: false,
    preventDefault() { this.defaultPrevented = true; },
    stopPropagation() {},
  };
  try {
    documentStub.dispatch('keydown', event);
  } finally {
    if (originalQuerySelector === undefined) delete globalThis.document.querySelector;
    else globalThis.document.querySelector = originalQuerySelector;
  }
  await tick();
  assert.deepEqual(harness.composerFocuses, ['focus'], 'Escape returns the keyboard to the draft');
});

test('pressing the model-menu shortcut again closes and returns focus', async () => {
  resetStorage();
  const harness = applyBundle();
  const trigger = { click: () => {}, getClientRects: () => [{ width: 80, height: 20 }] };
  const section = { closest: () => ({}) };
  const originalQuerySelectorAll = globalThis.document.querySelectorAll;
  const originalQuerySelector = globalThis.document.querySelector;
  globalThis.document.querySelectorAll = (selector) => (
    selector === '[data-slot="conversation.input.model"]' ? [{ querySelectorAll: () => [trigger] }] : []
  );
  globalThis.document.querySelector = (selector) => (
    selector === '[data-dsh-nav-history="model-presets-menu"]' ? section : null
  );
  try {
    const command = shortcut(harness, 'nav-history.presets.model-menu');
    command.resolve({ region: 'editable' }).run();
  } finally {
    if (originalQuerySelectorAll === undefined) delete globalThis.document.querySelectorAll;
    else globalThis.document.querySelectorAll = originalQuerySelectorAll;
    if (originalQuerySelector === undefined) delete globalThis.document.querySelector;
    else globalThis.document.querySelector = originalQuerySelector;
  }
  await tick();
  assert.deepEqual(harness.composerFocuses, ['focus'], 'the toggle close returns the keyboard to the draft');
});

test('the saved-as status row omits a duplicate leading slot badge', () => {
  resetStorage();
  storage.set('dsh.model-presets.v1', JSON.stringify({
    version: 1,
    slots: { 1: { provider: 'p', model: 'm2', effort: 'low' } },
    memory: {},
    rememberEffort: true,
    showToast: true,
  }));
  const harness = applyBundle();
  const menu = harness.registeredSlots.find((item) => item.options.name === 'conversation.input.model.options');
  const tree = renderComponent(menu.component, {
    t: (key) => (key === 'presets.savedAs' ? 'Saved as {slot}' : key),
    sessionId: 's1',
    dismiss() {},
    locked: false,
  });
  const savedRow = findAll(tree, (node) => node[1] && String(node[1].className || '').includes('dmp-row-static'))[0];
  assert.ok(savedRow, 'the menu shows the saved status row when current settings match a slot');
  const badges = findAll(savedRow, (node) => node[1] && node[1].className === 'dmp-badge');
  assert.equal(badges.length, 0, 'the status row does not repeat the slot badge in front');
  const textNode = findAll(savedRow, (node) => node[1] && node[1].className === 'dmp-name')[0];
  assert.equal(textNode[2], 'Saved as ①');
});

test('picking a preset row returns focus to the composer', async () => {
  resetStorage();
  storage.set('dsh.model-presets.v1', JSON.stringify({
    version: 1,
    slots: { 1: { provider: 'p', model: 'm', effort: 'high' } },
    memory: {},
    rememberEffort: true,
    showToast: true,
  }));
  const harness = applyBundle();
  const menu = harness.registeredSlots.find((item) => item.options.name === 'conversation.input.model.options');
  const tree = renderComponent(menu.component, { t: (key) => key, sessionId: 's1', dismiss() {}, locked: false });
  const row = findAll(tree, (node) => node[1] && node[1]['data-preset-slot'] === '1')[0];
  assert.ok(row, 'the preset row is rendered');
  row[1].onClick();
  await tick();
  assert.deepEqual(harness.composerFocuses, ['focus'], 'the keyboard goes back to the composer');
  const overlay = harness.registeredSlots.find((item) => item.options.name === 'shell.overlay');
  const toastTree = renderComponent(overlay.component, {});
  assert.ok(toastTree, 'a confirmation toast renders after the pick');
  assert.match(String(toastTree[2]), /toast\.preset/u, 'menu picks get the same toast as a global shortcut');
});

test('the tool settings page renders reorder and shortcut controls', () => {
  resetStorage();
  storage.set('dsh.model-presets.v1', JSON.stringify({
    version: 1,
    slots: {
      1: { provider: 'p', model: 'm', effort: 'high', label: 'Fast' },
      2: { provider: 'p', model: 'm2', effort: 'low', label: 'Deep' },
    },
    memory: {},
    rememberEffort: true,
    showToast: true,
  }));
  const harness = applyBundle();
  /* The fake catalog starts slots unbound; mark slot 1 bound so the chip,
     clear and reset controls are all covered. */
  const slotRow = harness.shortcutRows.find((row) => row.id === 'nav-history.presets.slot1');
  assert.ok(slotRow, 'the seeded slot registered a command');
  slotRow.binding = { code: 'Digit1', modifiers: ['alt', 'shift'] };
  slotRow.keys = ['Alt', '+', 'Shift', '+', '1'];
  slotRow.modified = true;
  const config = harness.registeredSlots.find((item) => item.options.name === 'plugins.bundle.config');
  const card = renderComponent(config.component, {
    t: (key) => key,
    view: 'page',
    initialView: { kind: 'tool', id: 'model-presets' },
  });
  // The toolset card mounts the tool's Settings as a component node; render it.
  const settingsNodes = findAll(card, (node) => Array.isArray(node) && typeof node[0] === 'function'
    && node[1] && node[1].toolId === 'model-presets');
  assert.equal(settingsNodes.length, 1, 'the presets settings page is mounted');
  const panel = renderNode(settingsNodes[0]);

  const controls = findAll(panel, (node) => node[1]?.['data-shortcut-id']);
  const getAction = (id, action) => findAll(controls.find((node) => node[1]['data-shortcut-id'] === id),
    (node) => node[1]?.['data-shortcut-action'] === action)[0];
  const first = 'nav-history.presets.slot1';
  const second = 'nav-history.presets.slot2';
  assert.equal(getAction(first, 'record')[2], 'Alt+Shift+1');
  assert.equal(getAction(second, 'record')[2], 'keys.unbound');
  assert.ok(getAction('nav-history.presets.model-menu', 'record'));
  assert.ok(getAction('nav-history.presets.effort.up', 'record'));
  assert.ok(getAction('nav-history.presets.effort.down', 'record'));
  assert.equal(controls.length, 5, 'only the two global slots, menu opener and effort commands are editable');

  const grips = findAll(panel, (node) => Array.isArray(node) && node[1] && node[1].className === 'dmp-grip');
  assert.equal(grips.length, 2, 'each row exposes a drag handle');
  assert.equal(grips[0][1].draggable, true, 'the handle is draggable');

  const rows = findAll(panel, (node) => Array.isArray(node) && node[1] && node[1].className === 'dmp-cfg-item');
  assert.equal(rows.length, 2, 'each slot is one drop target');
  assert.equal(typeof rows[0][1].onDrop, 'function');
  assert.equal(typeof rows[0][1].onDragOver, 'function');

  const names = findAll(panel, (node) => Array.isArray(node) && node[1] && node[1].className === 'dmp-cfg-name');
  assert.deepEqual(names.map((node) => node[2]), ['Model High', 'Model 2 Low'],
    'the slot title mirrors the DSH model + effort composition');

  const addButtons = findAll(panel, (node) => Array.isArray(node) && node[1] && String(node[1].className || '').split(' ').includes('dnt-primary'));
  assert.equal(addButtons.length, 1, 'the settings page offers an add-slot control');
  assert.equal(addButtons[0][2], 'config.addSlot');
  assert.equal(addButtons[0][1].disabled, false);
  assert.ok(getAction(first, 'reset'));
  assert.ok(getAction(first, 'clear'));
  assert.equal(getAction(second, 'clear'), undefined);
  assert.equal(getAction(first, 'assign'), undefined);
  getAction(second, 'assign')[1].onClick();
  const followEdit = harness.shortcutEdits[harness.shortcutEdits.length - 1];
  assert.deepEqual(followEdit.edit, {
    type: 'set',
    id: 'nav-history.presets.slot2',
    binding: { code: 'Digit2', modifiers: ['alt', 'shift'] },
  });
  getAction(first, 'clear')[1].onClick();
  const edit = harness.shortcutEdits[harness.shortcutEdits.length - 1];
  assert.deepEqual(edit.edit, { type: 'set', id: 'nav-history.presets.slot1', binding: null });
  assert.equal(edit.revision, 'rev-1');

  grips[0][1].onKeyDown({ key: 'ArrowDown', preventDefault() {}, stopPropagation() {} });
  const reordered = JSON.parse(storage.get('dsh.model-presets.v1')).slots;
  assert.deepEqual([reordered['1'].model, reordered['2'].model], ['m2', 'm']);
});

test('session marks toggle from the native menu and row, open the chooser, and render settings', async () => {
  resetStorage();
  const harness = applyBundle();

  const contribution = harness.contextMenuContributions.find((item) => item.id === 'nav-history.session-mark');
  assert.ok(contribution, 'the mark action is a native context-menu contribution');
  assert.equal(contribution.target, 'session');
  assert.equal(contribution.order, 50, 'the mark row sits above Pin');
  const menuActions = contribution.resolve({ sessionId: 's2', displayTitle: 'Session Two' });
  assert.equal(menuActions[0].label, 'menu.mark');
  assert.equal(menuActions[0].commandId, 'nav-history.marks.toggle', 'the native menu shows the live mark shortcut');
  assert.deepEqual(menuActions[0].icon, { key: 'nav-history.session-mark' });
  menuActions[0].run();
  assert.deepEqual(JSON.parse(storage.get('dsh.nav-history.marks.v1')).ids, ['s2']);

  const rowSlot = harness.registeredSlots.find((item) => item.options.name === 'sidebar.workspaces.session.row.action');
  const rowTree = renderComponent(rowSlot.component, { sessionId: 's3' });
  assert.equal(rowTree[1]['aria-pressed'], 'false');
  rowTree[1].onClick();
  assert.deepEqual(JSON.parse(storage.get('dsh.nav-history.marks.v1')).ids, ['s2', 's3']);

  const attention = shortcut(harness, 'nav-history.marks.attention');
  harness.selectionState.sessionId = 's1';
  attention.resolve({ region: 'page' }).run();
  assert.deepEqual(harness.openedSessions, [], 'attention opens the chooser instead of jumping');
  const firstPicker = harness.bundleWindow.__dshNavHistory.marks.picker();
  assert.deepEqual(firstPicker.items.map((item) => item.sessionId), ['s2', 's3']);
  assert.equal(firstPicker.index, 0, 'the chooser starts on the first item');
  const hudSlot = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  const hudTree = renderComponent(hudSlot.component, {});
  const detailPanel = findAll(hudTree, (node) => Array.isArray(node) && node[1] && node[1]['data-dsh-nav-history'] === 'attention-list')[0];
  assert.ok(detailPanel, 'the picker list expands inside the attention dock');
  harness.bundleWindow.__dshNavHistory.marks.pickerMove(1);
  assert.equal(harness.bundleWindow.__dshNavHistory.marks.picker().index, 1);
  harness.bundleWindow.__dshNavHistory.marks.pickerConfirm();
  assert.deepEqual(harness.openedSessions, ['s3'], 'Enter opens only the highlighted mark');

  harness.selectionState.sessionId = 's1';
  const config = harness.registeredSlots.find((item) => item.options.name === 'plugins.bundle.config');
  const page = config.component({ view: 'page', initialView: { kind: 'tool', id: 'session-marks' } });
  assert.equal(page[1]['data-view'], 'tool');
  const settingsNode = findAll(
    page,
    (node) => typeof node[0] === 'function' && node[1] && node[1].toolId === 'session-marks',
  )[0];
  assert.ok(settingsNode, 'the session-marks tool page renders');
  const settings = renderNode(settingsNode);
  assert.equal(findAll(settings, (node) => Array.isArray(node) && node[1] && node[1]['data-session-mark']).length, 0,
    'the settings page no longer lists marked sessions');
  assert.equal(findAll(settings, (node) => Array.isArray(node) && node[1] && String(node[1].className || '').split(' ').includes('dnt-primary')).length, 0,
    'the settings page no longer has mark/clear actions');
  const controls = findAll(settings, (node) => node[1]?.['data-shortcut-id']);
  assert.deepEqual(controls.map((node) => node[1]['data-shortcut-id']), [
    'nav-history.marks.toggle', 'nav-history.marks.attention',
  ]);
});

test('workspace session shortcuts follow the current workspace order', () => {
  resetStorage();
  const harness = applyBundle();
  const next = shortcut(harness, 'nav-history.session.next');
  const prev = shortcut(harness, 'nav-history.session.prev');
  assert.deepEqual(next.defaults['desktop:windows'], { code: 'ArrowDown', modifiers: ['control'] });
  assert.deepEqual(prev.defaults['desktop:windows'], { code: 'ArrowUp', modifiers: ['control'] });
  harness.selectionState.sessionId = 's1';
  next.resolve({ region: 'page' }).run();
  assert.deepEqual(harness.openedSessions, ['s2']);
  harness.selectionState.sessionId = 's2';
  next.resolve({ region: 'page' }).run();
  assert.deepEqual(harness.openedSessions, ['s2', 's3']);
  harness.selectionState.sessionId = 's3';
  prev.resolve({ region: 'page' }).run();
  assert.deepEqual(harness.openedSessions, ['s2', 's3', 's2']);
});

test('attention and mark shortcuts open one unified details list', () => {
  resetStorage();
  const harness = applyBundle();
  harness.setStatuses(new Map([
    ['s2', { completionUnread: true }],
    ['s3', { completionUnread: true }],
  ]));
  const contribution = harness.contextMenuContributions.find((item) => item.id === 'nav-history.session-mark');
  contribution.resolve({ sessionId: 's1', displayTitle: 'Session One' })[0].run();
  const attention = shortcut(harness, 'nav-history.marks.attention');
  assert.deepEqual(attention.defaults['desktop:windows'], { code: 'Backquote', modifiers: ['alt'] });
  assert.deepEqual(attention.defaults['web:windows'], { code: 'Backquote', modifiers: ['primary', 'alt'] });
  harness.selectionState.sessionId = 's1';
  const hudSlot = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  const statCount = (tree, kind) => {
    const chip = findAll(tree, (node) => Array.isArray(node) && node[1] && node[1]['data-kind'] === kind)[0];
    return chip ? findAll(chip, (node) => Array.isArray(node) && node[1] && node[1].className === 'smk-attn-stat-count')[0][2] : null;
  };
  const closedHud = renderComponent(hudSlot.component, {});
  assert.equal(statCount(closedHud, 'marked'), '1', 'the dock shows marked status');
  assert.equal(statCount(closedHud, 'completed'), '2', 'the dock shows completed status');
  assert.equal(findAll(closedHud, (node) => Array.isArray(node) && node[1] && node[1].className === 'smk-attn-stat-running').length, 0);

  attention.resolve({ region: 'page' }).run();
  assert.deepEqual(harness.openedSessions, [], 'attention opens the list instead of jumping');
  const picker = harness.bundleWindow.__dshNavHistory.marks.picker();
  assert.deepEqual(picker.items.map((item) => item.sessionId), ['s1', 's2', 's3'],
    'marked and completed sessions share the workspace order');
  assert.deepEqual(picker.items.map((item) => [item.marked, item.completed]), [
    [true, false],
    [false, true],
    [false, true],
  ]);
  assert.equal(picker.index, 0);
  const openedHud = renderComponent(hudSlot.component, {});
  assert.equal(openedHud[1]['data-dsh-nav-history'], 'attention-hud');
  assert.equal(findAll(openedHud, (node) => Array.isArray(node) && node[1] && node[1].className === 'smk-attn-toggle').length, 0,
    'the entry button is hidden while the list is open');

  attention.resolve({ region: 'page' }).run();
  assert.equal(harness.bundleWindow.__dshNavHistory.marks.picker(), null, 'the same shortcut closes the list');
  attention.resolve({ region: 'page' }).run();
  harness.bundleWindow.__dshNavHistory.marks.pickerConfirm();
  assert.deepEqual(harness.openedSessions, ['s1']);
});

test('session marks settings expose the two shortcuts and the row-button switch', () => {
  resetStorage();
  const harness = applyBundle();
  harness.setStatuses(new Map([
    ['s2', { completionUnread: true }],
    ['sub1', { completionUnread: true }],
  ]));
  const config = harness.registeredSlots.find((item) => item.options.name === 'plugins.bundle.config');
  const page = config.component({ view: 'page', initialView: { kind: 'tool', id: 'session-marks' } });
  const settingsNode = findAll(
    page,
    (node) => typeof node[0] === 'function' && node[1] && node[1].toolId === 'session-marks',
  )[0];
  const settings = renderNode(settingsNode);

  const chips = findAll(settings, (node) => Array.isArray(node) && node[1] && node[1].className === 'dnt-key');
  assert.equal(chips.length, 2, 'the settings page offers the two global mark commands');
  const labels = findAll(settings, (node) => Array.isArray(node) && node[1] && node[1].className === 'dnt-label')
    .map((node) => node[2]);
  assert.ok(labels.includes('shortcut.toggle'));
  assert.ok(labels.includes('shortcut.attention'));
  assert.ok(labels.includes('config.showRowButton'));
  assert.ok(labels.includes('config.anchor'));

  const hudSlot = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  const completedCountOf = (tree) => {
    const chip = findAll(tree, (node) => Array.isArray(node) && node[1] && node[1]['data-kind'] === 'completed')[0];
    return chip ? findAll(chip, (node) => Array.isArray(node) && node[1] && node[1].className === 'smk-attn-stat-count')[0][2] : null;
  };
  assert.equal(completedCountOf(renderComponent(hudSlot.component, {})), '1', 'subagent completions are excluded by default');

  const switchNodes = findAll(settings, (node) => typeof node[0] === 'function' && node[1] && node[1].onChange && node[1].label);
  assert.equal(switchNodes.length, 1, 'only the row-button visibility switch remains');

  const rowSwitch = renderNode(switchNodes[0]);
  assert.equal(rowSwitch[1]['aria-checked'], true);
  rowSwitch[1].onClick();
  assert.equal(JSON.parse(storage.get('dsh.nav-history.marks.v1')).showRowButton, false);
  const rowSlot = harness.registeredSlots.find((item) => item.options.name === 'sidebar.workspaces.session.row.action');
  assert.equal(renderComponent(rowSlot.component, { sessionId: 's1' }), null, 'the row hover button can be hidden');
});

test('changing the hover flag setting updates an already mounted session row', () => {
  resetStorage();
  const runtime = createHookRuntime();
  const harness = applyBundle(undefined, runtime.React);
  const form = mountToolSettings(runtime, harness, 'session-marks');
  const toggle = findAll(form, (node) => node[1]?.label === 'config.showRowButton')[0][1].onChange;
  runtime.unmount();
  const rowSlot = harness.registeredSlots.find((item) => item.options.name === 'sidebar.workspaces.session.row.action');
  const row = runtime.mount(rowSlot.component, { sessionId: 's1' });
  runtime.unmount();
  runtime.mount(row[0], row[1]);
  try {
    assert.equal(runtime.tree[0], 'button');
    toggle(false);
    assert.equal(runtime.tree, null);
    toggle(true);
    assert.equal(runtime.tree[0], 'button');
  } finally {
    runtime.unmount();
  }
});

test('attention list number keys open the corresponding row', () => {
  resetStorage();
  const harness = applyBundle();
  harness.setStatuses(new Map([
    ['s1', { completionUnread: true }],
    ['s2', { completionUnread: true }],
    ['s3', { completionUnread: true }],
  ]));
  const attention = shortcut(harness, 'nav-history.marks.attention');
  attention.resolve({ region: 'page' }).run();
  assert.deepEqual(harness.openedSessions, []);
  assert.equal(harness.bundleWindow.__dshNavHistory.marks.pickerNumber('2'), true);
  assert.deepEqual(harness.openedSessions, ['s2']);
  assert.equal(harness.bundleWindow.__dshNavHistory.marks.picker(), null);
  // Out-of-range numbers do nothing and leave the list open for another choice.
  attention.resolve({ region: 'page' }).run();
  assert.equal(harness.bundleWindow.__dshNavHistory.marks.pickerNumber('9'), false);
  assert.ok(harness.bundleWindow.__dshNavHistory.marks.picker());
});

test('attention filters toggle marked, running and completed sessions', () => {
  resetStorage();
  const harness = applyBundle();
  const contribution = harness.contextMenuContributions.find((item) => item.id === 'nav-history.session-mark');
  contribution.resolve({ sessionId: 's3' })[0].run();
  harness.setStatuses(new Map([
    ['s1', { running: true }],
    ['s2', { completionUnread: true }],
  ]));
  const attention = shortcut(harness, 'nav-history.marks.attention');
  attention.resolve({ region: 'page' }).run();

  const hudSlot = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  let hud = renderComponent(hudSlot.component, {});
  const allPills = findAll(hud, (node) => Array.isArray(node) && node[1] && node[1]['data-filter']);
  assert.deepEqual(allPills.map((node) => node[1]['data-filter']), ['marked', 'completed', 'running'],
    'completed appears before running in the filter bar');
  const pill = (name) => findAll(hud, (node) => Array.isArray(node) && node[1] && node[1]['data-filter'] === name)[0];
  assert.equal(pill('marked')[1]['aria-pressed'], 'true', 'marked is included by default');
  assert.equal(pill('running')[1]['aria-pressed'], 'false', 'running is excluded by default');
  assert.equal(pill('completed')[1]['aria-pressed'], 'true', 'completed is included by default');
  assert.ok(findAll(hud, (node) => Array.isArray(node) && node[1] && node[1]['data-state'] === 'done').length >= 2,
    'the filter icon and completed row use the DSH-style state dot');
  assert.deepEqual(harness.bundleWindow.__dshNavHistory.marks.picker().items.map((item) => item.sessionId), ['s2', 's3']);

  pill('marked')[1].onClick();
  hud = renderComponent(hudSlot.component, {});
  assert.equal(pill('marked')[1]['aria-pressed'], 'false');
  assert.deepEqual(harness.bundleWindow.__dshNavHistory.marks.picker().items.map((item) => item.sessionId), ['s2']);
  assert.equal(JSON.parse(storage.get('dsh.nav-history.marks.v1')).includeMarked, false);

  pill('running')[1].onClick();
  hud = renderComponent(hudSlot.component, {});
  assert.deepEqual(harness.bundleWindow.__dshNavHistory.marks.picker().items.map((item) => item.sessionId), ['s1', 's2']);
  assert.equal(pill('running')[1]['aria-pressed'], 'true');
  assert.ok(findAll(hud, (node) => Array.isArray(node) && node[1] && String(node[1].className || '').includes('smk-running-spinner')).length > 0,
    'running rows use the DSH-style spinner');
  assert.equal(JSON.parse(storage.get('dsh.nav-history.marks.v1')).includeRunning, true);

  pill('completed')[1].onClick();
  hud = renderComponent(hudSlot.component, {});
  assert.deepEqual(harness.bundleWindow.__dshNavHistory.marks.picker().items.map((item) => item.sessionId), ['s1']);
  assert.equal(JSON.parse(storage.get('dsh.nav-history.marks.v1')).includeCompleted, false);

  pill('running')[1].onClick();
  hud = renderComponent(hudSlot.component, {});
  assert.deepEqual(harness.bundleWindow.__dshNavHistory.marks.picker().items, []);
  assert.ok(findAll(hud, (node) => Array.isArray(node) && node[1] && node[1].className === 'smk-attn-empty').length > 0,
    'the open panel remains visible with filters when empty');
});

test('Ctrl+click on an attention filter pill enables only that pill', () => {
  resetStorage();
  const runtime = createHookRuntime();
  const harness = applyBundle(undefined, runtime.React);
  const contribution = harness.contextMenuContributions.find((item) => item.id === 'nav-history.session-mark');
  contribution.resolve({ sessionId: 's3' })[0].run();
  harness.setStatuses(new Map([
    ['s1', { running: true }],
    ['s2', { completionUnread: true }],
  ]));
  const attention = shortcut(harness, 'nav-history.marks.attention');
  attention.resolve({ region: 'page' }).run();
  const hudSlot = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  const gateTree = runtime.mount(hudSlot.component, {});
  runtime.unmount();
  runtime.mount(gateTree[0], gateTree[1]);
  const pill = (name) => findAll(runtime.tree, (node) => Array.isArray(node) && node[1] && node[1]['data-filter'] === name)[0];
  const filtersBar = () => findAll(runtime.tree, (node) => Array.isArray(node) && node[1] && node[1].className === 'smk-attn-filters')[0];
  const hint = () => findAll(runtime.tree, (node) => Array.isArray(node) && node[1] && node[1].className === 'smk-picker-hint')[0][2];
  const items = () => harness.bundleWindow.__dshNavHistory.marks.picker().items.map((item) => item.sessionId);
  const stored = () => JSON.parse(storage.get('dsh.nav-history.marks.v1'));

  try {
    // Default: marked on, completed on, running off.
    assert.equal(pill('marked')[1]['aria-pressed'], 'true');
    assert.equal(pill('completed')[1]['aria-pressed'], 'true');
    assert.equal(pill('running')[1]['aria-pressed'], 'false');
    assert.match(pill('running')[1].title, /filter\.soloHint/);
    assert.equal(hint(), 'picker.hint');

    // Hovering surfaces the pointer hint; keyboard focus surfaces the keyboard hint.
    filtersBar()[1].onMouseEnter();
    assert.equal(hint(), 'filter.soloFooter');
    filtersBar()[1].onMouseLeave();
    assert.equal(hint(), 'picker.hint');
    filtersBar()[1].onFocus();
    assert.equal(hint(), 'filter.soloKeyFooter');
    filtersBar()[1].onMouseEnter();
    assert.equal(hint(), 'filter.soloFooter');
    filtersBar()[1].onMouseLeave();
    assert.equal(hint(), 'filter.soloKeyFooter');
    filtersBar()[1].onBlur({ currentTarget: { contains: () => false }, relatedTarget: {} });
    assert.equal(hint(), 'picker.hint');

    // Pointer-down on a pill prevents moving focus off the dialog so Enter opens the highlighted row.
    let pointerPrevented = false;
    pill('running')[1].onPointerDown({ preventDefault() { pointerPrevented = true; } });
    assert.equal(pointerPrevented, true);

    // Ctrl+click running turns running on and turns both marked and completed off atomically.
    pill('running')[1].onClick({ ctrlKey: true });
    assert.equal(pill('marked')[1]['aria-pressed'], 'false');
    assert.equal(pill('completed')[1]['aria-pressed'], 'false');
    assert.equal(pill('running')[1]['aria-pressed'], 'true');
    assert.deepEqual(items(), ['s1']);
    assert.deepEqual(
      { m: stored().includeMarked, c: stored().includeCompleted, r: stored().includeRunning },
      { m: false, c: false, r: true },
    );

    // Ctrl+clicking the already-soloed pill stays idempotent instead of toggling it off.
    pill('running')[1].onClick({ ctrlKey: true });
    assert.equal(pill('running')[1]['aria-pressed'], 'true');
    assert.deepEqual(items(), ['s1']);

    // Ctrl+click marked solos marked; Ctrl+click completed solos completed.
    pill('marked')[1].onClick({ ctrlKey: true });
    assert.equal(pill('marked')[1]['aria-pressed'], 'true');
    assert.equal(pill('completed')[1]['aria-pressed'], 'false');
    assert.equal(pill('running')[1]['aria-pressed'], 'false');
    assert.deepEqual(items(), ['s3']);

    pill('completed')[1].onClick({ ctrlKey: true });
    assert.equal(pill('marked')[1]['aria-pressed'], 'false');
    assert.equal(pill('completed')[1]['aria-pressed'], 'true');
    assert.equal(pill('running')[1]['aria-pressed'], 'false');
    assert.deepEqual(items(), ['s2']);

    // Extra modifiers or Meta on Windows keep normal toggle semantics.
    pill('marked')[1].onClick({ ctrlKey: true, shiftKey: true });
    assert.equal(pill('marked')[1]['aria-pressed'], 'true');
    assert.equal(pill('completed')[1]['aria-pressed'], 'true');
    pill('completed')[1].onClick({ metaKey: true });
    assert.equal(pill('marked')[1]['aria-pressed'], 'true');
    assert.equal(pill('completed')[1]['aria-pressed'], 'false');

    // Keyboard Ctrl+Enter on a focused pill also solos that pill; repeat/composing events are ignored.
    let keyPrevented = false;
    pill('running')[1].onKeyDown({
      key: 'Enter',
      ctrlKey: true,
      repeat: true,
      preventDefault() { keyPrevented = true; },
      stopPropagation() {},
    });
    assert.equal(keyPrevented, false);
    pill('running')[1].onKeyDown({
      key: 'Enter',
      ctrlKey: true,
      preventDefault() { keyPrevented = true; },
      stopPropagation() {},
    });
    assert.equal(keyPrevented, true);
    assert.equal(pill('marked')[1]['aria-pressed'], 'false');
    assert.equal(pill('completed')[1]['aria-pressed'], 'false');
    assert.equal(pill('running')[1]['aria-pressed'], 'true');

    // All three off -> Ctrl+click completed enables only completed.
    pill('running')[1].onClick({});
    assert.deepEqual(items(), []);
    pill('completed')[1].onClick({ ctrlKey: true });
    assert.equal(pill('marked')[1]['aria-pressed'], 'false');
    assert.equal(pill('completed')[1]['aria-pressed'], 'true');
    assert.equal(pill('running')[1]['aria-pressed'], 'false');
    assert.deepEqual(items(), ['s2']);

    // On macOS, Cmd+click (metaKey) solos while plain ctrlKey stays an ordinary toggle.
    harness.ctx.shortcuts.platform = 'macos';
    runtime.unmount();
    runtime.mount(gateTree[0], gateTree[1]);
    pill('marked')[1].onClick({ ctrlKey: true });
    assert.equal(pill('marked')[1]['aria-pressed'], 'true');
    assert.equal(pill('completed')[1]['aria-pressed'], 'true');
    pill('running')[1].onClick({ metaKey: true });
    assert.equal(pill('marked')[1]['aria-pressed'], 'false');
    assert.equal(pill('completed')[1]['aria-pressed'], 'false');
    assert.equal(pill('running')[1]['aria-pressed'], 'true');
    assert.deepEqual(items(), ['s1']);
  } finally {
    runtime.unmount();
  }
});

test('opening an already mounted attention list locates its initial sidebar selection', async () => {
  resetStorage();
  const runtime = createHookRuntime();
  const harness = applyBundle(undefined, runtime.React);
  const sidebarRows = new Map();
  const makeSidebarRow = (id) => {
    const attrs = new Map([['data-row-key', `session:${id}`]]);
    return {
      id,
      attrs,
      getAttribute: (name) => (attrs.has(name) ? attrs.get(name) : null),
      setAttribute: (name, value) => attrs.set(name, String(value)),
      removeAttribute: (name) => attrs.delete(name),
      isConnected: true,
      scrollIntoView: () => {},
    };
  };
  for (const id of ['s1', 's2', 's3']) sidebarRows.set(id, makeSidebarRow(id));
  const originalQuerySelector = globalThis.document.querySelector;
  const originalQuerySelectorAll = globalThis.document.querySelectorAll;
  globalThis.document.querySelector = (selector) => {
    const match = /^\[data-row-key="session:([^"]+)"\]$/u.exec(selector);
    if (match) return sidebarRows.get(match[1].replace(/\\/gu, '')) || null;
    return typeof originalQuerySelector === 'function' ? originalQuerySelector(selector) : null;
  };
  globalThis.document.querySelectorAll = (selector) => {
    if (selector === '[data-smk-sidebar-locate]') {
      return [...sidebarRows.values()].filter((row) => row.attrs.get('data-smk-sidebar-locate') === 'true');
    }
    if (selector === '[data-row-key^="session:"]') return [...sidebarRows.values()];
    return typeof originalQuerySelectorAll === 'function' ? originalQuerySelectorAll(selector) : [];
  };
  const contribution = harness.contextMenuContributions.find((item) => item.id === 'nav-history.session-mark');
  for (const id of ['s2', 's3']) contribution.resolve({ sessionId: id })[0].run();
  harness.selectionState.sessionId = 's2';
  const locatedIds = () => [...sidebarRows.values()]
    .filter((row) => row.attrs.get('data-smk-sidebar-locate') === 'true')
    .map((row) => row.id);

  const attention = shortcut(harness, 'nav-history.marks.attention');
  const hudSlot = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  try {
    // The HUD is already mounted and showing its dock before the list opens.
    const gateTree = runtime.mount(hudSlot.component, {});
    runtime.unmount();
    runtime.mount(gateTree[0], gateTree[1]);
    assert.equal(harness.bundleWindow.__dshNavHistory.marks.picker(), null, 'list starts closed');
    attention.resolve({ region: 'page' }).run();
    await tick();
    assert.equal(harness.bundleWindow.__dshNavHistory.marks.picker().items[harness.bundleWindow.__dshNavHistory.marks.picker().index].sessionId, 's2');
    assert.deepEqual(locatedIds(), ['s2'], 'the initial highlighted row also highlights its sidebar session');
  } finally {
    runtime.unmount();
    if (originalQuerySelector === undefined) delete globalThis.document.querySelector;
    else globalThis.document.querySelector = originalQuerySelector;
    if (originalQuerySelectorAll === undefined) delete globalThis.document.querySelectorAll;
    else globalThis.document.querySelectorAll = originalQuerySelectorAll;
  }
});

test('opening the attention list locates the current session by default, and the locate pill hover-syncs the sidebar', () => {
  resetStorage();
  const runtime = createHookRuntime();
  const extraIds = Array.from({ length: 14 }, (_, index) => `m${index + 1}`);
  const harness = applyBundle(undefined, runtime.React);
  const originalList = harness.ctx.sessions.list.getSnapshot;
  harness.ctx.sessions.list.getSnapshot = () => {
    const base = originalList();
    const byId = { ...base.byId };
    for (const id of extraIds) byId[id] = { displayTitle: `Session ${id}`, cwd: 'C:/many' };
    return { ...base, ids: [...base.ids, ...extraIds], byId };
  };
  const originalWorkspaces = harness.ctx.workspaces.list.getSnapshot;
  harness.ctx.workspaces.list.getSnapshot = () => {
    const base = originalWorkspaces();
    return {
      ...base,
      items: [{ workspaceId: 'w1', sessionIds: ['s1', 's2', 's3', ...extraIds] }],
    };
  };

  // Fake sidebar DOM rows recording hover-locate attribute and scrollIntoView calls.
  const sidebarRows = new Map();
  const makeSidebarRow = (id) => {
    const attrs = new Map([['data-row-key', `session:${id}`]]);
    return {
      id,
      attrs,
      scrolls: 0,
      getAttribute: (name) => (attrs.has(name) ? attrs.get(name) : null),
      setAttribute: (name, value) => attrs.set(name, String(value)),
      removeAttribute: (name) => attrs.delete(name),
      scrollIntoView: () => { sidebarRows.get(id).scrolls += 1; },
    };
  };
  for (const id of ['s1', 's2', 's3', ...extraIds]) sidebarRows.set(id, makeSidebarRow(id));
  const originalQuerySelector = globalThis.document.querySelector;
  globalThis.document.querySelector = (selector) => {
    const match = /^\[data-row-key="session:([^"]+)"\]$/u.exec(selector);
    if (match) return sidebarRows.get(match[1].replace(/\\/gu, '')) || null;
    return typeof originalQuerySelector === 'function' ? originalQuerySelector(selector) : null;
  };

  const contribution = harness.contextMenuContributions.find((item) => item.id === 'nav-history.session-mark');
  for (const id of ['s2', 's3', ...extraIds]) contribution.resolve({ sessionId: id })[0].run();
  harness.setStatuses(new Map([['s1', { running: true }]]));
  // Current session sits on page 1 (index 12: s2=0, s3=1, m1=2 .. m11=12).
  harness.selectionState.sessionId = 'm11';

  const attention = shortcut(harness, 'nav-history.marks.attention');
  attention.resolve({ region: 'page' }).run();
  const hudSlot = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  const gateTree = runtime.mount(hudSlot.component, {});
  runtime.unmount();
  runtime.mount(gateTree[0], gateTree[1]);
  const locatePill = () => findAll(runtime.tree, (node) => Array.isArray(node) && node[1]?.['data-toggle'] === 'sidebar-locate')[0];
  const filterPill = (name) => findAll(runtime.tree, (node) => Array.isArray(node) && node[1]?.['data-filter'] === name)[0];
  const hint = () => findAll(runtime.tree, (node) => Array.isArray(node) && node[1]?.className === 'smk-picker-hint')[0][2];
  const rowNode = (index) => findAll(runtime.tree, (node) => Array.isArray(node) && node[1]?.['data-item-index'] === String(index))[0];
  const listBox = () => findAll(runtime.tree, (node) => Array.isArray(node) && node[1]?.role === 'listbox')[0];
  const locatedIds = () => [...sidebarRows.values()]
    .filter((row) => row.attrs.get('data-smk-sidebar-locate') === 'true')
    .map((row) => row.id);
  const marks = harness.bundleWindow.__dshNavHistory.marks;

  try {
    // Baseline logic: opening automatically locates m11 on page 1, and sidebar locate pill is on by default.
    assert.equal(locatePill()[1]['aria-pressed'], 'true');
    assert.equal(marks.picker().items[marks.picker().index].sessionId, 'm11');
    assert.equal(marks.picker().index, 12);
    assert.equal(marks.picker().page, 1);
    assert.deepEqual(locatedIds(), ['m11'], 'opening highlights the initial matched session in the sidebar');
    assert.equal(sidebarRows.get('m11').scrolls, 1);
    assert.deepEqual(harness.openedSessions, [], 'hover-locating never switches the active session');

    // Hovering different rows moves the sidebar hover highlight without opening sessions.
    rowNode(0)[1].onMouseEnter({ clientX: 420, clientY: 200 });
    assert.deepEqual(locatedIds(), ['s2']);
    assert.equal(sidebarRows.get('s2').scrolls, 1);
    assert.deepEqual(harness.openedSessions, []);

    rowNode(13)[1].onMouseEnter({ clientX: 720, clientY: 260 });
    assert.deepEqual(locatedIds(), ['m12']);
    assert.equal(sidebarRows.get('m12').scrolls, 1);

    // Leaving a column list (onto a header, gap, or empty space) keeps the last
    // highlight through the short grace window instead of dropping it instantly.
    const colLists = findAll(runtime.tree, (node) => Array.isArray(node) && node[1]?.className === 'smk-picker-col-list');
    assert.ok(colLists.length > 0);
    colLists[0][1].onMouseLeave();
    assert.deepEqual(locatedIds(), ['m12']);

    // Keyboard navigation updates the sidebar preview and ignores synthetic mouse events at the same coordinates.
    documentStub.dispatch('keydown', { code: 'ArrowDown', key: 'ArrowDown', preventDefault() {}, stopPropagation() {} });
    assert.equal(marks.picker().items[marks.picker().index].sessionId, 'm12');
    assert.deepEqual(locatedIds(), ['m12']);
    rowNode(1)[1].onMouseEnter({ clientX: 720, clientY: 260 });
    assert.deepEqual(locatedIds(), ['m12'], 'stationary pointer cannot hijack keyboard sidebar preview');

    // A real pointer move (different coordinates) reclaims sidebar preview immediately.
    rowNode(1)[1].onMouseMove({ clientX: 724, clientY: 262 });
    assert.deepEqual(locatedIds(), ['s3']);

    // Clicking a column header updates both the active page and the sidebar preview.
    const firstColHead = findAll(runtime.tree, (node) => Array.isArray(node) && node[1]?.['data-page-header'] === '0')[0];
    firstColHead[1].onClick();
    assert.equal(marks.picker().page, 0);
    assert.deepEqual(locatedIds(), [marks.picker().items[marks.picker().index].sessionId]);

    // Hovering and focusing the locate pill surface its own pointer/keyboard hints.
    locatePill()[1].onMouseEnter();
    assert.equal(hint(), 'filter.sidebarLocateFooter');
    locatePill()[1].onMouseLeave();
    assert.equal(hint(), 'picker.hintPaged');
    locatePill()[1].onFocus();
    assert.equal(hint(), 'filter.sidebarLocateKeyFooter');
    locatePill()[1].onBlur();
    assert.equal(hint(), 'picker.hintPaged');

    // Pointer-down keeps focus in the panel so Enter opens the highlighted row.
    let prevented = false;
    locatePill()[1].onPointerDown({ preventDefault() { prevented = true; } });
    assert.equal(prevented, true);

    // Filter changes keep baseline auto-locate on m11 and sync sidebar preview; Ctrl+click solo never disables locate.
    filterPill('running')[1].onClick();
    assert.equal(marks.picker().items[marks.picker().index].sessionId, 'm11');
    assert.equal(marks.picker().index, 13);
    assert.deepEqual(locatedIds(), ['m11']);
    filterPill('marked')[1].onClick({ ctrlKey: true });
    assert.equal(locatePill()[1]['aria-pressed'], 'true');
    assert.equal(marks.picker().items[marks.picker().index].sessionId, 'm11');
    assert.equal(marks.picker().index, 12);
    assert.deepEqual(locatedIds(), ['m11']);

    // Pressing S to unmark the highlighted row moves both the panel highlight and sidebar preview to the next row.
    documentStub.dispatch('keydown', { code: 'KeyS', key: 's', preventDefault() {}, stopPropagation() {} });
    assert.equal(marks.picker().items[marks.picker().index].sessionId, 'm12');
    assert.deepEqual(locatedIds(), ['m12']);
    // Re-mark m11 so the remaining filter assertions keep exercising m11.
    contribution.resolve({ sessionId: 'm11' })[0].run();

    // Switching to a filter that excludes m11 resets cleanly to index 0 and updates sidebar preview to s1.
    filterPill('running')[1].onClick({ ctrlKey: true });
    assert.equal(marks.picker().index, 0);
    assert.equal(marks.picker().items[0].sessionId, 's1');
    assert.deepEqual(locatedIds(), ['s1']);
    filterPill('marked')[1].onClick({ ctrlKey: true });
    assert.equal(marks.picker().items[marks.picker().index].sessionId, 'm11');
    assert.deepEqual(locatedIds(), ['m11']);

    // Turning sidebar locate off persists, clears the sidebar highlight immediately, and ignores hover.
    rowNode(0)[1].onMouseEnter();
    assert.deepEqual(locatedIds(), ['s2']);
    locatePill()[1].onClick();
    assert.equal(locatePill()[1]['aria-pressed'], 'false');
    assert.equal(JSON.parse(storage.get('dsh.nav-history.marks.v1')).sidebarLocate, false);
    assert.deepEqual(locatedIds(), []);
    rowNode(1)[1].onMouseEnter();
    assert.deepEqual(locatedIds(), [], 'hovering does not highlight the sidebar while locate is off');

    // Turning sidebar locate back on immediately highlights the active row again; closing clears it.
    locatePill()[1].onClick();
    assert.equal(locatePill()[1]['aria-pressed'], 'true');
    assert.deepEqual(locatedIds(), ['m11']);
    marks.pickerCancel();
    assert.deepEqual(locatedIds(), [], 'closing the attention list clears any sidebar hover highlight');

    // Reopening while on an unlisted session still falls back to index 0.
    harness.selectionState.sessionId = 's1';
    attention.resolve({ region: 'page' }).run();
    assert.equal(marks.picker().index, 0);
    marks.pickerCancel();
    assert.deepEqual(locatedIds(), []);
  } finally {
    runtime.unmount();
    if (originalQuerySelector === undefined) delete globalThis.document.querySelector;
    else globalThis.document.querySelector = originalQuerySelector;
  }
});

test('hovering a session in a folded workspace reveals it and restores the workspace after hover', async () => {
  resetStorage();
  const runtime = createHookRuntime();
  const harness = applyBundle(undefined, runtime.React);
  harness.setSessions(['s1', 's2', 's3']);
  harness.selectionState.sessionId = 's2';
  const contribution = harness.contextMenuContributions.find((item) => item.id === 'nav-history.session-mark');
  contribution.resolve({ sessionId: 's2' })[0].run();

  const scrollport = {
    scrollTop: 40,
    scrollLeft: 0,
    isConnected: true,
    getBoundingClientRect: () => ({ top: 0, bottom: 400, height: 400 }),
  };
  const rowAttrs = new Map([['data-row-key', 'session:s2']]);
  const row = {
    isConnected: false,
    getAttribute: (name) => (rowAttrs.has(name) ? rowAttrs.get(name) : null),
    setAttribute: (name, value) => rowAttrs.set(name, String(value)),
    removeAttribute: (name) => rowAttrs.delete(name),
    closest: (selector) => (selector === '[data-sidebar-scrollport]' ? scrollport : null),
    getBoundingClientRect: () => ({ top: 500, bottom: 522, height: 22 }),
    scrollIntoView: () => { scrollport.scrollTop = 100; },
  };
  const headerAttrs = new Map([['data-row-key', 'workspace:w1'], ['aria-expanded', 'false']]);
  const header = {
    isConnected: true,
    getAttribute: (name) => (headerAttrs.has(name) ? headerAttrs.get(name) : null),
    click: () => {
      const expanded = headerAttrs.get('aria-expanded') === 'true';
      headerAttrs.set('aria-expanded', expanded ? 'false' : 'true');
      row.isConnected = !expanded;
    },
  };
  const originalQuery = documentStub.querySelector;
  const originalQueryAll = documentStub.querySelectorAll;
  const originalDocumentElement = documentStub.documentElement;
  documentStub.documentElement = {};
  documentStub.querySelector = (selector) => {
    if (selector === '[data-row-key="workspace:w1"]') return header;
    if (selector === '[data-row-key="session:s2"]') return row.isConnected ? row : null;
    if (selector === '[data-sidebar-scrollport]') return scrollport;
    return typeof originalQuery === 'function' ? originalQuery(selector) : null;
  };
  documentStub.querySelectorAll = (selector) => {
    if (selector === '[data-sidebar-scrollport]') return [scrollport];
    if (selector === '[data-smk-sidebar-locate]') {
      return rowAttrs.get('data-smk-sidebar-locate') === 'true' ? [row] : [];
    }
    if (selector === '[data-row-key^="workspace:"]') return [header];
    if (selector === '[data-row-key^="session:"]') return row.isConnected ? [row] : [];
    return typeof originalQueryAll === 'function' ? originalQueryAll(selector) : [];
  };

  const attention = shortcut(harness, 'nav-history.marks.attention');
  const marks = harness.bundleWindow.__dshNavHistory.marks;
  const option = () => findAll(runtime.tree, (node) => Array.isArray(node)
    && node[1]?.role === 'option' && node[1]?.['data-item-index'] === '0')[0];

  try {
    attention.resolve({ region: 'page' }).run();
    const hudSlot = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
    const gateTree = runtime.mount(hudSlot.component, {});
    runtime.unmount();
    runtime.mount(gateTree[0], gateTree[1]);
    await tick();

    assert.equal(headerAttrs.get('aria-expanded'), 'true', 'the folded workspace opens for the preview');
    assert.equal(rowAttrs.get('data-smk-sidebar-locate'), 'true', 'the hovered row is highlighted');
    assert.equal(scrollport.scrollTop, 100, 'the row is scrolled into view');
    assert.deepEqual(harness.openedSessions, [], 'hovering does not open the session');

    const listBox = findAll(runtime.tree, (node) => Array.isArray(node)
      && node[1]?.role === 'listbox' && typeof node[1]?.onMouseLeave === 'function')[0];
    listBox[1].onMouseLeave();
    await tick();
    assert.equal(rowAttrs.get('data-smk-sidebar-locate'), 'true', 'the highlight stays through the grace window');

    // The fold and scroll restore wait out a short grace period for the pointer.
    await new Promise((resolve) => setTimeout(resolve, 240));
    assert.equal(rowAttrs.get('data-smk-sidebar-locate'), undefined, 'the temporary highlight is cleared on restore');
    assert.equal(headerAttrs.get('aria-expanded'), 'false', 'leaving hover folds the workspace again');
    assert.equal(scrollport.scrollTop, 40, 'the sidebar returns to its previous scroll position');

    // Moving into the sidebar before the grace ends keeps the spotlight alive;
    // leaving the sidebar without selecting still restores it.
    option()[1].onMouseEnter();
    await tick();
    listBox[1].onMouseLeave();
    assert.equal(documentStub.listenerCount('pointerover'), 1, 'pointer listeners installed');
    const sidebarTarget = {
      closest: (selector) => (selector === '[data-sidebar-scrollport]' ? scrollport : null),
    };
    documentStub.dispatch('pointerover', { target: sidebarTarget, relatedTarget: null });
    await new Promise((resolve) => setTimeout(resolve, 240));
    assert.equal(headerAttrs.get('aria-expanded'), 'true', 'pointer inside the sidebar keeps the preview open');
    assert.equal(scrollport.scrollTop, 100);
    assert.equal(rowAttrs.get('data-smk-sidebar-locate'), 'true');
    documentStub.dispatch('pointerout', { target: sidebarTarget, relatedTarget: null });
    await new Promise((resolve) => setTimeout(resolve, 240));
    assert.equal(headerAttrs.get('aria-expanded'), 'false', 'leaving the sidebar restores the folded state');
    assert.equal(scrollport.scrollTop, 40);
    assert.equal(rowAttrs.get('data-smk-sidebar-locate'), undefined);

    // Hovering again and changing the real session during the grace window
    // commits the workspace just like clicking the previewed row does.
    option()[1].onMouseEnter();
    await tick();
    assert.equal(headerAttrs.get('aria-expanded'), 'true');
    harness.selectionState.sessionId = 's1';
    marks.pickerCancel();
    await new Promise((resolve) => setTimeout(resolve, 240));
    assert.equal(headerAttrs.get('aria-expanded'), 'true', 'a real session change keeps the workspace open');
    assert.equal(scrollport.scrollTop, 100, 'a real session change keeps the preview viewport');
    assert.equal(rowAttrs.get('data-smk-sidebar-locate'), undefined, 'closing clears the preview highlight');

    // Reopen and open the previewed row explicitly; that path also commits.
    attention.resolve({ region: 'page' }).run();
    await tick();
    option()[1].onMouseEnter();
    await tick();
    option()[1].onClick();
    await new Promise((resolve) => setTimeout(resolve, 240));
    assert.deepEqual(harness.openedSessions, ['s2']);
    assert.equal(headerAttrs.get('aria-expanded'), 'true', 'opening the session keeps the workspace open');
    assert.equal(scrollport.scrollTop, 100, 'opening the session does not restore the old viewport');
    assert.equal(rowAttrs.get('data-smk-sidebar-locate'), undefined, 'opening clears the preview highlight');
    assert.equal(marks.picker(), null);
  } finally {
    runtime.unmount();
    if (originalQuery === undefined) delete documentStub.querySelector;
    else documentStub.querySelector = originalQuery;
    documentStub.querySelectorAll = originalQueryAll;
    if (originalDocumentElement === undefined) delete documentStub.documentElement;
    else documentStub.documentElement = originalDocumentElement;
  }
});

test('active goal, plan and subagent sessions never show the completed marker', () => {
  resetStorage();
  const harness = applyBundle();
  // A goal session whose direct subagent is still working: DSH shows it as
  // ongoing, because the loaded subagent catalog outranks the done reminder.
  harness.setProjections({ s2: { values: { subagentCatalog: [{ id: 'sub1' }] } } });
  harness.setStatuses(new Map([
    ['s1', { completionUnread: true }],
    ['s2', { completionUnread: true }],
    ['sub1', { running: true }],
    // Plan mode waiting for review keeps the native row at its warning state.
    ['s3', { completionUnread: true, pendingInteraction: { kind: 'plan-review' } }],
  ]));
  const attention = shortcut(harness, 'nav-history.marks.attention');
  attention.resolve({ region: 'page' }).run();
  const hudSlot = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  let hud = renderComponent(hudSlot.component, {});
  const items = () => harness.bundleWindow.__dshNavHistory.marks.picker().items;
  assert.deepEqual(items().map((item) => item.sessionId), ['s1'],
    'only the finished idle session is completed');
  const pill = (name) => findAll(hud, (node) => Array.isArray(node) && node[1] && node[1]['data-filter'] === name)[0];

  pill('running')[1].onClick();
  hud = renderComponent(hudSlot.component, {});
  assert.deepEqual(items().map((item) => item.sessionId), ['s1', 's2', 's3'],
    'enabling running surfaces both active subagent work and pending interactions');
  const subagentParent = items().find((item) => item.sessionId === 's2');
  assert.equal(subagentParent.running, true, 'a running subagent keeps its parent active');
  assert.equal(subagentParent.completed, false);
  const planReview = items().find((item) => item.sessionId === 's3');
  assert.equal(planReview.pending, 'plan-review', 'plan review stays categorized as pending');
  assert.equal(planReview.running, false, 'pending interactions are not lumped into running');
  assert.equal(planReview.completed, false);

  harness.setStatuses(new Map([
    ['s1', { completionUnread: true }],
    ['s2', { completionUnread: true }],
    ['sub1', { running: true }],
    ['s3', { completionUnread: true, running: true }],
  ]));
  assert.deepEqual(items().map((item) => item.sessionId), ['s1', 's2', 's3']);
  const running = items().find((item) => item.sessionId === 's3');
  assert.equal(running.running, true);
  assert.equal(running.completed, false, 'a running session is not completed');
});

test('pending interactions get an independent dock group and follow the running filter', () => {
  resetStorage();
  const harness = applyBundle();
  harness.setStatuses(new Map([
    ['s1', { running: true, pendingInteraction: { kind: 'question' } }],
    ['s2', { running: true, pendingInteraction: { kind: 'approval' } }],
    ['s3', { running: true }],
  ]));
  const hudSlot = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  const statCount = (tree, kind) => {
    const chip = findAll(tree, (node) => Array.isArray(node) && node[1] && node[1]['data-kind'] === kind)[0];
    return chip ? findAll(chip, (node) => Array.isArray(node) && node[1] && node[1].className === 'smk-attn-stat-count')[0][2] : null;
  };

  // Running filter is off by default (A3 + B1): no pending/running chips, muted fallback entry stays reachable.
  const closedOff = renderComponent(hudSlot.component, {});
  assert.equal(statCount(closedOff, 'pending'), null);
  assert.equal(statCount(closedOff, 'running'), null);
  const mutedToggle = findAll(closedOff, (node) => Array.isArray(node) && node[1] && node[1]['data-muted'] === 'true')[0];
  assert.ok(mutedToggle, 'a muted dock entry remains reachable when active sessions are hidden by filters');

  // Turn on the running filter: pending splits out as its own amber group and is excluded from running.
  shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
  let opened = renderComponent(hudSlot.component, {});
  const runningPill = findAll(opened, (node) => Array.isArray(node) && node[1] && node[1]['data-filter'] === 'running')[0];
  runningPill[1].onClick();
  opened = renderComponent(hudSlot.component, {});
  assert.equal(findAll(opened, (node) => Array.isArray(node) && node[1] && node[1]['data-pending-kind'] === 'question').length, 1);
  assert.equal(findAll(opened, (node) => Array.isArray(node) && node[1] && node[1]['data-pending-kind'] === 'approval').length, 1);
  assert.equal(findAll(opened, (node) => Array.isArray(node) && node[1] && String(node[1].className || '').includes('smk-running-spinner')).length, 1,
    'only the truly running session renders a spinner');

  harness.bundleWindow.__dshNavHistory.marks.pickerCancel();
  const closedOn = renderComponent(hudSlot.component, {});
  assert.equal(statCount(closedOn, 'pending'), '2', 'pending sessions have their own dock group');
  assert.equal(statCount(closedOn, 'running'), '1', 'pending sessions are not double-counted as running');
  assert.ok(findAll(closedOn, (node) => Array.isArray(node) && node[1] && node[1]['data-state'] === 'warning').length >= 1);

  // Verify the full dock chip order matches the filter bar: marked -> completed -> pending -> running.
  harness.setSessions(['s1', 's2', 's3', 's4']);
  const contribution = harness.contextMenuContributions.find((item) => item.id === 'nav-history.session-mark');
  contribution.resolve({ sessionId: 's4' })[0].run();
  harness.setStatuses(new Map([
    ['s1', { running: true, pendingInteraction: { kind: 'question' } }],
    ['s2', { completionUnread: true }],
    ['s3', { running: true }],
  ]));
  const allFour = renderComponent(hudSlot.component, {});
  const chipKinds = findAll(allFour, (node) => Array.isArray(node) && node[1] && node[1]['data-kind'])
    .map((node) => node[1]['data-kind']);
  assert.deepEqual(chipKinds, ['marked', 'completed', 'pending', 'running']);
});

test('disabling all filters keeps a muted dock button until no attention sessions remain', () => {
  resetStorage();
  const harness = applyBundle();
  const contribution = harness.contextMenuContributions.find((item) => item.id === 'nav-history.session-mark');
  contribution.resolve({ sessionId: 's1' })[0].run();
  const hudSlot = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');

  shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
  const opened = renderComponent(hudSlot.component, {});
  const markedPill = findAll(opened, (node) => Array.isArray(node) && node[1] && node[1]['data-filter'] === 'marked')[0];
  markedPill[1].onClick();
  harness.bundleWindow.__dshNavHistory.marks.pickerCancel();

  const muted = renderComponent(hudSlot.component, {});
  const toggle = findAll(muted, (node) => Array.isArray(node) && node[1] && node[1]['data-muted'] === 'true')[0];
  assert.ok(toggle, 'muted fallback entry stays visible while hidden marked sessions exist');
  assert.equal(findAll(muted, (node) => Array.isArray(node) && node[1] && String(node[1].className || '').includes('smk-attn-stat')).length, 0);

  harness.bundleWindow.__dshNavHistory.marks.clear();
  assert.equal(renderComponent(hudSlot.component, {}), null, 'dock disappears once real attention count reaches zero');
});

test('more than ten sessions tile into pages with 1-9 and 0 scoped to the selected page', () => {
  resetStorage();
  const runtime = createHookRuntime();
  const harness = applyBundle(undefined, runtime.React);
  const ids = Array.from({ length: 23 }, (_, idx) => `s${idx + 1}`);
  harness.setSessions(ids);
  const contribution = harness.contextMenuContributions.find((item) => item.id === 'nav-history.session-mark');
  for (const id of ids) contribution.resolve({ sessionId: id })[0].run();

  const marks = harness.bundleWindow.__dshNavHistory.marks;
  const hud = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
  const surface = runtime.mount(hud.component, {});
  runtime.unmount();
  runtime.mount(surface[0], surface[1]);

  const press = (code) => {
    const event = { code, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {} };
    documentStub.dispatch('keydown', event);
    return Boolean(event.defaultPrevented);
  };

  try {
    assert.equal(marks.picker().pageCount, 3);
    assert.equal(marks.picker().page, 0);
    const cols = () => findAll(runtime.tree, (node) => Array.isArray(node) && node[1] && node[1]['data-page'] !== undefined);
    assert.equal(cols().length, 3, '23 items tile into 3 columns on a wide viewport');
    assert.deepEqual(cols().map((col) => col[1]['data-page-key']), ['Q', 'W', 'E'], 'pages are labeled Q, W, E');
    assert.equal(findAll(runtime.tree, (node) => Array.isArray(node) && node[1]?.className === 'smk-picker-total').length, 0,
      'header omits redundant total count');
    assert.equal(findAll(runtime.tree, (node) => Array.isArray(node) && node[1]?.className === 'smk-picker-col-range').length, 0,
      'column headers omit redundant range labels');
    assert.equal(findAll(runtime.tree, (node) => Array.isArray(node) && node[1]?.className === 'smk-picker-col-keys').length, 0,
      'column headers omit redundant shortcut badges');
    assert.equal(cols()[0][1]['data-active-page'], 'true');
    assert.equal(cols()[1][1]['data-active-page'], 'false');
    const activeBadges = findAll(cols()[0], (node) => Array.isArray(node) && node[1] && node[1].className === 'smk-picker-badge');
    assert.deepEqual(activeBadges.map((node) => node[2]), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']);
    const mutedBadges = findAll(cols()[1], (node) => Array.isArray(node) && node[1] && String(node[1].className || '').includes('smk-picker-badge-muted'));
    assert.deepEqual(mutedBadges.map((node) => node[2]), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
      'inactive columns keep muted badges for instant visual targeting without shifting layout');
    const hint = () => findAll(runtime.tree, (node) => Array.isArray(node) && node[1]?.className === 'smk-picker-hint')[0][2];
    assert.equal(hint(), 'picker.hintPaged');

    // Pressing 0 on Q page opens the 10th session.
    assert.equal(press('Digit0'), true);
    assert.deepEqual(harness.openedSessions, ['s10']);
    assert.equal(marks.picker(), null);

    // Reopen, jump straight to W page via KeyW, then press 4 => opens the 14th session.
    shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
    assert.equal(press('KeyR'), false, 'no R page exists for 3 pages');
    assert.equal(press('KeyW'), true);
    assert.equal(marks.picker().page, 1);
    assert.equal(marks.picker().index, 10);
    assert.equal(cols()[1][1]['data-active-page'], 'true');
    assert.equal(press('Digit4'), true);
    assert.deepEqual(harness.openedSessions, ['s10', 's14']);

    // Reopen, jump to E page via KeyE (only 3 rows: s21, s22, s23).
    shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
    assert.equal(press('KeyE'), true);
    assert.equal(marks.picker().page, 2);
    assert.equal(press('Digit5'), false, 'out-of-range digit on the short last page does nothing');
    assert.ok(marks.picker());
    assert.equal(press('Digit3'), true);
    assert.deepEqual(harness.openedSessions, ['s10', 's14', 's23']);

    // 45 items (5 pages: Q, W, E, R, T) exceed the 4-column cap and render a sliding pager strip.
    const manyIds = Array.from({ length: 45 }, (_, idx) => `m${idx + 1}`);
    harness.setSessions(manyIds);
    marks.clear();
    for (const id of manyIds) contribution.resolve({ sessionId: id })[0].run();
    shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
    assert.equal(marks.picker().pageCount, 5);
    assert.equal(cols().length, 4, 'at most four pages tile simultaneously');
    const pagerTab5 = findAll(runtime.tree, (node) => Array.isArray(node) && node[1] && node[1]['data-pager-page'] === '4')[0];
    assert.ok(pagerTab5, 'pager strip exposes pages beyond the visible tile cap');
    assert.equal(pagerTab5[2], 'T', 'fifth page tab uses the T shortcut letter');
    assert.equal(press('KeyT'), true, 'pressing T slides directly to the 5th page');
    assert.equal(marks.picker().page, 4);
    assert.deepEqual(cols().map((col) => col[1]['data-page']), ['1', '2', '3', '4'], 'column window slides to include T page');
    assert.equal(press('Digit5'), true);
    assert.deepEqual(harness.openedSessions, ['s10', 's14', 's23', 'm45']);

    // Clicking a filter pill must not move the pills themselves. The bottom-left
    // dock anchors the panel's bottom edge and lets it grow upward, so the
    // title/filter row is rendered last (pinned to that edge) and the hint text
    // leads the panel. The list stays content-sized: no reserved row slots.
    shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
    const panelOf = () => findAll(runtime.tree, (node) => Array.isArray(node)
      && node[1]?.['data-dsh-nav-history'] === 'attention-list')[0];
    const orderOf = (panel) => (panel[2] || []).map((child) => String(child?.[1]?.className || ''));
    const bottomOrder = orderOf(panelOf());
    assert.equal(bottomOrder[0], 'smk-picker-hint', 'the hint text leads a bottom-docked panel');
    assert.equal(bottomOrder[bottomOrder.length - 1], 'smk-picker-head', 'the header is pinned to the fixed bottom edge');
    assert.ok(bottomOrder.indexOf('smk-picker-columns') > 0, 'the list sits above the pinned header');
    const headChildren = (findAll(panelOf(), (node) => Array.isArray(node)
      && node[1]?.className === 'smk-picker-head')[0][2] || []).map((child) => String(child?.[1]?.className || ''));
    assert.ok(headChildren.includes('smk-picker-pager is-inline'), 'the pager rides in the header row');
    assert.ok(headChildren.indexOf('smk-attn-filters') < headChildren.indexOf('smk-picker-pager is-inline'),
      'the pills stay in front of the pager so its presence cannot shift them');
    const slotCount = findAll(panelOf(), (node) => Array.isArray(node)
      && String(node[1]?.className || '').split(/\s+/u).includes('smk-picker-item')).length;
    assert.equal(slotCount, 40, 'the list renders exactly its rows, never padded placeholders');
    const markedPill = findAll(runtime.tree, (node) => Array.isArray(node) && node[1]?.['data-filter'] === 'marked')[0];
    markedPill[1].onClick();
    assert.equal(marks.picker().items.length, 0, 'no attention session matches the remaining filters');
    assert.equal(findAll(panelOf(), (node) => Array.isArray(node) && node[1]?.className === 'smk-attn-empty').length, 1,
      'an empty result renders the compact message');
    marks.pickerCancel();
    shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
    assert.equal(panelOf()[1].style.height, undefined, 'the panel keeps its content height, not a pinned one');
  } finally {
    runtime.unmount();
  }
});

test('attention anchor setting moves the dock between bottom-left and top-left', () => {
  resetStorage();
  const harness = applyBundle();
  harness.setStatuses(new Map([['s2', { completionUnread: true }]]));
  const config = harness.registeredSlots.find((item) => item.options.name === 'plugins.bundle.config');
  const page = config.component({ view: 'page', initialView: { kind: 'tool', id: 'session-marks' } });
  const settingsNode = findAll(
    page,
    (node) => typeof node[0] === 'function' && node[1] && node[1].toolId === 'session-marks',
  )[0];
  const settings = renderNode(settingsNode);
  const hudSlot = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  assert.equal(renderComponent(hudSlot.component, {})[1]['data-anchor'], 'bottom');

  const positionGroup = findAll(settings, (node) => node[1]?.role === 'group' && node[1]['aria-label'] === 'config.anchor')[0];
  assert.ok(positionGroup);
  const anchors = findAll(positionGroup, (node) => node[0] === 'button');
  assert.equal(anchors.length, 2);
  assert.deepEqual(anchors.map((node) => node[1]['aria-pressed']), [false, true]);
  anchors[0][1].onClick();
  assert.equal(JSON.parse(storage.get('dsh.nav-history.marks.v1')).anchor, 'top');
  assert.equal(renderComponent(hudSlot.component, {})[1]['data-anchor'], 'top');
  anchors[1][1].onClick();
  assert.equal(JSON.parse(storage.get('dsh.nav-history.marks.v1')).anchor, 'bottom');
});

test('the attention panel pins its header to the edge the dock grows away from', () => {
  const orderFor = (anchor) => {
    resetStorage();
    if (anchor === 'top') {
      storage.set('dsh.nav-history.marks.v1', JSON.stringify({ ids: [], anchor: 'top' }));
    }
    const runtime = createHookRuntime();
    const harness = applyBundle(undefined, runtime.React);
    harness.setStatuses(new Map([['s2', { completionUnread: true }]]));
    shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
    const hudSlot = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
    try {
      // The slot registers a gate wrapper; unwrap it before mounting the HUD.
      const gate = runtime.mount(hudSlot.component, {});
      runtime.unmount();
      runtime.mount(gate[0], gate[1]);
      const panel = findAll(runtime.tree, (node) => Array.isArray(node)
        && node[1]?.['data-dsh-nav-history'] === 'attention-list')[0];
      assert.ok(panel, 'the opened panel renders');
      return (panel[2] || []).map((child) => String(child?.[1]?.className || ''));
    } finally {
      runtime.unmount();
    }
  };

  // Bottom-left dock: the panel grows upward from a fixed bottom edge, so the
  // header must ride that edge and the hint text leads the box.
  const bottom = orderFor('bottom');
  assert.equal(bottom[0], 'smk-picker-hint', 'bottom dock floats the hint to the top');
  assert.equal(bottom[bottom.length - 1], 'smk-picker-head', 'bottom dock pins the pills to the bottom edge');

  // Top-left dock: the panel grows downward, the header is already still.
  const top = orderFor('top');
  assert.equal(top[0], 'smk-picker-head', 'top dock keeps the header first');
  assert.equal(top[top.length - 1], 'smk-picker-hint', 'top dock keeps the hint last');
});

test('attention list follows the rendered sidebar row order', () => {
  resetStorage();
  documentStub.setSessionRows(['s3', 's1', 's2']);
  try {
    const harness = applyBundle();
    harness.setStatuses(new Map([
      ['s1', { completionUnread: true }],
      ['s2', { completionUnread: true }],
      ['s3', { completionUnread: true }],
    ]));
    shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
    assert.deepEqual(
      harness.bundleWindow.__dshNavHistory.marks.picker().items.map((item) => item.sessionId),
      ['s3', 's1', 's2'],
    );
  } finally {
    documentStub.setSessionRows([]);
  }
});

test('attention list keeps a collapsed workspace session at its group position', () => {
  resetStorage();
  const harness = applyBundle();
  const groups = ['s1', 's2', 's3', 's4', 's5'].map((id) => ({
    workspaceId: `w-${id}`,
    sessionIds: [id],
  }));
  harness.setSessions(groups.map((group) => group.sessionIds[0]));
  harness.ctx.workspaces.list.getSnapshot = () => ({
    items: groups,
    pinnedSessionIds: [],
    archivedSessionIds: [],
  });
  harness.setStatuses(new Map(groups.map((group) => [group.sessionIds[0], { completionUnread: true }])));
  const originalQuery = documentStub.querySelectorAll;
  let rows = groups.map((group) => group.sessionIds[0]);
  const row = (key) => ({ getAttribute: () => key });
  documentStub.querySelectorAll = (selector) => {
    if (selector === '[data-row-key]') {
      const keys = [];
      for (const group of groups) {
        keys.push(`workspace:${group.workspaceId}`);
        if (rows.includes(group.sessionIds[0])) keys.push(`session:${group.sessionIds[0]}`);
      }
      return keys.map(row);
    }
    if (selector === '[data-row-key^="session:"]') return rows.map((id) => row(`session:${id}`));
    return originalQuery(selector);
  };
  try {
    shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
    const pickerIds = () => harness.bundleWindow.__dshNavHistory.marks.picker().items.map((item) => item.sessionId);
    assert.deepEqual(pickerIds(), ['s1', 's2', 's3', 's4', 's5']);

    rows = ['s1', 's2', 's3', 's5']; // fold the w-s4 group
    assert.deepEqual(
      pickerIds(),
      ['s1', 's2', 's3', 's4', 's5'],
      'folding the group keeps s4 between s3 and s5',
    );
  } finally {
    documentStub.querySelectorAll = originalQuery;
  }
});

test('attention list hides archived sessions but keeps their marks', () => {
  resetStorage();
  const harness = applyBundle();
  const contribution = harness.contextMenuContributions.find((item) => item.id === 'nav-history.session-mark');
  contribution.resolve({ sessionId: 's2' })[0].run();
  harness.setStatuses(new Map([
    ['s2', { completionUnread: true }],
    ['s3', { completionUnread: true }],
  ]));
  harness.setArchived(['s2']);
  shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
  assert.deepEqual(
    harness.bundleWindow.__dshNavHistory.marks.picker().items.map((item) => item.sessionId),
    ['s3'],
    'an archived marked/completed session is hidden',
  );
  assert.deepEqual(JSON.parse(storage.get('dsh.nav-history.marks.v1')).ids, ['s2'], 'the mark itself is retained');

  harness.setArchived([]);
  assert.deepEqual(
    harness.bundleWindow.__dshNavHistory.marks.picker().items.map((item) => item.sessionId),
    ['s2', 's3'],
    'unarchiving restores the session immediately',
  );
});

test('a deleted session leaves the attention list and the dock count', () => {
  resetStorage();
  const runtime = createHookRuntime();
  const harness = applyBundle(undefined, runtime.React);
  harness.setSessions(['s1', 's2', 's3']);
  harness.setStatuses(new Map([
    ['s1', { completionUnread: true }],
    ['s2', { completionUnread: true }],
    ['s3', { completionUnread: true }],
  ]));
  const contribution = harness.contextMenuContributions.find((item) => item.id === 'nav-history.session-mark');
  for (const id of ['s1', 's2', 's3']) contribution.resolve({ sessionId: id })[0].run();
  const marks = harness.bundleWindow.__dshNavHistory.marks;
  assert.equal(marks.attentionData().counts.marked, 3);

  // The Host forwards a deletion through `api-session/removed`; the client
  // catalog drops the row and notifies its subscribers. The deleted session
  // must stop counting and must never render as a raw id row.
  harness.setSessions(['s1', 's2']);
  assert.equal(marks.attentionData().counts.marked, 2, 'the dock chip stops counting the deleted session');
  assert.equal(marks.attentionData().totalCount, 2);
  marks.attention();
  assert.deepEqual(marks.picker().items.map((item) => item.sessionId), ['s1', 's2']);

  const hud = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  const gate = runtime.mount(hud.component, {});
  runtime.unmount();
  runtime.mount(gate[0], gate[1]);
  const titles = findAll(runtime.tree, (node) => Array.isArray(node)
    && String(node[1]?.className || '').includes('smk-picker-item-title')).map((node) => node[2]);
  assert.deepEqual(titles.sort(), ['Session s1', 'Session s2'], 'no raw session id row remains');
});

test('marks survive an unresolved catalog and are only dropped once it reports ready', () => {
  resetStorage();
  const runtime = createHookRuntime();
  const harness = applyBundle(undefined, runtime.React);
  harness.setSessions(['s1', 's2']);
  harness.setStatuses(new Map([
    ['s1', { completionUnread: true }],
    ['s2', { completionUnread: true }],
  ]));
  const contribution = harness.contextMenuContributions.find((item) => item.id === 'nav-history.session-mark');
  for (const id of ['s1', 's2']) contribution.resolve({ sessionId: id })[0].run();
  const marks = harness.bundleWindow.__dshNavHistory.marks;

  // Before the first Host list pull the catalog knows no rows: "no summary"
  // means "not loaded yet", so the marks must stay (shown as unresolved).
  harness.setSessionPhase('pending');
  harness.setSessions([]);
  const pending = marks.attentionData();
  assert.equal(pending.counts.marked, 2, 'marks survive an unresolved catalog');
  assert.ok(pending.items.every((item) => item.unresolved === true));

  marks.attention();
  const hud = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  const gate = runtime.mount(hud.component, {});
  runtime.unmount();
  runtime.mount(gate[0], gate[1]);
  const labels = findAll(runtime.tree, (node) => Array.isArray(node)
    && String(node[1]?.className || '').includes('smk-picker-item-title')).map((node) => node[2]);
  assert.deepEqual(labels, ['picker.unresolved', 'picker.unresolved'], 'unresolved rows never show a raw id');
  assert.equal(findAll(runtime.tree, (node) => Array.isArray(node)
    && String(node[1]?.className || '').includes('smk-picker-item-unresolved')).length, 2);

  // Clicking one still reaches the Host while the catalog has not confirmed it gone.
  marks.pickerConfirm(0);
  assert.deepEqual(harness.openedSessions, ['s1']);

  // A ready catalog without those ids is authoritative: they are deleted.
  marks.attention();
  harness.setSessionPhase('ready');
  assert.equal(marks.attentionData().counts.marked, 0, 'ready catalog drops the deleted marks');
});



test('the open attention list always uses S and row numbers, including after a former local rebind', () => {
  resetStorage();
  const prefix = 'dsh.nav-history.shortcuts.v1.desktop:windows.nav-history.marks.';
  storage.set(prefix + 'mark-row', 'null');
  storage.set(prefix + 'open-row1', JSON.stringify({ code: 'KeyJ', modifiers: [] }));
  const runtime = createHookRuntime();
  const harness = applyBundle(undefined, runtime.React);
  const contribution = harness.contextMenuContributions.find((item) => item.id === 'nav-history.session-mark');
  contribution.resolve({ sessionId: 's1' })[0].run();
  harness.setStatuses(new Map([['s2', { completionUnread: true }]]));
  shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
  const marks = harness.bundleWindow.__dshNavHistory.marks;
  const hud = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  const surface = runtime.mount(hud.component, {});
  runtime.unmount();
  runtime.mount(surface[0], surface[1]);
  const press = (code) => {
    const event = { code, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {} };
    documentStub.dispatch('keydown', event);
    return Boolean(event.defaultPrevented);
  };
  try {
    assert.deepEqual(marks.picker().items.map((item) => item.sessionId), ['s1', 's2']);
    const badges = findAll(runtime.tree, (node) => node[1]?.className === 'smk-picker-badge');
    assert.deepEqual(badges.map((badge) => badge[2]), ['1', '2']);
    const hint = () => findAll(runtime.tree, (node) => node[1]?.className === 'smk-picker-hint')[0][2];
    assert.equal(hint(), 'picker.hint');
    assert.equal(press('Digit9'), false, 'no ninth row to open');
    assert.equal(press('KeyJ'), false, 'the old local shortcut is inactive');
    assert.equal(press('KeyS'), true);
    assert.deepEqual(marks.picker().items.map((item) => item.sessionId), ['s2'], 'unmarking removes a marked-only row');
    assert.deepEqual(JSON.parse(storage.get('dsh.nav-history.marks.v1')).ids, []);
    assert.equal(press('KeyS'), true);
    assert.equal(marks.picker().items[0].marked, true);
    assert.deepEqual(JSON.parse(storage.get('dsh.nav-history.marks.v1')).ids, ['s2']);
    assert.equal(press('Digit1'), true);
    assert.deepEqual(harness.openedSessions, ['s2']);
    assert.equal(marks.picker(), null);
    assert.equal(press('KeyS'), false, 'the closed list leaves S to its input owner');
    harness.setStatuses(new Map());
    contribution.resolve({ sessionId: 's2' })[0].run();
    shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
    assert.equal(marks.picker().items.length, 0);
    assert.equal(hint(), 'picker.emptyHint');
    press('Enter');
    assert.ok(marks.picker(), 'Enter leaves the empty list open to change filters');
    assert.equal(press('Escape'), true);
    assert.equal(marks.picker(), null);
    shortcut(harness, 'nav-history.marks.attention').resolve({ region: 'page' }).run();
    const dialog = findAll(runtime.tree, (node) => node[1]?.role === 'dialog')[0][1];
    assert.equal(dialog.tabIndex, -1);
    dialog.onBlur({ currentTarget: { contains: () => true }, relatedTarget: {} });
    assert.ok(marks.picker(), 'tabbing to a filter leaves the list open');
    dialog.onBlur({ currentTarget: { contains: () => false }, relatedTarget: {} });
    assert.equal(marks.picker(), null, 'tabbing to an outside input gives it back its plain keys');
  } finally {
    runtime.unmount();
  }
});
