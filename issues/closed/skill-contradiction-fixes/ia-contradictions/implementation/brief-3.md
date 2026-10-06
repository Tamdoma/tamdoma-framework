# Sub-brief 3: second agent — verify evidence, accept/reject, confirm stale quotes

## 1. Goal

You are the second agent (plan D2, D4, D5, D8). For each candidate row in `implementation/scan-record.md` you (a) verify the proposer's class and evidence, (b) accept or reject the judge's pick in `judge-picks.md` for no-evidence rows, and (c) for the two stale-fact rows, fetch the dated Google source and confirm the verbatim quote. Output: `implementation/row-decisions.md` — the fix list.

## 2. Acceptance criteria

1. Every candidate row has a final class in `row-decisions.md`: `true` (fix side named), `look-alike`, `unsure`, `seed` (correct side outside `.claude/skills/arch-create-ia/`), or `blocked` (fix needs another leaf's lines).
2. For each `true` row: deciding evidence (file:line of the code/test/consumer or dated source quote), or the judge pick + your acceptance. Rejections carry one typed reason: `breaks-reader:<name>` (row becomes evidenced for the other side), `not-same-case` (reclassed unsure), or `real-tie`.
3. `real-tie` rows are decided by count of each side's occurrences in the arch-create-ia injected file set (the always+full files listed at `.claude/hooks/tests/context-loading-coverage.md:32`, plus SKILL.md, kit/, libraries/, subroutines/ of the skill itself). Equal counts keep the judge's pick. The count numbers go in the record.
4. S1 (`libraries/ecommerce-ia-guide.md:227,237-238`) and S2 (`libraries/product-page-guide.md:21`): fetch `https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls` or the pagination guidance page and `https://developers.google.com/search/docs/fundamentals/seo-starter-guide` (use `curl -sL` piped to a text extractor or grep; WebFetch if available). Record the verbatim dated quote showing Google retired `rel=next/prev` as a signal (updated 2025-12-10 on the pagination page) and the starter-guide quote covering duplicate-content "penalty" claims. No confirmed quote → row stays un-fixed, class `unconfirmed`, recorded.
5. Judge score: count judge picks agreeing with the evidenced decision on every evidenced row; record N/M in the file.
6. No file modified except the one output file.

## 3. Read-first

- `implementation/scan-record.md` and `implementation/judge-picks.md` (leaf implementation folder).
- Leaf `brief.md`, `design.md`, `plan.md` (D2, D4, D5, D8, D11).
- `ponytail.md` in this skill folder.

## 4. Change list and interfaces

Owns: `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/implementation/row-decisions.md`. Consumes U1 and U2 outputs; feeds the fix worker (U4).

## 5. Do-not

- Do not edit skill files — decisions only.
- Do not accept a no-evidence pick without reading both quoted sides yourself.
- Do not fix stale rows without the dated quote on record — no quote, no fix (locked).
- Do not widen exclusions: pageType forms/columns are another leaf's.
- Mismatch → return with evidence; exception: revised brief from A.

Reasons restated: separation of roles is the audit trail; the no-quote rule is a locked operator decision; scope is locked by the leaf architecture.

## 6. Ordered steps

1. Read `scan-record.md` and `judge-picks.md`.
2. Verify each evidenced row: open the cited files, confirm the evidence actually decides the side (AC 2).
3. Run the two Google fetches; paste verbatim quotes with the page's stated update date into your working notes (AC 4).
4. For no-evidence rows, compare judge pick vs smallest-behaviour-change; accept or reject with typed reason (AC 2); apply count rule on real ties (AC 3).
5. Compute judge score on evidenced rows (AC 5).
6. Write `row-decisions.md`: table of final classes + per-true-row fix spec (chosen side verbatim, every in-scope occurrence file:line to change, commit subject line).
7. `bun run skills:scan` sanity check.

Advisory size: ~15-25 rows + 2 fetches; under 50 turns.

## 7. Commands

`cd <worktree> && AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76 bun run hooks:parity && bun run contracts:verify` — report if it fails.

## 8. Done-when, evidence, report

Done when `row-decisions.md` satisfies AC 1-5 with pasted fetch evidence. Fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
