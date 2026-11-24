# Review guards

## Question

Q1. Where does write-review-copy's write scope get enforced, and over which files (#808)?
- (a) `check-review-edit.ts` `record` hashes the files the review must not change; `check` fails on any change.
- (b) A hook denies writes outside `deliverable_dir`.

Q2. Where does the emptied-section rule live?
- (a) One shared section-body predicate imported by `check-review-edit.ts` and `check-writing-pages.ts`.
- (b) Before/after `section_emptied` in `check-review-edit.ts` only.
- (c) Only page-data-by-script's check mode.

Q3. Is this leaf blocked by page-data-by-script's `page-data-derivation`?

### Carries

- Seed decision #808 (forks/seed-808.md). Signposts 3a, 4a.
- `write-review-copy/SKILL.md` Input: `outputs.deliverable_dir` is "the only place copy is edited" (the literal source of the scope rule).
- page-data-by-script forks/page-data-design.md correction Q4: its check mode runs inside `check-review-edit.ts`, website lane, and passes with no compositions.

## Findings

Merged notes F5, F6; rebuttals B (M1, 4, 5, 6), C (4, 5, 6).

- `recordLane` scans only the target; `sha256` is unused by `comparePage` (B M1); the write gate's window is not bound to its caller and Bash writes are not path-checked (B,C). `.spec/` is gitignored in consumer repos, so a git diff sees none of these files (B,C).
- Unit specs live under the workspace `context/`, outside `deliverables/` (B 4). Buffalo sibling deliverables: 1,075 files, about 137 MB; the review phase has no `parallel-with` (B 4).
- `check-writing-pages.ts` `structureIssues` passes a heading-only section (B,C).
- Charting observation 2026-11-22, A: a `bun -e` scan splitting each writer page on `<!-- section: id -->` and dropping heading lines, `---` lines and HTML comments: Buffalo writer pages 133 pages, 1,963 sections, 0 heading-only (matches C); framework `.claude/hooks/tests/fixtures/**/*.md` 130 pages, 548 sections, 0 heading-only (B counted 451 in client-voice-spine). Read only, no cleanup. Limits: shows the stricter rule passes today's real and recorded pages; does not prove every future writer section has a body.

## Taken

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
