# Implementation report: sitemap-child-member

Slot A implement, 2026-11-21. Serial-solo (plan holds one unit). No workers, no grants, no env blockers.

## check.fix · 2026-11-21 (red merge ending, attempt f7b68b8e)

B's check.repair fixed F1 (commits 45bd225ca7 test + 05fc6a8e13 fix); the merge then rebased the leaf onto `4884e34cb7` and its verify went red twice on unrelated tests.

- Recorded command: `bun run framework:verify` (merge attempt `f7b68b8e-3444-48b3-a739-c5f2b47a346d`). Rejected run's base `4884e34cb76ed56c8a84560a7ba3d958ba8fdd50`, tested head `05fc6a8e13143cd31458d52c69813d756c219190`.
- Failing outputs: run `2d162dad` red at `hooks:selftest` `.claude/hooks/tests/capture-review.test.ts:76` (120s satellite-replay timeout); retry `a93faed5` red at `test:variant-review` (`reduced-motion-hidden`, Blepsis browser already running). Different failing tests each run; both outside the leaf diff.
- Reproducing commands (narrowest, via run-check on head `05fc6a8e13`):
  - `akrogon run-check --name repro-variant-review -- bun run test:variant-review` → exit 0, `implementation/check-repro-variant-review-1795287816085-492896.log`.
  - `akrogon run-check --name repro-capture-review -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/capture-review.test.ts` → exit 0 (1 pass, 28.1s), `implementation/check-repro-capture-review-1795287850004-538464.log`. An earlier invocation without `./` matched no files (bun filter note); log `…-1795287819910-536578.log`, not evidence.
  - Green rerun: no repair needed; the recorded reds were environment flakes.
- Refresh: `git fetch origin` — main unchanged at `4884e34cb7`; branch already on it (merge-rebased), no rebase needed.
- Normal proof on head `05fc6a8e13`: `akrogon run-check --name technical-page-inventory -- bun run test:technical-page-inventory` → 117 pass, 0 fail, `implementation/check-technical-page-inventory-1795287869393-573216.log`. `akrogon verify` → `verify leaf 05fc6a8e13…: green`.

## Base and head

- Base (AKROGON_BASE): `4884e34cb76ed56c8a84560a7ba3d958ba8fdd50` (was `3c82a850ed` at implement; merge refresh moved it).
- Committed head: `05fc6a8e13` — branch `sitemap-child-member`
- Refresh: `git fetch origin` + `git rebase origin/main` → already up to date; base unchanged at implement; merge's own rebase moved the branch to `4884e34cb7` (range `b574a831ef`, `73f8c77d22`, `45bd225ca7`, `05fc6a8e13`).

## Changed files

- `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts` (b574a831ef test; 73f8c77d22 fix; then B's check.repair 45bd225ca7 reproduction test + 05fc6a8e13 fix for review-B F1): the collection pass feeds `sitemapFiles` directly with every `XML Sitemap` Source so a top-level listing index is excluded from the missing scan even when it is never a Destination (F1).
  - `gap` gains an optional `extra` forwarded to `appendGap` (D4).
  - `sitemapSources` set collected with `memberRows`; post-collection filter drops a member that is a `Source` of `XML Sitemap` rows or whose Internal:All row is 200 with media type (before `;`, trimmed, lowercased) `application/xml`/`text/xml`; dropped addresses recorded in `sitemapFiles` (D1, D2).
  - `sitemapFiles` added to the missing loop's skip condition so a dropped file never becomes `missing_from_sitemap` (D1b).
  - Empty-after-filter returns `gap(["XML Sitemap page rows"], { recovery: "the sitemap lists only sitemap files; check that each child sitemap lists pages" })` (D3).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — member-rule sentence + only-sitemap-files gap sentence (D5).
- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` — `members` line restated (D5).
- `.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts` — planned tests, committed in f1106f25e before product code with the `Test-Change:` trailer.

## Commands and results

| Command | Label / log | Commit | Result |
|---|---|---|---|
| `git fetch origin && git rebase origin/main` | refresh | — | up to date |
| `akrogon run-check --name technical-page-inventory -- bun run test:technical-page-inventory` | `implementation/check-technical-page-inventory-1795274329951-3196365.log` | uncommitted fix on f1106f25e | 114 pass, 0 fail, 9 files, 9.69s |
| `akrogon verify` | receipt printed: `verify leaf 925ec9ba0e…: green` | 925ec9ba0e | green, all `checks` commands on fresh checkout |

## Done-criterion proofs

1. index→child→pages ≡ flat, neither file in findings/section — new test `criterion 1 …` + `criterion 1 orphan parity …` green in the suite run above (shown red on unfixed base in plan.md's `child-member-tests-red-unfixed` run).
2. index→index→child drops both files — `criterion 2 …` green (text/html mid index: only the source rule drops it).
3. non-200 empty child stays `non_200_member` (XML and HTML types); listing source excluded whatever its status — `criterion 3 …` green.
4. charset-variant XML child dropped; all-sitemap-files index writes one gap `missing: ["XML Sitemap page rows"]` + recovery, no missing finding — `criterion 4 …` green.
5. flat g2b keeps 57 members and identical findings — existing g2b test green, unchanged.

## Known limitations / unverified criteria

- None. Stated limits hold: a never-listed child with no Internal:All row stays `member_without_internal_row`; a non-XML-typed non-source member stays a member (asserted by the `stated limits` test).
- `triage-rule-edges` and `internal-all-robert` bundle tests unchanged and green; triage text and `links-inlinks` emitters untouched.

## Doc status

- `spider-findings-ingest.md` "Sitemap membership" and `consumer-design-notes.md` `members` updated per D5. No other doc affected; `AREA.md` files: none touched by this leaf's plan.
