# Review A — test-verify-contradictions

Base: `e612d10ee` · Reviewed head: `8952ec54f` · Verdict: **fix**

## Verification evidence

- Diff re-inspected: 3 files, +4/−10 — SKILL.md (inputs move + Step 0 wording + Step 3 halt wording), invariant-adherence.md (HALT→FAIL), validate-handoff-schema.test.ts (−6 stale allowlist entries).
- Loader semantics verified at `.claude/hooks/validation/validate-handoff-schema.ts:1197-1216` and `subroutine-registry.ts:168-189`: routed dispatches resolve manifests from subroutine frontmatter only, so the skill-level `required` declaration cannot regress any routed dispatch (all 15 subroutines carry `inputs:`). R1's skill-side `required` is exactly what `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` catalogued as debt and its removal is the pinned direction.
- K4 two-direction proof honored: allowlist edit came in its own commit with `Test-Change:` trailer; both red directions are recorded in report.md and I re-verified the new-test direction (test green at head, red when SKILL.md restored to base).
- Re-ran `bun .claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts` — 7 pass; `verify-spec-contracts.ts` — all pass.
- Adjudication artifacts (`scan.md`, `blind-rows.md`, `adjudication-judge.md`, `adjudication.md`) exist with required fields; judge blind score 1/3 recorded per design.
- Doc surface: no AREA.md touched; `.claude/workflow/orchestrator/mini-blueprint-plan.md:80` describes `inputs.previous_phase_handoff_path` as "when the selected subroutine needs upstream context" — still accurate after the fix. No other documented behavior changed.

## Fix

- **F1 — surviving losing-side occurrence inside the skill (done-criterion 2).** `subroutines/verify/invariant-adherence.md:43` now states `FAIL: INV_UNSUPPORTED_RECIPE_KIND`, but `scripts/verify-invariant-adherence-fixtures.ts:87` still emits `HALT: INV_UNSUPPORTED_RECIPE_KIND: <kind>` as the citation for a `verdict: 'FAIL'` result. Realistic source: the runner's own output — `bun .claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts` emits the HALT-prefixed citation today for the unsupported-recipe case. Consequence today: the skill still states the losing side's verdict word at every emitted occurrence; an agent following the spec sees a citation implying halt semantics (epilogue: halt writes neither findings.json nor repairs.json) attached to a FAIL verdict — the same contradiction the row fixed in prose persists in the emitted string. Criterion hit: done-criterion 2, "the skill states only the chosen side at every occurrence." Repair: change the citation to `FAIL: INV_UNSUPPORTED_RECIPE_KIND: <value>` and record it under R2's commit scope; the corpus `expect_code` match is `includes`-based so the fixture stays green — verify by re-running the fixture verifier.

## Nits

- None blocking. The scan's own U1 unsure row (undeclared optional image-coverage inputs) and the empty catalog cells were correctly left as record-only items.

## Operator actions

None.

## check.review (re-check) — 2026-10-05

Prior reviewed head: `8952ec54f` · Rechecked head: `438fb1b89` (rebased on `33d21cb7b`; six identical diffs) · Verdict: **ready**

- F1 confirmed repaired: `verify-invariant-adherence-fixtures.ts:87` now emits `FAIL: INV_UNSUPPORTED_RECIPE_KIND:`; new fixture `unsupported-recipe-fail-citation/case.json` asserts the full prefixed string (`expect_code` matched by `includes`). B's recorded fail-before/pass-after output is present; I verified `rg 'HALT: INV' .claude/skills/test-verify/` returns nothing and `bun run test:invariant-adherence` is green (8 pass at head per repair log; rerun confirmed in my check.fix pass).
- N1 corrected in report (0/2 evidenced score).
- No new defects in the repair diff; count check satisfied (cases 7→8, nothing removed).
- Merge-check red dispositioned in my check.fix pass: base run at `33d21cb7b` and head rerun of `test:cf-workers-deploy` both 346/0 — transient ECONNRESET, recorded in report.md.
- Remaining state: clean worktree, all nine proof commands + checks green at head per B's repair log and my rerun.
