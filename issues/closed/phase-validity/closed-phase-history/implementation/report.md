# Report: closed-phase-history

Serial-solo run (plan: every wave one unit). Two commits after the red-first test commit.

## Base / head / refresh

- Rebased once during implement: prior base `4561e7959c` → new base `dbeb9a1de9` (`AKROGON_BASE`); prior head `86f31c986` → rebased `fa94a1cc19`; no conflicts, upstream touched none of the leaf's files.
- Final base `dbeb9a1de9af1debb099c1b2defd47e2971e4d54`, head `d06041bdf0ae34c26c804bf8634a1a92c43c3a83`.

## Changed files

- `fa94a1cc19` test: `.claude/hooks/tests/phase-aware-residue.test.ts` — criterion tests, committed red-first.
- `baf3b4cb8e` test correction: same file — effort branch asserted before seeding findings (rule returns at first blocking branch), phase-b control seeded after the gate assertion, `setHookField` invalidates the state cache (raw seeds were hidden inside the TTL; received effort-only block proved it). `Test-Change` trailer cites the failing output.
- `d06041bdf0` product:
  - `.claude/hooks/infrastructure/residue-triage.ts` — `walkPhases` on `DispositionFreshness`, completed-tuple arm in `readResidueFreshness`, exported `phaseIsHistory`, closed-phase skip in `residueDisposition`, `problemBlocking` history short-circuit.
  - `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` — `phaseIsHistory` filter in all three branches.
  - `.claude/hooks/scripts/effort-evidence-reconcile.ts` — `phaseIsHistory` skip in `reconcileBlocked`'s three loops.
  - `.claude/workflow/orchestrator/residue-triage.md` — doc line updated (D9).

## Proofs

| Criterion | Command | Commit | Result |
|---|---|---|---|
| All (1-6 share the file) | `bun test ./.claude/hooks/tests/phase-aware-residue.test.ts` via `akrogon run-check --name c-tests` | `d06041bdf0` | 12 pass, 0 fail — `check c-tests: 0 implementation/check-c-tests-1793265918970-3159099.log` |
| Neighbors | `bun test` residue-triage/disposition-branches/verdicts/acceptance/proof/phase-advance files | `d06041bdf0` | green in isolation: `check verdicts-alone: 0`, `check advance-alone: 0`, residue-suites combined run failed 5 on cross-file env bleed (module-scope `CLAUDE_PROJECT_DIR`/chdir in `phase-aware-residue.test.ts`, pre-existing); `check residue-suites: 1` |
| Typecheck | `bun run hooks:typecheck` | `d06041bdf0` | clean |
| `checks.cheap` suite | `akrogon verify` | `d06041bdf0` | `verify leaf d06041bdf0...: green` |

Base red evidence (pre-implementation): `check c-tests: 1 implementation/check-c-tests-1793265558580-3098514.log` — 4 criterion tests red with expected shapes.

## Condition-check violation runs (plan's deferred temp-edit reds, discarded after)

- C3 (history ignoring walk membership): `check cond-c3: 1` — freed `unknown` residue, expected block absent. Red confirmed.
- C4 (slot set = indexed phase only): `check cond-c4: 1` — cohort member's binding check skipped, `accepted` vs expected `void`. Red confirmed.
- C6 (unresolved context treated as history): `check cond-c6: 1` — stale-tuple gate block freed (`g1` absent). Red confirmed.

## check.fix round 1 (F1)

- Refresh: base `dbeb9a1de9` → `06df22700d` (sibling `refusal-no-break` merged; clean rebase, no conflicts — its `contract-input` skip sits inside `problemBlocking`'s hard-break arm beside the history check). Prior head `d06041bdf0` → rebased, then `40e852285`.
- B's F1 (Handed to A): criterion 4 lacked a completed-cohort-member case.
- Added the case `a completed cohort member with a changed bound build still blocks; its own-skill rerun admits` in `phase-aware-residue.test.ts`: c2 closes through the real `runDecide` cohort-waiting path (`cohort_tracker.completed` contains `c2`, snapshot stays `c1`), bound build rebuilt, unrelated dispatch blocks (`g1`), same-skill same-phase rerun admits.
- Deliberate-break evidence before commit: `check f1-red: 1 implementation/check-f1-red-1793266504773-3456094.log` — a tracker-based history filter (completed members dropped from `currentSlotPhases`) turned the case red (`accepted` vs expected `void`); violation discarded.
- Green after commit: `check c-tests: 0 implementation/check-c-tests-1793266510181-3456975.log` (13 pass). `akrogon verify` on `40e852285`: green.
- Also fixed incidentally: nothing else. A's N1 (dead `problemBlocking` import) removed? No — left as a Nit per the check.fix scope rule (Fixes only).

## Notes

- `advance-phase.ts` `pendingRefusals`/`triageRefusals` unchanged per plan D7 (`from` always in the current slot at close).
- No env vars required; `akrogon status` shows no `Missing:` lines.
- Known limitation carried from design: residue of a completed walk's phases is history by read only; nothing is deleted (retention was explicitly excluded).
- All commands ran in seconds; no wall-time recording required.
