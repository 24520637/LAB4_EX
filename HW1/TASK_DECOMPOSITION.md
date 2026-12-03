# TASK_DECOMPOSITION.md

> **Homework 1 — Full-Stack Interactive Card-Swipe Deck**
> **Application:** Dating Without Falling in Love
> **Baseline:** `origin/main`
> **Working branch:** `homework-1`

## 0. Scope and execution rules

**Goal.** Let a player review six fictional dating scenarios, undo decisions in reverse order, and resume the deck after reloading the browser.

**In scope.** React deck, keyboard and pointer controls, derived scoring, Express API, Mongoose 8 persistence, browser tests, and the five checks from Slide 29. The deck uses a single URL and has no form. The router and form audit checks therefore verify applicability without adding routes or a form to the assignment.

**Ownership.** The deck module owns pure transitions and scoring. Express owns payload validation and revision checks. MongoDB stores the current snapshot. React renders that snapshot and sends actions.

## 1. Contracts and acceptance matrix

| Requirement | Contract | Leaf task | Evidence |
| --- | --- | --- | --- |
| Dual keyboard and pointer input | Left/Right keys and horizontal swipes dispatch the same actions; Z undoes; canceled or vertical gestures preserve the card | T-HW1-02.01 | Chromium keyboard, mouse, and 375 px touch scenarios |
| FIFO and LIFO | Swipe consumes the first queued card; undo pops the last decision and restores that card to the front | T-HW1-01.01 | Swipe twice, undo twice, and verify the entire queue and history |
| Asymmetric derived score | Like = +2; Pass = −1; an empty history is worth 0 | T-HW1-01.01 | Unit assertions for empty, mixed, and undone histories |
| Full-stack persistence | `PUT /api/sessions/:id` creates/resumes a session; `POST .../actions` accepts `{ action, revision }` and returns the new snapshot | T-HW1-01.02 | MongoDB reconnect, stale revision race, browser reload |
| Slide 29 audit | Check each listed risk against source, configuration, or runtime behavior; include three independently evidenced failures | T-HW1-03.01 | Audit matrix, prior failing snippets, and final regression results |

The session snapshot is `{ queue, history, revision }`. Queue entries are card IDs. History entries are `{ cardId, direction }`, with the newest at the end. Each ID belongs to exactly one collection. Each successful mutation increments the revision. The server returns 400 for invalid input, 404 for a missing session, and 409 for an unavailable action or stale revision.

## Phase 0 — Assignment review and baseline

### T-HW1-00.01 — Confirm the assignment and repository baseline

- **Objective:** Establish the required behavior and boundaries before working on the deck.
- **Implementation details:** Read the supplied slides, project rules, older WBS files, commit history, and shared prompt examples. Record the scoring weights and API contract. Preserve the user's original rules file.
- **Dependencies:** None.
- **Acceptance criteria:** Every requirement maps to a leaf task and a concrete check. Homework changes are scoped to `HW1`.

## Phase 1 — Domain and persistence

### T-HW1-01.01 — Implement queue, undo, and derived score

- **Objective:** Make each deck action deterministic and independently testable.
- **Implementation details:** Define six English scenarios with stable IDs. Implement immutable swipe, undo, and reset transitions. Derive score from history.
- **Dependencies:** T-HW1-00.01.
- **Acceptance criteria:** Two undos restore the next cards in order. No history scores 0. An exhausted deck rejects a swipe and still supports undo and reset.

### T-HW1-01.02 — Persist revisioned snapshots

- **Objective:** Restore each player's session and prevent stale changes from consuming a second card.
- **Implementation details:** Validate UUIDs and POST fields. Open sessions idempotently and update the matching revision using awaited Mongoose 8 queries. Read the connection URI from the environment.
- **Dependencies:** T-HW1-01.01.
- **Acceptance criteria:** HTTP tests verify restore after a database reconnect, exactly one winner for competing revisions, and rejection of invalid input. The entry point exits with a clear error when the URI is absent.

## Phase 2 — Deck interaction

### T-HW1-02.01 — Build and verify the English deck

- **Objective:** Let keyboard, mouse, and touch users play the same deck.
- **Implementation details:** Render the active card, progress, and score. Keep control names available to assistive technology. Handle loading, save failures, resynchronization, and the end of the deck.
- **Dependencies:** T-HW1-01.02.
- **Acceptance criteria:** Chromium verifies keyboard, mouse, and touch, plus names and focus for the main controls. The 375 px viewport has no horizontal overflow. Reloading restores the current card and score.

## Phase 3 — Independent review and handoff

### T-HW1-03.01 — Verify the five AI failure checks

- **Objective:** Explain what the assignment actually exposed and provide reproducible evidence.
- **Implementation details:** Check for legacy router syntax, effect-based validation, hardcoded database secrets, legacy Mongoose callbacks, and missing names on buttons. Rerun the retained regression cases and log the generating prompt, original code, discovery, correction, and retest for every confirmed failure.
- **Dependencies:** T-HW1-01.02, T-HW1-02.01.
- **Acceptance criteria:** All five checks have a scoped verdict. Three observed failures have concrete evidence and passing retests.

### T-HW1-03.02 — Verify the build and submit

- **Objective:** Publish the tested English assignment with a reviewable history.
- **Implementation details:** Run Node tests, the production build, and Chromium tests. Review the staged diff and make atomic commits in the repository's `type: summary` format.
- **Dependencies:** T-HW1-03.01.
- **Acceptance criteria:** The new GitHub branch matches local HEAD. Remove the superseded `HW-1` branch locally and remotely after that check.
