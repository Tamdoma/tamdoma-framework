# Review A — stop-census

Base: `8ca0e66d85d6a1ce37428870992ae106dab40e05` (merge-base with origin/main)
Reviewed head: `8588d80a17fd9e80643d3b09bfeb5563593925c5`
Date: 2026-12-04

## Verification evidence

- `verify leaf 8588d80a17: green`, `check-cheap-1796346441458-3472106.log` — cheap suite green on the head, `test:stop-census` inside `framework:verify:cheap`.
- `check-stop-census-final-tests-1796346379226-3469602.log` — 29 pass 0 fail across both scoreboard test files.
- `check-stop-census-release-suite-1796346590395-3490432.log` — release suite green at the head (criterion 7).
- Red-first evidence `check-stop-census-red-final-1796341026358-1942366.log` — planned tests red before implementation (deliberate-break equivalent for new behavior).
- Ground-truth reconciliation I ran independently of the leaf's own evidence: raw ledger rows (no `test_run`) vs the scan cache per consumer — Buffalo 119/119 rows accounted, website 16/16, Yale 18/18, Stopsol 7/7, framework 109 rows consistent within D4's recorded session-null limitation. Spec-path and log-route legacy rows resolve to the correct effective codes in every consumer. Dedupe and grouping math check out.
- Privacy: `grep -c '/'` on both committed artifacts is 0; no consumer name or path anywhere in census.md or mixed-read.md.

## Criteria judgment

1. Census print per consumer per release group: satisfied — output carries per-code, class lines, unlabelled/retired/crash/non-hook, dispatches/repeats/batch rounds absolute + per-100. Tests lock the shape.
2. Classification embedded verbatim + frozen retired list: satisfied, with the in-flight correction `24b29f294d` (retired spec-bash names), itself verified against the removal commit's source and the live unlabelled line.
3. Committed census artifact: satisfied — byte-identical to the live scan output it cites.
4. Release grouping by dated markers: satisfied — groups with marker sha8s print for ledger repos carrying marker commits.
5. Mixed read: satisfied — 89 samples across 12 codes, every label right/wrong with a mechanism-only reason, zero-sample codes noted. Labels read as a recorded model choice: I find no fact the recorded evidence contradicts; the reasons name what the check caught or blocked.
6. Typecheck/lint wiring: satisfied — green inside the cheap suite on the head.
7. Release drop: satisfied — release suite green, folder absent from built releases.

## Test-Change trailers

- `3cdf169191` — duplicate `transcriptLines` keys removed from the planned test file, zero behavior change (the later identical empty-array key won), cited to the worker's typecheck/lint evidence. Legitimate: the fixture object literally could not compile; the correction changes no expectation.

## Fixes

None.

## Nits

- **N1 — ledger misattribution under live worktrees (latent).** `collectCensus` attributes a shared ledger to `poolFor(toplevel)` of whichever root scan hits the common dir first. A consumer repo worked through claude-code sessions inside a live worktree would split: worktree sessions form their own consumer, the ledger lands in whichever pool scans first, cross-source dedupe never fires for the split half, and stops double-count. Realistic source today: none — I scanned all 5,021 transcript files and zero live-worktree cwds carry events, so the committed census is unaffected; the defect is latent in the rerun path (census.md is refreshed by reruns in later charts). Promotion evidence: any consumer repo whose claude-code sessions run inside git worktrees.
- **N2 — sample scratch files omit the surrounding-rows window D13 describes.** D13 says the scratch files hold "a window of surrounding rows"; they hold only `{code, ts, sessionId, file, toolUseId}`. The read still happened — the labeling seat opened transcripts in place — so the consequence was convenience, not correctness, and the deviation is unrecorded under plan `## Implementation notes`. Reproduction: inspect any file under `.temp/stop-census-sample/`.
- **N3 — cross-harness rate skew (design-inherent, flagged for the chart).** Stops come from both ledgers (harness-agnostic) and claude transcripts, but the dispatch denominator counts only claude-code `Skill` tool_use rows; pi sessions write no `~/.claude/projects` transcripts. Framework-repo work is mostly pi-driven today, so framework-consumer stops-per-100-dispatches rates are materially inflated (e.g. consumer 3's 41.8/100). This is the locked D1/D5 corpus decision, not a leaf defect — recorded so the chart does not read the rates as harness-agnostic friction.
- **N4 — unresolved consumer dominates by construction.** All merged-leaf framework work happened in deleted worktrees, so 1,303 events (the largest consumer) land in `unresolved`, group 0 only. Caveat 2 of the plan accepts this literal reading; recorded here because the chart should know framework's friction is mostly invisible to release-grouped analysis.

## Docs

No documented behavior changed: `.claude/scoreboard/` is new tooling with no doc page claiming otherwise, and `docs/reference-index.md` carries no scoreboard pointer. No `AREA.md` files in the diff. `learnings/LESSONS.md` untouched.

## Verdict

nits
