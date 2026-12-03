import assert from 'node:assert/strict';
import test from 'node:test';
import { applyAction, createDeck, getScore } from '../shared/deck.js';

test('FIFO swipe and LIFO undo restore the next card in order', () => {
  const initial = createDeck();
  const ids = [...initial.queue];
  const first = applyAction(initial, 'right');
  const second = applyAction(first, 'left');
  assert.deepEqual(second.queue, ids.slice(2));
  assert.deepEqual(second.history, [
    { cardId: ids[0], direction: 'right' },
    { cardId: ids[1], direction: 'left' },
  ]);

  const reverted = applyAction(second, 'undo');
  assert.deepEqual(reverted.queue, ids.slice(1));
  assert.equal(getScore(reverted.history), 2);
  assert.deepEqual(applyAction(reverted, 'undo'), initial);
  assert.deepEqual(initial, { queue: ids, history: [] });
});

test('score is zero with no history and asymmetric after each decision', () => {
  const initial = createDeck();
  assert.equal(getScore(initial.history), 0);
  const liked = applyAction(initial, 'right');
  assert.equal(getScore(liked.history), 2);
  assert.equal(getScore(applyAction(liked, 'left').history), 1);
  assert.equal(getScore(applyAction(initial, 'left').history), -1);
  assert.equal(getScore(applyAction(liked, 'undo').history), 0);
});

test('empty deck can undo or reset and rejects a new swipe', () => {
  let deck = createDeck();
  assert.equal(applyAction(deck, 'undo'), null);
  while (deck.queue.length) deck = applyAction(deck, 'left');
  assert.equal(applyAction(deck, 'right'), null);
  assert.equal(applyAction(deck, 'undo').queue.length, 1);
  assert.deepEqual(applyAction(deck, 'reset'), createDeck());
});
