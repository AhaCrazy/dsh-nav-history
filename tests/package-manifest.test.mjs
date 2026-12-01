/**
 * Package-level checks for a release artifact: the manifest, display resources
 * and detail documents must stay consistent with what DSH reads.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';

const root = new URL('..', import.meta.url);
const read = (relative) => readFileSync(new URL(relative, root), 'utf8');
const manifest = JSON.parse(read('package.json'));

test('the release stays on the 1.0.0 line until it is published', () => {
  assert.equal(manifest.version, '1.0.0');
  assert.match(read('src/constants.js'), /VERSION = '1\.0\.0';/);
});

test('the manifest exports and packages the display resources DSH reads', () => {
  assert.equal(manifest.exports['./locale/*.json'], './locale/*.json');
  assert.equal(manifest.exports['./icon'], './icon.svg');
  for (const required of ['index.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'locale', 'README.md', 'LICENSE', 'docs', 'screenshots.json']) {
    assert.ok(manifest.files.includes(required), `files is missing ${required}`);
  }
  for (const relative of ['locale/en.json', 'locale/zh.json', 'docs/DETAIL.md', 'docs/DETAIL.zh.md', 'docs/preview.svg']) {
    assert.ok(existsSync(new URL(relative, root)), `${relative} is missing`);
  }
});

test('locale metadata is complete and names an existing detail document', () => {
  for (const language of ['en', 'zh']) {
    const dictionary = JSON.parse(read(`locale/${language}.json`));
    assert.equal(typeof dictionary.meta.title, 'string');
    assert.ok(dictionary.meta.title.trim().length > 0, `${language} title is empty`);
    assert.equal(typeof dictionary.meta.description, 'string');
    assert.ok(dictionary.meta.description.length > 40, `${language} description is too short`);
    assert.match(dictionary.meta.detail, /^docs\/DETAIL(\.zh)?\.md$/u);
    assert.ok(existsSync(new URL(dictionary.meta.detail, root)), `${language} detail document is missing`);
    const document = read(dictionary.meta.detail).trim();
    assert.equal(document.split('\n').length, 1, 'a detail document is one image line');
    assert.match(document, /^!\[[^\]]+\]\(preview\.svg\)$/u);
  }
});

test('the icon and detail image are theme-safe and within host limits', () => {
  const icon = read('icon.svg');
  assert.ok(statSync(new URL('icon.svg', root)).size <= 256 * 1024, 'icon exceeds 256 KiB');
  assert.doesNotMatch(icon, /currentColor/u, 'icon cannot adapt to the theme without explicit colors');
  assert.doesNotMatch(icon, /<text\b/u);
  const preview = read('docs/preview.svg');
  assert.match(preview, /viewBox="0 0 640 300"/u);
  assert.doesNotMatch(preview, /currentColor|<text\b|<style\b|<script\b|foreignObject/u);
  assert.ok(statSync(new URL('docs/preview.svg', root)).size <= 1024 * 1024, 'detail image exceeds 1 MiB');
});

test('the manifest declares the tested DSH compatibility range', () => {
  assert.equal(manifest.engines.dsh, '>=0.2.2-rc.5 <0.3.0');
  assert.equal(typeof manifest.scripts.prepublishOnly, 'string');
  assert.match(manifest.scripts.prepublishOnly, /npm test/u);
});
