# Leaf Review: area-facts-in-context, slot C (2026-11-19)

Disagreements only. All framework facts **[repo-verified, 2026-11-19]** on `main` (`9a0712d9a`).

---

## Leaf 1: `area-facts-tied` (`area-facts-tied-to-topic`)

1. **Done-criterion 2 names a test file and a `merge_checks` command — and names the wrong verify stage.**
   - *Evidence:* `slots/leaf-drafts/area-facts-tied/area-facts-tied-to-topic/brief.md:14` names `` `hooks/tests/research-route.test.ts` `` and `` `bun run framework:verify:cheap` ``. Violates the criterion rule ("no criterion names a test file, assertion, count or merge_checks command"). Factually, `package.json:183` (`framework:verify:cheap`) does **not** run `hooks:selftest`; `research-route.test.ts` runs under `framework:verify:core` (`package.json:184`).
   - *Line change (`area-facts-tied-to-topic/brief.md:14`):* Replace ``Proof: the reviewing seat reads the diff; `hooks/tests/research-route.test.ts` still passes under `bun run framework:verify:cheap`.`` with:
     `Proof: the reviewing seat reads the diff and the existing location-page input-contract check passes.`

2. **Done-criterion 4 omits the writer's evidence and the reviewer's model choice.**
   - *Evidence:* `area-facts-tied-to-topic/brief.md:16` says who decides ("the writer's choice") and where recorded ("in the page and under Open in Handoff Notes"), but omits **on what evidence** (stated in `design.md:33` as "on the spec's rows and the page's topic", required by `standing-design.md:11`). It also omits the review lane's model choice (steps 8 and 12: whether a passage ties an area row or an omission is a brief miss).
   - *Line change (`area-facts-tied-to-topic/brief.md:16`):* Replace the first sentence with:
     `4. Model choice, stated unproven: whether a writer ties or leaves out a given row is the writer's choice on the unit spec's inputs.area_facts rows, main topic, section briefs and business records, recorded in the page body and under Open in Handoff Notes; whether a review pass ties, removes or accepts an omitted row is the reviewer's choice on the page, its unit spec and Handoff Notes, recorded in ## Edits and ## Handoff Notes.` (Keep the second sentence as written.)

3. **`origin: folder` rows have no `id` field.**
   - *Evidence:* `area-facts-tied-to-topic/design.md:19` (Q2) requires `"its id and a short reason go under Open in Handoff Notes"` while binding `"research and folder rows"`. Verified at `.claude/skills/write-content/scripts/allocate-area-facts.ts:15` and `.claude/skills/write-content/kit/contracts.md:141-146`: `origin: folder` rows have only `{ origin: 'folder', place, text, source_path }` and **no `id`**.
   - *Line change (`area-facts-tied-to-topic/design.md:38`, under Owned surfaces for `writer-brief.md` § 5):* Add after "It restates no sourcing rule.":
     `For an origin: folder row (which has no id field per kit/contracts.md:141-146), the Open entry names its place and source_path.` (And align `forks/tie-rule.md:35` if amended.)

4. **Open for the plan in `design.md:44` is settled from code now.**
   - *Evidence:* Tested directly on `main` from the framework repo root with **no consumer workspace**:
     - `bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1 .claude/hooks/tests/fixtures/client-voice-spine/local/recording/05-s5-write-1/handoff.json --page 1..10` exits 0 and emits `## Library: libraries/writer-brief.md` + `units/core-homepage` + `units/service-page` on `--page 2` and `units/location-page` + `units/core-contact` on `--page 3`.
     - `bun .claude/skills/_shared/scripts/inject-context.ts write-review-copy .claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/handoff.json website --page 1` exits 0 and emits `## Subroutine: lanes/website` on `--page 1`.
   - *Line change (`area-facts-tied-to-topic/design.md:44`):* Replace the `Open for the plan:` sentence with:
     `Render proof inputs (settled): inject-context.ts --render meta-batch-slot-1 .claude/hooks/tests/fixtures/client-voice-spine/local/recording/05-s5-write-1/handoff.json --page 2..3 (writer-brief.md and location-page/service-page) and inject-context.ts write-review-copy .claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/handoff.json website --page 1 (lanes/website); both run from the framework repo root with no consumer workspace.`

---

## Leaf 2: `waiting/local-recording-tie-rerecord`

5. **Done-criterion 1 cannot pass within the leaf's ownership (`capture-local.ts` does not write a grant to `meta.json`).**
   - *Evidence:* `waiting/local-recording-tie-rerecord/brief.md:13` requires ``its `meta.json` naming the grant, the source revision and each session's cost; no recorded file is hand-patched``. Verified in `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts:628-645` (`writeRecording`) and `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/meta.json:1-11`: `meta.json` writes `case`, `capture_command`, `source_revision`, `recorded_at`, `claude_version`, `parent`, and `sessions[].total_cost_usd`, and has **no grant field**. `design.md:13` does not own `capture-local.ts` and forbids hand-patching recorded files.
   - *Line change (`waiting/local-recording-tie-rerecord/brief.md:13`):* Replace with:
     `1. The local recording holds one capture made at a source revision that contains area-facts-tied-to-topic, its meta.json recording the capture command, source revision, date and each session's cost, with the covering grant named in the implementation report; no recorded file is hand-patched.`

6. **Done-criterion 2 names a test file and a `merge_checks` command — and names the wrong verify stage.**
   - *Evidence:* `waiting/local-recording-tie-rerecord/brief.md:14` names `` `local-area-facts.test.ts` `` and `` `bun run framework:verify:cheap` ``. Violates the criterion rule; factually, `package.json:183` (`framework:verify:cheap`) runs neither `client-voice-spine` nor `local-area-facts` (both run in `framework:verify:core`, `package.json:184`).
   - *Line change (`waiting/local-recording-tie-rerecord/brief.md:14`):* Replace with:
     `2. The existing local-area-facts replay suite passes on the new recording, with any expectation the new instructions make false deleted with its reason (standing design).`

7. **Done-criterion 3 omits the S4 specs and S6 review log from the reviewing seat's evidence.**
   - *Evidence:* `waiting/local-recording-tie-rerecord/brief.md:15` tells the reviewing seat to read only "the re-recorded S5 pages and S6 `review/after` pages". Without reading `snapshots/s4/unit-specs/*.yaml` (`inputs.area_facts`) and `review/log.md` (`## Edits`), the reviewing seat cannot know which assigned rows (including `origin: folder` rows without an `id`) were left out or what S6 changed.
   - *Line change (`waiting/local-recording-tie-rerecord/brief.md:15`):* Replace the first sentence with:
     `3. Model choice: the reviewing seat reads the re-recorded S4 unit specs (inputs.area_facts), S5 pages, S6 review/after pages and S6 review/log.md, and records in its review for each used area row whether it bears on the page's main topic and why, and for each left-out row whether it is named (by id, or place and source_path for a folder row) under Open in Handoff Notes.`

8. **Minor metadata/arithmetic mismatches in `waiting/local-recording-tie-rerecord`.**
   - *Evidence:*
     - `waiting/local-recording-tie-rerecord/design.md:15` cites `"last recorded cost $8.55 across 7 sessions (meta.json, 2026-10-09)"`; exact sum of `sessions[].total_cost_usd` in `local/recording/meta.json` is **$8.57** (`8.5710`). (Wall time `28.3 min` is exact: `1699171 ms = 28.32 min`.)
     - `waiting/local-recording-tie-rerecord/state.yaml:6` has `sources: []` instead of `["Tamdoma/tamdoma-framework#724"]` (unlike `area-facts-tied-to-topic/state.yaml:7`).
   - *Line changes:*
     - `waiting/local-recording-tie-rerecord/design.md:15`: `$8.55` -> `$8.57`.
     - `waiting/local-recording-tie-rerecord/state.yaml:6`: `sources: []` -> `sources: ["Tamdoma/tamdoma-framework#724"]`.
