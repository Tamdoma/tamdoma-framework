# Implementation report: reader-focused-copy

Base: `7ed70ac92334aa2478378b756869d587391290cf` (origin/main, unchanged during the pass)
Head: `78d13146cf708319e7266f7895f186fdedca4307`

## Changed files and reasons

- `.claude/skills/write-satellite-content/kit/quickref.md` (commit `ef612a174`, worker u1 `9e44fd7b8`): Writing brief — kept the facts-prohibition half, dropped the gap tail, added the two canonical reader-focus bullets (D1, criteria 1-2).
- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` (commit `41fe0fe52`, worker u2 `64842cf44`): two `cross_site_copy_review` heading/framing finding bullets under `## Rule`, one unique-reader-useful-heading exemption under `## Exempt matches` (D4, criterion 3).
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` (same commit): step 2 carries the two canonical reader-focus bullets verbatim, the two finding bullets plus the exemption bullet, and the judgment sentence now names heading/framing shapes and drafting-narration headings (D2/D4, criteria 2-3).
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` (same commit): reference sentence to `kit/quickref.md` "Writing brief" reader-focus rule; the copy-codes item line resolves heading findings by reader-facing heading rewrites (D2, criterion 2).
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md` (commit `bf10ca86e`, worker u3 `0e0020557`): sent-or-stored mandate dropped; Validation delivery ban kept (D5, criterion 4).
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` (same commit): `how it researches` stays required, gains reader-facing framing (D6, criterion 5).
- `.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` (commits `93616d16f`, `2a2540d86`): new agreement test file proving criteria 1-5. Commit `2a2540d86` corrects three extractor expectations that were wrong at planning (matched-term filter required text the canonical bullets don't carry; case-sensitive heading filter missed the plural `Headings` bullet; case-sensitive `source attribution` missed the sentence-initial capital). `Test-Change:` trailers record each.
- `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` (commit `78d13146c`): `the writer guidance states the rule verbatim` scoped to writer-facing rule bullets — the judge-facing `cross_site_copy_review` finding bullets live in the rule file for the verify step, and plan D4 deliberately keeps them out of writer guidance. `Test-Change:` trailer records it.

## Wave execution

Delegated run (`implement: subagents`), one wave of 3 workers with disjoint owned paths. Worker worktrees `reader-focused-copy-u{1,2,3}` created at HEAD `93616d16f`, removed after cherry-pick. u1 flagged one mismatch (the `the reader` filter) — judged a planner-side test defect, corrected by A in `2a2540d86`, no worker reruns needed.

## Commands run

| Command | Commit | Result | Log |
|---|---|---|---|
| `bun test --isolate ./.../reader-focused-copy.test.ts` (red at planning) | `93616d16f` pre-edit | exit 1, 7 fail (intended red) | `check-reader-focused-copy-red-*` |
| `bun test --isolate` reader-focused-copy after u1 pick | `ef612a174` | exit 1, 6 fail (wave in progress) | `check-rfc-after-u1-*` |
| same after u2 pick | `41fe0fe52` | exit 1, 4 fail | `check-rfc-after-u2-*` |
| same after u3 pick | `bf10ca86e` | exit 1, 3 fail (test extractors) | `check-rfc-after-u3-*` |
| same after extractor corrections | `2a2540d86` | exit 0, 10/10 | `check-rfc-final2-1793225693591-4123471.log` |
| `bun test --isolate` 4 neighboring doc tests | `2a2540d86` | exit 1, cross-site writer-guidance case red | `check-rfc-neighbors-1793225699915-4129012.log` |
| cross-site-copy-rule + reader-focused-copy after scoping fix | `78d13146c` | exit 0, 15/15 | `check-csrule-fix-1793225719720-4185089.log` |
| `bun test --isolate` reader-focused-copy + cross-site-copy-rule + topic-fact-docs + direction-instructions | `78d13146c` | exit 0, 40/40 | `check-proof-head-1793225735823-15495.log` |
| `akrogon verify` | `78d13146c` | `verify leaf 78d13146cf708319e7266f7895f186fdedca4307: green` | receipt by verify |

## Done-criterion mapping

1. quickref carries the rule with allowances, gap instruction gone — "the Writing brief states the reader-focus rule and drops the gap instruction" + "no instruction surface restates the retired gap instruction" (green, head).
2. lane (unchanged, reads `writer_brief_path`/`writer_brief_section`), repair-paragraphs (new reference sentence), verify step 2 (canonical bullets verbatim) — the three agreement cases + gap scan (green, head).
3. `cross-site-copy-rule.md` and `verify.md` step 2 name the finding bullets verbatim, unique-heading exemption present, floor heading exemption unchanged — the three heading-agreement cases + the existing verbatim agreement suites (green, head).
4. `sent or stored` absent; Validation delivery ban and both required parts intact — `page-kind instruction changes` case (green, head).
5. `how it researches`/`research_method` still required with reader-facing framing — `page-kind instruction changes` case (green, head).

## Refresh record

No rebase needed: `origin/main` at `7ed70ac92` throughout; branch `reader-focused-copy` commits land directly on it. `AKROGON_BASE` unchanged.

## Known limitations

- Instruction-level outcome only, per brief What: whether writers, the editor and the judge obey the rule is observed at the next network's content-review, not proven here.
- `page-kind-anatomies.example.json` names thank_you sections `confirmation`/`next-steps` vs `PART_LABELS`' `the confirmation`/`the onward reading` — pre-existing naming divergence, noted in plan.md, out of scope.
- No `full`/`merge_checks` runs; merge gate owns those.

## Unverified criteria

None. All five done-criteria green on head `78d13146c` plus `akrogon verify` green.
