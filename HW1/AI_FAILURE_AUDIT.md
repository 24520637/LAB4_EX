# AI Failure Audit — Homework 1

## Slide 29 checks

The audit covers the Homework 1 application under `HW1`.

| Check | Verdict | Verification |
| --- | --- | --- |
| React Router v5 `<Switch>` or `component={...}` in a v7 app | Not applicable | The game renders at one URL. Searched `src` and `package.json` for `<Switch`, route-style `component=`, and a React Router dependency. The search found no matches. |
| Form validation loops driven by `useEffect` | Not applicable | Searched the React source for forms and read its two effects. One opens the session with cancellation, and the other registers and removes the keyboard listener. Express validates action and revision at the request boundary. |
| Hardcoded database credentials | Pass | Checked application source for MongoDB connection strings, confirmed `.env` is ignored, and reviewed the credential-free localhost example. The server reads `process.env.MONGODB_URI`. A startup test removes that variable and verifies a clear error and exit code 1. |
| Removed Mongoose callback APIs | Pass | Reviewed the session queries in `server/app.js` and startup in `server/index.js`. The project locks Mongoose 8 and awaits queries and connection setup. The HTTP suite exercises the queries against MongoDB, including reconnection and competing writes. |
| Unlabelled icon buttons | Pass | Pass, Undo, and Like have visible text and decorative glyphs marked `aria-hidden`. Chromium checks the three accessible names and the completion control. The other browser scenarios locate Reload deck and Play again by role and name. |

Mongoose removed callback support in version 7, and version 8 retains that API behavior. [Mongoose migration guide](https://mongoosejs.com/docs/migrating_to_7.html#dropped-callback-support)

## Confirmed failures from the original AI drafts

Each failure includes the full generating prompt and fix prompt copied verbatim from [AI_PROMPT_LOG.md](AI_PROMPT_LOG.md). The three original snippets were restored in a temporary copy and run against the same tests as the corrected code.

```sh
node --test tests/deck.test.js tests/swipe.test.js
```

The draft replay returned **2 passed, 3 failed** (exit 1). The corrected code returned **5 passed, 0 failed** (exit 0).

### 1. Undo put the restored card at the back of the queue

**Generating prompt**

> Read PROJECT_RULES.md and TASK_DECOMPOSITION.md. Implement T-HW1-01.01 only. Write six English card scenarios with stable IDs and a pure JavaScript deck module. Swipe takes the first card from the queue and records its ID and direction in history. Undo takes the newest entry from history and returns the card to the queue. Derive score directly from the directions in history, with +2 for right and −1 for left. Keep transitions immutable and support reset.

**Generated code** from `shared/deck.js`.

```js
if (action === 'undo') {
  const entry = history.at(-1);
  if (!entry) return null;
  return { queue: [...queue, entry.cardId], history: history.slice(0, -1) };
}
```

**Detection.** The test chose Like for `coffee`, Pass for `rain`, then Undo. It expected `[rain, playlist, lateness, market, walk]` and received `[playlist, lateness, market, walk, rain]`. The stack supplied the correct card, but the queue appended it.

**Fix prompt**

> Fix undo in shared/deck.js. Swipe two cards, then undo. Verify that the second card becomes the next card, ahead of the cards still waiting in the queue. Undo again and verify that the original queue and history are restored. Run the deck tests.

**Fix.** Prepend the restored card with `[entry.cardId, ...queue]`.

**Retest.** The isolated Node test `FIFO swipe and LIFO undo restore the next card in order` failed with the draft (exit 1) and passed after the fix (exit 0). The first undo restores `rain` at the front and leaves a score of 2. The second undo restores the original deck. [Deck regression](tests/deck.test.js)

### 2. Empty history crashed the score calculation

**Generating prompt**

> Read PROJECT_RULES.md and TASK_DECOMPOSITION.md. Implement T-HW1-01.01 only. Write six English card scenarios with stable IDs and a pure JavaScript deck module. Swipe takes the first card from the queue and records its ID and direction in history. Undo takes the newest entry from history and returns the card to the queue. Derive score directly from the directions in history, with +2 for right and −1 for left. Keep transitions immutable and support reset.

**Generated code** from `shared/deck.js`.

```js
export function getScore(history) {
  return history.map(entry => entry.direction === 'right' ? 2 : -1)
    .reduce((total, points) => total + points);
}
```

**Detection.** The initial-session assertion called `getScore([])` and got `TypeError: Reduce of empty array with no initial value`.

**Fix prompt**

> Fix the empty-history scoring error in shared/deck.js. Make a fresh or fully undone game score zero. Keep the +2 and −1 weights and verify empty, single-action, mixed, and undone histories. Run the deck tests.

**Fix.** Reduce the history directly with an initial total of 0.

**Retest.** The isolated Node test `score is zero with no history and asymmetric after each decision` failed with the draft (exit 1) and passed after the fix (exit 0). The empty history scores 0. One like scores 2. One pass scores −1. A like followed by a pass scores 1. Undoing a lone decision restores 0. [Score regression](tests/deck.test.js)

### 3. A mostly vertical drag could consume a card

**Generating prompt**

> Read PROJECT_RULES.md and TASK_DECOMPOSITION.md. Implement T-HW1-02.01 only. Build a React interface for the scenario deck. Show the current card, selected turns, score, and status. Connect it to the API and support buttons, arrow keys, undo, and pointer events. Extract swipe detection into a function that reads horizontal displacement against a threshold. Support canceled gestures, reloading, and small screens. Use English throughout the interface.

**Generated code** from `src/swipe.js`.

```js
export function getSwipeAction(deltaX, deltaY) {
  if (Math.abs(deltaX) < 64) return null;
  return deltaX > 0 ? 'right' : 'left';
}
```

**Detection.** The gesture test called `getSwipeAction(80, 110)` and received `'right'` instead of `null`. The classifier ignored vertical displacement.

**Fix prompt**

> Fix swipe detection in src/swipe.js. A drag should consume a card only if horizontal travel reaches 64 pixels and exceeds vertical travel. Test vertical drags, equal horizontal and vertical travel, and valid swipes in both directions. Verify with a touch interaction at 375 pixels.

**Fix.** Require the absolute horizontal displacement to reach 64 px and exceed the absolute vertical displacement.

**Retest.** The isolated Node test `vertically dominant drag does not consume a card` failed with the draft (exit 1) and passed after the fix (exit 0). The unit tests cover both horizontal directions, sub-threshold movement, vertical dominance, and a tie. The 375 px touch test verifies that vertical or canceled drags keep the card and that a horizontal swipe advances it. [Gesture regression](tests/swipe.test.js) · [Browser regression](tests/e2e/deck.spec.js)

## Final verification

- `npm test` passed 9/9, including startup configuration, MongoDB reconnection, and stale-write handling.
- `npm run build` produced the production bundle.
- `npm run test:e2e` passed 5/5 in Chromium, including the 375 px touch scenario, button focus retention, browser reload, and accessible names.
