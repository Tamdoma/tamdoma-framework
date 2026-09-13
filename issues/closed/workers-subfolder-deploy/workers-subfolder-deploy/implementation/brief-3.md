# Brief 3: validate-handoff-schema test updates

## 1. Goal

Update `.claude/hooks/tests/validate-handoff-schema.test.ts` for the renamed prep input. Plan D1 (manifest shape) verification.

## 2. Acceptance criteria

1. `prepDeployHandoff` (:1827-1860) and `canonicalCloudflarePrepHandoff` (:2500-2530) use `repo_subdirectory: '/'` instead of `root_directory: '/'`.
2. The config-relative test (:2199-2210) is reworked: `output_dir` is a required unclassed string; `repo_subdirectory` is an optional unclassed string in `manifest.optional` (not in the prep variant `required`). Rename the test to describe the new expectation.
3. The `deploy prep rejects an empty root_directory descriptor` test (:2248-2252) is deleted — plain optional strings get no manifest diagnostic; the empty-value halt is covered by deploy-core tests.
4. The `deploy prep accepts Cloudflare descriptor strings` test (:2225-2231) keeps passing; its `root_directory` diagnostic assertion becomes `repo_subdirectory`.
5. Suite green: `bun test .claude/hooks/tests/validate-handoff-schema.test.ts`.

## 3. Read-first

- `implementation/brief.md` and `../plan.md`.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — the four sites above.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — landed manifest (brief-1 output).
- `.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

One file: `.claude/hooks/tests/validate-handoff-schema.test.ts`. No interface changes; the manifest under test is already landed.

## 5. Do-not, reasons and exceptions

- Do not edit `validate-handoff-schema.ts` itself — the validator is correct; only fixtures/assertions change.
- Do not add a manifest-level empty-string test for `repo_subdirectory` — optional plain strings are not value-validated by design.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

Restated: test file only; conflicts come back to B as mismatches.

## 6. Ordered steps

1. Apply the four edits.
2. Run the targeted suite to green.
3. Changed-tests gate.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Changed-tests gate: `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Targeted evidence: `bun test .claude/hooks/tests/validate-handoff-schema.test.ts`

## 8. Done-when, evidence and report

All criteria green with pasted output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
