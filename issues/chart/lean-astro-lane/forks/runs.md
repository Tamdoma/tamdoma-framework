# Where and how often the kept gates run

## Question

1. Built-output gates bind `build-verify` only, dropping the `page-assembly-finalize` binding and its `phases/build-verify` and `phases/post-build-gate` route entries (declare-forms reads no build, E3), or keep both runs.
2. Emdash gates: rebind to the real route (`convert`) and run through the shared runner, deleting or thinning `run-gates.ts`; where the last protection runs relative to export (before export, refusing a missing kept script); or keep `run-gates.ts` as the only runner and drop the dead manifest binding.
3. Gate scripts called only from skill text (`verify-astro-architecture.js` from `pre-page-gate.md`, `verify-mockup-fidelity.js` from `fidelity-gate.md`, `verify-mockup-prefix.js`): register the surviving fact checks on a route in `verification-gates.json`, or delete them; no stop callable only from prose.
4. Worker fix-rerun loop in `SKILL.md` `## Final Verification` (no round cap): a cap of 3 ending in a recorded failed state, one authoritative run on the final build with no worker loop rule, or hand the question to lean-walk-control.

### Carries

lean-walk-control forks/advance.md `## Taken` item 3 (advance runs kept gates); signposts 8a (one implementation per job); classes 3a. Map: slots/map-merged.md `## After rebuttals` E3, E9, E11, X4, X6, M1 (B, C, D).

## Findings

slots/map-merged.md, slots/map-rebuttal-B.md M1 M2, map-rebuttal-C.md 3.1, map-rebuttal-D.md M1.

## Taken

Taken 2026-12-06 by A, overnight autopilot (operator quote in forks/stops.md Taken), after merges and rebuttals of B, C, D.

1. Built-output gates bind `build-verify` only. Drop the `page-assembly-finalize` binding and that route's `phases/build-verify` and `phases/post-build-gate` entries. `default` stays bound while it exists. The leaf probes `rebuild.md:32,42` and the redirect extension for a reader of the finalize build. The seat line `bun run framework:verify` at `dev-build-astro/SKILL.md:474` goes (C, D, seat-full-verify Taken).
2. EmDash gates.
   - Rebind to `convert` and `default` (`dev-build-emdash/SKILL.md:71-77`, all four after rebuttal). The leaf first proves that a failing route-bound EmDash gate refuses completion, because advance skips route-bound gates (`advance-phase.ts:949-952`). If it does not refuse, the phase binding stays beside the route binding. A lone `import` dispatch running no gate is intended.
   - Export guard: before writing a package, `export.ts` uses a current same-attempt passing GateRun, or runs the shared executor itself if none exists. A direct export with no passing proof writes nothing (D, C). The step record alone is not proof, because it has no input identity (`lib/step-record.ts:21-27`). This covers every route that exports, including `targeted/apply-change`, `content-fix-apply`, `add-offer-*` and `upgrade`, with no new gate bindings.
   - `run-gates.ts`: its parser, skip logic and spawner go. `spine.ts` (a kept spine) calls the shared executor. A thin adapter stays only if the spine cannot call it without hook state.
3. No stop callable only from prose.
   - Each surviving source-only architecture check from the stops Q4 table runs once: at `page-assembly-prep` if its input is complete there, otherwise at `build-verify` (D R3). The leaf records each check's input.
   - Fidelity facts register on `component-build` before layouts, and at the same point on `default` while it exists.
   - `verify-mockup-prefix.js` stays a direct tool of `build-mockup` and stops no walk.
   - The leaf applies the same rule to `check-extracted-entries.js --coverage-log`, `site-media-publisher.ts check` and the EmDash launch checks: register each stop or remove its stop wording.
4. `dev-build-astro/SKILL.md:478` drops "repeat until" and links the two-round rule at `_shared/common-boilerplate.md:237`, with no number copied (B, C, D converge). The worker's own rounds are counted by the execution-log record (`:241`). No new counter.
