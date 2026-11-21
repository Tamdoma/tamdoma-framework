# Plan: area-facts-tied-to-topic

Base: `AKROGON_BASE` 67719bec063763f27bf95d2e6abd4a167984019b. Worktree: `/home/ivan/.akrogon/worktrees/framework/area-facts-tied-to-topic`. No credentials named, `akrogon status` shows no `Missing:` lines, no grants, no paid call.

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md` (inject-context render, skill layout).
- `.claude/skills/write-content/libraries/writer-brief.md` § 5 (lines 27-29).
- `.claude/skills/write-content/subroutines/units/location-page.md` lines 118, 169-184, 241.
- `.claude/skills/write-review-copy/subroutines/lanes/website.md` steps 8 and 12.
- `.claude/skills/write-content/kit/contracts.md` area_facts shape (folder rows have no `id`) and line 335 (Handoff Notes: Completed, Decisions, Open).
- `.claude/hooks/tests/research-route.test.ts:77` (pins `inputs.area_facts` in location-page.md).
- `learnings/LESSONS.md`: no area-facts lesson found. Gap: none.

## Decisions

- D1. writer-brief § 5 gets one new paragraph after the existing text, opened as its own rule ("Area rows tie to the page topic (lock #724)."). It states every Q2 point and restates no sourcing rule:
  1. an `inputs.area_facts` row is used only where it bears on the page's main topic: what it tells a reader with this page's problem, or about doing this work in this place;
  2. a grammatical bridge that sets the service name beside a founding date or name origin is not a tie;
  3. the tie adds no claim about the place beyond the row and the records;
  4. a row that cannot be tied truthfully is left out, and its id (folder row: its place and `source_path`) and a short reason go under Open in Handoff Notes;
  5. whether a fact flatters the place is not the test;
  6. it binds research and folder rows in every section and unit type; a folder row's text is still used as written, the rule decides only whether and where it sits;
  7. a section whose rows are all left out is written from what the records give, with no invented local fact.
- D2. location-page.md line 175 `[Area context from \`inputs.area_facts\`]` becomes `[Area facts from \`inputs.area_facts\` tied to the page subject, per writer-brief § 5]`. Lines 58, 118, 184 and 241 stay byte-identical.
- D3. website.md step 8 gets an added sentence: a passage stating an area row with no link to the page subject is tied honestly from the row and the records, or removed, with an `## Edits` row whose reason names the row (its id, or place and `source_path` for a folder row). Existing step 8 text stays.
- D4. website.md step 12 gets an added sentence: an area topic left uncovered because its rows could not be tied, with those rows named under Open in the page's Handoff Notes, is not a brief miss, and the review does not restore those rows. Existing step 12 text stays.
- D5. No new test. Design binds "no test pins the new wording". Criteria 1-3 are proven by the reviewing seat reading the renders and diff below. Criterion 4 is a model choice, stated unproven.
- D6. The criterion-4 inventory in `implementation/report.md` lists every committed recording whose recorded writer or review instructions load the changed files, with whether its specs carry `area_facts` and either the reuse reason or that it is named for the re-record (chart draft local-recording-tie-rerecord).

Open for the plan: the design lists none.

## Note for review (design vs live surface)

The design says "the only recorded writer and review stages with `area_facts` are local S5 and S6". The live tree has more writer and review recordings that load the changed text: `client-voice-spine/website/*` (e.g. `happy/02-write-1`), `client-voice-spine/review/website/01-review`, `composition-spine/recordings/write-content/dispatch-1`, `writer-proof/recordings/writer`, `apply-change-routes/recordings/write-content`. First look: `website/happy` summit spec notes "area_facts not allocated" and composition-spine matches only in instruction text. U4 settles each one from the recorded specs. The design wins on scope: this leaf re-records nothing. A recording found with `area_facts` in its specs is named for the re-record in the report, not reused silently.

## Waves

Wave 1 (three disjoint units, no shared test resource, no dependencies):

- U1 owns `.claude/skills/write-content/libraries/writer-brief.md`. D1.
- U2 owns `.claude/skills/write-content/subroutines/units/location-page.md`. D2.
- U3 owns `.claude/skills/write-review-copy/subroutines/lanes/website.md`. D3, D4.

Wave 2 (needs U1-U3 landed):

- U4 owns `implementation/report.md` in the leaf folder. D6. Runs the proof commands below and records their logs. Reads the fixtures, edits none.

Docs: no agent or human doc is affected beyond the three owned files. `AREA.md` and the reference index describe no area-facts rule.

## Criteria, observations and proofs

All commands run from the worktree through `akrogon run-check --name <label> -- <cmd>`. Size: seconds. Rerun trigger: any change to an owned file or to `inject-context.ts`.

### C1. Every writer's context carries the § 5 paragraph

- Boundary: the rendered write-batch worker context (`inject-context.ts --render`) for an area-using unit.
- Before (base, kept): `check render-batch-before: 0 .../implementation/check-render-batch-before-1795121143609-974687.log`. It holds `## Library: libraries/writer-brief.md` (line 181) and § 5 (line 209) with no #724 paragraph.
- After: the same command shows the D1 paragraph inside the writer-brief library block, citing #724, with points 1-7.
- Command: `bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1 .claude/hooks/tests/fixtures/client-voice-spine/local/recording/05-s5-write-1/handoff.json --page 2`
- Product failure caught: a paragraph placed outside the injected library, or missing Q2 points.
- Conditions: "every writer" holds because writer-brief is in write-content `context_loading.always` (`write-content/SKILL.md:74`) and the library is injected whole. Traced: D1 adds text inside § 5, so no route can load § 5 without it. No case: the kept state is file text, read directly by B.

### C2. location-intro slot asks for tied area facts; sourcing and input lines stay

- Boundary: `location-page.md` as rendered for a location unit, plus the diff.
- Before (kept): `check render-batch-p3-before: 0 .../implementation/check-render-batch-p3-before-1795121143841-975188.log` line 181 `[Area context from \`inputs.area_facts\`]`. `check input-line-before: 0 .../implementation/check-input-line-before-1795121188281-1013371.log` (line 118).
- After: render `--page 3` shows the D2 slot. `git --no-pager diff "$AKROGON_BASE" -- .claude/skills/write-content/subroutines/units/location-page.md` shows only line 175 changed.
- Commands: render `--page 3` (same handoff as C1); `grep -n '^- \`inputs.area_facts\`: Area rows' .claude/skills/write-content/subroutines/units/location-page.md`; `bun test ./.claude/hooks/tests/research-route.test.ts` (existing pin, base green: `check research-route-before: 0 .../implementation/check-research-route-before-1795121202117-1018632.log`).
- Conditions: "Area rows" (184) and the input line (118) stay. D2 touches one line. Traced: the diff shows any other changed line, so B's diff read catches it. The existing test checks only that `inputs.area_facts` appears anywhere, so the grep on line 118's exact text is the input-line proof.

### C3. Review lane holds the same test at steps 8 and 12

- Boundary: the website lane as the review child loads it.
- Before (kept): `check render-review-before: 0 .../implementation/check-render-review-before-1795121144052-975539.log`, `## Subroutine: lanes/website` at line 69, steps 8 (99) and 12 (103) without the additions. The lane points the reviewer to writer-brief by `writer_brief_path`, read whole.
- After: the same command shows D3 and D4 text in steps 8 and 12.
- Command: `bun .claude/skills/_shared/scripts/inject-context.ts write-review-copy .claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/handoff.json website --page 1`
- Conditions: the `## Edits` reason names the row, folder rows by place and `source_path` (D3 wording). Step 12 must not turn a left-out row into a brief miss (D4 wording). Both are model-facing text. No script decides them, so B reads them.
- `bun run framework:verify:cheap` (configured `cheap` check) runs `skills:scan` and `sections:scan` over the edited skill files. It is run as the configured check at implement end, not as a criterion proof.

### C4. Model choice, unproven

- Model-choice reading: whether a row is tied or left out, and whether review ties, removes or accepts it, is the model's choice. No test, case or deliberate break holds an expected tie.
- Record: page body and Open in the page's Handoff Notes (writer), `## Edits` and the review's Handoff Notes (review). These are existing artifacts with existing checks.
- Run: none in this leaf (no paid call). Re-record by chart draft local-recording-tie-rerecord: one `capture-local.ts --case local` under an operator-approved grant. Recorded model-facing inputs: S5 write handoff plus injected writer-brief and location-page. S6 review handoff plus lane and writer-brief. Consumers that replay them: `client-voice-spine.test.ts` local stages.
- What stays unproven: the tie on a real run, until that re-record.
- U4 writes this in `implementation/report.md` with the D6 inventory.

## Planning runs

- First `research-route-before` runs were red for setup causes outside the leaf. Exit 1 "filter did not match" (bare path, no `./`), then exit 1 `Cannot find package 'js-yaml'` (worktree had no install). After the configured setup (`bun install --frozen-lockfile --backend=copyfile`) and the `./` path, the run is green (log above). The leaf diff was empty, so these are not leaf failures.
- No new test, so no red-first output.

## Restart boundaries

None needed (seconds-long, no slow stage).

## Implementation notes

2026-11-19:
- Model-choice reading (C4, design Q2 "bears on the page's main topic"): whether a row bears on the topic, is tied, or is left out is the writer's choice. Whether review ties, removes or accepts it is the reviewer's choice. No count, keyword or text match stands in. The function record is the Open entry in Handoff Notes and the `## Edits` row. Their existence is already required by existing contracts, so this leaf adds no check for them.
- Refines D1-D4: workers write the wording. Each Q2 point must be present by meaning, not by the exact words listed in D1.
