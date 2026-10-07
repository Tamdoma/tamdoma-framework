# Implement report: extract-worker-reads

Wave 1 (parallel): U1 manifest rule, U2 worker reads declaration, U3 repair-findings `context_paths`. Wave 2: U4 fixture + negative coverage. Wave 3: U5 proof driver + in-lane fixes + live run. All commits on branch `extract-worker-reads` from base `09f8b8047`.

## What landed

- `compute-content-batch-assignments.md` Step 4.5 writes `context_paths` on every manifest unit (custom map, family template map, meta-lookup when on disk); offer-scoped data-root covered.
- `dev-extract-batch` SKILL.md declares `context_paths` on `reads.create`/`reads.review`/`reads.repair` and instructs the Turn 1 parallel read. Repinned to `claude-sonnet-5-5`/`high` (sonnet pool group) — the `slot-worker-pin-mismatch` guard admits only same-pin slots.
- `content-extraction-coverage.md` findings supply `context_paths` so dev-extract repairs satisfy `reads.repair`.
- `validate-spec-path.ts` gains the `_content-batch-assignments[.candidate].yaml` + `manifest.yaml` Write lane at `context/[category]/[project]/` (point-fixes #144; the proof surfaced it live).
- `EFFORT_ORACLE` entry for `dev-extract-batch` (paired_check basis at `.claude/workflow/effort-pins/dev-extract-batch.md`).
- `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` — committed live-proof driver.
- Tests: `batch-lane-fixtures` 11/11 (3 new negatives), `batch-assignment-staging` 11/11, `skill-effort-pins` and `batch-size-fit` updated and green; `hooks:parity` 17/0, `contracts:verify` ok.

## Live proof (criterion 4)

`evidence.json` + `proof-run.log` in this folder. 19/19 checks on an isolated consumer rebuilt from lane HEAD `85256c78d`:

- Prep session (`dev-build-astro`, sonnet/high, 142s) wrote `context_paths` on all 4 manifest units and published `_content-batch-assignments.yaml`.
- `batch-lane create` emitted one batch; every `work.items` `context_paths` equals its manifest unit.
- Worker session on `meta-batch-slot-6` (`claude-sonnet-5-5`/`high`, claude 2.1.292, 52s) wrote `src/data/pages/home.json` whose `sections.hero`/`sections.intro` components match the seeded composition map and whose `meta.title`/`meta.description` equal `meta-lookup.json` `/`.

## Proof-driver fixes made in-lane

- `skipped_phases` stamped on the emitted handoff before slot dispatch (phase-sequence gate).
- `extract-template-family --family services` run before `batch-lane create` (review-unit `path` must exist); fixture family renamed to `services`.

## check.repair/check.fix outcomes

- B's F1 repair (7e6c97996) restored the shared `CONSUMER_ROOT` + read-only trust gate and added `extract-worker-reads-proof.test.ts` (CLI never mutates the trust store; 2/2 pass).
- F2 resolved by design reconciliation: the #144 lane stays; design.md now records that the exclusion predated the live-proof evidence and `point-fixes` should treat #144 as satisfied at HEAD.
- `createAcceptanceConsumer` gained a process-lifetime PID lock beside the consumer root so concurrent drivers serialize rebuilds instead of wiping a live run.
- Rerun on the trusted consumer: 19/19 checks at consumer revision `5e1661da3`, worker session `7da89da7` on `meta-batch-slot-6` (claude-sonnet-5-5/high, claude 2.1.292), `consumer_root` = `.temp/proof-34b/consumer`. See `implementation/evidence.json` + `proof-run.log`.
