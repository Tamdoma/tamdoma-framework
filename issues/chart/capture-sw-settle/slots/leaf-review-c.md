# Leaf review (slot C): capture-sw-settle

1. **Unsettled fork cited as binding (`forks/load-budget.md` `## Taken` is empty).**
   - **Fact:** `design.md` (`### load-budget (forks/load-budget.md)`) defers with *"See that fork's `## Taken`; no budget or lane change belongs to this leaf unless it says so"*, and `brief.md` (`## Why`) cites `forks/load-budget.md` for the charting probe record. In `issues/chart/capture-sw-settle/forks/load-budget.md`, `## Taken` currently has no body.
   - **Fix:** Settle `forks/load-budget.md` `## Taken` before handoff and copy its binding decision verbatim into `design.md` (confirming no budget/lane change applies, or naming any measured-floor change and adding touched files to `Owned:`).

2. **Binding decision `registration-signal` `2a` is missing from `brief.md`.**
   - **Fact:** `forks/registration-signal.md` `## Taken` and `design.md` (`### registration-signal`) both bind `2a` (the SW test holds `/sw.js` until `/hold` is in flight, asserts `holdRes` was set, and ends it in `finally`). Neither `brief.md` `## What` nor `brief.md` `## Done-criteria` mentions `2a`.
   - **Fix:** Add `2a` to `brief.md` `## What` and `## Done-criteria` in outcome terms (without naming test files or assertions): the service-worker refusal case ensures the held request is in flight before the worker script is answered and releases the held response in cleanup.

3. **Un-forked rule added inside `design.md` `## Binding decisions, verbatim` (`### failed-exit`).**
   - **Fact:** `design.md` (`### failed-exit`) includes *"A rejection while `interception.closing` is set is shutdown, never the 500 fallback."* That sentence is not in `issues/chart/capture-sw-settle/forks/failed-exit.md` `## Taken` (which says only *"a genuine failure recorded before `closing` is set still reaches the caller unchanged"* and does not broaden `handle()` / `isContextDisposed()`). Broadening `handle()` unconditionally whenever `interception.closing` is set could also suppress a non-disposal error during teardown of an otherwise-passing capture.
   - **Fix:** Either add the `handle()` rule to `forks/failed-exit.md` `## Taken` (scoped so clean captures still rely on `isContextDisposed` or explicitly justified) or remove that sentence from `design.md`'s verbatim block.

4. **Done-criterion 5's red-first proof has two base-reproduction traps.**
   - **Fact:** `brief.md` Done-criterion 5 requires *"no page call is issued once `captureSite` has rejected"* proven by holding `page.evaluate` inside `pageTask` and releasing it from a `context.close` wrapper.
     - First, in `captureSite` (`unchanged-output.ts`), `await context.close()` runs *before* `interception.handlers` drains and *before* `captureSite` rejects. When the `context.close` wrapper releases `page.evaluate`, `navigate()`'s uncancelled follow-up call (`page.evaluate` or width-`1440` `page.setViewportSize`) fires on the microtask turn *before* `captureSite` rejects — so counting only calls issued *after* `captureSite` rejects can read `0` on base (false-green).
     - Second, `brief.md` omits `forks/failed-exit.md` `## Taken`'s requirement that the wrapper release `page.evaluate` by **resolving it or rejecting with `"Execution context was destroyed"`**; releasing with a normal close error causes `navigate()` to exit with `0` follow-up calls on base too.
   - **Fix:** Specify in Criterion 5 that the `context.close` wrapper releases the held `page.evaluate` by resolving it (or rejecting with `"Execution context was destroyed"`), and that the proof asserts zero follow-up page calls after `context.close` begins (and after `captureSite` rejects) with no hang.

5. **Ambiguous "at the settle boundary" wording in `brief.md` and `design.md` risks breaking the existing SW test.**
   - **Fact:** `brief.md` `## What` and `design.md` `### registration-signal` state *"the decision is made at the settle boundary"* while omitting `forks/registration-signal.md` `## Taken`'s explicit sentence `` `onServiceWorker` no longer refuses alone for a URL whose entry rejected ``. In `settle()` (`unchanged-output.ts`), `quiet` is never reached while `/hold` stays in `pending`. If an implementer evaluates registration refusals only once `quiet === true`, the existing SW test (which holds `/hold` open) will never refuse and will hit the 30 s settle timeout.
   - **Fix:** State explicitly in `design.md` (and `brief.md` `## What`) that `settle()` evaluates resolved entries and unmatched attached workers **on every `pageTask` poll before the `quiet` check**, and keep verbatim `forks/registration-signal.md`'s rule that `onServiceWorker` records attached URLs for that check rather than refusing alone for a URL whose entry rejected.

6. **Two consumers of `captureSite` are missing from `design.md` `## Leaf architecture`.**
   - **Fact:** `design.md` (`Consumers of changed state:`) names only `deploy-core.ts`, `DEFAULT_SETTLE_TIMEOUT_MS`, and `__captureCounts`. Two additional consumers import `captureSite` from `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`:
     - `.claude/skills/dev-build-emdash/scripts/lib/site-capture.ts`
     - `.claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts` (used by `.claude/skills/dev-build-emdash/test/end-offer.test.ts`).
   - **Fix:** Add both `dev-build-emdash` consumers to `Consumers of changed state:` in `design.md`.
