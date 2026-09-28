# Review B: plan-expert-fields

- Base: `dfaefb46b201595bb2f136ed9a938b83f65d3175`
- Reviewed head: `32672576e951240daf5d091b75698b27d67cc389` (matches report; worktree clean, no rerun of the full suite needed beyond the spot checks below)
- Debate: no, so no positions or rebuttals to consult. Peer review not read (blind).

## What was checked

Plan D1-D6 against the 6-file diff: D1 pass-through with empty-omission, D2 `expert_title` plus `answer_author.job_title` via `OMIT`, D3 one-line `jobTitle` slot in both local-qa templates, D4 `hasExpert` purity exception (Review still banned, mapping rules still run), D5 flipped mapper test plus two real-`runPlan` tests, D6 exclusions honored. All match.

Design exclusions: `git diff --name-only base..HEAD` shows no `audit-core`, fixture control, or live-replay file. No paid API calls. Template edits are token slots per plan D3, not mapping logic.

Tests vs AC: mapper tests call real `renderSiteSchema`; network-plan tests go config to real `runPlan` to `02-schema/schema.json` with no hand-built client. No mocks of the unit under test, no prose-wording assertions. AC1 holds by mechanism (configured name/title) plus `test:satellite-fixture-network` green on the literal fixture config; AC2-AC3 directly asserted; AC4 arch-plan (87/87), fixture-network, and `hooks:typecheck` green, with `skills:typecheck` plus `framework:verify` failing identically at base (24 errors in untouched `render-page.ts`, reproduced at `dfaefb46b` per the report) so the no-new-errors reading applies.

Docs: opened `arch-discover-page-schema/SKILL.md` step 5 even though unchanged. Its Person-when-expert claim is restored by this fix, inputs already list `expert_title`, and no doc claims `jobTitle` absent, so no documented behavior changed and no doc update is owed. No `AREA.md` in the diff. No reusable lesson found.

## Verification evidence

- Reviewer rerun at reviewed head: `bun test ./.claude/skills/arch-plan-satellite-network/test/` → 87 pass / 0 fail / 872 expects.
- Reviewer spot check: `tsc --noEmit` (strict, same flags as `skills:typecheck`) on the two changed scripts → exit 0.
- Reviewer grep: excluded files untouched (above).
- Accepted from the report (head unchanged since): fixture-network determinism 345 files / 0 mismatches, `hooks:typecheck` exit 0, base-identical `skills:typecheck` failure, `framework:verify` stopping at the same pre-existing stage.

## Verdict: ready

No Fix and no Nit. The error message `Review and Person markup are never emitted` still reads correctly in every context where it can fire (allowed expert Person never reaches it).
