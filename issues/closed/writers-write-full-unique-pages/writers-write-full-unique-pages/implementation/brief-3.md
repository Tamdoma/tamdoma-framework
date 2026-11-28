# Brief 3: U3 review lane and coverage text

## 1. Goal

The website review lane checks claims against writer-brief § 5 and loads the town-page fields (T9). The coverage check never reports length (T10). Plan decision D10.

## 2. Numbered acceptance criteria

1. `.claude/skills/write-review-copy/subroutines/lanes/website.md` Facts line (line 12) also loads each unit's `inputs.primary_location`, `inputs.sibling_place` and `inputs.reviews` from the unit spec.
2. Step 8 checks local claims against writer-brief § 5 and its record definition: state, the kind of place and the region's seasons and weather need no `area_facts` entry, and general trade knowledge is not a claim. The existing #724 tie-or-remove rule in step 8 stays.
3. Step 9 states `inputs.primary_location` is the record that the business does this page's work in that place (it backs "we do this work in <place>" only). Address, credential, price and service availability still check against business records.
4. Step 12 adds: on a page whose spec has `inputs.sibling_place`, a topic covered by a short shared passage inside a sentence carrying the `parent_route` link counts as covered, and a customer quote that neither names the place nor is in `inputs.reviews` is never restored. Its existing Open-rows sentence stays.
5. Step 4's list of non-repeat items drops "the spec's internal link"; it keeps the purchase-fact sentence and the hero CTA line.
6. The lane states once that it applies writer-brief § 5's record definition, not every business-folder file.
7. `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` holds the line "A section of one or two sentences is real copy; length is never a finding." in the PASS/FAIL area (near lines 68-74).
8. The section 7 test command passes.

## 3. Read-first list

- `.claude/skills/write-review-copy/subroutines/lanes/website.md` (whole; steps 4, 8, 9, 12 are lines 20, 29, 30, 33).
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` lines 60-90.
- `.claude/skills/write-content/libraries/writer-brief.md` § 5 (another worker is rewriting it in parallel; refer to "writer-brief § 5" by name, never quote its lines).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/write-review-copy/subroutines/lanes/website.md`, `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`. No shared test resource. Lands first: the test commit. Worktree created at: `214ad013e552c368ba3ad1bec417a51f33aa2e44` (`/home/ivan/.akrogon/worktrees/framework/writers-write-full-unique-pages-u3`).

Interfaces you name (defined by other units):
- `inputs.sibling_place: {parent_route: <route>}` on a town page's spec. Presence marks a town page.
- writer-brief § 5 record definition: a record is a fact field under the spec's `inputs` or a `source_paths` file; a `source_paths` file backs only what it is (a customer quote backs that a customer said it, never a business fact; a voice file backs tone). `inputs.primary_location` backs "we do this work in <place>". State, kind of place and seasons/weather need no row; the county and everything else need an `area_facts` row or a record. A conditional about the reader's building is general knowledge.

Not in scope: T9's `pest_town_facts` and `serving_office` (no such fields), and a cross-page repeat exception for town pages in step 4 (step 2 and content-writing-verify decide cross-page repeats).

Keep edits minimal: change or add sentences in the named steps only.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture. Reason: tests are locked. A red planned test after correct text is a mismatch you return with the output.
- Do not touch writer-brief.md or any write-content file. Reason: another worker owns them. Exception: a revised brief from A.
- Do not remove the #724 tie-or-remove rows in step 8 or step 12's Open-rows sentence. Reason: the design keeps them.
- Never run any `git stash` subcommand. Reason: worktrees share one stash. To set work aside make a WIP commit, and before returning `git reset --soft <creation commit>` and make one unit commit.
- Return a mismatch with evidence instead of changing scope. Exception: a revised brief from A.

## 6. Ordered steps

1. Install: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Edit `lanes/website.md` (criteria 1-6).
3. Edit `content-writing-coverage.md` (criterion 7).
4. Run section 7 (criterion 8).
5. One commit: `docs(review): claims against writer-brief section 5, town-page fields, no length finding`. No co-author line.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `akrogon run-check --name u3-text-tests -- bun test ./.claude/hooks/tests/handoff-route.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/review-phase-placement.test.ts ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts`
- `akrogon run-check --name u3-spine -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts` (only the 3 `unique-pages` cases may fail)

## 8. Done-when, evidence and report

Done when criteria 1-8 hold and one commit holds the change. Cite each `check <label>: <exit> <path>` line; read logs with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
