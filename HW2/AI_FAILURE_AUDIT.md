# AI Failure Audit — Esports Fair-Play Appeal Tribunal

## Architecture post-mortem

A direct URL selects a dossier through React Router v7. The shared layout owns navigation, and the dossier reads playerID with useParams. The player key remounts the filing form when navigation changes cases. An AbortController cancels the previous load so a late response cannot populate the next dossier.

Form Context shares the current values, touched fields and edit handlers. The form calls validateForm(values) during render and passes each error to its InputField. Express calls the same pure validator on incoming submissions. The server still checks the deadline and whether a filing already exists. A single conditional SQLite update makes those checks part of the write.

The server persists an absolute deadline when it first creates a case. The hook samples Date.now() on each interval callback and calculates the difference from that deadline. A delayed callback catches up on its next execution. Cleanup clears the interval. A skewed client clock can affect the display; the server clock decides whether a filing is accepted.

The case text is fictional. Each case allows one filing during a 24-hour classroom window. This local teaching application has no identity or reviewer access controls. Node.js with node:sqlite support is required. From HW2, run npm ci, npm test, npm run build and npm start, then open http://127.0.0.1:3002.

## Regression evidence

The original domain test run failed all three cases. After the changes below, the same command, `node --test tests/domain.test.js`, passed all three. The full Node suite also exercises an HTTP submission followed by a server restart, duplicate filing, unknown player, invalid payload, and server-side expiry.

### 1. Player lookup rejected lowercase links

**Generating prompt**

> Implement T-01. Resolve a player from the route parameter and display their case in a shared layout.

**Generated code**

```js
return players.find(name => name === id);
```

**Detection.** The route names test looked up tanvuu and received undefined instead of TanVuu.

**Fix prompt**

> Fix player lookup so the supplied mixed-case player names resolve as well as lowercase links. Test both players and unknown IDs.

**Correction and retest.** Compare lowercase forms of the route parameter and stored name. The test passed for canonical and lowercase names of both players and rejected an unknown ID.

### 2. Whitespace counted as an appeal statement

**Generating prompt**

> Implement T-02. Validate the appeal statement in a pure function used by the Context form and the server. Require at least twenty characters.

**Generated code**

```js
if (typeof statement !== 'string' || statement.length < 20 || statement.trim().length > 2000) errors.statement = 'Write between 20 and 2,000 characters.';
```

**Detection.** The statement boundaries test sent twenty spaces. Validation returned no statement error.

**Fix prompt**

> Fix validation so whitespace does not count toward the minimum. Test whitespace and boundary lengths.

**Correction and retest.** Apply the lower bound to statement.trim().length. The test passed for twenty spaces and lengths 19, 20 and 2,001.

### 3. Countdown displayed expiry too early

**Generating prompt**

> Implement T-03. Calculate remaining seconds from the absolute deadline and the current system clock. Clean up the interval on unmount.

**Generated code**

```js
return Math.max(0, Math.floor((deadlineMs - now) / 1000));
```

**Detection.** The deadline boundaries and delayed tick test expected one second at timestamp 9,999 for a deadline of 10,000. It received zero.

**Fix prompt**

> Fix the countdown display so the last fractional second remains open. Test one millisecond before expiry and a delayed tick.

**Correction and retest.** Round positive remaining milliseconds up to the next whole second. The same test passed for the last millisecond, a delayed sample with 3.5 seconds left, and a sample after expiry.

### 4. A direct dossier URL returned HTTP 404

**Generating prompt**

> Implement T-04. Persist accepted appeals, enforce deadlines on the server, and test a submission and reload.

**Generated code**

```js
app.get(/.*/, (_req, res) => res.sendFile(resolve("dist/index.html")));
```

**Detection.** Chromium opened /dossier/Himass directly. Express reported NotFoundError and the form did not appear. The absolute file path crossed the hidden .codex directory in the checkout.

**Fix prompt**

> Fix direct dossier navigation in Express. Serve index.html relative to the production dist root, then open /dossier/Himass directly and reload it in Chromium.

**Correction.** Pass index.html as a relative filename and dist as the explicit sendFile root. Express can resolve the entry point without treating the parent workspace as part of the requested filename.

**Retest.** Direct navigation displayed the Himass form. Chromium submitted an appeal, reloaded the same deep link and displayed the stored receipt. Switching to TanVuu opened a fresh form and an unknown ID displayed the recovery view.

## Additional verification

Chromium showed a live error for a short statement. With the browser clock controlled, a seven-second delayed tick moved the countdown from ten to three seconds. Filing closed at zero. Switching dossiers left exactly one active SLA interval. The production build and all four Node tests passed.

## Anti-pattern review

The route tree uses Routes and element with an Outlet in the shared layout. The form derives validation during render. SQLite runs locally without database credentials or Mongoose callbacks. The filing and recovery buttons have visible text.
