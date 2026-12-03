Create TASK_DECOMPOSITION.md for a full-stack esports fair-play appeal tribunal featuring Himass and TanVuu. Plan dynamic /dossier/:playerID navigation, Context-driven live field validation, a zero-drift useAppealSlaTimer hook based on the absolute deadline, persistent submissions, and an architecture post-mortem. Give each task its objective, dependencies, implementation details and acceptance criteria.

Implement T-01. Resolve a player from the route parameter and display their case in a shared layout.

Fix player lookup so the supplied mixed-case player names resolve as well as lowercase links. Test both players and unknown IDs.

Implement T-02. Validate the appeal statement in a pure function used by the Context form and the server. Require at least twenty characters.

Fix validation so whitespace does not count toward the minimum. Test whitespace and boundary lengths.

Implement T-03. Calculate remaining seconds from the absolute deadline and the current system clock. Clean up the interval on unmount.

Fix the countdown display so the last fractional second remains open. Test one millisecond before expiry and a delayed tick.

Implement T-04. Persist accepted appeals, enforce deadlines on the server, and test a submission and reload.

Fix direct dossier navigation in Express. Serve index.html relative to the production dist root, then open /dossier/Himass directly and reload it in Chromium.

Complete T-05. Verify the application and document each reproduced failure with the exact generating and repair prompts, code, detection and retest.
