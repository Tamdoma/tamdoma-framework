# Leaf review (B), 2026-11-29: capture-sw-settle draft

Read as the implementer. Reads only, no runs. Code facts are from `scripts/libraries/unchanged-output.ts` unless named.

## Findings

R1. Criterion 5 may not be red on the base as worded.
- Text: "no page call is issued once `captureSite` has rejected".
- Fact: the proof releases the held `page.evaluate` from inside the `context.close` wrapper. On the base, the settle loop's follow-up `pageTask()` is issued a few promise turns after that release. `captureSite` rejects only after `await context.close()` resumes, the handler drain loop runs and the error is thrown. Both chains start at the same release, and the base's follow-up call can land before the rejection. A count taken "after `captureSite` rejected" can then read zero on the base.
- Fix: count page calls issued after the wrapper's release (or after `context.close` was called). That is at least one on the base and zero on the head, with no ordering luck. This also matches the fork text, "Main then issues a follow-up page call or the 1440 px `setViewportSize` (red)". Keep "does not hang" as it is.

R2. The design contradicts itself on rejected registrations.
- Text, design registration-signal 1a: "on reject it is dropped". Text, correction: "a rejected entry is ignored together with its attach event, an attached worker with no entry refuses".
- Fact: a dropped entry leaves Node unable to tell "rejected" from "never recorded". The attach event for that URL then falls under "no entry refuses", and criterion 3 fails whenever the event arrives. The fork's own `## Taken` 1a does not say "dropped", so the design paragraph is not verbatim.
- Fix: a rejected entry is kept with a rejected state. Also state that Node keeps its own record by URL across the three widths, because each `page.goto` reloads the document and resets the page-side entries, and an attach event from an earlier width can arrive later.

R3. Two `captureSite` consumers are not named.
- Fact: `dev-build-emdash/scripts/lib/site-capture.ts` and `dev-build-emdash/test/helpers/offer-hub-end.ts` import `captureSite`. The design names only `deploy-core.ts`.
- Effect: those captures run against a local server on `127.0.0.1`, a secure context, so the wrapper is live there and the new "refused earlier and more often" behaviour applies to the add-offer and end-offer flows.
- Fix: name both under "Consumers of changed state" with the same kept contract, and say whether their tests must stay green as a criterion.

R4. A binding decision is missing: load-budget.
- Fact: `forks/load-budget.md` `## Taken` is empty. The design says "See that fork's `## Taken`" and the brief's Why says the probe record is in that file.
- Fix: fill the Taken section before the leaf is written, or put "no budget or lane change, probe record: none yet" in the design in its own words.

R5. No criterion runs the proof tests.
- Fact: criterion 6 names `bun run framework:verify:cheap`. That script does not include `test:cf-workers-deploy`, which sits in `framework:core-lane-a` (`package.json`). Criteria 1, 2 and 5 say "red on the base and green on the head" with no command.
- Fix: name `bun run test:cf-workers-deploy` as the command for criteria 1 to 5, and keep cheap for the type and lint side.

R6. Criterion 3 has no stated proof and its base colour is unsaid.
- Fact: the fork correction says proof (c) "may be red on main" and is a guard. Criteria 1, 2 and 5 state their proof and colours, and criterion 3 states neither.
- Fix: add "proven by an own test, green on the head, base colour not claimed", and require it with the `serviceworker` event delivered, since that is the case R2 breaks.

R7. Criterion 4 has no proof and the existing tests may not cover it.
- Fact: an init script that throws leaves `__captureCounts` undefined, `pageTask` returns `null`, and `settle` treats `null` as quiet. A dist capture then still passes most existing tests while the scripted-request check is off.
- Fix: the criterion names what must be observed: on a `distDir` capture a fetch started from a load handler is still recorded. If an existing dist test already fails when the counters are missing, name that behaviour as the survivor.

## No finding

- Criteria 1 and 2: the red-on-base shapes hold by reading. The base resolves or says "did not settle ... /hold", and no existing test pins the bound message text (no match for "unfinished requests" outside the library).
- Owned surfaces cover every change: the `declare global` for `__captureCounts` is in the owned file.
- failed-exit correction and registration-signal 2a match their forks.
- Held disagreement is recorded as I raised it.
