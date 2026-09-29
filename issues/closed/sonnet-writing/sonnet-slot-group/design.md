# Design: sonnet-slot-group

## Binding decisions, verbatim

### Evidence gate (G1-C)
Operator 2026-09-29: "1c | Note: we will use Sonnet 5.5 high for this. Nothing below it."
- G1-C: switch now as an operator-named exception to W4-A, checked along the way, like W3/S-A on 2026-09-23. No paired check precedes the switch.
- Reason: operator call.
- Foreclosed: in-chart paired check (1a), evaluation leaf first (1b), staying on Opus (1d).

### Sonnet effort (E1)
Operator 2026-09-29 (with evidence-gate): "we will use Sonnet 5.5 high for this. Nothing below it."
- E1: every skill moved to `claude-sonnet-5-5` pins `effort: high`. No moved skill runs at medium or low, including those at low or medium on Opus today (write-satellite-content low, write-batch medium, write-satellite-batch medium).
- Reason: operator call.
- Foreclosed: keeping current labels, re-picking per skill from measurement.

### Writing scope (S1-A)
Operator 2026-09-29: "1a"
- S1-A: 9 skills move to `claude-sonnet-5-5` / `high`: write-content, write-batch, write-draft-landing-copy, write-draft-pitch-copy, write-satellite-content, write-satellite-batch, write-network-link-plan, write-satellite-publish-cadence, test-meta-tag-batch.
- Reason: matches the operator's "all writing skills and batches".
- Accepted cost: test-audit-technical-seo direct meta routes, design-create-mockup refine and dev-build-astro annotation edits stay on Opus. write-network-link-plan rises from medium to high and write-satellite-publish-cadence from low to high, with no measured gain for those planning tasks. (A,B)
- Foreclosed: 7-skill set (1b), mixed-purpose parents (1c), all batch workers (1d).

This leaf owns the 3 batch workers. The 6 direct skills belong to sonnet-writer-pins.

### Batch routing (X2-A)
Operator 2026-09-29: "ok perfect, let's do that then." (answer to round 3, option 1a, after asking what slots mean and confirming slot numbers set no order)
- X2-A: `meta-batch-slot-1..5` stay `claude-opus-5-5` / `medium`. New `meta-batch-slot-6..10` pin `claude-sonnet-5-5` / `high`. Both groups come from one generator and one pool definition. Dispatch picks the lowest free slot whose pin equals the handoff worker's pin, for create and repair. At most 5 slot claims are active per session across both groups, checked inside the existing claim mutation. The static verifier checks each worker against its own group, and runtime slot = worker pin equality stays. Each group's capacity and create/repair handoff `parallel_max` stay 5. Ten slot names do not raise either value. Handoff validation checks the worker's own group capacity. Wrong-group dispatch is blocked. A full compatible group or 5 active claims across both groups means wait, and a refused claim leaves no record, never borrow the other group or lower effort.
- Supersedes: X1-A's ban on tiered pools (closed/opus-effort-tiers slot-execution, 2026-09-23). X1-A's per-dispatch pin equality stays.
- Reason: keeps five-way batch concurrency, writing batches on Sonnet, no untested 10-way overlap.
- Foreclosed: 10 active at once (1b), splitting 5 slots 3/2 (1c), Sonnet batches without slots (1d), per-dispatch pin rewrite, Agent-tool dispatch, all batches on Sonnet.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- No auth or secrets are touched. Live traces use the operator's real Claude Code login, never a mock host.
- No vanity tests. The negative cases in done-criterion 7 (wrong group, 6th claim, occupied slot, release after failure) are mandatory.
- Not browser-facing. The end-to-end checks are the real `claude -p` batch-lane trace and effort-guard live run, with their receipts as the artifacts.

## Leaf architecture
- Owned: `.claude/skills/_shared/scripts/make-batch-slots.sh`, `.claude/skills/_shared/constants/batch-slot-pool.json`, generated `.claude/skills/meta-batch-slot-6..10/SKILL.md`, `.claude/skills/_shared/scripts/batch-lane.ts` capacity reads (`:195,210,285,381`), `.claude/hooks/validation/validate-handoff-schema.ts:1272`, `.claude/hooks/infrastructure/hook-state-tracking.ts` claim (`:181-199`), `.claude/workflow/orchestrator/parallel.md` dispatch (`:65,88,103`), slot-group check and entries in `contracts-verify.ts`, frontmatter of the 3 workers, related tests.
- Uses from sonnet-writer-pins: the per-skill expected model and the `operator-2026-09-29` basis kind.
- Numeric names 6-10 keep `^meta-batch-slot-\d+$` (`hook-state-tracking.ts:165`, `contracts-verify.ts:381`), so occupancy, lease, completion and evidence code keep working. Do not add a name prefix.
- Repair routing follows the repair worker's pin, never the gate's or parent's.
- Keep `effort-guard.ts:99` equality, `effort-evidence.ts` model and effort checks, and existing Opus fixtures. No global effort env change.
- Proof already on record (chart batch-routing Operation proof, 2026-09-29, Claude Code 2.1.284): a slot-shaped fork (`context: fork`, `agent: general-purpose`, `background: true`, `model: claude-sonnet-5-5`, `effort: high`) launched from an Opus/medium session ran at `claude-sonnet-5-5` / `high`. It did not cover the rendered-worker path, admission, the cap, repair or completion evidence. Those are done-criteria here.
- Overlap only: open leaves inline-effort-unpin and effort-failure-heal edit `contracts-verify.ts` and the effort guard. Rebase and keep their boundaries.
- Also owned after sonnet-writer-pins: the batch-lane runner/checker and focused tests, plus `run-effort-guard-live.ts`, `check-effort-guard-live.ts` and their focused tests. Resolve initial and repair slot identities from the canonical worker/group mapping instead of hardcoded 1–5 and slot 1. Update receipt expectations to verify actual Sonnet/high dispatch through slots 6–10. Retain the independent Opus/medium guard probe through slot 1. (A,B)
- Out: the 9 non-writing workers' pins, test-audit-technical-seo and other parents' pins.
- No implementation changes to chart, closed-issue history or unrelated `issues/` files. Normal lifecycle-owned state/report updates remain separate from runtime configuration. Run live checks from an isolated clean checkout of the tested commit, with artifacts in a scratch location, and run the checker against that same revision. Do not stash, reset or commit another agent's issue changes to satisfy the clean-tree precondition. (A,B)
