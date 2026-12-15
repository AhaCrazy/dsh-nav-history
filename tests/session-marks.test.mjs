/** Pure logic for the independent session-mark list. */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addMark,
  clampPageWindowStart,
  clearMarks,
  hasMark,
  movePickerPageIndex,
  nextMarkedId,
  normalizeMarkState,
  orderMarkedSessions,
  pickerKeyForOffset,
  pickerNumberIndex,
  pickerPageBounds,
  pickerPageCount,
  pickerPageIndexForKey,
  pickerPageKey,
  pickerPageKeyRange,
  pickerPageOf,
  removeMark,
  selectPickerPageIndex,
  toggleMark,
} from '../src/session-marks/engine.js';
import { domSessionOrder, sessionOrder, workspaceSessionOrder } from '../src/session-navigation.js';
import { marksEn, marksZh } from '../src/session-marks/locales.js';
import { SM_CSS } from '../src/session-marks/styles.js';
import { smkNaturalHeight } from '../src/session-marks/view.js';

test('normalizeMarkState keeps unique non-empty ids and caps the list', () => {
  assert.deepEqual(normalizeMarkState(null).ids, []);
  assert.equal(normalizeMarkState(null).showRowButton, true);
  assert.equal(normalizeMarkState(null).includeMarked, true);
  assert.equal(normalizeMarkState(null).includeRunning, false);
  assert.equal(normalizeMarkState(null).includeCompleted, true);
  assert.equal(normalizeMarkState(null).sidebarLocate, true);
  assert.equal(normalizeMarkState({ sidebarLocate: false }).sidebarLocate, false);
  assert.equal(normalizeMarkState(null).anchor, 'bottom');
  assert.equal(normalizeMarkState({ anchor: 'top' }).anchor, 'top');
  assert.equal(normalizeMarkState({ anchor: 'sideways' }).anchor, 'bottom');
  assert.equal(normalizeMarkState({ showRowButton: false }).showRowButton, false);
  assert.equal(normalizeMarkState({ includeMarked: false }).includeMarked, false);
  assert.equal(normalizeMarkState({ includeRunning: true, includeCompleted: false }).includeRunning, true);
  assert.equal(normalizeMarkState({ includeRunning: true, includeCompleted: false }).includeCompleted, false);
  assert.deepEqual(normalizeMarkState({ ids: ['s1', 's1', '', 's2', 3, null] }).ids, ['s1', 's2']);
  const many = normalizeMarkState({ ids: Array.from({ length: 300 }, (_, index) => `s${index}`) });
  assert.equal(many.ids.length, 200);
});

test('mark list operations never mutate the input', () => {
  const empty = normalizeMarkState(null);
  const one = addMark(empty, 's1');
  assert.deepEqual(empty.ids, []);
  assert.deepEqual(one.ids, ['s1']);
  assert.equal(hasMark(one, 's1'), true);
  assert.equal(hasMark(one, 's2'), false);
  assert.deepEqual(addMark(one, 's1'), one);
  assert.deepEqual(removeMark(one, 's2'), one);
  assert.deepEqual(removeMark(one, 's1').ids, []);
  assert.deepEqual(toggleMark(empty, 's1').ids, ['s1']);
  assert.deepEqual(toggleMark(one, 's1').ids, []);
  const many = addMark(addMark(one, 's2'), 's3');
  assert.deepEqual(clearMarks(many).ids, []);
});

test('orderMarkedSessions follows the session-list order and keeps missing marks', () => {
  assert.deepEqual(orderMarkedSessions(['s3', 's1', 's2'], ['s1', 's2', 's3']), ['s1', 's2', 's3']);
  assert.deepEqual(orderMarkedSessions(['missing', 's2'], ['s1', 's2']), ['s2', 'missing']);
  assert.deepEqual(orderMarkedSessions(['b', 'a'], null), ['b', 'a']);
  assert.deepEqual(orderMarkedSessions([], ['s1']), []);
});

test('nextMarkedId wraps and starts at the first/last mark from an unmarked session', () => {
  const order = ['s1', 's2', 's3'];
  assert.equal(nextMarkedId(order, 's1', 1), 's2');
  assert.equal(nextMarkedId(order, 's3', 1), 's1');
  assert.equal(nextMarkedId(order, 's1', -1), 's3');
  assert.equal(nextMarkedId(order, 's2', -1), 's1');
  assert.equal(nextMarkedId(order, 'other', 1), 's1');
  assert.equal(nextMarkedId(order, 'other', -1), 's3');
  assert.equal(nextMarkedId([], 's1', 1), null);
});

/** A document double exposing the rendered Workspace-browser rows in order. */
function browserDoc(keys) {
  const nodes = keys.map((key) => ({ getAttribute: () => key }));
  return {
    querySelectorAll: (selector) => {
      if (selector === '[data-row-key]') return nodes;
      if (selector === '[data-row-key^="session:"]') {
        return nodes.filter((node) => node.getAttribute().startsWith('session:'));
      }
      return [];
    },
  };
}

function workspaceContext(groups) {
  return {
    get: (name) => {
      if (name === 'sessions') {
        return {
          list: {
            getSnapshot: () => ({
              ids: groups.flatMap((group) => group.sessionIds),
              byId: Object.fromEntries(groups.flatMap((group) => group.sessionIds
                .map((id) => [id, { id, blank: false }]))),
            }),
          },
        };
      }
      if (name === 'workspaces') {
        return {
          list: {
            getSnapshot: () => ({
              items: groups,
              pinnedSessionIds: [],
              archivedSessionIds: [],
            }),
          },
        };
      }
      return undefined;
    },
  };
}

test('collapsing a workspace group does not move its sessions past later groups', () => {
  const groups = ['w1', 'w2', 'w3', 'w4', 'w5'].map((workspaceId, index) => ({
    workspaceId,
    sessionIds: [`s${index + 1}`],
  }));
  const ctx = workspaceContext(groups);
  const expanded = groups.flatMap((group) => [`workspace:${group.workspaceId}`, `session:${group.sessionIds[0]}`]);
  const collapsed = groups.flatMap((group) => group.workspaceId === 'w4'
    ? [`workspace:${group.workspaceId}`]
    : [`workspace:${group.workspaceId}`, `session:${group.sessionIds[0]}`]);

  assert.deepEqual(workspaceSessionOrder(ctx, browserDoc(expanded)), ['s1', 's2', 's3', 's4', 's5']);
  assert.deepEqual(
    workspaceSessionOrder(ctx, browserDoc(collapsed)),
    ['s1', 's2', 's3', 's4', 's5'],
    'the folded group keeps its place instead of being appended after s5',
  );
});

test('unrendered members stay inside their group instead of jumping after later groups', () => {
  const groups = [
    { workspaceId: 'w1', sessionIds: ['a', 'b', 'c'] },
    { workspaceId: 'w2', sessionIds: ['d'] },
  ];
  const ctx = workspaceContext(groups);
  const doc = browserDoc([
    'workspace:w1',
    'session:a', // b and c sit behind the row watermark
    'workspace:w2',
    'session:d',
  ]);
  assert.deepEqual(workspaceSessionOrder(ctx, doc), ['a', 'b', 'c', 'd']);
});

test('expanded nested-tree row order is preserved, not regrouped by workspace order', () => {
  const groups = [
    { workspaceId: 'w1', sessionIds: ['s1'] },
    { workspaceId: 'w2', sessionIds: ['s2'] },
    { workspaceId: 'w3', sessionIds: ['s3'] },
  ];
  const ctx = workspaceContext(groups);
  const doc = browserDoc([
    'workspace:w1',
    'workspace:w2',
    'session:s2',
    'session:s1', // a child group's session block leads its parent's rows
    'workspace:w3',
    'session:s3',
  ]);
  assert.deepEqual(workspaceSessionOrder(ctx, doc), ['s2', 's1', 's3']);
});

test('workspaceSessionOrder follows groups, pinned rows and Host fallback', () => {
  const ctx = {
    get: (name) => {
      if (name === 'sessions') {
        return { list: { getSnapshot: () => ({ ids: ['a', 'b', 'c', 'd'], byId: {} }) } };
      }
      if (name === 'workspaces') {
        return {
          list: {
            getSnapshot: () => ({
              items: [
                { workspaceId: 'w1', sessionIds: ['c', 'a'] },
                { workspaceId: 'w2', sessionIds: ['d'] },
              ],
              pinnedSessionIds: ['d'],
              archivedSessionIds: [],
            }),
          },
        };
      }
      return undefined;
    },
  };
  assert.deepEqual(workspaceSessionOrder(ctx), ['c', 'a', 'd', 'b']);
});

test('pickerNumberIndex maps 1–9 and 0 to the ten rows of one page', () => {
  assert.equal(pickerNumberIndex('1'), 0);
  assert.equal(pickerNumberIndex('9'), 8);
  assert.equal(pickerNumberIndex('0'), 9);
  assert.equal(pickerNumberIndex('10'), null);
  assert.equal(pickerNumberIndex('a'), null);
  assert.equal(pickerNumberIndex(1), null);
  assert.equal(pickerKeyForOffset(0), '1');
  assert.equal(pickerKeyForOffset(8), '9');
  assert.equal(pickerKeyForOffset(9), '0');
  assert.equal(pickerKeyForOffset(10), '');
  assert.equal(pickerKeyForOffset(-1), '');
});

test('page helpers partition items in groups of ten and preserve row offsets across pages', () => {
  assert.equal(pickerPageCount(0), 0);
  assert.equal(pickerPageCount(1), 1);
  assert.equal(pickerPageCount(10), 1);
  assert.equal(pickerPageCount(11), 2);
  assert.equal(pickerPageCount(23), 3);
  assert.equal(pickerPageOf(0), 0);
  assert.equal(pickerPageOf(9), 0);
  assert.equal(pickerPageOf(10), 1);
  assert.deepEqual(pickerPageBounds(23, 0), { start: 0, end: 10 });
  assert.deepEqual(pickerPageBounds(23, 2), { start: 20, end: 23 });

  // 23 items => 3 pages (0..9, 10..19, 20..22). Row offset 4 moves 4 -> 14 -> 22 -> 2.
  assert.equal(movePickerPageIndex(23, 4, 1), 14);
  assert.equal(movePickerPageIndex(23, 14, 1), 22, 'short last page clamps to its final row');
  assert.equal(movePickerPageIndex(23, 22, 1), 2, 'wraps back to the first page');
  assert.equal(movePickerPageIndex(23, 4, -1), 22, 'backward from first page wraps to last');
  assert.equal(movePickerPageIndex(8, 3, 1), 3, 'single page stays put');

  assert.equal(selectPickerPageIndex(23, 4, 1), 14);
  assert.equal(selectPickerPageIndex(23, 8, 2), 22);
  assert.equal(selectPickerPageIndex(23, 4, 99), 22);

  assert.equal(pickerPageKey(0), 'Q');
  assert.equal(pickerPageKey(1), 'W');
  assert.equal(pickerPageKey(2), 'E');
  assert.equal(pickerPageKey(9), 'P');
  assert.equal(pickerPageKey(10), '');
  assert.equal(pickerPageIndexForKey('q'), 0);
  assert.equal(pickerPageIndexForKey('W'), 1);
  assert.equal(pickerPageIndexForKey('p'), 9);
  assert.equal(pickerPageIndexForKey('s'), null);
  assert.equal(pickerPageIndexForKey('1'), null);
  assert.equal(pickerPageKeyRange(1), '');
  assert.equal(pickerPageKeyRange(2), 'Q/W');
  assert.equal(pickerPageKeyRange(3), 'Q–E');
  assert.equal(pickerPageKeyRange(12), 'Q–P');
});

test('clampPageWindowStart keeps the visible column window sticky until active leaves', () => {
  assert.equal(clampPageWindowStart(0, 1, 3, 4), 0, 'all pages fit');
  assert.equal(clampPageWindowStart(0, 0, 5, 3), 0);
  assert.equal(clampPageWindowStart(0, 2, 5, 3), 0, 'stay still while active is inside [0, 3)');
  assert.equal(clampPageWindowStart(0, 3, 5, 3), 1, 'slide minimally right when active enters page 3');
  assert.equal(clampPageWindowStart(1, 4, 5, 3), 2);
  assert.equal(clampPageWindowStart(2, 2, 5, 3), 2, 'stay still while active stays inside [2, 5)');
  assert.equal(clampPageWindowStart(2, 1, 5, 3), 1, 'slide minimally left when active leaves');
});

test('session-marks locale dictionaries stay in sync and reuse native status terms', () => {
  assert.deepEqual(Object.keys(marksZh).sort(), Object.keys(marksEn).sort());
  assert.equal(marksZh['picker.completed'], '已完成');
  assert.equal(marksEn['picker.completed'], 'Completed');
});

test('the sidebar locate preview outranks the native hover/selected tint', () => {
  const start = SM_CSS.indexOf('[data-row-key^="session:"][data-smk-sidebar-locate="true"]');
  assert.notEqual(start, -1, 'the sidebar locate rule must exist');
  const rule = SM_CSS.slice(start, SM_CSS.indexOf('}', start));
  assert.match(rule, /--dsw-alias-interactive-bg-hover-accent/,
    'the located row needs a stronger fill than the native selection so the initial selection is visible');
  assert.doesNotMatch(rule, /background-color:\s*var\(--dsw-alias-interactive-bg-hover\)/,
    'the plain hover token would be indistinguishable from the native selected fill');
});

test('the attention panel locks min-height against the box it measures', () => {
  // Regression: DSH ships no global box-sizing reset. With content-box, the
  // panel's measured border-box height was re-applied as a content-box
  // min-height, so every filter click added the 1px border pair and the list
  // crept taller for as long as the panel stayed open.
  const start = SM_CSS.indexOf('.smk-attn-panel {');
  assert.notEqual(start, -1, 'the attention panel rule must exist');
  const rule = SM_CSS.slice(start, SM_CSS.indexOf('}', start));
  assert.match(rule, /box-sizing:\s*border-box/);
});

test('smkNaturalHeight measures with the height lock lifted and restores it', () => {
  const read = [];
  const node = {
    style: { minHeight: '454px', height: '455px' },
    getBoundingClientRect: () => {
      read.push({ minHeight: node.style.minHeight, height: node.style.height });
      return { height: 459.25 };
    },
  };
  assert.equal(smkNaturalHeight(node), 459.25);
  assert.deepEqual(read, [{ minHeight: '0px', height: 'auto' }], 'the lock must be lifted while measuring');
  assert.equal(node.style.minHeight, '454px', 'the min-height lock is restored afterwards');
  assert.equal(node.style.height, '455px', 'the pinned height is restored afterwards');
  assert.equal(smkNaturalHeight(null), 0);
  assert.equal(smkNaturalHeight({ style: { minHeight: '1px' } }), 0);
  assert.equal(
    smkNaturalHeight({ style: { minHeight: '' }, getBoundingClientRect: () => ({ height: 0 }) }),
    0,
    'an unlaid-out box must not lock a height',
  );
  assert.equal(
    smkNaturalHeight({ getBoundingClientRect: () => ({ height: 440 }) }),
    440,
    'a host without a style object is measured as-is',
  );
});

test('DOM row order overrides the stored workspace order', () => {
  const rows = ['d', 'c'];
  const doc = {
    querySelectorAll: () => rows.map((id) => ({ getAttribute: () => `session:${id}` })),
  };
  assert.deepEqual(domSessionOrder(doc), ['d', 'c']);
  const ctx = {
    get: (name) => {
      if (name === 'sessions') {
        return {
          list: {
            getSnapshot: () => ({
              ids: ['a', 'b', 'c', 'd'],
              byId: {
                a: { id: 'a', blank: false },
                b: { id: 'b', blank: false },
                c: { id: 'c', blank: false },
                d: { id: 'd', blank: false },
              },
            }),
          },
        };
      }
      if (name === 'workspaces') {
        return {
          list: {
            getSnapshot: () => ({
              items: [
                { workspaceId: 'w1', sessionIds: ['c', 'a'] },
                { workspaceId: 'w2', sessionIds: ['d'] },
              ],
              pinnedSessionIds: ['d'],
              archivedSessionIds: [],
            }),
          },
        };
      }
      return undefined;
    },
  };
  assert.deepEqual(workspaceSessionOrder(ctx, doc), ['d', 'c', 'a', 'b']);
  const workspaceDoc = {
    querySelectorAll: () => ['a', 'c', 'd'].map((id) => ({ getAttribute: () => `session:${id}` })),
  };
  assert.deepEqual(sessionOrder(ctx, 'c', workspaceDoc), ['a', 'c'], 'current-workspace order follows the sidebar');
});
