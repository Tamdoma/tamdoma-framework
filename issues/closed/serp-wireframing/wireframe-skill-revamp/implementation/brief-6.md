# Brief 6: U6 reader shapes, scripts and gate for the loose-judgment amendment

Worktree: `/home/ivan/.akrogon/worktrees/framework/wireframe-skill-revamp-u6` (detached at lane HEAD 17590b7b7b, which holds A's amended tests). Wave 4, parallel with U7 (prose) and U8 (capture driver). No shared test resource.

## 1. Goal

Make the shared reader, the `arch-create-wireframe` scripts and the gate match the operator amendment (plan `## Amendment: loose judgment (2026-11-17)`, AM1-AM4, AM8). Thin reads become notes and units. Each card and read page brief records the model's evidence call with a rationale. Borrowed bans become sidecar picks from a candidate list. The hero and excerpt refusals go. No script reads directive, resolution-brief, topic or rationale wording beyond resolving references.

## 2. Acceptance criteria

1. These pass: `[wf-c2]`, `[wf-c3]`, `[wf-c4]`, `[wf-c4a]`, `[wf-c5]`, `[wf-c11]`, `[wf-c12]`, `[wf-c7]`, `[wf-c9]` in stage 6, all of stage 5 including `[we-c5]`, and the reader test `wireframe.test.ts`. The recorded cases (`[wf-c1]`, `*-recorded`, `[wf-c5a]`, `[wf-c5b]`, `[wf-c6a]`, `[wf-c8]`, `[wf-c10]`) stay red until A re-records. That is expected.
2. Reader `.claude/skills/_shared/libraries/wireframe/wireframe.ts`:
   - `export type Call = { use: 'sections' | 'facts_only'; rationale: string }`. `rationale` uses the existing `text` shape, which already refuses blank strings.
   - `Card` gains required `call: Call`.
   - `Evidence` read branch gains required `call: Call`: `{kind: 'read'; read; call; borrowed_from?}`. The facts_only branch is `{kind: 'facts_only'; reason: 'captcha_skipped' | 'unread' | 'no_read'}` with no `read` and no `thin`.
   - `Sidecar` gains required `borrowed_bans: { route: string; topic: string; rationale: string }[]`.
   - `ProhibitedTopic` gains optional `rationale: string`, set on borrowed bans only.
   - `RouteFactsPage.evidence` is route facts' own evidence type. Route facts never carry `call`, which only cards and page briefs carry. Split the type if needed. Do not make `call` optional on page briefs.
3. `plan-units.ts` (AM1):
   - Every read used by a scope page is a unit, thin or not.
   - A page with its own saved read gets `{kind: read, read}`.
   - The unit input gains `usable_page1: <n>` from `reads.yaml`.
   - For every page with its own saved read, in route order, print `READ_NOTE <route> <read> usable_page1 <n>`.
   - `facts_only` reasons are only `captcha_skipped`, `unread` and `no_read`.
4. `check-prep.ts` prints only `DISCLOSURE_TEXT_MISSING` and `OVERRIDE_STALE` lines and never reads the thin flag. Update its header comment.
5. Assembly (AM2, AM3, AM4):
   - A read page brief's `evidence` copies its card's `call`. A geo page copies its parent read's call.
   - A `facts_only` call gives that read's pages facts-only sections: locks and client facts only, no consensus or rare topics, `word_ceiling: null`.
   - Remove the hero skip, so `heading_directive` comes from the first hosted topic on any section.
   - Remove the share threshold for borrowed bans. Each sidecar `borrowed_bans` pick becomes `{topic, reason: 'punished', source: 'counts.yaml#<reads joined by ,>', counts: {banning_pages, read_pages}, reads, borrowed: true, rationale}` on that route's page brief, and assembly prints `BORROWED_BAN <route> <topic> <n>/<m>`.
   - A pick that is not a candidate exits 1 before any write. The message names the sidecar file and `borrowed_bans[<i>]`.
6. New `scripts/borrow-candidates.ts --evidence E [--defaults <json>]`, in the `runEvidenceCli` style:
   - It prints one `BORROW_CANDIDATE <route> <topic> <banning_pages>/<read_pages> <reads>` line per candidate, where `<reads>` is the banning reads sorted and joined by `,`.
   - A candidate is a `captcha_skipped` or `unread` page together with a topic that `counts.yaml` marks `punished` for at least one own-read page of the same stem. `read_pages` is the stem's own-read page count. Keep today's exclusions: lock keys, and operator banned or required topics.
   - Sort lines by route, then topic.
   - One exported candidate function, in `wireframe-scripts.ts` or a module beside it, serves this script, assembly and the gate. Move today's inline loop in `assemble-wireframes.ts` (lines 188-206) into it.
7. Gate `verify-section-traceability.ts`:
   - Remove `HERO_DIRECTIVE`, `EXCERPT_COPIED` and the `copied` check.
   - Add one check: each sidecar `borrowed_bans[i]` that is not a candidate gives `SOURCE_UNRESOLVED: <route> borrowed_bans[<i>]: <topic> is not a borrow candidate`.
   - Cards and page briefs get key checks only, through the reader. Nothing compares wording.
8. Defaults: remove `excerpt_match_chars` from `data/wireframe-defaults.json` and from `DEFAULTS_SHAPE` in `wireframe-evidence.ts`. Keep `thin_min_usable_page1`, which `build-digests.ts` and the stage 5 `THIN` note still use.
9. `bun run skills:typecheck`, `bun run hooks:typecheck` and `bun run contracts:verify` exit 0.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/wireframe-skill-revamp/plan.md`: `## Amendment: loose judgment (2026-11-17)`, then Interfaces and D4, D7, D8, D14 for context.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/wireframe-skill-revamp/design.md`: "Binding decisions, verbatim: loose judgment (2026-11-17)" L1-L6.
- `.claude/hooks/tests/ia-spine.test.ts` lines 3490-3760 (helpers `writeCards`, `writeSidecars`, `punish`, `borrowCandidates`) and the cases `[wf-c2]`, `[wf-c3]`, `[wf-c5]`. These are the exact contract. Do not edit.
- `.claude/skills/_shared/libraries/wireframe/wireframe.test.ts`.
- `wireframe.ts` lines 55-180, `plan-units.ts`, `check-prep.ts`, `assemble-wireframes.ts`, `verify-section-traceability.ts`, `wireframe-scripts.ts`, `wireframe-evidence.ts` (`DEFAULTS_SHAPE`, `runEvidenceCli`).

## 4. Change list and interfaces

Owned:
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` and `.claude/skills/_shared/scripts/read-wireframes.ts` (the latter only if a type change needs it);
- `.claude/skills/arch-create-wireframe/scripts/*`, with new `borrow-candidates.ts`;
- `.claude/skills/arch-create-wireframe/data/wireframe-defaults.json`;
- `.claude/skills/arch-create-wireframe/verification-gates.json`, only if needed.

Nothing else.

Shapes are in criteria 2-6. Output lines tests read: `READ_NOTE`, `BORROW_CANDIDATE`, `BORROWED_BAN`, `FACTS_ONLY`, `CHANGED` and `NEW`. Keep the existing ones unchanged. Determinism rules from brief-2 still hold: no dates, stable order, byte-identical reruns.

## 5. Do-not, reasons and exceptions

- Do not edit any test file (`*.test.ts`, anything under `test/`, `tests/` or `fixtures/`), including `test/section-traceability/`. A regenerates those fixtures after you land. If a planned test is wrong or stays red with correct code, return a mismatch with the output and the smallest brief correction.
- Do not edit SKILL.md, kit, subroutines, libraries or `arch-template-build-batch` (U7), or the capture driver (U8).
- Do not add a share threshold, a wording match or a length check on any brief or card text (design L1, L4).
- Do not leave `thin` as a route-facts reason or as a compat branch. Strict keys refuse old files on purpose (D21).
- No broad try/catch, no fallback values, no silent skips. Errors name the file and field. Exit codes: 0 ok, 1 refusal or FAIL, 2 usage.
- Do not call DataForSEO or any paid service.

Reasons and exceptions: tests are A's locked contract, the other paths belong to parallel units, and wording checks are what the operator removed. The only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`. Read section 3. Run the stage 6 command once to see the reds.
2. Reader shapes (criterion 2), then the reader test.
3. Defaults (criterion 8), then `[we-c5]`.
4. `plan-units.ts` and `check-prep.ts` (criteria 3, 4), then the prep parts of `[wf-c3]`.
5. The candidate function and `borrow-candidates.ts` (criterion 6), then assembly (criterion 5), then `[wf-c3]` and `[wf-c5]`.
6. The gate (criterion 7), then `[wf-c2]` and `[wf-c5]`.
7. Run section 7 until green. Run `bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` once and report its output. It is expected red on the old fixtures. Commit once: `feat: make thin reads and borrowed bans model calls in the wireframe scripts`. No co-author line.

Advisory size: about 9 files, under 45 turns.

## 7. Commands

- `akrogon run-check --name u6-stage6 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "stage 6"`
- `akrogon run-check --name u6-stage5 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "stage 5"`
- `akrogon run-check --name u6-reader -- bun test --isolate ./.claude/skills/_shared/libraries/wireframe/wireframe.test.ts`
- `akrogon run-check --name u6-typecheck-skills -- bun run skills:typecheck`
- `akrogon run-check --name u6-typecheck-hooks -- bun run hooks:typecheck`
- `akrogon run-check --name u6-contracts -- bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-9 hold on your commit, with stage 6 red only on the recorded cases in criterion 1. Cite each `check <label>: <exit> <path>` line with a short excerpt listing the stage 6 pass and fail names. Include the fixture runner output from step 7.

Return the commit id and fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results with check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
