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
  let archivedSessionIds = [];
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
          ids: ['s1', 's2', 's3', 'sub1'],
          byId: {
            s1: { displayTitle: 'Session One', cwd: 'C:/one' },
            s2: { displayTitle: 'Session Two', cwd: 'C:/two' },
            s3: { displayTitle: 'Session Three', cwd: 'C:/three' },
            sub1: { displayTitle: 'Subagent One', cwd: 'C:/sub', origin: 'subagent' },
          },
          projectionsBySession,
        }),
        subscribe: () => () => {},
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
          items: [{ workspaceId: 'w1', sessionIds: ['s1', 's2', 's3'] }],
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

  return { ctx, selections, openedSessions, selectionState, composerFocuses, registeredSlots, registeredShortcuts, contextMenuContributions, effectLabels, store, shortcutEdits, shortcutRecordings, shortcutRows, setStatuses, setProjections, setArchived };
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

test('a navigation shortcut can be recorded, cleared and restored on its own settings page', async () => {
  resetStorage();
  const runtime = createHookRuntime();
  const harness = applyBundle(undefined, runtime.React);
  mountToolSettings(runtime, harness, 'nav-history');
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

test('attention filters include running and completed sessions', () => {
  resetStorage();
  const harness = applyBundle();
  harness.setStatuses(new Map([
    ['s1', { running: true }],
    ['s2', { completionUnread: true }],
  ]));
  const attention = shortcut(harness, 'nav-history.marks.attention');
  attention.resolve({ region: 'page' }).run();

  const hudSlot = harness.registeredSlots.find((item) => item.options.id === 'nav-history.session-marks.attention');
  let hud = renderComponent(hudSlot.component, {});
  const pills = () => findAll(hud, (node) => Array.isArray(node) && node[1] && String(node[1].className || '').includes('smk-attn-filter-pill'));
  assert.equal(pills()[0][1]['aria-pressed'], 'false', 'running is excluded by default');
  assert.equal(pills()[1][1]['aria-pressed'], 'true', 'completed is included by default');
  assert.ok(findAll(hud, (node) => Array.isArray(node) && node[1] && node[1]['data-state'] === 'done').length >= 2,
    'the filter icon and completed row use the DSH-style state dot');
  assert.deepEqual(harness.bundleWindow.__dshNavHistory.marks.picker().items.map((item) => item.sessionId), ['s2']);

  pills()[0][1].onClick();
  hud = renderComponent(hudSlot.component, {});
  assert.deepEqual(harness.bundleWindow.__dshNavHistory.marks.picker().items.map((item) => item.sessionId), ['s1', 's2']);
  assert.equal(pills()[0][1]['aria-pressed'], 'true');
  assert.ok(findAll(hud, (node) => Array.isArray(node) && node[1] && String(node[1].className || '').includes('smk-running-spinner')).length > 0,
    'running rows use the DSH-style spinner');
  assert.equal(JSON.parse(storage.get('dsh.nav-history.marks.v1')).includeRunning, true);

  pills()[1][1].onClick();
  hud = renderComponent(hudSlot.component, {});
  assert.deepEqual(harness.bundleWindow.__dshNavHistory.marks.picker().items.map((item) => item.sessionId), ['s1']);
  assert.equal(JSON.parse(storage.get('dsh.nav-history.marks.v1')).includeCompleted, false);

  pills()[0][1].onClick();
  hud = renderComponent(hudSlot.component, {});
  assert.deepEqual(harness.bundleWindow.__dshNavHistory.marks.picker().items, []);
  assert.ok(findAll(hud, (node) => Array.isArray(node) && node[1] && node[1].className === 'smk-attn-empty').length > 0,
    'the open panel remains visible with filters when empty');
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
  const pills = () => findAll(hud, (node) => Array.isArray(node) && node[1] && String(node[1].className || '').includes('smk-attn-filter-pill'));

  pills()[0][1].onClick();
  hud = renderComponent(hudSlot.component, {});
  assert.deepEqual(items().map((item) => item.sessionId), ['s1', 's2']);
  const subagentParent = items().find((item) => item.sessionId === 's2');
  assert.equal(subagentParent.running, true, 'a running subagent keeps its parent active');
  assert.equal(subagentParent.completed, false);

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
