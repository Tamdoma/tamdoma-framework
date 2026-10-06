# Brief 1: regenerate-fixture.ts produces the replay canned set

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-canned-pins-u1`

## 1. Goal

Plan decision D1: the skill's regenerate script is the single producer of BOTH tracked canned-llm-output sets. Today it writes only the drip set; the replay set under `.claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/` has no producer. Extend it so a regenerate also rewrites the replay set from hand-written fixture-replay data.

## 2. Acceptance criteria

1. `bun .claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` run from the repo root rewrites `.claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/` so it holds exactly five `<sha256(template bytes)>.json` files, one per prompt template of write-satellite-publish-cadence, each with `model_used: "fixture-replay"`, `prompt_template` and `prompt_hash` matching the template.
2. Byte-identical output: after a regenerate, `git status --short` on `.claude/workflow/scripts/fixtures/satellite-update-replay/` is empty. The tracked replay files are byte-exact `JSON.stringify(value, null, 2) + "\n"` output of their parsed JSON — your generated content must parse to the same objects.
3. Stale cleanup: an extra file dropped into the replay canned dir is removed by regenerate (rm the dir or delete non-expected files before writing).
4. The existing drip canned set under the drip fixture keeps being written exactly as today — byte-identical tracked output (verified by the leaf, not you; do not change that code path beyond what's needed).

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-canned-pins-u1/.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` — the file you edit. `cannedSuggestions` at ~line 214-318 is the pattern to copy; the write loop follows it.
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-canned-pins-u1/.claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/*.json` — the five tracked replay canned files. Transcribe their `suggestions` arrays verbatim into a second `replayCannedSuggestions` object keyed by the same five template names.
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-canned-pins-u1/.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts` — the pin: C1 checks filenames + envelope fields, C2 pins suggestion content (counts, page ids, `cottonwood-plumbing.example` dilutor). Your transcribed content must satisfy it.
- The implement-issue skill's `ponytail.md` (minimum code, one check left behind).

## 4. Change list and needed interfaces

Owns: `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` only.

Changes:
- Add a `replayCannedSuggestions` object (same `as const` style) transcribing the five replay `suggestions` arrays verbatim from the tracked files.
- After the existing drip canned-write loop, `rmSync` the replay canned dir path `.claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output` (relative to repo root, matching how the script writes other repo-root-relative paths via `writeJson`), then loop the five templates writing `<promptHash>.json` envelopes there: `{ _schema_version: "1.0.0", prompt_template: template, prompt_hash: promptHash, model_used: "fixture-replay", suggestions: replayCannedSuggestions[template] }`. The template files and hash loop already exist — reuse the same loop variables/pattern.

No new interfaces. Unit ordering: none — this unit shares a wave with the verifier and package.json units; disjoint paths, no shared test resource.

## 5. Do-not

- Do not touch `run-fixture.ts`, `fixtures-verify.test.ts`, `run-satellite-update-replay.ts`, package.json, or any tracked canned JSON — other units own those. Return a mismatch instead.
- Do not change the drip `cannedSuggestions` content or the drip write loop.
- Do not add a config file, env flag, or abstraction. Hardcode the path constant like the script already does for `fixtureRoot`.
- Do not touch prompt template files.
- Do not commit anything under `issues/` — issue artifacts are outside the code tree.
- Exceptions: a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the five tracked replay canned files; transcribe each `suggestions` array verbatim into `replayCannedSuggestions` (order of keys per file: object key order does not affect JSON.parse equality — content must match semantically, keep field order anyway for review readability).
2. Add the rm + write block for the replay dir after the existing canned-write loop.
3. Verify: run `bun .claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` from the worktree root, then `git status --short .claude/workflow/scripts/fixtures/satellite-update-replay/` must be empty and `git status --short .claude/skills/write-satellite-publish-cadence/test/fixtures/` must be empty. Then `bun test ./.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts` must pass 17/0. Drop a junk file into the replay dir, regenerate, confirm it is gone.
4. Commit only `regenerate-fixture.ts` with a message like `test(cadence-canned): regenerate-fixture produces the replay canned set`.

Advisory: 1 file, under 15 turns.

## 7. Commands

Changed-test command (run in the worktree):
`AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76 bun run hooks:parity && bun run contracts:verify`

Plus your own evidence runs from step 3. Note `regenerate-fixture.ts` may take a few seconds (it rebuilds the whole drip fixture).

## 8. Done-when, evidence and report

Done when: criterion 1-3 verified by the step-3 runs with pasted outputs; the commit is made; report filled below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
