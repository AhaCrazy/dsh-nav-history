/** Pure logic for the independent session-mark list. */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addMark,
  clearMarks,
  hasMark,
  nextMarkedId,
  normalizeMarkState,
  orderMarkedSessions,
  pickerNumberIndex,
  removeMark,
  toggleMark,
} from '../src/session-marks/engine.js';
import { domSessionOrder, sessionOrder, workspaceSessionOrder } from '../src/session-navigation.js';

test('normalizeMarkState keeps unique non-empty ids and caps the list', () => {
  assert.deepEqual(normalizeMarkState(null).ids, []);
  assert.equal(normalizeMarkState(null).showRowButton, true);
  assert.equal(normalizeMarkState(null).includeRunning, false);
  assert.equal(normalizeMarkState(null).includeCompleted, true);
  assert.equal(normalizeMarkState(null).anchor, 'bottom');
  assert.equal(normalizeMarkState({ anchor: 'top' }).anchor, 'top');
  assert.equal(normalizeMarkState({ anchor: 'sideways' }).anchor, 'bottom');
  assert.equal(normalizeMarkState({ showRowButton: false }).showRowButton, false);
  assert.equal(normalizeMarkState({ includeSubagents: true }).includeSubagents, true);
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

test('pickerNumberIndex maps only 1–9 to list rows', () => {
  assert.equal(pickerNumberIndex('1'), 0);
  assert.equal(pickerNumberIndex('9'), 8);
  assert.equal(pickerNumberIndex('0'), null);
  assert.equal(pickerNumberIndex('10'), null);
  assert.equal(pickerNumberIndex('a'), null);
  assert.equal(pickerNumberIndex(1), null);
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
