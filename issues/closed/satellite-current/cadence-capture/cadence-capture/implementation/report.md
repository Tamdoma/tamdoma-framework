# implement report — cadence-capture

Base: `5c32d6c4b` (origin/main at pass end; pass began on `281d1d266`,
refreshed mid-pass when cadence-inputs landed and again at pass close).
Head: `a4b880c4f` — 9 commits on `cadence-capture`.

## Changed files

- `.claude/workflow/scripts/run-satellite-cadence-capture.ts` — the
  bounded cadence capture driver (new): stage order
  materialize→content-build→live-equivalent→cadence→update-run→final,
  resumable through `run-state.json` + `--from-stage`, seam guard
  (`assertNoReplaySeams`), synthetic live-equivalent ledger update,
  session records by role, verdict.json writer, stale-outcome pruning
  and collide-blocking DONE-log removal on resume.
- `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` —
  criterion tests (frozen; blob bf8fd53d recorded at plan.synthesis→
  implement, expectation updated to the Ledger shape on the landed
  cadence-inputs base, `Test-Change:` trailer on `a4b880c4f`).
- `package.json` — `replay:satellite-cadence` script entry.
- `learnings/LESSONS.md`,
  `learnings/history/2026-10-18-outcome-store-attempt-idempotent.md` —
  outcome-store lesson (attempt-id idempotence; sibling-rewrite
  staleness across handoffs; collide-blocking DONE logs).
- `plan.md` — dated implementation notes (2026-10-18): update-run
  runs on refused cadence; NO_UPDATE_TARGET as designed outcome;
  resume mechanics; live verdict and the engine defect it surfaced.

## Refresh history

| refresh | prior base → new base | prior head → new head |
|---|---|---|
| mid-pass | `e1e2a8574` → `281d1d266` (cadence-inputs landed on main) | live-1 consumer materialized on the old revision; re-ran |
| pass end | `281d1d266` → `5c32d6c4b` | `7a9233a1d` → `a4b880c4f` (clean rebase, 37 commits) |

## Done-criteria proofs

- **C1 stage order / driver** — unit tests (8/8) +
  `run-state.json`/`verdict.json` show the declared stage order and
  `network-human-gate` boundary. Green on `a4b880c4f`
  (check impl-targeted, exit 0).
- **C2 session records by role** — final live run `live-3` on
  `a4b880c4f`: `verdict.json.sessions_by_role` = `{setup:15, cadence:1,
  update:0}`; `run-state.json` carries every dispatched session's
  argv, cwd, model and dispatch child-transcript paths.
  Evidence dir `.temp/satellite-cadence-capture/live-3/` (ignored by
  git); check log `check-live-capture-v3` exit 0.
- **C3 verdict captures outcome + engine invocation** — live-3
  `verdict.json`: `cadence_outcome.refused` (the real entry halts
  `MISSING_INPUT: site-2: no topic_hub group` — the engine classifies
  every non-`partner_business` site as `article`; site-2's
  `review_or_comparison` sitemap carries no `topic_hub`; a real
  upstream defect, not a fixture gap), `update_outcome.no_update_target`
  (foundation-init's designed HALT: every site live, no open cycle),
  `boundary.review-prep`, `engine_invocation` grepped from the
  consumer's SKILL.md (`--network-id … --apply` on the canonical
  control-root config).
- **C4 planted seam named before launch** —
  `--plant canned` exits 1; verdict names the planted file at the
  materialize stage with `sessions_by_role` all zero (checked on
  `a4b880c4f` at $TMPDIR/c4-recheck, deleted after read).
- **C5 synthetic state labelled** — `verdict.json.synthetic_files`
  lists pool seeds, build records, deployed dirs and the ledger;
  ledger `deliverables` carry `synthetic-deploy/<site>` labels;
  `trap_hits: 0`.

## Commands and results

- `bunx tsc --noEmit -p tsconfig.hooks.json` — pass on `a4b880c4f`
  (check impl-targeted: 0).
- `bun test ./.claude/workflow/scripts/run-satellite-cadence-
  capture.test.ts` — 8/8 pass on `a4b880c4f`.
- `bun run replay:satellite-cadence -- --evidence-dir
  .temp/satellite-cadence-capture/live-3` — final live drive on
  `a4b880c4f`: 16 sessions, all stages completed, single attempt,
  ~45 min wall time (check live-capture-v3: 0). Earlier `live-2` run
  on the pre-refresh head needed a content-build resume and exercised
  the resume mechanics; its evidence dir is kept for comparison.
- `akrogon verify` — `verify leaf a4b880c4f…: green`
  (check cheap: 0, receipt in implementation/).

## In-branch fixes during the slow runs

- `fa1c93202` resumable stage resume and lease hygiene (found when
  tmux-held sessions orphaned the first live attempt).
- `646cb6a57` run update-run on refused cadence + resumable update
  stage (A's own divergence from the plan, corrected).
- `76ff66d04` record designed `NO_UPDATE_TARGET` halt as update
  outcome (`enterBlueprint` rewinds the phase pointer before the
  halt; `boundary_at_update` in RunState carries it to the verdict).
- `ae0e31696` drop stale unit records before re-dispatch + lesson:
  the outcome store is idempotent per `attempt_id`, so same-id
  re-dispatch records nothing and stale `artifact_revision` fails
  coverage.
- `941d736cd` prune stale records store-wide + drop collide-blocking
  DONE logs: the b9 re-dispatch legitimately rewrote site-4 evidence
  files (assembly rewrites shared evidence paths), invalidating 22
  complete units owned by b10–b13 whose DONE logs then blocked their
  re-dispatch.

## Known limitations / unverified

- The `committed` cadence outcome is unexercised: the real engine
  refuses on `MISSING_INPUT: site-2: no topic_hub group`
  (review_or_comparison sites classified as article). Upstream fix
  belongs outside this leaf; the capture records the refusal on both
  live runs.
- One API usage-limit hit at 14:05 delayed the live-3 rerun to the
  account reset; the single final run landed per operator rule.

---

# check.fix round 1 (2026-10-18)

B's review head `a4b880c4f` → repaired by B to `1cab1c435` (boundary
enforcement + file-content retention), then handed one item to A:
a committed no-canned capture reaching pending `network-human-gate`.

## A's repair

`1bc5c53da` — the synthetic live-equivalent drip state is derived:
`pending` for sites the engine can draft (partner_business or a
topic_hub-group sitemap), `paused` for sites it cannot (sites 2 and 4,
the recorded upstream classification defect). `paused` is the designed
operator state; those sites still enter the cycle as typed_empty
bundles, the cycle commits on sites 1/3, and the update path is then
live for real append/swap. `processedSiteIds` includes `paused` so the
cadence checkpoint covers them. No product engine change, no weakened
criterion, boundary unchanged. `Test-Change:` trailer on the commit
for the added paused-state case.

Proof: `check checkfix-targeted: 0` — typecheck plus 11/11 unit tests
on `1bc5c53da`. `akrogon verify` on the committed head below.

## Live-run status and operator acceptance

A fresh live run (`live-4`, evidence dir
`.temp/satellite-cadence-capture/live-4/`, materialize completed,
content-build sessions in flight) was stopped by the operator to limit
Claude spend; a stopped run is incomplete evidence and was not rerun.

Per operator instruction 2026-10-18: "current evidence is good enough;
hand off this phase now … Record any criterion missing live evidence
as accepted by the operator." The committed-capture live case (B's
handed-off proof for the append/swap path to `network-human-gate`)
has no completed live run; it is recorded as **accepted by the
operator** on this pass. Recorded live evidence on file:

- `live-3` on `a4b880c4f` (check live-capture-v3: 0): refused cadence
  (real upstream `MISSING_INPUT: site-2: no topic_hub` defect),
  `update_outcome.no_update_target`, observed boundary review-prep,
  sessions {setup:15, cadence:1, update:0}, trap_hits 0.
- `live-2` on pre-refresh head: refused cadence, resume mechanics
  exercised, sessions {setup:18, cadence:1, update:0}.
- B's `repair-refusal/` resumed run on `1cab1c435`: NO_UPDATE_TARGET
  halt correctly fails final exit 1 with retained before/after files
  (check repair-retained-refusal: 0).
- `live-4` partial on `1bc5c53da`: materialize green, stopped by
  operator during content-build (incomplete evidence, kept).
