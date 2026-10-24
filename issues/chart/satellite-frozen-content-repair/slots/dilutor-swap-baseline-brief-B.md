# Fork notes brief: dilutor-swap-baseline (slot B)

You are consultant slot B for the chart door (slot A) on chart `satellite-frozen-content-repair`. Work alone. Do not read A's drafts or any other file under this chart's `forks/` or `slots/` except this brief.

## Reading rule

Read process text by named section for the step you answer: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work (here: the satellite code paths below). Name sections, never line ranges, when reading process docs.

## Intake

`/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-frozen-content-repair/INTAKE.md` (sources #362, #368, #369 and Agent findings).

## Question

Q1. #362: a satellite network past content-finalize and before its first deploy has a cited dilutor that now fails liveness (403/404). How does a supported pre-deploy swap work, and where does its baseline come from? Options seen so far: (a) reuse the existing update-cycle / `dilutor_refresh` swap semantics with a pre-deploy baseline taken from finalized content, (b) a separate pre-deploy swap lane. You may propose a better option, including one that removes the problem class.

Sub-questions worth answering in the pick: what records the swap so `network-plan.ts`'s snapshot check accepts it; which entry point the operator runs (content-review re-entry already exists in `.claude/workspaces/seo/blueprints/satellite-network-v2.md`); which pages and downstream artifacts (bodies, manifests, photos, build, review) are invalidated; and how eligibility of the replacement is chosen from the same eligible set.

### Carries (locks)

- No liveness bypass: 401/403/429 stay unverified.
- No hand edits of frozen content and no false evidence (no hash refresh that hides a changed input).
- Reuse over new lanes where the existing mechanism fits. Operator values: simplicity, function over form, removing over adding, systems thinking, speed, price.

### Related fork paths (do not read their Findings)

- `forks/split.md`: how #362, #368, #369 are handed off.

## Live surfaces to inspect (repo root `/home/ivan/Work/infra/tamdoma/framework`, base `main`)

- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`, `cycle-commit.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (snapshot check, dilutors kept verbatim)
- `.claude/skills/write-satellite-content/` (`repair-links.md`, `units/dilutor-choice.md`, `scripts/verify-network.ts`)
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md`

## Return

Write your blind notes to exactly `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-frozen-content-repair/slots/dilutor-swap-baseline-B.md` with five parts:

1. Pick, with reason and cost.
2. Each rejected option with its reason.
3. Evidence: tier (better-than-training for inspected code, with path and function), source, date read.
4. Pitfalls over the work's lifetime, each with what removes it.
5. Any question you would ask that this fork does not ask.

Keep it compact. Cite file paths and function names.
