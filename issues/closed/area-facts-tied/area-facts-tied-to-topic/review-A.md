# Review A: area-facts-tied-to-topic

Base 67719bec063763f27bf95d2e6abd4a167984019b. Reviewed head db38821eb17b229abba6baa7a8413f608e2990b1. Worktree clean. Brief and design unchanged since implement.

## Diff against plan

- D1 (`writer-brief.md` § 5): one new paragraph after the unchanged § 5 text. It cites lock #724 and states Q2 points a-g by meaning: bears on main topic (reader's problem, or this work in this place), bridge to founding date or name origin is not a tie, no claim beyond row and records, flattery is not the test, left-out row id and reason under Open, folder row by place and `source_path`, binds research and folder rows in every section and unit type with folder text as written, all-left-out section written from records. It restates no sourcing rule. Criterion 1 holds.
- D2 (`location-page.md:175`): one line changed. Lines 58, 118, 184 and 241 are unchanged. Criterion 2 holds.
- D3 and D4 (`lanes/website.md` steps 8 and 12): text is only added after each step's existing text. Step 8 names the row by `id`, or by `place` and `source_path` for a folder row. Step 12 makes an untied, Open-named area topic not a brief miss and forbids putting the rows back. Criterion 3 holds.
- Contract check: folder-row fields `place`, `text`, `source_path` with no `id` match `kit/contracts.md:143-146` and `allocate-area-facts.ts:15` (`AreaFactRow`). The new text names real fields.
- Exclusions respected: the four "Area rows" copies, `assemble-wireframes.ts`, allocation and prep, research, recordings and consumer repos are untouched. No script check on prose was added.

## Verification evidence

From `implementation/report.md`, read back from the logs in this folder:

- C1: `check c1-render-after: 0 .../check-c1-render-after-1795121361593-1082171.log`. Line 213 holds the paragraph inside `## Library: libraries/writer-brief.md` (181).
- C2: `check c2-render-after: 0` (line 223 new slot), `check c2-input-line-after: 0` (line 118), `check c2-research-route-after: 0` (8 pass).
- C3: `check c3-render-after: 0`. Lines 99 and 103 under `## Subroutine: lanes/website`.
- Checks: `akrogon verify` green on db38821eb.
- No code changed since these runs, so there are no reruns.
- No tests were added or changed. Design D5 binds no wording test, so there are no `Test-Change` trailers to judge. No paid or live activity and no grants, so no counts to audit.
- No `AREA.md` is in the diff.

## Docs

Opened `write-content/SKILL.md` and `write-review-copy/SKILL.md` Step 4 (line 123, the four questions). Neither describes area-row use. Step 12 is the lane's reading of the fourth question, so the addition does not contradict SKILL.md. No other documented behavior changed.

## C4, model choice

The tie is read, not tested, per the plan's model-choice reading. The report states it unproven until local-recording-tie-rerecord. Its inventory lists every writer and review recording that loads the changed files. `local/recording/review` (S4 specs with `area_facts`, written by `capture-local.ts:506`) is named for the same re-record run beyond S5 and S6. That widens no action: it is the same command the draft already plans. Not a finding.

## Findings

None at Fix level.

- N1 (Nit): `location-page.md:58` still says "Emphasizes local landmarks and service area details from the records." A writer could read that as asking for free area content. The design deliberately keeps it for writer-follows-spec #721 (B L5 exclusion), so it is not this leaf's. It would become a Fix only if a recorded run showed the purpose line overriding the § 5 tie rule.

## Verdict

ready
