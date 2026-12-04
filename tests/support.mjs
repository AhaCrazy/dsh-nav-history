// Shared test doubles: a React stub, browser-ish globals and a controller harness.
import { readFileSync } from 'node:fs';
import { createNavHistory } from '../src/history.js';

export const ReactStub = {
  createElement: (...args) => args,
  useState: (value) => [typeof value === 'function' ? value() : value, () => {}],
  useEffect: () => {},
  useRef: (value) => ({ current: value }),
  useMemo: (factory) => factory(),
};

const storage = new Map();
export const localStorageStub = {
  getItem: (key) => (storage.has(key) ? storage.get(key) : null),
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
};
export function resetStorage() {
  storage.clear();
}
export { storage };

const documentListeners = new Map();
let sessionRowOrder = [];
let sidebarVisible = false;
export const documentStub = {
  createElement: () => ({
    setAttribute() {},
    remove() {},
    textContent: '',
  }),
  head: { appendChild() {} },
  querySelector: (selector) => (selector === '[data-sidebar-scrollport]' && sidebarVisible ? {} : null),
  querySelectorAll: (selector) => {
    if (selector !== '[data-row-key^="session:"]') return [];
    return sessionRowOrder.map((id) => ({ getAttribute: () => `session:${id}` }));
  },
  /** Set the rendered sidebar row order for ordering tests. */
  setSessionRows: (ids) => {
    sessionRowOrder = Array.isArray(ids) ? [...ids] : [];
    sidebarVisible = sessionRowOrder.length > 0;
  },
  /** Mount or unmount the sidebar without any rows. */
  setSidebarMounted: (mounted) => {
    sidebarVisible = mounted === true;
  },
  addEventListener: (type, listener) => {
    documentListeners.set(type, listener);
  },
  removeEventListener: (type) => {
    documentListeners.delete(type);
  },
  /** Fire one captured listener the way a real document would. */
  dispatch: (type, event) => {
    const listener = documentListeners.get(type);
    if (typeof listener === 'function') listener(event);
  },
  listenerCount: (type) => (documentListeners.has(type) ? 1 : 0),
};

const windowListeners = new Map();
export const windowStub = {
  addEventListener: (type, listener) => {
    if (!windowListeners.has(type)) windowListeners.set(type, new Set());
    windowListeners.get(type).add(listener);
  },
  removeEventListener: (type, listener) => {
    const listeners = windowListeners.get(type);
    if (listeners) listeners.delete(listener);
  },
  dispatch: (type, event) => {
    const listeners = windowListeners.get(type);
    if (listeners) for (const listener of Array.from(listeners)) listener(event);
  },
  listenerCount: (type) => (windowListeners.get(type) ? windowListeners.get(type).size : 0),
};

globalThis.window = windowStub;
globalThis.document = documentStub;
globalThis.localStorage = localStorageStub;

/** Collect every element node (string or component type) matching `predicate`. */
export function findAll(tree, predicate, out = []) {
  if (!Array.isArray(tree)) return out;
  const isNode = typeof tree[0] === 'string' || typeof tree[0] === 'function';
  if (isNode) {
    if (!predicate || predicate(tree)) out.push(tree);
    for (let index = 1; index < tree.length; index += 1) {
      if (Array.isArray(tree[index])) findAll(tree[index], predicate, out);
    }
    return out;
  }
  /* A plain children array: its first entry is a child, not an element type. */
  for (const child of tree) {
    if (Array.isArray(child)) findAll(child, predicate, out);
  }
  return out;
}

/**
 * Render one slot component and unwrap gate wrappers (a component that renders
 * another component) until a real element comes back.
 */
export function renderComponent(component, props) {
  let tree = component(props);
  for (let guard = 0; guard < 6; guard += 1) {
    if (Array.isArray(tree) && typeof tree[0] === 'function') {
      tree = tree[0](tree[1]);
      continue;
    }
    break;
  }
  return tree;
}

/** Render a component-type node found by `findAll`. */
export function renderNode(node) {
  return typeof node[0] === 'function' ? node[0](node[1]) : node;
}

/** Evaluate the generated browser bundle and return its registration + module. */
export function loadBundle() {
  const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
  let registration = null;
  const win = {
    ...windowStub,
    __ModuleLoader__: {
      load(definition) {
        registration = definition;
      },
    },
  };
  new Function('window', source)(win);
  const plugin = registration === null
    ? null
    : registration.factory((id) => {
        if (id === 'react') return ReactStub;
        throw new Error(`unexpected module request: ${id}`);
      });
  return { registration, plugin, source, window: win };
}

/** Minimal controller harness: fake stores plus fake navigation APIs. */
export function createHarness(options = {}) {
  let location = { ...(options.initial ?? { panelId: null, sessionId: 's1' }) };
  const subscribers = new Set();
  const calls = [];
  const settingsSink = [];
  const notify = () => {
    for (const listener of [...subscribers]) listener();
  };
  const controller = createNavHistory({
    limit: options.limit ?? 10,
    maxVisible: options.maxVisible,
    entryWidth: options.entryWidth,
    readLocation: () => ({ ...location }),
    openSession: (sessionId) => {
      calls.push(['open', sessionId]);
      location = { ...location, sessionId };
      notify();
    },
    selectPanel: (panelId) => {
      if (options.gonePanels && options.gonePanels.includes(panelId)) throw new Error(`unknown panel ${panelId}`);
      calls.push(['panel', panelId]);
      location = { ...location, panelId };
      notify();
    },
    panelLabel: (panelId) => `panel:${panelId}`,
    sessionLabel: (sessionId) => `session:${sessionId}`,
    load: options.load ?? (() => null),
    persist: options.persist ?? (() => {}),
    persistSettings: (value) => settingsSink.push(value),
    onError: options.onError ?? (() => {}),
  });
  subscribers.add(() => controller.onChange());
  controller.start();
  return {
    controller,
    calls,
    settingsSink,
    go(next) {
      location = { ...next };
      notify();
    },
  };
}
