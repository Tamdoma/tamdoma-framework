# Brief 4: delete test-content-quality and its live references (U4)

## 1. Goal
Delete `.claude/skills/test-content-quality/` and every live reference to it, to the `content-quality-check` phase outside the blueprints, and to the meta-jargon contract. Plan decisions: D4, D13 and IN4. U1 has already moved `render-ready-core.ts` and `proper-noun-core.ts` into `.claude/skills/test-verify/scripts/` and added `check-writing-pages.ts` there. Use them and do not recreate them.

## 2. Acceptance criteria
1. `.claude/skills/test-content-quality/` no longer exists.
2. `.claude/skills/_shared/scripts/gate-repairs.ts` has no `'content-quality-check'` entry in `ROUTE_KINDS`. In `.claude/hooks/tests/gate-repairs-adapter.test.ts`, the `content-quality-check` cases (:111, :194-203, :530-614) target `content-writing-verify` with kind `violations` and assert the same behaviors. The route-table case at :111 is deleted because its route is gone.
3. `package.json` has no `test:content-quality` script (:32) and no `test:content-quality` token in `framework:verify:rest-a` (:164).
4. `.claude/workflow/scripts/contracts-verify.ts` drops its `test-content-quality` pin rows (:453, :468).
5. `.claude/workflow/scripts/run-batch-lane-trace.ts` is retargeted per IN4:
   - Its gate calls `checkWritingPages({contentRoot, manifestPath, properNounEvidencePath})` from `../../skills/test-verify/scripts/check-writing-pages` inside the consumer. It keeps the existing `runBun -e` subprocess style with the consumer's file path.
   - It writes `repairs.json` through `mapFindings('content-writing-verify', {...})`. Copy the envelope fields `content-quality-core.ts` `writeRepairs` used: one finding per page with findings, `kind` taken from the finding and `items` set to `check:detail`.
   - Its handoff `skill`/`phase` become `test-verify`/`content-writing-verify`, and the report and log dirs drop `content-quality`.
   - `MUTATION_LINE` becomes a heading `## TODO: confirm pricing` inserted before `<!-- METADATA -->`. The mutation description says it plants a leaked authoring label.
   - The clean gate expects pass and no repairs. The mutated gate expects exactly one repair for the target unit.
   - `check-batch-lane-trace.ts` types still hold.
6. The comment in `.claude/workflow/scripts/run-satellite-live-replay.ts:487-491` no longer says "meta-jargon". Describe the sentence as framework terms (SERP, conversion funnel). The code does not change.
7. Delete `.claude/skills/_shared/constants/meta-jargon-prohibitions.json`.
8. Docs:
   - `.claude/skills/write-content/SKILL.md` "Validation Contract" (:396-402): replace the three content-quality paragraphs with one sentence. It says written pages are checked by `content-writing-verify` (test-verify route `writing`), which runs `.claude/skills/test-verify/scripts/check-writing-pages.ts` for structure, section coverage, leaked authoring labels and proper-noun sources. Remove `pv-skip` and humanizer wording.
   - The render-ready note at :394 drops "no derived taxonomy particles". That rule is retired by checks fork Q2-2a.
   - `.claude/skills/write-content/kit/contracts.md`: at :261 the validator named becomes `check-writing-pages.ts` in test-verify. Delete the whole "Audience Language Contract" section at :452-460, including its `---` separator. Remove any remaining taxonomy-particle sentence in the render-ready contract section and keep the authoring-label part.
   - `.claude/workflow/patterns.md`: delete the "Writing Quality Check" section (:80 to the next `##`).
   - `.claude/docs/validation.md`: delete the "Content Quality Proper Nouns" section (:100 to the next `##`), or replace it with one line saying the proper-noun source check now runs inside `check-writing-pages.ts` (test-verify).
9. Tests:
   - Delete `.claude/hooks/tests/website-quality-specs.test.ts`. Its only subject is the retired vocabulary and meta-jargon checks.
   - `validate-handoff-schema.test.ts`: drop the test-content-quality rows (:1772-1782, the `'test-content-quality'` entry in the loop at :3825, and :4583-4584). The other rows stay.
   - `paths.test.ts:229,250`: use the sample `.temp/sample-tool` in place of `.temp/test-content-quality`.
   - `scan-skill-shape.test.ts:480-495`: replace the content-quality case. Use another real skill pair, or delete the case if its subject was only that phase.
10. Regenerate `.claude/hooks/tests/context-loading-coverage.md` with `bun .claude/hooks/tests/scan-context-loading.ts` (check its usage line for the write flag). The test-content-quality row disappears and no unrelated rows change. If unrelated rows do change, stop and report.
11. Run this grep:
    `rg --hidden -l -i -e 'test-content-quality' -e 'content-quality-check' -e 'meta-jargon' -e 'CONTENT_DEPTH_FLOORS' -e 'WRITE_TITLE_KEYWORD_MISSING' -e 'audience.language' -g '!.git' -g '!node_modules/**' -g '!issues/**' -g '!learnings/**' .`
    It may list only the three blueprints (U5 owns them), `client-voice-spine.test.ts` (U6 owns it), and recorded output under `.claude/hooks/tests/fixtures/**` or `.claude/workflow/scripts/fixtures/**` (transcripts, captures, recorded logs and artifacts).
12. `bun run hooks:typecheck` passes. All touched tests pass, plus `check-batch-lane-trace.test.ts`, `contracts-verify.test.ts` and `bun run contracts:verify`.

## 3. Read-first
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts:183-220` (the `writeRepairs` envelope), read before you delete it
- `.claude/skills/test-verify/scripts/check-writing-pages.ts` (U1's interface)
- `.claude/workflow/scripts/run-batch-lane-trace.ts:30-60` and `:640-800`, and `check-batch-lane-trace.ts`
- the files and lines named above

## 4. Changes
Owned paths (all of these):
- `.claude/skills/test-content-quality/`
- `.claude/skills/_shared/scripts/gate-repairs.ts`
- `.claude/hooks/tests/gate-repairs-adapter.test.ts`
- `.claude/skills/_shared/constants/meta-jargon-prohibitions.json`
- `package.json`
- `.claude/workflow/scripts/{contracts-verify,run-batch-lane-trace,run-satellite-live-replay}.ts`
- `.claude/workflow/patterns.md`
- `.claude/docs/validation.md`
- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-content/kit/contracts.md`
- `.claude/hooks/tests/{website-quality-specs,validate-handoff-schema,paths,scan-skill-shape}.test.ts`
- `.claude/hooks/tests/context-loading-coverage.md`

U1 must land first, which it has. No shared resource.

## 5. Do-not
- Do not edit the three website blueprints or `phase-decomposition-rules.test.ts`. U5 owns them.
- Do not edit `client-voice-spine.test.ts`. U6 owns it.
- Do not touch recorded fixtures. Recordings are never hand-patched.
- Do not run the live batch-lane trace (`run-batch-lane-trace.ts` without flags). It launches billed model sessions that the grant does not cover.
- Do not remove `content-writing-verify` from `ROUTE_KINDS`, and do not change its kinds. The gate-run-receipts replay depends on it.
- Do not edit `render-prohibitions` or U1's files except to import them.
- Return a mismatch with evidence if a live reader outside this list needs the deleted code. The exception is a revised brief.

Reasons and exceptions, restated: other units own those files. Recordings stay verbatim. Live runs are outside the grant. Receipts must stay valid. New readers need A's decision.

## 6. Steps
1. Read `writeRepairs`, then retarget `run-batch-lane-trace.ts` (criterion 5).
2. Delete the skill folder and the constants file, then fix gate-repairs and its test, `package.json` and contracts-verify (criteria 1-4 and 7).
3. Do the docs (criterion 8), the satellite comment (criterion 6), and the tests (criterion 9).
4. Regenerate the coverage report (criterion 10), then run the grep (criterion 11) and the commands (criterion 12).

Advisory size: about 18 files, under 70 turns.

## 7. Commands
```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun run hooks:typecheck
bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/paths.test.ts ./.claude/hooks/tests/scan-skill-shape.test.ts ./.claude/hooks/tests/check-batch-lane-trace.test.ts ./.claude/hooks/tests/contracts-verify.test.ts ./.claude/hooks/tests/gate-receipts-live-replay.test.ts
AKROGON_BASE=e8b66d89ce39562fb855543292d026f2d3cce298 sh -c 'bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when and report
Commit on your worktree's detached HEAD. Never add a co-author line. The commit ends with one `Test-Change: <path> <source and reason>` trailer per changed or deleted existing test file:
- `gate-repairs-adapter.test.ts`
- `website-quality-specs.test.ts`
- `validate-handoff-schema.test.ts`
- `paths.test.ts`
- `scan-skill-shape.test.ts`
- `context-loading-coverage.md`

Each source is the checks fork "Agreed without a question" (content-quality-check deleted, meta-jargon and depth floors removed), or for `paths.test.ts`, "sample name only, no expectation changed".

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
