# Brief 6b (U6b): spine and voice replay tests on the new recordings

## 1. Goal

Turn the recordings A captured live (research C1/C2, website C3, landing C4) into replay tests, so the spine proves stage 2 (research) for real and stage 3 carries the research file. Plan decisions D11, D12, IN2, IN5. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/client-research/voc-research-step/plan.md`.

## 2. Acceptance criteria

1. `client-voice-spine.test.ts` stage 2 replays `fixtures/client-voice-spine/research/{build,reuse,refresh,empty}/` (D12):
   - `checkChildTier` proves `claude-opus-5-5`/`medium` from each child transcript.
   - The real check script (`.claude/skills/write-research-voc/scripts/check-voc-research.ts`) returns `usable` on build and refresh `research-after.md`, and `empty` on the empty `research-after.md`.
   - Each recorded handoff's `outputs.business_paths` is admitted by the real validation (`classifyDeclaredBusinessPath` or the validator stage 1 already uses) against the real SKILL `produces`.
   - The empty recording has no entry tagged `source_tag: client`, and every `sources_tried` row has a non-empty `reason`.
   - reuse: the child transcript has no Write or Edit tool call on `voc/research.md`, and `research-before.md` and `research-after.md` are byte-identical.
   - refresh: exactly one Write to `voc/research.md`, and it comes after the Bash call that runs the check script. `scope` differs between `research-before.md` and `research-after.md`.
   - The stage-2 `test.todo` (currently :353-355) is removed. The stage-3 todo text drops `voc-research-step` and keeps the other blockers.
2. Stage 3 gains a research entry from the website recordings:
   - happy: every unit's `source_paths` is `[<…>/brand/voice.md, <…>/voc/research.md]` (or approved-copy first when present, matching the recorded voice sources), the batch create lane emits it, and pretool-read allows `voc/research.md` under the batch window.
   - no-voc: prep halts with `NO_CUSTOMER_WORDS` and writes no spec.
   - no-voc-approved: specs carry `voc.research_path: null`, `source_paths` hold only voice sources, and the approval string appears in the prep log.
   - Existing stage 3/4 website tests keep passing on the re-recorded `website/happy`.
3. `landing-writer-voice.test.ts`, `website-writer-voice.test.ts` and the spine's `stage 4 write, landing (replayed)` block read the new session dir names (`landing/happy/01-research`, `02-copy-prep`, `03-copy-execution`, `04-copy-verify`) and add the landing no-voc cases. `no-voc` (empty research file) halts with `NO_CUSTOMER_WORDS` and writes no copy. `no-voc-approved` continues and logs the approval. Assert outcomes, not exact wording.
4. New `.claude/hooks/tests/research-voc-context.test.ts` (criterion 7): `write-research-voc` SKILL.md and its subroutines name no tool or connector (no `blepsis`, `claude-in-chrome`, `WebFetch`, `WebSearch`, `mcp__` in the body text), the context loads `_shared/libraries/r0-intel-method/voc-mining.md`, and voc-mining keeps its :76 rule (read the live file for its text). Use the existing context-loading helpers the other `*-context.test.ts` files use.
5. Regenerate `context-loading-coverage.md` (`bun run hooks:verify-libraries`, or the generator it names) and `checksums.json` (`bun .claude/hooks/scripts/generate-checksums.ts`) when they change.
6. `bun run hooks:selftest` green (paste the tail), `bun run hooks:typecheck`, `bun run hooks:parity`, `bun run contracts:verify` green.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/client-voice-spine.test.ts` (stage 1 and stage 3 for the helper style)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-research.ts`, `capture-website.ts`, `capture-landing.ts` (header comments describe the recording layout)
- `.claude/hooks/tests/fixtures/client-voice-spine/research/*/meta.json` and `scripts.json`
- `.claude/skills/write-research-voc/SKILL.md`, `scripts/check-voc-research.ts`, `_shared/libraries/r0-intel-method/voc-mining.md`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 0b, `.claude/skills/write-draft-landing-copy/SKILL.md` Step 2
- `.claude/workflow/scripts/lib/session-trace.ts` (`checkChildTier`)

## 4. Change list and interfaces

Owned paths: `.claude/hooks/tests/client-voice-spine.test.ts`, `website-writer-voice.test.ts`, `landing-writer-voice.test.ts`, `research-voc-context.test.ts` (new), the generated `context-loading-coverage.md` and `checksums.json`.

Prereqs: recordings committed by A at the lane HEAD you start from. Shared test resource: none (replay only).

## 5. Do-not, reasons and exceptions

- Do not edit or hand-patch any recording under `fixtures/client-voice-spine/`. A recording that does not show a required outcome is a mismatch: return the evidence (lesson 172). Exception: none.
- Do not run any capture driver, `claude -p` or browser command. Live runs are A's. Exception: none.
- Do not edit skills, blueprints, hooks or drivers. Earlier units own them. Exception: none; return a mismatch.
- An existing assertion changes or is deleted only when the new recording or a brief outcome contradicts it; name that source in the trailer. Exception: none.

Reasons restated: lesson 172, grant, unit ownership, test-change rule.

## 6. Steps

1. Read the recordings and list which outcome each one shows.
2. Stage 2 tests, then stage 3 research entry.
3. Landing and website voice test updates.
4. Context test.
5. Regenerate coverage and checksums. Run the commands in criterion 6.

Advisory size: under 50 turns.

## 7. Commands

Install first: `bun install --frozen-lockfile`.

Changed-test command:
`AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1 sh -c 'bun install --frozen-lockfile && bun run hooks:parity && bun run contracts:verify'`

Plus `bun run hooks:typecheck` and `bun test --isolate ./.claude/hooks/tests/<file>` (the `./` prefix is needed).

## 8. Done-when, evidence, report

One commit, repo style (e.g. `test(spine): stage 2 replays research recordings`), no co-author line. Every changed existing file under a test path gets a `Test-Change: <path> <source and reason>` trailer in the final trailer block, one per file, no blank line between trailers. Check with `git interpret-trailers --parse`.

Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <sha>
