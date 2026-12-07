import assert from 'node:assert/strict';
import test from 'node:test';
import { COMMAND_IDS } from '../src/constants.js';
import { registerPluginShortcut } from '../src/shortcuts.js';
import { createShortcutPreferences } from '../src/toolset/shortcut-preferences.js';
import { resetStorage, storage } from './support.mjs';

function makeHost(runtime = 'desktop') {
  const overrides = new Map();
  const listeners = new Set();
  const defaults = new Map(Object.values(COMMAND_IDS).map((id) => [id, null]));
  const rows = () => [...defaults].map(([id, binding]) => ({ id, label: id, modified: overrides.has(id),
    binding: overrides.has(id) ? overrides.get(id) : binding, keys: [], conflicts: [], issue: null }));
  const notify = () => { for (const listener of listeners) listener(); };
  const host = {
    platform: 'windows', runtime,
    describeBinding(binding) {
      if (binding.code.startsWith('Page')) throw Error('Unsupported shortcut code');
      return { binding, conflicts: [], issue: null };
    },
    catalog: { getSnapshot: rows, subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); } },
    config: { getSnapshot: () => ({ status: 'ready', revision: 'current' }) },
    async edit(edit, revision) {
      assert.equal(revision, 'current');
      if (edit.type === 'reset') overrides.delete(edit.id);
      else overrides.set(edit.id, edit.binding);
      notify();
      return { status: 'saved' };
    },
  };
  return { host, defaults, overrides, notify };
}

const key = (code, ...modifiers) => ({ code, modifiers });

test('a colliding factory default on one device still leaves the command editable', () => {
  const defaults = { 'desktop:windows': key('KeyI', 'alt'), 'desktop:macos': key('KeyI', 'alt') };
  const shortcuts = { register(command) {
    if (command.defaults['desktop:windows']) throw Error(`Conflicting shortcut defaults: ${command.id} and another.extension (desktop:windows)`);
    return command;
  } };
  const accepted = registerPluginShortcut(shortcuts, { id: COMMAND_IDS.focusInput, defaults });
  assert.equal(accepted.id, COMMAND_IDS.focusInput);
  assert.deepEqual(accepted.defaults, { 'desktop:macos': defaults['desktop:macos'] });
  assert.ok(defaults['desktop:windows']);
});

test('message navigation waits for the host to load global overrides', () => {
  resetStorage();
  const { host } = makeHost();
  let status = 'loading';
  host.config.getSnapshot = () => ({ status, revision: 'current' });
  const prefs = createShortcutPreferences(host);
  assert.equal(prefs.entry(COMMAND_IDS.prevMessage).available, false);
  status = 'ready';
  assert.equal(prefs.entry(COMMAND_IDS.prevMessage).available, true);
  prefs.dispose();
});

test('message defaults, native edits and Page-key overrides have one effective binding', async () => {
  resetStorage();
  const { host } = makeHost();
  const prefs = createShortcutPreferences(host);
  const id = COMMAND_IDS.prevMessage;
  const customPage = key('PageDown', 'alt');
  const native = key('KeyJ', 'control', 'shift');
  const defaultPage = key('PageUp', 'control');
  assert.deepEqual(prefs.entry(id).binding, defaultPage);
  assert.equal((await prefs.set(id, customPage)).status, 'saved');
  const reopened = createShortcutPreferences(host);
  assert.deepEqual(reopened.entry(id).binding, customPage);
  assert.equal((await prefs.set(id, native)).status, 'saved');
  assert.deepEqual(prefs.entry(id).binding, native);
  assert.equal(prefs.entry(id).local, false);
  await host.edit({ type: 'set', id, binding: null }, 'current');
  assert.equal(prefs.entry(id).binding, null);
  assert.equal(prefs.entry(id).modified, true);
  await host.edit({ type: 'reset', id }, 'current');
  assert.deepEqual(prefs.entry(id).binding, defaultPage);
  await prefs.set(id, native);
  await prefs.set(id, customPage);
  assert.equal(prefs.entry(id).local, true);
  assert.deepEqual(prefs.entry(id).binding, customPage);
  await prefs.set(id, null);
  assert.equal(prefs.entry(id).binding, null);
  await prefs.reset(id);
  assert.deepEqual(prefs.entry(id).binding, defaultPage);
  prefs.dispose();
  reopened.dispose();
});

test('a rejected native write preserves the active supplemental binding', async () => {
  resetStorage();
  const { host } = makeHost();
  const prefs = createShortcutPreferences(host);
  const id = COMMAND_IDS.nextMessage;
  const page = key('PageUp', 'shift');
  await prefs.set(id, page);
  host.edit = async () => ({ status: 'stale' });
  assert.equal((await prefs.set(id, key('KeyJ', 'alt'))).status, 'stale');
  assert.deepEqual(prefs.entry(id).binding, page);
  prefs.dispose();
});

test('former page-only overrides are ignored and cannot occupy a global shortcut', async () => {
  resetStorage();
  const { host } = makeHost();
  const oldId = 'nav-history.presets.menu-slot1';
  const custom = key('KeyJ', 'alt');
  storage.set(`dsh.nav-history.shortcuts.v1.desktop:windows.${oldId}`, JSON.stringify(custom));
  const prefs = createShortcutPreferences(host);
  assert.equal(prefs.entry(oldId).available, false);
  assert.equal((await prefs.set(oldId, null)).status, 'not-ready');
  assert.deepEqual(prefs.describe(COMMAND_IDS.forward, custom).conflicts, []);
  assert.equal((await prefs.set(COMMAND_IDS.forward, custom)).status, 'saved');
  assert.deepEqual(prefs.entry(COMMAND_IDS.forward).binding, custom);
  prefs.dispose();
});

test('web basic keys yield to a saved or explicitly cleared host override', async () => {
  resetStorage();
  const { host, overrides } = makeHost('web');
  overrides.set(COMMAND_IDS.prevSession, key('KeyU', 'control', 'alt'));
  const prefs = createShortcutPreferences(host);
  assert.equal(prefs.entry(COMMAND_IDS.prevSession).local, false);
  assert.deepEqual(prefs.entry(COMMAND_IDS.nextSession).binding, key('ArrowDown', 'control'));
  assert.deepEqual(prefs.entry(COMMAND_IDS.focusInput).binding, key('KeyI', 'alt'));
  await prefs.set(COMMAND_IDS.focusInput, null);
  assert.equal(prefs.entry(COMMAND_IDS.focusInput).binding, null);
  await prefs.reset(COMMAND_IDS.prevSession);
  assert.deepEqual(prefs.entry(COMMAND_IDS.prevSession).binding, key('ArrowUp', 'control'));
  prefs.dispose();
});
