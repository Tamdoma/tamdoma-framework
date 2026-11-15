# Implementation report: review-promise-alignment

Base: `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`. Committed head: `5f7fd5b2f0df5f18ff8a06d817980a4a8ed1ff49` (verify-green head, on `review-promise-alignment`).

Delegated run, one wave of 3 workers (plan wave 1). Worker worktrees `review-promise-alignment-u{1,2,3}` created at committed HEAD, removed after cherry-pick. No refresh moved the branch: `git fetch` + rebase at pass start — `origin/main` already contained base, branch was up to date.

## Changed files and reasons

- `.claude/skills/write-review-copy/kit/quickref.md` (U1, cherry-pick `20e290cb` → `3ebbd6e291`): "proves it" line replaced by the per-lane compare set plus the reviewer-keeps-the-rest sentence; the fix-your-own-edit / never-restore tail preserved verbatim. Done-criterion 1.
- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` (U2, `f8ae4dc5` → `15f8bb23ee`): "every dilutor link target" → "every body link target"; "Never edit the frontmatter `title`." → "The frontmatter `title` keeps its value; equivalent YAML spellings pass the check." Done-criteria 2 and 3 (G10, G12).
- `.claude/skills/write-review-copy/SKILL.md` (U3, `c311bc1d` → `5f7fd5b2f0`): checklist line "Approved text and titles are byte-identical." → byte identity claimed only for website approved spans, titles keep their value, satellite title named as parsed-value compare, landing/pitch exact-wording lines and meta-mapping titles named as kept by review. Done-criterion 3.

Total diff: 3 files, 4 lines changed. `website.md`, `landing.md`, `pitch.md` untouched per plan D5. No test files touched; no `Test-Change:` trailers owed.

## Commands run with results

| Command | Commit | Result |
|---|---|---|
| `git fetch origin && git rebase origin/main` | — | up to date, no move |
| U1 worker: `bun test --isolate ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` (run-check `u1-reader-focused`) | `20e290cb` | 10 pass, check log `implementation/check-u1-reader-focused-1794602353619-3379103.log` |
| U2 worker: `bun test --isolate ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts` (run-check `u2-topic-facts`) | `f8ae4dc5` | 5 pass, `implementation/check-u2-topic-facts-1794602342184-3377508.log` |
| U2 worker: `bun test --isolate ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts` (`u2-direction`) | `f8ae4dc5` | 32 pass, `implementation/check-u2-direction-1794602343473-3377648.log` |
| U3 worker: `bun test --isolate ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` (`u3-reader-focused`) | `c311bc1d` | 10 pass, `implementation/check-u3-reader-focused-1794602439613-3403136.log` |
| `flock ... bun install --frozen-lockfile --backend=copyfile` in leaf worktree | `3ebbd6e291` | 845 packages, ~2 s |
| After-pick `bun test --isolate ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` (`c1-after-u1`) | `3ebbd6e291` | 10 pass, `implementation/check-c1-after-u1-1794602455889-3420065.log` |
| After-pick `bun test --isolate topic-fact-docs + direction-instructions` (`c2-after-u2`) | `15f8bb23ee` | 37 pass, `implementation/check-c2-after-u2-1794602458263-3423855.log` |
| After-pick `bun test --isolate ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` (`c3-after-u3`) | `5f7fd5b2f0` | 10 pass, `implementation/check-c3-after-u3-1794602460492-3428926.log` |
| Criterion-4 grep over rule lines (`c4-rules-present`) | `5f7fd5b2f0` | all rule lines still match: SKILL.md:124-125, quickref:23-24, landing:11, `implementation/check-c4-rules-present-1794602469310-3442227.log` |
| Meta-mapping grep (`c4-meta-mapping`) | `5f7fd5b2f0` | website.md:23 still present, `implementation/check-c4-meta-mapping-1794602471909-3446264.log` |
| `akrogon verify` on committed head | `5f7fd5b2f0` | **green**, ~5 min wall (`verify leaf 5f7fd5b2f0...: green`) |

## Done-criterion proofs

- **C1 (quickref names per-lane compare set + kept-by-reading)**: `git diff cafcde7..HEAD` on `kit/quickref.md` shows the one-line replacement; each named item was checked clause-by-clause against `comparePage`/`compareLane` (all 12 items: frontmatter, section markers, one METADATA delimiter line, approved spans / `##` headings, page title / structure outside prose fields, no empty prose field / sentinel count, body-link-target set, page title value / page missing). Green.
- **C2 (satellite names every body link target)**: diff shows "every body link target"; matches `satelliteBody.link_targets` covering all `bodyLinks` targets. Green.
- **C3 (byte identity only for byte-compared items; satellite title keeps its value)**: SKILL.md checklist line narrowed per D4; satellite title line states value-preservation per D3, matching `title_changed` on the parsed frontmatter value. Green.
- **C4 (every editing rule still in text)**: diff touches only the four planned lines; grep proofs `c4-rules-present` and `c4-meta-mapping` confirm "Approved text is never edited", "Titles are never edited" (both forms), meta-mapping title rule, and landing/pitch exact-wording rules all still present. Green.

## Known limitations

- U1/U3's first run-check attempt failed `Cannot find package 'js-yaml'` in fresh worktrees (no `node_modules`); resolved by `bun install --frozen-lockfile` in each worker and the leaf worktree. Test-only issue, not a product defect.
- How a live review agent behaves on the new wording is unproven by design (no paid re-record granted; no criterion rests on model behavior — plan D7).

## Unverified criteria

None.
