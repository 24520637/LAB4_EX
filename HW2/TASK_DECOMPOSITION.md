# Homework 2 — Esports Fair-Play Appeal Tribunal

## Scope and contracts

The route selects a classroom case. The server supplies a persistent absolute deadline and stores accepted appeals. The client derives errors and remaining time during render.

## Phase 1

### T-01 — Resolve named dossiers

- **Objective:** Resolve named dossiers.
- **Implementation details:** Use React Router v7, useParams and a shared layout.
- **Dependencies:** None.
- **Acceptance criteria:** Direct links, both player names and unknown IDs behave correctly.

## Phase 2

### T-02 — Validate appeal fields

- **Objective:** Validate appeal fields.
- **Implementation details:** Share statement, grounds and errors through Context. Reuse validateForm on the server.
- **Dependencies:** T-01.
- **Acceptance criteria:** Errors update during editing. Whitespace fails the minimum.

## Phase 3

### T-03 — Track the filing deadline

- **Objective:** Track the filing deadline.
- **Implementation details:** Recompute remaining time against Date.now and release the interval on cleanup.
- **Dependencies:** T-02.
- **Acceptance criteria:** Delayed ticks catch up and expiration clamps at zero.

## Phase 4

### T-04 — Store appeals

- **Objective:** Store appeals.
- **Implementation details:** Use Express and SQLite with a persistent case deadline.
- **Dependencies:** T-03.
- **Acceptance criteria:** Valid submissions survive reload. Invalid and expired submissions are rejected.

## Phase 5

### T-05 — Audit architecture

- **Objective:** Audit architecture.
- **Implementation details:** Replay domain regressions and exercise the built application.
- **Dependencies:** T-04.
- **Acceptance criteria:** Record prompt pairs, faulty snippets, detection and retest evidence.
