# Brief 2: U2 write-content text

## 1. Goal

Land the loosened claim rule, the length rule, the town-page rule, the #844 link rule and the child-links carve-out in write-content's instruction text. Plan decisions D5-D9, D11.

## 2. Numbered acceptance criteria

1. writer-brief § 4 holds T1 and the town rule; § 5 holds T2 and the record definition, with the #724 paragraph byte-identical; § 7 holds T6 and the link rule, with the placement clause stated once.
2. `kit/contracts.md`: the `target_word_count` comment reads `# Prep Step 5c`; `sibling_place: {parent_route}` is listed as a 2-space sibling of `primary_location`, never inside `location_details`; the child-page ban has the `child-links` carve-out.
3. `subroutines/units/custom-page.md` (lines 177, 179, 204, 230) and `SKILL.md:172` carry the same carve-out in their own words.
4. `subroutines/prep/extract-unit-specs.md`: line 414 comment reads `# Step 5c`; Step 2.6b allowlist (line 252) adds `sibling_place`; Step 5c prose names the mark and adds `SIBLING_PARENT_MISSING` to its exit list.
5. `kit/templates.md:84-106` grid subheads talk about the service and the area, never the site, pages, lists or clicking, and hold no `/services/<x>` example.
6. This C6 check exits 0: `bash -c '! grep -nE "target_word_count.*word_ceiling|Step 5c; section word ceilings" .claude/skills/write-content/kit/contracts.md .claude/skills/write-content/subroutines/prep/extract-unit-specs.md'`.
7. The D11 grep over `subroutines/units/` finds no pre-T2 area rule, link step, link minimum or own-line link placeholder (at planning it found none; edit only a hit).
8. The section 7 test commands pass, except the 3 known `unique-pages` cases in `client-voice-spine.test.ts`, which stay red until A's capture.

## 3. Read-first list

- `.claude/skills/write-content/libraries/writer-brief.md` §§ 4, 5, 7 (lines 22-48).
- `.claude/skills/write-content/kit/contracts.md` lines 95, 130-140, 275.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` lines 252, 414, 782-794.
- `.claude/skills/write-content/subroutines/units/custom-page.md`, `.claude/skills/write-content/SKILL.md:172`, `.claude/skills/write-content/kit/templates.md:84-106`.
- Pins that must survive: `.claude/hooks/tests/website-writer-context.test.ts:342-346`, `.claude/hooks/tests/client-voice-spine.test.ts:1063-1065`, `.claude/hooks/tests/build-routes.test.ts:103-108`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths, all under `.claude/skills/write-content/`: `libraries/writer-brief.md`, `kit/contracts.md`, `kit/templates.md`, `SKILL.md`, `subroutines/units/custom-page.md`, `subroutines/prep/extract-unit-specs.md`, and any `subroutines/units/*.md` the D11 grep hits. No shared test resource. Lands first: the test commit. Worktree created at: `214ad013e552c368ba3ad1bec417a51f33aa2e44` (`/home/ivan/.akrogon/worktrees/framework/writers-write-full-unique-pages-u2`). U1 (another worker) adds `SIBLING_PARENT_MISSING` to the carry script; you only document it.

Locked texts. Land their substance as written; the sentence frames around them are yours.

**§ 4, T1** (new paragraph after the section-rule paragraph; the section rule already says "covers every `required_topics` entry as far as § 5 allows", keep that): "Topics that share a `source.ref` are one subject: the first entry names it and the rest are its points. Give each subject the room it needs to answer the reader fully: its own paragraphs, list, steps, table or H3 block, per `kit/contracts.md` § Section Structure Choice. A section has no paragraph limit and no word limit. `word_ceiling` is the usual length under one competitor heading. It is never a cap, and a section with several subjects runs well past it. Length comes from content: a point with nothing true and useful to say gets no sentence, and no section is padded. On a town page, the rule below limits shared material."

**§ 4, town rule** (after the hero paragraph; applies only when the spec has `inputs.sibling_place`): `inputs.sibling_place.parent_route` is the subject's full page. Build the page on its own material (`inputs.primary_location`, its `inputs.area_facts`, its `inputs.reviews`) and lead with it. Shared material is a passage whose substance would be equally true on another town's page; it is at most two sentences per section plus what an `operator` topic requires, inside a sentence about the subject that carries the `parent_route` link, and a topic covered that way is not an Open item. Quote a customer only when the quote names this place or is in `inputs.reviews`. No passage, heading or question repeats across the pages of a batch, except the hero CTA line and verbatim client-fact text. The page is as long as its own material. (No office: no office field exists yet.)

**§ 5, T2** (replaces the opening "Every number ... No record, no claim. When the records are silent, leave the claim out." paragraph): A claim is a statement about this business or a named place and needs a record. A section brief is not a record, except a `source.kind: operator` topic. General knowledge of the subject is not a claim: it carries no statistics, studies, product or chemical names, or safety assurances, and stays about the subject, never about the business. A topic that needs a missing fact gets its general part and is named under Open.

**§ 5, record definition** (replaces the "Area rows are used as recorded" paragraph; keep its research/folder use): A record is a fact field under the spec's `inputs` or a `source_paths` file, and a `source_paths` file backs only what it is: a customer quote backs that a customer said it, never a fact about this business, and a voice file backs tone. A record backs what it says and what follows from it for certain; an offer recorded for one office never holds for another office.
- Served place: `inputs.primary_location` is the record that the business does this page's work there. It backs "we do this work in <place>" only.
- The place itself: state, the kind of place and the region's seasons and weather need no row. The county and everything else need an `inputs.area_facts` row or a record. A `research` row's `statement` is used only within its `qualifications` (place and time), and a `folder` row's `text` is the owner's own words, used as written.
- A conditional about the reader's own building is general knowledge and carries no frequency claim about the place.

The "Area rows tie to the page topic (lock #724)" paragraph stays byte-identical.

**§ 7, T6** (replaces "Proper nouns only from the records."): "Names of people, businesses, credentials and institutions only from the records. Place names follow § 5."

**§ 7, #844 link rule** (replaces the "Real links only" bullet): place every `inputs.internal_links` entry, in its `section` when named, at `href` else `to_route`. A link sits on the words that name its subject inside a sentence about the service or place. `anchor_text` is a hint, never the link text. Copy never mentions pages, the site, lists or where to click. One link is a sentence, never a table, while a section whose brief asks for a list of links stays a list. Contact links (`tel:`, `mailto:`) come from the records.

**Carve-out** (contracts.md:275, custom-page.md 177/179/204/230, SKILL.md:172): a `child-links` section lists its `section: child-links` rows from `inputs.internal_links`; child pages are listed nowhere else. The custom-page "framing copy only" sentence applies to every section except `child-links`. Keep `units/custom-page` in SKILL.md's `## Subroutines` table.

**contracts.md**: line 95 → `target_word_count: null    # Prep Step 5c`. Add after `primary_location`, at the same 2-space indent: `sibling_place:             # Town pages only (Prep Step 5c)` with a nested `parent_route: string` line, short comment saying the subject's full page.

**extract-unit-specs.md**: line 414 → `target_word_count: null        # Step 5c`. Line 252: add `` `sibling_place` `` to the allowlist, keeping the opening words "Allowed writer-owned fields remain unflagged" and `` `area_facts[]` ``. Step 5c (line 792): one sentence that it writes `inputs.sibling_place: {parent_route}` on a `geo_area` entry (parent from `parent.route`), a `geo_service` entry and a `city_service` entry whose `pages` hold no `service/<slug>` (parent: the entry whose `pages` hold `service/<slug>` for its service), plus one untagged link to that route when none exists. Add `SIBLING_PARENT_MISSING` to the line 794 exit list.

**templates.md**: reword the four `subhead` values (and any headline that talks about pages) to talk about the service and area served. No `/services/<x>` route.

D11 grep: `grep -rnE "used as recorded|No record, no claim|Insert links|at least [0-9]+ (internal )?links" .claude/skills/write-content/subroutines/units/`. Read any hit; point a restated area rule to writer-brief § 5 and delete a link step, minimum or own-line placeholder.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture. Reason: tests are locked. A red planned test after correct text is a mismatch you return with the output.
- Do not touch files outside the owned paths (review lane, coverage file and carry script belong to other units). Exception: a revised brief from A.
- Do not change the #724 paragraph, `area_facts:` lines or `/services/<x>`-free templates. Reason: pinned by tests and the design.
- Do not add office wording or `pest_town_facts`. Reason: owned by other charts.
- Never run any `git stash` subcommand. Reason: worktrees share one stash. To set work aside make a WIP commit, and before returning `git reset --soft <creation commit>` and make one unit commit.
- Return a mismatch with evidence instead of changing scope. Exception: a revised brief from A.

## 6. Ordered steps

1. Install: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. writer-brief.md (criterion 1).
3. contracts.md, custom-page.md, SKILL.md (criteria 2-3).
4. extract-unit-specs.md (criterion 4), templates.md (criterion 5).
5. D11 grep and C6 check (criteria 6-7), then the section 7 tests (criterion 8).
6. One commit: `docs(write-content): full sections, loosened claims, town pages, link sentences`. No co-author line.

Advisory size: 6 files, under 24 turns.

## 7. Commands

- `akrogon run-check --name u2-c6 -- bash -c '! grep -nE "target_word_count.*word_ceiling|Step 5c; section word ceilings" .claude/skills/write-content/kit/contracts.md .claude/skills/write-content/subroutines/prep/extract-unit-specs.md'`
- `akrogon run-check --name u2-units-grep -- grep -rnE "used as recorded|No record, no claim|Insert links|at least [0-9]+ (internal )?links" .claude/skills/write-content/subroutines/units/` (exit 1 means no hit, which is the expected result)
- `akrogon run-check --name u2-text-tests -- bun test ./.claude/hooks/tests/website-writer-context.test.ts ./.claude/hooks/tests/build-routes.test.ts ./.claude/hooks/tests/custom-page-registration.test.ts ./.claude/hooks/tests/heading-only-instructions.test.ts ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/page-data-guidance.test.ts ./.claude/hooks/tests/repair-rule-text.test.ts ./.claude/hooks/tests/url-rule.test.ts ./.claude/hooks/tests/shape-membership-contract.test.ts ./.claude/hooks/tests/architecture-url-depth.test.ts ./.claude/hooks/tests/blueprint-team-record.test.ts ./.claude/hooks/tests/keyword-intent.test.ts ./.claude/hooks/tests/review-phase-placement.test.ts`
- `akrogon run-check --name u2-spine -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts` (only the 3 `unique-pages` cases may fail)

## 8. Done-when, evidence and report

Done when criteria 1-8 hold and one commit holds the change. Cite each `check <label>: <exit> <path>` line; read logs with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
