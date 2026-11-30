import { test } from 'node:test';
import assert from 'node:assert/strict';
import { treeTrace, unionTrace } from '../src/simulations/algoritmi-l10-model';

test('B-tree operations preserve order and occupancy, with the expected key movements', () => {
  const split = treeTrace('split');
  const borrow = treeTrace('borrow');
  const merge = treeTrace('merge');

  assert.deepEqual(split[1].root.keys, [8, 30]);
  assert.deepEqual(split[2].children[1].keys, [12, 13, 16]);
  assert.deepEqual(borrow[2].root.keys, [24, 40]);
  assert.deepEqual(borrow[2].children[0].keys, [4, 11, 20]);
  assert.deepEqual(merge[2].children[0].keys, [4, 11, 20, 24, 31]);
  assert.deepEqual(merge[3].children[0].keys, [4, 20, 24, 31]);

  for (const { root, children } of [...split, ...borrow, ...merge]) {
    assert.equal(children.length, root.keys.length + 1);
    for (const [i, { keys }] of children.entries()) {
      assert.ok(keys.length >= 2 && keys.length <= 5);
      for (const [j, key] of keys.entries()) {
        assert.ok(key > (root.keys[i - 1] ?? -Infinity));
        assert.ok(key < (root.keys[i] ?? Infinity));
        assert.ok(key > (keys[j - 1] ?? -Infinity));
      }
    }
  }
});

test('Union–Find keeps one cycle per set and counts rewrites for both strategies', () => {
  for (const [name, totals] of [
    ['chain', [28, 7]],
    ['balanced', [12, 12]],
  ] as const) {
    const frames = unionTrace(name);
    for (const [i, { simple, weighted }] of frames.entries()) {
      for (const state of [simple, weighted]) {
        for (const [head, count] of state.sizes.entries()) {
          if (count === 0) continue;
          const visited = new Set<number>();
          let node = head;
          do {
            assert.ok(!visited.has(node));
            assert.equal(state.rep[node], head);
            visited.add(node);
            node = state.next[node];
          } while (node !== head);
          assert.equal(visited.size, count);
        }
        assert.equal(
          state.sizes.reduce((sum, size) => sum + size),
          8,
        );
      }
      if (i > 0) {
        const before = frames[i - 1];
        for (const style of ['simple', 'weighted'] as const) {
          const changed = before[style].rep.filter(
            (rep, node) => rep !== frames[i][style].rep[node],
          );
          assert.equal(frames[i][style].total - before[style].total, changed.length);
        }
        for (const node of weighted.changed) {
          assert.ok(
            weighted.sizes[weighted.rep[node]] >=
              2 * before.weighted.sizes[before.weighted.rep[node]],
          );
        }
      }
    }
    const final = frames.at(-1)!;
    assert.deepEqual([final.simple.total, final.weighted.total], totals);
    assert.equal(final.simple.splice, null);
    assert.equal(final.weighted.splice, null);
    assert.deepEqual(final.simple.next, frames.at(-2)!.simple.next);
    assert.deepEqual(final.weighted.next, frames.at(-2)!.weighted.next);
  }
});
