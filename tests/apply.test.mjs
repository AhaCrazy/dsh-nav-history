import assert from 'node:assert/strict';
import test from 'node:test';
import { createClientModule } from '../src/apply.js';
import { ReactStub, findAll, renderNode, resetStorage, storage } from './support.mjs';

test('apply registers the bottom bar, shortcuts and tracking subscriptions', () => {
  resetStorage();
  /* Slot commands only exist for occupied slots; seed all nine so this
     integration test keeps covering the full preset catalog. */
  storage.set('dsh.model-presets.v1', JSON.stringify({
    version: 1,
    slots: Object.fromEntries(Array.from({ length: 9 }, (_, index) => [
      index + 1,
      { provider: 'p', model: `m${index + 1}`, effort: 'high' },
    ])),
    memory: {},
    rememberEffort: true,
    showToast: true,
  }));
  const plugin = createClientModule(ReactStub);
  assert.equal(plugin.name, 'dsh-nav-history');
  assert.deepEqual(plugin.inject, ['slots', 'locale', 'layout', 'uiWorkspace', 'sessions', 'workspaces', 'shortcuts', 'contextMenus', 'uiSession', 'uiSession.sessionStatus']);

  const state = { panelId: null, sessionId: 's1' };
  const panelSubs = new Set();
  const selectionSubs = new Set();
  const listSubs = new Set();
  const registeredSlots = [];
  const registeredShortcuts = [];
  const contextMenuContributions = [];
  const contextMenuDisposers = new Set();
  // A real registry contract: duplicate command ids throw, and the disposer
  // actually removes the command. Without it the tool-switch lifecycle
  // (installGated) could regress without any test noticing.
  const shortcutRegistry = new Map();
  const effectLabels = [];

  const ctx = {
    effect(callback, label) {
      effectLabels.push(label);
      const dispose = callback();
      return typeof dispose === 'function' ? dispose : () => {};
    },
    locale: {
      register() {},
      bind: () => (key) => key,
    },
    slots: {
      injected: [],
      entries: (name) => (name === 'sidebar.panellist' ? [{ options: { id: 'market', label: '插件市场' } }] : []),
      inject(name, callback) {
        this.injected.push(name);
        callback();
      },
      register(options, component) {
        registeredSlots.push({ options, component });
        return () => {};
      },
    },
    shortcuts: {
      register(options) {
        if (shortcutRegistry.has(options.id)) {
          throw new Error(`duplicate shortcut command id: ${options.id}`);
        }
        shortcutRegistry.set(options.id, options);
        registeredShortcuts.push(options);
        return () => {
          shortcutRegistry.delete(options.id);
        };
      },
    },
    contextMenus: {
      register(contribution) {
        contextMenuContributions.push(contribution);
        const dispose = () => {
          const index = contextMenuContributions.indexOf(contribution);
          if (index >= 0) contextMenuContributions.splice(index, 1);
          contextMenuDisposers.delete(dispose);
        };
        contextMenuDisposers.add(dispose);
        return dispose;
      },
    },
    uiSession: {
      sessionStatus: {
        getSnapshot: () => new Map(),
        subscribe: () => () => {},
      },
    },
    layout: {
      panelInfo: {
        getSnapshot: () => ({ activePanelId: state.panelId }),
        subscribe: (listener) => {
          panelSubs.add(listener);
          return () => panelSubs.delete(listener);
        },
      },
      selectPanel(panelId) {
        state.panelId = panelId;
        for (const listener of [...panelSubs]) listener();
      },
    },
    uiWorkspace: {
      selection: {
        getSnapshot: () => ({ sessionId: state.sessionId }),
        subscribe: (listener) => {
          selectionSubs.add(listener);
          return () => selectionSubs.delete(listener);
        },
      },
      openSession(sessionId) {
        state.sessionId = sessionId;
        state.panelId = null;
        for (const listener of [...selectionSubs]) listener();
      },
    },
    sessions: {
      list: {
        getSnapshot: () => ({
          ids: ['s1', 's2'],
          byId: {
            s1: { id: 's1', displayTitle: '主会话', retainedBy: { mainView: 1 } },
            s2: { id: 's2', displayTitle: '成员会话', retainedBy: { mainView: 0 } },
          },
        }),
        subscribe: (listener) => {
          listSubs.add(listener);
          return () => listSubs.delete(listener);
        },
      },
    },
    workspaces: {
      list: {
        getSnapshot: () => ({
          items: [{ workspaceId: 'w1', sessionIds: ['s1', 's2'] }],
          pinnedSessionIds: [],
          archivedSessionIds: [],
        }),
        subscribe: () => () => {},
      },
    },
    get(name) {
      return this[name];
    },
    inject(deps, callback) {
      const scope = Object.create(this);
      scope.effect = this.effect;
      for (const dep of deps) {
        if (this[dep] !== undefined) scope[dep] = this[dep];
      }
      callback(scope);
      return () => {};
    },
    modelDirectories: {
      directoryFor: () => ({
        store: {
          getSnapshot: () => ({
            current: { provider: 'p', model: 'm', reasoningEffort: 'low' },
            groups: [],
            status: 'ready',
            pending: null,
            error: null,
            failures: [],
            routable: true,
          }),
          subscribe: () => () => {},
        },
        load: async () => {},
        select: async () => ({ ok: true, value: undefined }),
      }),
    },
  };

  plugin.apply(ctx);

  assert.ok(ctx.slots.injected.includes('shell.bottom'));
  assert.ok(ctx.slots.injected.includes('plugins.bundle.config'));
  assert.ok(ctx.slots.injected.includes('conversation.input.model.options'));
  assert.ok(ctx.slots.injected.includes('shell.overlay'));
  assert.ok(ctx.slots.injected.includes('sidebar.workspaces.session.row.action'));
  assert.ok(ctx.slots.injected.includes('sidebar.session.row.trailing'));
  assert.ok(ctx.slots.injected.includes('contextMenu.icon'));
  assert.equal(registeredSlots.length, 9);
  const markIconSlot = registeredSlots.find((item) => item.options.name === 'contextMenu.icon');
  assert.equal(markIconSlot.options.key, 'nav-history.session-mark');
  const barSlot = registeredSlots.find((item) => item.options.name === 'shell.bottom');
  const configSlot = registeredSlots.find((item) => item.options.name === 'plugins.bundle.config');
  assert.ok(barSlot);
  assert.ok(configSlot);
  assert.equal(barSlot.options.locale, 'nav-history');
  assert.equal(typeof barSlot.component, 'function');
  assert.equal(configSlot.options.key, 'dsh-nav-history');
  assert.equal(typeof configSlot.component, 'function');

  assert.deepEqual(registeredShortcuts.map((item) => item.id).sort(), [
    'nav-history.basic.focus-input',
    'nav-history.history.back',
    'nav-history.history.forward',
    'nav-history.history.next-message',
    'nav-history.history.prev-message',
    'nav-history.marks.attention',
    'nav-history.marks.toggle',
    'nav-history.presets.effort.down',
    'nav-history.presets.effort.up',
    'nav-history.presets.model-menu',
    'nav-history.presets.slot1',
    'nav-history.presets.slot2',
    'nav-history.presets.slot3',
    'nav-history.presets.slot4',
    'nav-history.presets.slot5',
    'nav-history.presets.slot6',
    'nav-history.presets.slot7',
    'nav-history.presets.slot8',
    'nav-history.presets.slot9',
    'nav-history.session.next',
    'nav-history.session.prev',
  ]);
  const shortcutLabels = Object.fromEntries(registeredShortcuts.map((item) => [item.id, item.label()]));
  assert.equal(shortcutLabels['nav-history.history.back'], 'Nav History: back');
  assert.equal(shortcutLabels['nav-history.history.forward'], 'Nav History: forward');
  assert.equal(shortcutLabels['nav-history.history.prev-message'], 'Nav History: prevMessage');
  assert.equal(shortcutLabels['nav-history.history.next-message'], 'Nav History: nextMessage');
  assert.equal(shortcutLabels['nav-history.presets.slot1'], 'Nav History: shortcut.preset');
  assert.equal(shortcutLabels['nav-history.presets.effort.up'], 'Nav History: shortcut.effortUp');
  assert.equal(shortcutLabels['nav-history.presets.model-menu'], 'Nav History: shortcut.modelMenu');
  assert.equal(shortcutLabels['nav-history.marks.toggle'], 'Nav History: shortcut.toggle');
  assert.equal(shortcutLabels['nav-history.marks.attention'], 'Nav History: shortcut.attention');
  assert.equal(shortcutLabels['nav-history.session.prev'], 'Nav History: prevSession');
  assert.equal(shortcutLabels['nav-history.session.next'], 'Nav History: nextSession');
  const markToggle = registeredShortcuts.find((item) => item.id === 'nav-history.marks.toggle');
  assert.deepEqual(markToggle.defaults['desktop:windows'], { code: 'KeyS', modifiers: ['control', 'alt'] });
  assert.deepEqual(markToggle.defaults['web:windows'], { code: 'KeyS', modifiers: ['primary', 'alt'] });
  for (const shortcut of registeredShortcuts) {
    if (/^nav-history\.presets\.slot[1-9]$/u.test(shortcut.id)
      || /^nav-history\.history\.(prev|next)-message$/u.test(shortcut.id)) {
      // New slots and the Page-key message commands start without a registry binding.
      assert.deepEqual(shortcut.defaults, {}, `${shortcut.id} must not bring a default chord`);
      continue;
    }
    assert.ok(shortcut.defaults['desktop:windows']);
    assert.ok(shortcut.defaults['desktop:macos']);
    if (shortcut.id === 'nav-history.basic.focus-input') assert.deepEqual(shortcut.defaults['desktop:linux'], { code: 'KeyI', modifiers: ['alt'] });
    else assert.equal(shortcut.defaults['desktop:linux'], undefined);
    // Arrow-key commands stay desktop-only (those keys are reserved in the
    // browser), while the model-menu opener adds a browser-safe default.
    if (shortcut.id === 'nav-history.presets.model-menu'
      || shortcut.id === 'nav-history.marks.attention'
      || shortcut.id === 'nav-history.marks.toggle') {
      assert.ok(shortcut.defaults['web:windows']);
      assert.ok(shortcut.defaults['web:macos']);
    } else {
      assert.equal(shortcut.defaults['web:windows'], undefined);
    }
  }
  const prevMessage = registeredShortcuts.find((item) => item.id === 'nav-history.history.prev-message');
  const nextMessage = registeredShortcuts.find((item) => item.id === 'nav-history.history.next-message');
  const prevSession = registeredShortcuts.find((item) => item.id === 'nav-history.session.prev');
  const nextSession = registeredShortcuts.find((item) => item.id === 'nav-history.session.next');
  assert.deepEqual(prevMessage.defaults, {});
  assert.deepEqual(nextMessage.defaults, {});
  assert.deepEqual(prevSession.defaults['desktop:windows'], { code: 'ArrowUp', modifiers: ['control'] });
  assert.deepEqual(nextSession.defaults['desktop:windows'], { code: 'ArrowDown', modifiers: ['control'] });
  assert.ok(prevMessage.aliases.includes('nav history previous message'));
  assert.ok(nextMessage.aliases.includes('nav history next message'));
  // The shortcut also handles presses while the composer has focus; the
  // desktop keyboard bridge consumes the key before the editor sees it, so the
  // caret/paragraph editing path is not entered and focus stays put.
  assert.equal(prevMessage.resolve({ region: 'editable' }).status, 'handled');
  assert.equal(prevMessage.resolve({ region: 'page' }).status, 'handled');
  assert.ok(effectLabels.includes('nav-history: tracking'));

  // The bar renders and its buttons stay disabled until there is somewhere to go.
  const tree = barSlot.component({ t: (key) => key });
  assert.equal(tree[0], 'div');
  const [backButton, forwardButton] = tree.slice(2, 4);
  assert.equal(backButton[0], 'button');
  assert.equal(backButton[1].disabled, true);
  assert.equal(forwardButton[1].disabled, true);
  assert.equal(tree[5][1].style.maxWidth, '160px');

  // Opening the market panel records a second location; Back becomes available.
  state.panelId = 'market';
  for (const listener of [...panelSubs]) listener();
  const after = barSlot.component({ t: (key) => key });
  const backAfter = after.slice(2, 4)[0];
  assert.equal(backAfter[1].disabled, false);
  backAfter[1].onClick();
  assert.equal(state.panelId, null);
  assert.equal(state.sessionId, 's1');

  // The per-bundle configuration card is a toolset: a list of tools, not a dump
  // of every field the bundle owns.
  const config = configSlot.component({ view: 'page' });
  assert.equal(config[0], 'section');
  assert.equal(config[1]['data-dsh-nav-history'], 'toolset');
  assert.equal(config[1]['data-view'], 'list');
  const rows = findAll(config, (node) => node[1] && node[1].className === 'dnt-row');
  assert.equal(rows.length, 4, 'all four tools are listed');
  const toolNames = findAll(config, (node) => node[1] && node[1].className === 'dnt-name')
    .map((node) => node[2]);
  assert.deepEqual(toolNames, ['tool.basic.title', 'tool.nav.title', 'tool.presets.title', 'tool.marks.title']);

  // Without the model-directory service the preset tool reports "unavailable"
  // rather than pretending it can switch models.
  const savedDirectories = ctx.modelDirectories;
  delete ctx.modelDirectories;
  const unavailableLabels = findAll(
    configSlot.component({ view: 'page' }),
    (node) => node[1] && node[1].className === 'dnt-status-text',
  ).map((node) => node[2]);
  assert.ok(unavailableLabels.includes('tools.status.unavailable'));
  ctx.modelDirectories = savedDirectories;

  // Tool switches are independent and persist through their own store.
  const [basicSwitch, ...switches] = findAll(
    config,
    (node) => typeof node[0] === 'function' && node[1] && node[1].onChange && node[1].label,
  );
  const basicControl = renderNode(basicSwitch);
  assert.equal(basicControl[1].disabled, true);
  assert.equal(basicControl[1]['aria-checked'], true);
  basicSwitch[1].onChange(false);
  assert.equal(shortcutRegistry.has('nav-history.basic.focus-input'), true);
  assert.equal(switches.length, 3);
  assert.equal(switches[0][1].checked, true);
  switches[1][1].onChange(false);
  assert.equal(JSON.parse(storage.get('dsh.nav-history.tools.v1'))['model-presets'], false);
  assert.equal(
    shortcutRegistry.has('nav-history.presets.slot1'),
    false,
    'switching the preset tool off removes its shortcut commands',
  );
  assert.equal(shortcutRegistry.has('nav-history.presets.model-menu'), false);
  assert.equal(shortcutRegistry.has('nav-history.marks.toggle'), true, 'marks stay independent');
  const afterToggle = configSlot.component({ view: 'page' });
  const statusLabels = findAll(
    afterToggle,
    (node) => node[1] && node[1].className === 'dnt-status-text',
  ).map((node) => node[2]);
  assert.deepEqual(statusLabels, ['tools.status.running', 'tools.status.running', 'tools.status.disabled', 'tools.status.running'],
    'marks can display unread completions before a session is marked');

  // A tool page carries that tool's own settings; the choice row still writes
  // through the navigation controller.
  const navPage = () => {
    const page = configSlot.component({ view: 'page', initialView: { kind: 'tool', id: 'nav-history' } });
    assert.equal(page[1]['data-view'], 'tool');
    const settingsNode = findAll(
      page,
      (node) => typeof node[0] === 'function' && node[1] && node[1].toolId === 'nav-history',
    )[0];
    assert.ok(settingsNode, 'the navigation tool page renders its settings');
    return renderNode(settingsNode);
  };
  const settings = navPage();
  const shortcutIds = (page) => findAll(page, (node) => node[1]?.['data-shortcut-id']).map((node) => node[1]['data-shortcut-id']);
  assert.deepEqual(shortcutIds(settings), ['nav-history.history.back', 'nav-history.history.forward']);
  const basicPage = configSlot.component({ initialView: { kind: 'tool', id: 'basic' } });
  const basicSettings = findAll(basicPage, (node) => node[1]?.toolId === 'basic')[0];
  assert.deepEqual(shortcutIds(renderNode(basicSettings)), [
    'nav-history.history.prev-message',
    'nav-history.history.next-message',
    'nav-history.session.prev',
    'nav-history.session.next',
    'nav-history.basic.focus-input',
  ]);
  const radios = findAll(settings, (node) => node[1] && node[1].role === 'radio');
  assert.equal(radios.length, 7);
  const choiceFive = radios.find((node) => node[2] === '5');
  choiceFive[1].onClick();
  assert.equal(JSON.parse(storage.get('dsh.nav-history.settings.v1')).maxVisible, 5);
  const checkedFive = findAll(
    navPage(),
    (node) => node[1] && node[1].role === 'radio' && node[2] === '5',
  )[0];
  assert.equal(checkedFive[1]['aria-checked'], true);
  assert.equal(checkedFive[1].tabIndex, 0);
  assert.equal(radios.filter((radio) => radio[1].tabIndex === 0).length, 1, 'one tab stop per radio group');
  const visibleGroup = findAll(settings, (node) => node[1]?.role === 'radiogroup')[0];
  let focusedChoice = '';
  const buttons = radios.map((radio) => ({ click: radio[1].onClick, focus: () => { focusedChoice = radio[2]; } }));
  visibleGroup[1].onKeyDown({ key: 'ArrowLeft', target: buttons[0], currentTarget: { children: buttons },
    preventDefault() {}, stopPropagation() {} });
  assert.equal(focusedChoice, '7', 'left arrow wraps the focus and selection to the last choice');
  assert.equal(JSON.parse(storage.get('dsh.nav-history.settings.v1')).maxVisible, 7);

  // The entry-width slider clamps through the controller and repaints the bar.
  const widthNode = findAll(settings, (node) => node[1] && node[1].type === 'range')[0];
  assert.equal(widthNode[1].min, 64);
  assert.equal(widthNode[1].max, 320);
  assert.equal(widthNode[1].value, 160);
  widthNode[1].onChange({ target: { value: '240' } });
  assert.equal(JSON.parse(storage.get('dsh.nav-history.settings.v1')).entryWidth, 240);
  const barAfterWidth = barSlot.component({ t: (key) => key });
  assert.equal(barAfterWidth[5][1].style.maxWidth, '240px');

  // Switching the navigation tool off hides its surface without unregistering
  // the slot, and drops its shortcut commands; switching it back on restores
  // both exactly once (a duplicate registration would throw in the fake host).
  switches[0][1].onChange(false);
  assert.equal(shortcutRegistry.has('nav-history.history.back'), false);
  assert.equal(shortcutRegistry.has('nav-history.session.prev'), true);
  assert.equal(shortcutRegistry.has('nav-history.session.next'), true);
  assert.equal(shortcutRegistry.has('nav-history.basic.focus-input'), true);
  assert.equal(shortcutRegistry.has('nav-history.history.forward'), false);
  // Message navigation belongs to the always-on basic tool, so hiding the
  // history strip must not take its commands (or their page keys) away.
  assert.equal(shortcutRegistry.has('nav-history.history.prev-message'), true);
  assert.equal(shortcutRegistry.has('nav-history.history.next-message'), true);
  assert.equal(barSlot.component({ t: (key) => key }), null);
  switches[0][1].onChange(true);
  assert.equal(shortcutRegistry.has('nav-history.history.back'), true);
  assert.equal(shortcutRegistry.has('nav-history.history.forward'), true);
  assert.equal(shortcutRegistry.has('nav-history.history.prev-message'), true);
  assert.ok(barSlot.component({ t: (key) => key }));

  // The preset tool can be switched back on, restoring its commands too.
  switches[1][1].onChange(true);
  assert.equal(shortcutRegistry.has('nav-history.presets.slot1'), true);
  assert.equal(shortcutRegistry.has('nav-history.presets.effort.up'), true);
  assert.equal(shortcutRegistry.has('nav-history.presets.model-menu'), true);

  // The marks tool owns its own commands and surfaces behind the same gate.
  assert.equal(contextMenuContributions.length, 1);
  const markMenu = contextMenuContributions[0];
  assert.equal(markMenu.id, 'nav-history.session-mark');
  assert.equal(markMenu.target, 'session');
  assert.equal(markMenu.order, 50, 'the native mark row sits above Pin');
  const markActions = markMenu.resolve({ sessionId: 's1', displayTitle: 'Session One' });
  assert.deepEqual(markActions.map((action) => action.id), ['toggle']);
  assert.deepEqual(markActions[0].icon, { key: 'nav-history.session-mark' });
  assert.equal(markActions[0].label, 'menu.mark');
  switches[2][1].onChange(false);
  assert.equal(shortcutRegistry.has('nav-history.marks.toggle'), false);
  assert.equal(shortcutRegistry.has('nav-history.marks.attention'), false);
  assert.equal(contextMenuContributions.length, 0, 'the native menu row follows the tool switch');
  switches[2][1].onChange(true);
  assert.equal(shortcutRegistry.has('nav-history.marks.toggle'), true);
  assert.equal(shortcutRegistry.has('nav-history.marks.attention'), true);
  assert.equal(contextMenuContributions.length, 1);
});
