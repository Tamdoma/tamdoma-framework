# Design: one-gate-path

## Binding decisions, verbatim

### Seed decision #824 (issues/chart/truthful-gates/forks/seed-824.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#824, taken at import on 2026-11-22, not asked, decided by ivanjuras

### One gate path (#824 and checks outside the registry) (issues/chart/truthful-gates/forks/gate-path.md)

A's pick under autopilot, 2026-11-22.

Q1: the runner is the only gate path. Delete the hand-run "Gate list" steps, "Manual checklist commands", "Hook-Enforced Gates" and "Subroutine checks" from `post-build-gate.md`, and the hand-run gate commands in `whole-skill-default.md`. `verify-metadata-boundary.js` enters the registry with `${project_path}`; its "Nothing to check" line stays as the truthful no-subject line. CSP freshness and variant parity enter the registry in their own leaves, after their inputs are found by script. Reason: removes a full second run of every gate (speed, price) and the red-tolerated prose checks (removing over adding). Rejected: keep the prose list (double cost). Standing dissent: C, keep metadata-boundary out until page-data-by-script removes agent extraction, or fail closed on a missing `src/data/` (slots/forks-rebuttal-C.md 2).

Q2: delete the check, its three prose blocks, the replay-test entry and the proof-script specimen lines. Reason: it has never passed on a framework-made library and nothing else reads `comp-rich-text`. Rejected: producer writes the wrapper (model-facing change for a rule nothing needs).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- Fix loop (B O1, checked by A at `verification-gates.ts` `executeVerificationGates`: the skip test `gateRunCurrent` ignores the outcome): the executor skips a gate only when its current record passed, so a failed gate re-runs on the next runner call; the runner prints each failed gate's id with its full output and exits 1 when any applicable gate's current record failed. Without this the hand-run's deletion leaves no way to recheck a fix inside one attempt.
- Hand-run commands of registry gate scripts are deleted in `post-build-gate.md`, `whole-skill-default.md` and `build-verify.md` (its `verify-astro-data-granularity.js` line, B O5). `pre-page-gate.md` stays: it runs before pages exist, where the runner does not run.
- `verify-astro-architecture.js` self-test `doc-postbuild-command-carries-dist-root` is deleted with the command it reads (B O2).
- `gate-route-binding-replay.test.ts`: each script newly entering the registry joins its `deferred` set, as earlier leaves did (B O3, C). Recorded transcripts under `.claude/hooks/tests/fixtures/` keep their history; the "no reference" criterion excludes them (B O4).

### Signposts (issues/chart/truthful-gates/forks/signposts.md)

A's picks under full autopilot (signposts: A), 2026-11-22: 1a, 2a, 3a, 4a, 5a, 6a, 7a.

Reason: each pick removes a layer or a copy instead of guarding it, which is what the session goal ("as efficient, as cheap, and as fast as possible") and the eight locks saying "removing or simplifying a step rather than adding another check" ask for. Reading of "simplify" used in every chart (B S7): a check that runs at the boundary of the step that owns the rule and lets a later agent step, stored copy or full-site rerun be deleted counts as simplification; a check added on top of an unchanged pipeline does not. #804 (a browser look per template) and #795 (proof scripts) are locked additions and are charted as written.

Gives up: migration of in-flight sites, per-page review depth on every round, and repairs of hooks or gates whose layer is being removed.

Drops A would make: none.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: Each gate's pass or fail has one right answer from its script. Proof is the registry replay test and the runner, with no model-facing change except deleted instructions to run scripts by hand; no paid call.

## Leaf architecture

Owned:
- `.claude/hooks/infrastructure/verification-gates.ts` `executeVerificationGates` (the skip test reads the record's outcome; `gateRunCurrent` itself unchanged)
- `run-verification-gates.ts` `main` (failed-gate verdict; runner-names-unbound-route edits the zero-gate branch, merge order only)
- `build-verify.md` (the data-granularity hand-run line), `verify-astro-architecture.js` (the deleted self-test case)
- `dev-build-astro/subroutines/phases/post-build-gate.md`, `whole-skill-default.md`, `fidelity-gate.md` (the deleted blocks only)
- `dev-build-astro/verification-gates.json` (one new entry)
- `dev-build-astro/scripts/verify-content-specimen.js` (deleted)
- `.claude/hooks/tests/gate-route-binding-replay.test.ts`, `run-internal-gate-function-proof.ts` (the specimen lines)

Interfaces:
- The registry entry uses the existing shape (`id`, `routes`, `blocking`, `script`, `args`, `timeout_ms`, `artifacts`).

Changed state and consumers:
- Gate records gain `metadata-boundary` on its routes.
- `test-audit-deliverable/libraries/rules/design.md` "Content Specimen Present" is a model-read design rule, not this script; it stays.
- parity-mockup-scope and csp-embed-notes later delete the parity and CSP freshness prose when they enter the registry; the overlap on `post-build-gate.md` is merge order only.

Exclusions:
- `pre-page-gate.md` (runs before pages exist, where the runner does not run)
- recorded transcripts under `.claude/hooks/tests/fixtures/`
- variant parity and CSP freshness (their own leaves)
- `verify-mockup-fidelity.js` at fidelity-gate Gate 1
- the design-create-components specimen section itself

Open for the plan:
- Which routes ran `verify-metadata-boundary.js` from prose, taken from the prose being deleted.
