# Implementation report: area-facts-tied-to-topic

Base `AKROGON_BASE` 67719bec063763f27bf95d2e6abd4a167984019b. Committed head db38821eb17b229abba6baa7a8413f608e2990b1. Two refreshes (before the first unit and after the last pick): origin/main had not moved, so the branch did not move. Delegated mode: wave 1 was U1-U3 in worktrees `<store>/area-facts-tied-to-topic-u1..u3`, all created at 67719bec0 and removed after cherry-pick. Wave 2 was U4, this report, written by A. No grants, no paid call, no count lines.

## Changed files and reasons

| File | Change | Decision | Commit |
|---|---|---|---|
| `.claude/skills/write-content/libraries/writer-brief.md` | One new § 5 paragraph, "Area rows tie to the page topic (lock #724).", after the unchanged existing paragraph | D1 | a78d3ad7d |
| `.claude/skills/write-content/subroutines/units/location-page.md` | Line 175 `[Area context from \`inputs.area_facts\`]` → `[Area facts from \`inputs.area_facts\` tied to the page subject, per writer-brief § 5]`. Lines 58, 118, 184, 241 unchanged | D2 | efc564f59 |
| `.claude/skills/write-review-copy/subroutines/lanes/website.md` | Step 8: tie honestly or remove, `## Edits` reason names the row (id, or place and `source_path`). Step 12: an untied area topic with rows under Open is not a brief miss, and review does not put the rows back | D3, D4 | db38821eb |

Docs: no other agent or human doc is affected. The three files are the docs.

## Criteria and evidence

All runs are on head db38821eb unless marked base. Size: seconds.

- **C1** (writer context carries the § 5 paragraph). `bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1 .claude/hooks/tests/fixtures/client-voice-spine/local/recording/05-s5-write-1/handoff.json --page 2`.
  - Base: `check render-batch-before: 0 .../implementation/check-render-batch-before-1795121143609-974687.log` (no #724 paragraph).
  - Head: `check c1-render-after: 0 .../implementation/check-c1-render-after-1795121361593-1082171.log`. Line 181 `## Library: libraries/writer-brief.md`, line 213 the paragraph, before `## 6.` at 215.
  - Q2 points: a (bears on main topic: reader's problem, or doing this work in this place), b (bridge to founding date or name origin is not a tie), c (no claim beyond row and records), d (left out, with id or place and `source_path` and a reason under Open), e (flattery is not the test), f (research and folder rows, every section and unit type, folder text as written), g (all-left-out section written from records, no invented local fact). All are present. The reviewing seat reads line 213.
- **C2** (location-intro slot).
  - Base: `check render-batch-p3-before: 0 .../check-render-batch-p3-before-1795121143841-975188.log` line 181 old slot.
  - Head: `check c2-render-after: 0 .../check-c2-render-after-1795121361799-1082316.log` line 223 new slot under `## Subroutine: units/location-page`.
  - Input line: `check c2-input-line-after: 0 .../check-c2-input-line-after-1795121361948-1082465.log` (line 118 present).
  - Pin test: `bun test ./.claude/hooks/tests/research-route.test.ts`, `check c2-research-route-after: 0 .../check-c2-research-route-after-1795121362137-1082567.log` (8 pass).
  - Diff: `git --no-pager diff 67719bec0 HEAD -- .claude/skills/write-content/subroutines/units/location-page.md` changes one line.
- **C3** (review lane). `bun .claude/skills/_shared/scripts/inject-context.ts write-review-copy .claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/handoff.json website --page 1`.
  - Base: `check render-review-before: 0 .../check-render-review-before-1795121144052-975539.log`.
  - Head: `check c3-render-after: 0 .../check-c3-render-after-1795121362341-1082691.log`. Lines 99 (step 8) and 103 (step 12) under `## Subroutine: lanes/website` at 69 hold the additions. The lane still points to writer-brief by `writer_brief_path`, read whole, so the reviewer also gets the § 5 paragraph.
- **C4** (model choice, unproven). See the next section.
- Configured check: `akrogon verify` on db38821eb returned `verify leaf db38821eb17b229abba6baa7a8413f608e2990b1: green`, exit 0, wall 25s.
- Worker targeted runs: `check u1-render: 0`, `check u2-research-route: 0`, `check u2-render: 0`, `check u3-render: 0`. Logs are in this folder.

## C4: model choice, stated unproven

Whether a writer ties or leaves out a row is the writer's choice. Inputs: the spec's `inputs.area_facts` rows, the page's main topic, section briefs, business records. It is recorded in the page body and under Open in the page's Handoff Notes. Whether review ties, removes or accepts a left-out row is the reviewer's choice. Inputs: page, unit spec, Handoff Notes. It is recorded in `## Edits` and the review's Handoff Notes. This leaf makes no paid call. **The tie on a real run stays unproven until the local recording is re-recorded (chart draft local-recording-tie-rerecord).**

### Recordings whose writer or review instructions this leaf changes

Rows were checked with `grep -rlE '^\s*area_facts:'` over `.claude/hooks/tests/fixtures`. Only `client-voice-spine/local/recording/snapshots/s4|s7` and `local/sab-recording/snapshots/s2` unit specs carry `area_facts`.

| Recording | Stage | Specs carry `area_facts` | Disposition |
|---|---|---|---|
| `client-voice-spine/local/recording/05-s5-write-1` | write-batch writer | Yes (S4 specs) | Named for the re-record |
| `client-voice-spine/local/recording/06-s6-review` | write-review-copy website | Yes (S4 specs) | Named for the re-record |
| `client-voice-spine/local/recording/review` | write-review-copy website (planted review, written by `capture-local.ts:506`) | Yes (S4 specs) | Named for the re-record (same `capture-local.ts --case local` run) |
| `client-voice-spine/local/recording/04-s4-prep`, `07-s7-prep-rewrite` | write-content prep | Yes | Reused: prep writes specs, no copy |
| `client-voice-spine/local/sab-recording/02-s2-prep` | write-content prep | Yes | Reused: prep writes no copy |
| `client-voice-spine/ecommerce/{good,contradict-fact,equivalent-fact,omit-fact,missing-fact,missing-record}/01-prep` | write-content prep | No | Reused because prep writes no copy |
| `client-voice-spine/ecommerce/{good,contradict-fact,equivalent-fact,omit-fact}/02-write-1` | write-batch writer | No | Reused because the writer brief rule applies only to allocated area rows |
| `client-voice-spine/ecommerce/{good,contradict-fact,equivalent-fact,omit-fact}/03-review` | write-review-copy website | No | Reused because the review rule applies only to area rows and their omissions |
| `client-voice-spine/website/*` (happy, neutral, no-voc, refine, repair, rewrite, stop, …) | writer, verify | No (`happy` summit spec: "area_facts not allocated") | Reused: the paragraph and both lane lines act only on `area_facts` rows |
| `client-voice-spine/review/website` | write-review-copy website | No | Reused: same reason |
| `composition-spine/recordings/write-content` | write-batch writer | No (matches only in instruction text) | Reused: same reason |
| `writer-proof/recordings/writer` | write-batch writer | No | Reused: same reason |
| `apply-change-routes/recordings/write-content` | write-content apply-change | No | Reused: same reason |

The ecommerce inventory was checked against the committed stage metadata, handoffs and unit specs in `check review-b-ecommerce-inventory: 0 implementation/check-review-b-ecommerce-inventory-1795121560655-1142987.log`.

Note for review: the design names only S5 and S6 for the re-record. `local/recording/review` also reviews S4 specs with `area_facts` rows, and the same `capture-local.ts --case local` run re-records it, so the draft leaf covers it with no extra run.

## Planning-era runs

`research-route-before` was red twice at plan.synthesis for setup causes. The first run had a bare path (filter did not match). The second ran before `bun install` (`Cannot find package 'js-yaml'`). The leaf diff was empty. After setup it was green: `check research-route-before: 0 .../check-research-route-before-1795121202117-1018632.log`.

## Tests

No test was written or changed (D5, design: no test pins the new wording). No `Test-Change` trailer is needed.

Known limitations: the tie on a real run is unproven (C4). The writer-brief paragraph's wording is the worker's, checked by A against Q2 a-g by meaning.
Unverified criteria: C4's choice, by design. It is read by the reviewing seat, not tested.
