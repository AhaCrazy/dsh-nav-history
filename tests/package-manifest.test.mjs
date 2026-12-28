/**
 * Package-level checks for a release artifact: the manifest, display resources
 * and packaged screenshots must stay consistent with what DSH reads.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';

const root = new URL('..', import.meta.url);
const read = (relative) => readFileSync(new URL(relative, root), 'utf8');
const manifest = JSON.parse(read('package.json'));

test('the release stays on the 1.5.2 line until it is published', () => {
  assert.equal(manifest.version, '1.5.2');
  assert.match(read('src/constants.js'), /VERSION = '1\.5\.2';/);
});

test('the manifest exports and packages the display resources DSH reads', () => {
  assert.equal(manifest.exports['./locale/*.json'], './locale/*.json');
  assert.equal(manifest.exports['./icon'], './icon.svg');
  for (const required of ['index.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'locale', 'README.md', 'LICENSE', 'docs', 'screenshots.json']) {
    assert.ok(manifest.files.includes(required), `files is missing ${required}`);
  }
  for (const relative of ['locale/en.json', 'locale/zh.json', 'docs/screenshots/navigation-bar.png']) {
    assert.ok(existsSync(new URL(relative, root)), `${relative} is missing`);
  }
});

test('locale metadata is complete and lets the detail page fall back to README', () => {
  for (const language of ['en', 'zh']) {
    const dictionary = JSON.parse(read(`locale/${language}.json`));
    assert.equal(typeof dictionary.meta.title, 'string');
    assert.ok(dictionary.meta.title.trim().length > 0, `${language} title is empty`);
    assert.equal(typeof dictionary.meta.description, 'string');
    assert.ok(dictionary.meta.description.length > 40, `${language} description is too short`);
    assert.equal(dictionary.meta.detail, undefined, `${language} omits meta.detail so README renders with real screenshots`);
  }
});

test('the icon and declared screenshots are theme-safe and within host limits', () => {
  const icon = read('icon.svg');
  assert.ok(statSync(new URL('icon.svg', root)).size <= 256 * 1024, 'icon exceeds 256 KiB');
  assert.doesNotMatch(icon, /currentColor/u, 'icon cannot adapt to the theme without explicit colors');
  assert.doesNotMatch(icon, /<text\b/u);
  const screenshots = JSON.parse(read('screenshots.json'));
  assert.ok(Array.isArray(screenshots) && screenshots.length > 0, 'screenshots.json lists at least one real screenshot');
  for (const relative of screenshots) {
    assert.match(relative, /^docs\/screenshots\/[^/]+\.(png|jpe?g|webp)$/u);
    assert.ok(existsSync(new URL(relative, root)), `screenshot ${relative} is missing`);
    assert.ok(statSync(new URL(relative, root)).size <= 5 * 1024 * 1024, `screenshot ${relative} exceeds 5 MiB`);
  }
});

test('the manifest declares the tested DSH compatibility range', () => {
  assert.equal(manifest.engines.dsh, '>=0.2.2-rc.5 <0.4.0-0 || ^0.4.0-rc.1');
  assert.equal(typeof manifest.scripts.prepublishOnly, 'string');
  assert.match(manifest.scripts.prepublishOnly, /npm test/u);
});
