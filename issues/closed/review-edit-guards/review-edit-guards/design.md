# Design: review-edit-guards

## Binding decisions, verbatim

### Seed decision #808 (issues/chart/one-home-per-fact/forks/seed-808.md)


## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#808, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Review guards (issues/chart/one-home-per-fact/forks/review-guards.md)


A's pick under autopilot, 2026-11-22, by signposts 3a and 4a. Proposed final shape, checked by B and C before it stands.

- Q1 (a), website lane. `record` also hashes every file under the workspace's `deliverables/` outside the target, the workspace's `context/`, and `.spec/shared/business/`, all found from the target's layout with no new input; `check` reports each changed, added or removed file as `REVIEW_EDIT_FINDING input_changed <path>` and exits 1. No git mode. Rejected: (b) against 4a, and noted for hook-guards as caller-unbound windows and unchecked Bash writes.
- Q2 (a). One predicate module exports whether a section has body text beyond heading lines, `---` lines and HTML comments; `check-writing-pages.ts` `structureIssues` and `check-review-edit.ts` (website lane, after state) both import it, the review reporting `REVIEW_EDIT_FINDING section_blank <page> <id>`. Page-data-by-script's check mode adds the composition rule later; `blankShownCovered` is never copied. Rejected: (b) leaves a writer's own heading-only section open and splits the rule; (c) passes on a first walk.
- Q3 no. The leaf reads nothing `page-data-derivation` produces; the overlap on `check-review-edit.ts` is merge order only, and page-data-by-script's `## Off route` "ordered after" reads as merge order (B,C).
- No guidance change: the review already holds "the only place copy is edited", so the check enforces an existing rule and no recorded stage's input changes.
- Off route: the landing, pitch and satellite lanes' scope, not inspected and not in the seed's reproduction.

### 2026-11-22 correction after the final-shape check (../slots/final-shape-B.md D1, ../slots/final-shape-C.md 4)

A's corrections under autopilot:

- Q1 scope cut. Buffalo ran other skills beside a website review on 2 of 12 runs (SEO planning wrote `meta-mapping.md` during review `353019af`; compositions wrote `templates/industry.json` during review `2dd69f69`) (B D1), so hashing sibling `deliverables/` or the business folder fails valid work and a hash cannot tell who wrote a file. The check hashes only files no other skill writes during a review: the unit specs named by the target manifest's `spec_path` rows (written only by write-content prep), and, when `--units` is set, every writer page in the target that is not selected (C 4). `REVIEW_EDIT_FINDING input_changed <path>` stays. A record missing the hash map is an error, never a skip; the replay in `client-voice-spine.test.ts` gets its before record from the real `record` command over the recorded pre-review tree, never a hand-patched recording (Open for the plan: where that tree is).
- The out-of-folder write in #808 (the reviewer editing `meta-mapping.md`) moves to hook-guards: a declared-output window admits a worker's Write or Edit only when the window's `SkillDispatch.agent_id` is the caller (`validateWritePath`, B D1 (b)). That repairs a safety guard whose stated purpose is "a fork writing outside its declared outputs", which signpost 4a keeps. Recorded in hook-guards INTAKE.md `## Agent findings`. Bash writes stay open (stated limit).
- #808's completion owner is the hook-guards leaf that binds windows to callers; this chart's leaf delivers the emptied-section half and the spec and unselected-page hash and carries no source.
- Q2 and Q3 stand.

Charting observation 2026-11-22, A: `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t review` on framework main 9c9a9f63d7, local shell, no credential: 39 pass, 0 fail; test (c) runs `recordLane` over the recorded `before/` and `after/` trees and `compareLane` finds no change. Limits: today's replay only; the new hash's spec path resolution in those trees is open for the leaf's plan.

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md "Most important", C2, G1 to G4; ../slots/leaves-review-C.md 1)

A's corrections under autopilot. They replace the hash set and the #808 ownership of the correction above.

- Caller binding does not stop #808 (B). In Buffalo review `2dd69f69` the review worker `agent-a2de8b63c8ef432e1` made 82 Bash calls, 3 Agent calls and no Write or Edit, and changed `meta-mapping.md` through Bash at 22:28:20 UTC (A checked the subagent transcript, 2026-11-22). `validateWritePath` sees Write and Edit only. A hash taken at `record` and compared at `check` sees a write by any tool.
- Hash set: the files the review reads as sources. These are the unit specs named by the target manifest's `spec_path` rows, every file under `.spec/shared/business/` (no Buffalo review changed it, 0 of 12, B C2), and the workspace `meta-mapping.md` while review rule 11 reads plan H1s. A change to any of them fails `check` with `input_changed <path>`. This fails Buffalo review `353019af`, where SEO planning rewrote the plan under a running review. A review that read a plan that changed under it is stale, so failing there is the right answer (B). The compositions write in `2dd69f69` (`templates/industry.json`) stays out of the set.
- The `--units` unselected-page hash is dropped (B G3). It would reverse `check-review-edit-selection.test.ts` "check under the same selection ignores sibling drift" (unit-inventory-reconcile, `c3102b97cd`) on no proof, and a second rewrite batch running beside a review would fail valid work.
- Paths resolve with `resolveRepoPathField` (`_shared/libraries/repo-paths/index.ts`), as `check-writing-pages.ts` and `unit-outcomes.ts` do (B G2). A named path that does not resolve is an error. A target with no `manifest.yaml` or no `spec_path` row hashes no specs.
- The shared module owns the section split as well as the body predicate, with the marker pattern from `_shared/constants/section-markers.json` (B G4).
- Committed replays that feed a recorded before record to the real `check` or `compareLane` are named in the leaf: `client-voice-spine.test.ts` (website and ecommerce), `website-rewrite.test.ts` and `local-area-facts.test.ts` (B G1, C 1). Each gets its before record from the real `record` over a temp project built from the recording's own trees, with no hand-typed hash and no paid re-record.
- #808's completion owner is review-edit-guards, which delivers both halves. The hook-guards finding stays as an observation for that chart's map, not as #808's owner.

### Signposts (issues/chart/one-home-per-fact/forks/signposts.md)


A's picks under full autopilot (signposts: A), 2026-11-22: 1a, 2a, 3a, 4a, 5a, 6a, 7a.

Reason: each pick removes a layer or a copy instead of guarding it, which is what the session goal ("as efficient, as cheap, and as fast as possible") and the eight locks saying "removing or simplifying a step rather than adding another check" ask for. Reading of "simplify" used in every chart (B S7): a check that runs at the boundary of the step that owns the rule and lets a later agent step, stored copy or full-site rerun be deleted counts as simplification; a check added on top of an unchanged pipeline does not. #804 (a browser look per template) and #795 (proof scripts) are locked additions and are charted as written.

Gives up: migration of in-flight sites, per-page review depth on every round, and repairs of hooks or gates whose layer is being removed.

Drops A would make: none.


Exclusions: the record amend skill (forks/record-route.md) belongs to record-amend-skill, the H1 path (forks/h1-home.md) to h1-from-seo-plan, and spec fact copies (forks/spec-copies.md) to specs-hold-no-copies. Binding declared-output windows to their callers is hook-guards' observation, not this leaf's. page-data-by-script's derivation check mode inside `check-review-edit.ts` belongs to its `page-data-derivation` leaf.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: each question here has one right answer, so scripts decide them all. They are whether a section has a body, whether a hashed file changed, and whether a path resolves. Criteria 1 to 3 are proven at the CLI boundary of the two checkers with hand-written negative inputs, and criterion 1 is shown red before the change. Criterion 2's change is made by a shell command, the tool the #808 reproduction used. Criterion 4 replays committed recordings through the real `record` and `check`. No model-facing input changes, so nothing is re-recorded and no paid call is made. The writer check and the review check share the one module (one rule definition).

## Leaf architecture

Owned:
- the new section module
- `check-writing-pages.ts` `structureIssues` (the blank finding and its split import the module)
- `check-review-edit.ts` (the lane record gains the input hash map, plus `recordLane` and `compareLane` website findings)
- the replays named under Changed state, which build their before records with the real `record`
- their tests

Interfaces:
- Each path resolves with `resolveRepoPathField` (`_shared/libraries/repo-paths/index.ts`), as `check-writing-pages.ts` and `unit-outcomes.ts` do.
- A target with no `manifest.yaml` or no `spec_path` row hashes no specs.
- `unit-outcomes.json` and `manifest.yaml` inside the target are not hashed. `supersedeReviewedPages` writes outcome records after the check, and batch-lane sync runs before the review.
- Spec writers (prep, its carry scripts, `batch-lane.ts reconcile`) all run before the review (`workflow/orchestrator/parallel.md` "Selected-page rewrite"). The rewrite recording's spec hashes are equal post-sync and post-review (slot B, 2026-11-22).

Changed state and consumers:
- The website lane record gains a field.
- Readers of the record:
  - `check-review-edit.ts check`
  - `hooks/posttool/skill-completion.ts` `supersedeReviewedPages` (reads the page `sha256` entries; the plan confirms it ignores the new field)
  - `client-voice-spine.test.ts` (website test (c) and the ecommerce rerun against `check.json`)
  - `website-rewrite.test.ts` (`check website --units` against `rewrite-before.json`)
  - `local-area-facts.test.ts` (`compareLane` against a recorded `before.json`)
- `check-writing-pages.ts` consumers (`content-writing-coverage.md`) read the same finding kind and text.
- `check-review-edit-selection.test.ts` "check under the same selection ignores sibling drift" stays as it is.

Exclusions:
- landing, pitch and satellite lanes (Off route)
- sibling deliverables other than `meta-mapping.md` (compositions wrote `templates/industry.json` during Buffalo review `2dd69f69`)
- unselected pages under `--units`
- any skill prose change
- `extract-template-family.ts`'s own body filter (page-data-by-script owns that file)

Open for the plan:
- Which recorded tree each replay builds its temp project from. `website/rewrite/` holds one final-state `artifacts/` tree, whose spec hashes equal the pre-review ones. `review/website/`'s specs sit under `website/happy/artifacts/`. The trees are taken from the recordings, never hand-patched.
- Whether any committed page uses a marker outside `section-markers.json`'s pattern (`check-writing-pages.ts` uses `[\w-]+` today), so the shared split changes no section's lines.
- Where `meta-mapping.md` sits relative to the target, taken from the workspace layout the lane already uses.
