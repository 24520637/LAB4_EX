import assert from 'node:assert/strict';
import test from 'node:test';
import { getSwipeAction } from '../src/swipe.js';

test('horizontal swipe applies a threshold in either direction', () => {
  assert.equal(getSwipeAction(63, 0), null);
  assert.equal(getSwipeAction(64, 10), 'right');
  assert.equal(getSwipeAction(-64, 10), 'left');
});

test('vertically dominant drag does not consume a card', () => {
  assert.equal(getSwipeAction(80, 110), null);
  assert.equal(getSwipeAction(-100, -100), null);
});
