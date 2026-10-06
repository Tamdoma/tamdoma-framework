# Plan: design-system-contradictions

Scan `.claude/skills/design-create-design-system/` (all markdown and kit files) for contradiction, stale-fact and wrong-fact rows; fix every true row in its own commit; record everything in the implementation report. No rewording beyond the replacement a row names. `debate: no` — synthesized directly from brief and design.

## Decisions

- **D1 — Three sequential units: scan → judge → apply.** The scanner (U1) is a different subagent from the fixer (U3), per the non-rewriter scan rule. Judgment (U2) consumes the scan artifact and produces the decision table before any file changes. No unit may run fix commits concurrently; `git commit` in one worktree serializes regardless of path disjointness.

- **D2 — Scope surface.** Owned for scanning and fixing: `SKILL.md`, `subroutines/**/*.md`, `kit/*` (md + yaml templates), `libraries/tailwind-colors.md`, `verification-gates.json`, `libraries/wcag-contrast.md` prose. Read-only evidence: `scripts/*.ts|mjs`, `test/*.ts`, and any file outside the skill cited as a side. Excluded from fixes: the contrast tables in `libraries/wcag-contrast.md` (sibling leaf `stale-and-math-facts` owns every ratio and pass mark there), the skill `description:` value (byte-stable, scope 4a), every file outside the skill.

- **D3 — Known seed candidates for the scanner** (from `issues/chart/skill-model-rewrite/slots/contradictions-C.md` and `contradictions-merged.md`, must be re-classed, not trusted):
  - `subroutines/tokens/color-system.md:46` "Info (blue family)" vs `libraries/tailwind-colors.md:136` "Info | cyan-600" (in-scope both sides).
  - `kit/pattern-brief-template.yaml:56` fonts "MUST be Google Font" vs `SKILL.md:261` no preferred provider (in-scope both sides).
  - `kit/quickref.md:43` large text "18px" vs `test-audit-satellite-network/scripts/contrast-core.ts:217` 24px — one side outside the skill → seed candidate, no file change.
  - `SKILL.md:319` `per-site-design-system` route vs `workflow/scripts/test-satellite-network-blueprint.ts:91` absent-token list — `verification-gates.json` registers a gate under that phase, so likely alive; scan resolves. If any text is genuinely required absent by a framework test, the dead-text exception applies; otherwise kept and recorded for K11.
  - `libraries/tailwind-colors.md:178` `#0d9488` labeled 4.5:1, computes 3.74:1 — wrong-by-math, in-scope (only `wcag-contrast.md` tables are excluded).
  - The "about 8 true rows" count is a hint, not a target.

- **D4 — Row decision procedure (U2).** Evidence decides first: code, test, confirmed same-field consumer, dated primary source, or computation via `contrast-core.ts` `contrastRatio`/`relativeLuminance` with inputs recorded. Stale facts: a second agent (not the proposer) re-reads the dated primary source and confirms the quote; no confirmed quote → not fixed. Wrong-by-math: computation is the evidence, no human. No-evidence rows: a judge subagent picks the smallest change fitting the operator's goals; contract-over-example is a recorded consideration, not automatic; a second agent accepts or rejects with one of the typed reasons (breaks a named reader → evidenced for the other side; not the same case → reclassed unsure, changes nothing; real tie → count rule: side with more occurrences in the route's injected text wins, equal counts → judge's pick stands). The judge is a separate subagent from proposer and second; it also blind-picks every evidenced row and its score goes in the report. "Newer wins" is off.

- **D5 — Fix-commit rules (U3).** One commit per true row containing every occurrence of the losing side; commit message names the row; `k4-policy:` prefix for judge-picked rows, `k4-tie:` for count-decided ties. Tests, fixtures and byte-stable client text change only inside a fix commit under the K4 two-direction proof (old test on new text fails AND new test on old text fails, both commands and results in the report; test/assertion/fixture counts do not shrink). Prose-only fixes get no new test. Look-alike, unsure and cross-boundary rows change no file. Unused-looking text stays, recorded for K11.

- **D6 — Report artifact.** `implementation/report.md` holds: the full scan record (every candidate, both sides quoted with file:line, class, deciding evidence or judge decision + accepting second agent + judge blind score on evidenced rows), seed candidates, K11 recordings, commit list, and base-vs-head check results including any check already failing at base.

- **D7 — Worktree prerequisite.** `bun install` in this worktree before any check run (lesson 2026-10-05: missing `node_modules` fails merge checks on real imports, not the runner).

## Read-first paths

- `issues/open/skill-contradiction-fixes/design-system-contradictions/{brief,design}.md`
- `issues/chart/skill-model-rewrite/slots/{contradictions-C.md,contradictions-merged.md}` — seed candidates and the 8-row count
- `issues/chart/skill-model-rewrite/forks/{contradictions,fix-scope,scope}.md` — binding decision provenance
- `.claude/skills/design-create-design-system/` — every file (scan surface)
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:186-218` — WCAG computation for wrong-by-math rows
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts:86-95` — absent-token list for the `per-site-design-system` row
- `issues/open/skill-contradiction-fixes/stale-and-math-facts/brief.md` — confirms sibling owns `wcag-contrast.md` tables
- `learnings/LESSONS.md` — bun-install lesson, bun hidden-test-path lesson

## Needed interfaces

- `contrastRatio(left: Rgba, right: Rgba)` and `relativeLuminance` — exported from `contrast-core.ts`, formula source for math rows.
- `bun .claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --self-test` and `bun test ./.claude/skills/design-create-design-system/test/token-contrast-runner.test.ts` — composed by `bun run test:token-contrast`.
- No new code interfaces. No credentials or env values are needed; `akrogon status` shows no `Missing:` lines.

## Ordered checklist

### Wave 1

- **U1 — Scan worker.** Reads every file under `.claude/skills/design-create-design-system/` plus D3 seed citations; writes `implementation/scan.md` — every candidate with both sides quoted (file:line), proposed class (true / look-alike / unsure / cross-boundary seed), and for stale facts the dated outside source if one exists.
  - Owns: `implementation/` under the leaf folder (write), all skill files (read). No shared test resource. No prerequisites.

### Wave 2

- **U2 — Judgment worker.** Consumes `implementation/scan.md`; for each candidate applies D4 using spawned judge and second-agent subagents where required; writes `implementation/rows.md` — decision table: row id, class, winning side, evidence cite or judge decision, second-agent verdict or typed rejection, judge blind score on evidenced rows.
  - Owns: `implementation/` (write), all skill files (read). Shared test resource: none. Prerequisite: U1 (needs `scan.md`).

### Wave 3

- **U3 — Apply and report worker.** For each true row in `rows.md`: run `bun install` once first, then one commit per D5 with every occurrence; for any row touching a test/fixture/byte-stable text record both red-green runs and the count check. Write `implementation/report.md` per D6, run proof commands at base (recorded before first fix commit, or reconstruct via `git stash`-free base run — base is `e612d10ee`, current HEAD at leaf start) and head.
  - Owns: `.claude/skills/design-create-design-system/**` minus D2 exclusions, `implementation/report.md`. Prerequisite: U2.

### Doc checklist

- `implementation/report.md` (new leaf artifact) — the scan record and decision evidence. No other agent or human doc is affected; skill markdown changes are the deliverable itself, listed per row in the report.

## Verification

| Done-criterion | Proof command / check | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| Checks not regressed | `bun install && bun run hooks:parity && bun run contracts:verify && bun run hooks:selftest && bun run test:token-contrast` at base `e612d10ee` and head | Any check made worse than base; token-contrast fixture breakage from touched prose | minutes | Any commit touching `.claude/skills/design-create-design-system/` or shared code |
| DC2 — one commit per row, chosen side only | `git log e612d10ee..HEAD --name-only` (every commit touches only in-scope skill files and names its row); `grep -rn` each losing side under the skill at head returns no hits | Row bundled into multi-row commit; residual occurrence of losing side | seconds | After U3, before phase close |
| DC3 — no out-of-scope edits | `git diff e612d10ee..HEAD --name-only` contains only paths under `.claude/skills/design-create-design-system/` minus exclusions; `libraries/wcag-contrast.md` and `description:` lines absent from diff | Out-of-scope file touched; excluded table edited | seconds | After U3 |
| DC1 — scan record complete | Report exists at `implementation/report.md` with every candidate quoted both sides, classed, and evidenced per D4/D6 — verified by review, no mechanical proof | Missing row record or class | n/a | Review finding |
| Test/fixture rows | For each such row, report names both red-green commands and their failures, and diff shows no count decrease | Test changed without proof; coverage shrink | minutes | Any row touching a test, fixture or byte-stable text |

No restart boundaries needed — all runs are minutes or less.

## Open limitations

- The DC3 rule (rows with an outside side change no file) vs the dead-text exception (text a framework test requires absent may be removed): the plan defers to evidence — if the scan proves a framework test requires the token absent from the skill file itself, the exception applies; otherwise the text stays and is recorded for K11. Flagged for review.
- Class counts (≈8 true rows) are model estimates; the report's own record is the authority.

## Dependencies

None. `blocked-by: []`. Sibling `stale-and-math-facts` owns `wcag-contrast.md` tables and `local-coverage-trigger`/`pagetype-forms` touch other skills — no file overlap. Scan reads other skills' files only as evidence.

## Implementation notes (2026-10-05)

- Plan U2 splits into two workers: a judge worker (blind picks) then a second-agent worker (quote confirmation, typed acceptance, count rule, blind score). Design requires judge and second agent be separate subagents, and the second must see the judge's pick — sequential, so two units.
- `implementation/scan.md` is written in two sections: `Candidates` (quoted sides + locations only) then `Proposals` (classes + evidence). The judge reads only `Candidates`, keeping its picks blind to verdicts.
- U1/U2/U3 workers write artifacts under the leaf folder only and commit nothing; U4 is the only committing worker. A assembles `implementation/report.md` from `scan.md`, `rows.md`, `fixes.md` and the base/head check logs.
- Base checks run at `e612d10ee` before any fix commit: parity, contracts:verify, hooks:selftest, test:token-contrast — all pass (logs under `$TMPDIR/dsc/`).
