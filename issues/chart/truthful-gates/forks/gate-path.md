# One gate path (#824 and checks outside the registry)

## Question

Q1. How many paths run a dev-build-astro gate, and what happens to checks that run outside `verification-gates.json`?
Q2. Delete `verify-content-specimen.js` or teach the producer to write its wrapper?

### Carries

Seed decision #824 (forks/seed-824.md). Shared map P5, R5. Signposts 3a, 4a.

## Findings

- Only `executeVerificationGates` calls `recordGateRun` (`.claude/hooks/infrastructure/verification-gates.ts`), so the 19 gates an agent hand-runs from `post-build-gate.md` "Gate list" leave no record and the runner runs all of them again, first-paint and lighthouse-floor included (B G1; A confirmed the record path). Seed #812's log shows "ran the 19 gates by hand first".
- Run from prose, recorded by nobody: variant parity, CSP freshness, `verify-metadata-boundary.js`, `verify-content-specimen.js` (A, B, C). "Manual checklist commands" greps duplicate architecture checks; "Hook-Enforced Gates" misstates where gates run (B, C).
- `verify-content-specimen.js` requires `id="comp-rich-text"`; no file under design-create-components writes it; 1 of 9 repo libraries passes, the hand-built proof fixture (B). Callers: `post-build-gate.md`, `fidelity-gate.md`, `whole-skill-default.md`, `gate-route-binding-replay.test.ts` `subroutine` set, `run-internal-gate-function-proof.ts` (A, B, C).

## Taken

A's pick under autopilot, 2026-11-22.

Q1: the runner is the only gate path. Delete the hand-run "Gate list" steps, "Manual checklist commands", "Hook-Enforced Gates" and "Subroutine checks" from `post-build-gate.md`, and the hand-run gate commands in `whole-skill-default.md`. `verify-metadata-boundary.js` enters the registry with `${project_path}`; its "Nothing to check" line stays as the truthful no-subject line. CSP freshness and variant parity enter the registry in their own leaves, after their inputs are found by script. Reason: removes a full second run of every gate (speed, price) and the red-tolerated prose checks (removing over adding). Rejected: keep the prose list (double cost). Standing dissent: C, keep metadata-boundary out until page-data-by-script removes agent extraction, or fail closed on a missing `src/data/` (slots/forks-rebuttal-C.md 2).

Q2: delete the check, its three prose blocks, the replay-test entry and the proof-script specimen lines. Reason: it has never passed on a framework-made library and nothing else reads `comp-rich-text`. Rejected: producer writes the wrapper (model-facing change for a rule nothing needs).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- Fix loop (B O1, checked by A at `verification-gates.ts` `executeVerificationGates`: the skip test `gateRunCurrent` ignores the outcome): the executor skips a gate only when its current record passed, so a failed gate re-runs on the next runner call; the runner prints each failed gate's id with its full output and exits 1 when any applicable gate's current record failed. Without this the hand-run's deletion leaves no way to recheck a fix inside one attempt.
- Hand-run commands of registry gate scripts are deleted in `post-build-gate.md`, `whole-skill-default.md` and `build-verify.md` (its `verify-astro-data-granularity.js` line, B O5). `pre-page-gate.md` stays: it runs before pages exist, where the runner does not run.
- `verify-astro-architecture.js` self-test `doc-postbuild-command-carries-dist-root` is deleted with the command it reads (B O2).
- `gate-route-binding-replay.test.ts`: each script newly entering the registry joins its `deferred` set, as earlier leaves did (B O3, C). Recorded transcripts under `.claude/hooks/tests/fixtures/` keep their history; the "no reference" criterion excludes them (B O4).
