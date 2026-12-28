import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { loadBundle } from './support.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

test('client.js is generated from src/ and up to date', () => {
  const output = execFileSync(process.execPath, ['scripts/build.mjs', '--check'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.match(output, /up to date/);
});

test('session status uses the Cordis key for the host release', () => {
  for (const [version, key] of [
    ['0.3.0-rc.4', 'uiSession.sessionStatus'],
    ['0.4.0-rc.1', 'uiSession:sessionStatus'],
    ['0.4.0', 'uiSession:sessionStatus'],
  ]) {
    const { plugin } = loadBundle(undefined, { release: { version } });
    assert.deepEqual(plugin.inject.filter((name) => name.startsWith('uiSession')), ['uiSession', key], version);
  }
});

test('the generated bundle registers the client module without ESM syntax', () => {
  const { registration, plugin, source } = loadBundle();
  assert.equal(registration.id, 'dsh-nav-history');
  assert.equal(plugin.name, 'dsh-nav-history');
  assert.deepEqual(plugin.inject, ['slots', 'locale', 'layout', 'uiWorkspace', 'sessions', 'workspaces', 'shortcuts', 'contextMenus', 'uiSession', 'uiSession.sessionStatus']);
  assert.equal(typeof plugin.apply, 'function');
  assert.equal(typeof plugin.internals.createNavHistory, 'function');
  assert.match(source, /shell\.bottom/);
  assert.match(source, /nav-history\.history\.back/);
  assert.match(source, /nav-history\.history\.forward/);
  // The bottom bar measures fixed overlays and pads in through these variables.
  assert.match(source, /installBarInsets\(/);
  assert.match(source, /var\(--dnh-inset-left, 0px\)/);
  // The bundle page is a toolset card: a tool list plus one page per tool.
  assert.match(source, /plugins\.bundle\.config/);
  assert.match(source, /dnt-card/);
  assert.match(source, /tools\.status\.running/);
  // The client loader evaluates a plain script, not a module.
  assert.doesNotMatch(source, /^import\s/m);
  assert.doesNotMatch(source, /^\s*export\s/m);
});
