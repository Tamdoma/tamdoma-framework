# Seed decision #778: Render-verify repair batches work around shared-file causes with per-route page branches, so the def

## Question

Tamdoma/tamdoma-framework#778, `## Operator decision (Ivan Juras, 2026-11-20)`

## Findings

Account check 2026-11-20, pull start 2026-11-20T18:17:13Z (recorded in issues/chart/verify-red-tests/CHART.md `## Autopilot`):
- author ivanjuras: `permission` admin; no body edits (`lastEditedAt` null, `userContentEdits.totalCount` 0).
- Commands: `gh api graphql -f query='query{repository(owner:"Tamdoma",name:"tamdoma-framework"){issue(number:778){author{login} lastEditedAt userContentEdits(first:50){totalCount nodes{editor{login} editedAt}}}}}'`, then `gh api repos/Tamdoma/tamdoma-framework/collaborators/<login>/permission --jq .permission` per login. Edit times re-read 2026-11-20T19:16Z at folder creation: unchanged.

- Findings 2026-11-20 (map D M1, M2, M3; B F2): the rule covers `failing_checks` only while `rendered-review.md` has the same gap; checker and `_approved` data causes cannot be fixed by `dev-build-astro apply-change`; no parent-facing text carries D2/D3. Fixed by A as dated corrections in forks/lock-corrections.md (Q1, Q2) and forks/gate-exits.md (Q6) under the operator's door words; the decision's Taken is unchanged.

## Taken

## Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed).

- D1. A `failing_checks` repair never works around a cause outside its page file. `.claude/skills/dev-build-astro/subroutines/targeted/failing-checks.md` now says: when a flagged check's cause sits in a shared component, util or layout under `src/`, in approved data, or in the checker, change nothing for that check and report the unit `failed`, naming the file, the line and the missing behavior. A route- or unit-specific branch, prop override or layout swap is not a repair.
- D2. The parent repairs that file once through the existing direct lane: `dev-build-astro` route `apply-change`, kind `component` (`REPAIR_OWNERS` in `.claude/skills/_shared/scripts/gate-repairs.ts`). Direct-mode apply-change already dispatches inside a gate phase. Then rebuild and rerun the gate. No new guard admission or `repairs_with` list is needed.
- D3. Revert the workarounds a repair round already made, in the same apply-change that fixes the shared file.

Verification: one `dev-build-astro` apply-change (handoff 0da32ab4) fixed `remainingBlocks`/`blockMarkdown` (a block keeps a heading not yet shown, and prints only what is not shown) and `joinLead` (no separator before a body starting with punctuation), and restored the six page files (three equal commit 5cbadc068, three equal HEAD). The next render-verify (handoff 9733ff29, 134 routes) matched 13981 paragraphs with 0 missing, and emit wrote 0 batch units. `hooks:verify` exit 0 (5499 pass, 0 fail). Not yet exercised: a repair round under the new D1 rule.

Not in scope: moving the site's typed-or-blocks picker (`section-content.ts` lines past the 93-line kit copy) into the kit with fixtures. Fable flagged it as the larger fix, since every project now writes its own.

Done when: a render-verify repair round whose cause is a shared file ends with the unit failed and the cause named, never a per-route branch in a page file.

seed decision from Tamdoma/tamdoma-framework#778, taken at import on 2026-11-20, not asked, decided by ivanjuras
