# Sub-brief 4 — host-version-floor U4

## 1. Goal

Land the real-transcript fixture and prove all four brief done-criteria in `.claude/hooks/tests/pretool-skill.test.ts` (plan D9, D10). Two files: one new fixture, one existing test file.

## 2. Acceptance criteria (done-criteria → proof)

1. Below floor refused, reason names running version and 2.1.280: fixture stamped `2.1.279` → `runGuardedSkill` exits 2, stderr contains `host-version-below-floor`, `2.1.279` and `2.1.280`; guard-decision record has `decision: 'block'`, `reason: 'host-version-below-floor'`, `slot_claimed: false`.
2. At and above floor pass: fixture stamped `2.1.280` and `2.1.281` → exit 0. (Verbatim fixture carries `2.1.289` on stamped lines — the verbatim run also proves newer.)
3. Unstamped lines skipped, latest stamp wins: the verbatim fixture already has unstamped `queue-operation`/`atis-latch`/`last-prompt` lines at indexes 0,1,9,16,17; append one synthetic unstamped line (`{"type":"queue-operation"}`) after the last line and still exit 0. A copy with every `version` field deleted → exit 2, `host-version-unreadable`, stderr contains `could not be read`.
4. Single constant: no test needed beyond the code review — `HOST_VERSION_FLOOR` is defined once; do not test string literals.
5. Deliberate break (standing design): one unit test — `evaluateHostVersion('2.1.279', 'fixture', '2.1.279')` returns `allow: true`, proving lowering the comparison one patch flips the below-floor case. Import from `../infrastructure/effort-guard`.
6. Existing test updates (expected reds from U3): `noentry` fixture bump `'2.1.276'` → `'2.1.280'` (it asserts an *allow*, so its stamp must be at floor — old stamp now correctly blocks, which is the new behavior being added); `notranscript` test — retitle to refuse wording, expect exit 2 + `[tamdoma][BLOCK][host-version-unreadable]` instead of the previous allow assertions.
7. All new hook tests use the existing `runGuardedSkill`/`writeFile`/tempRoot helpers inside `describe('pretool-skill-resume-gate')` and read the fixture from `sourceRoot` — never mutate the checked-in fixture.

## 3. Read-first

- `.claude/hooks/tests/pretool-skill.test.ts` — `runGuardedSkill`, `writeTranscriptFixture`, `readGuardDecisions`, `expectGuardBlock`, `resetFixture`, `sourceRoot`/`tempRoot` — copy their exact patterns
- Fixture source (host FS): `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/53b5c1e7-812e-4424-9ffd-00f8795e59fd.jsonl` — take **lines 1–20** (Skill tool_use at line index 19), verbatim
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- New file `.claude/hooks/tests/fixtures/host-version-floor/parent-transcript.jsonl` — `head -n 20` of the source, byte-verbatim.
- In test: `const FIXTURE = path.join(sourceRoot, '.claude', 'hooks', 'tests', 'fixtures', 'host-version-floor', 'parent-transcript.jsonl')`. Variant writer: parse each line to JSON, set `version` on lines that have the field (variant), delete it (no-stamp variant), or keep verbatim, write joined lines to `tempRoot` under `.temp/transcripts/host-floor-<name>.jsonl`, pass absolute path as `transcriptPath` to `runGuardedSkill('test-resume-gate', HANDOFF_REL, { sessionId, toolUseId, transcriptPath })`.
- Owned paths: the fixture file and `pretool-skill.test.ts`. Shared test resource: fixture used only by this file. Prerequisites: U1–U3 landed.

## 5. Do-not, reasons and exceptions

- Do not touch hook source files — all criteria are already implemented; this unit is proof only.
- Do not weaken or delete other assertions; the two `noentry`/`notranscript` edits are the only sanctioned existing-test changes (cited reason in criterion 6).
- Do not truncate or sanitize the fixture differently — design mandates verbatim lines 1–20.
- Any conflict: return a mismatch with evidence; exception is a revised brief from A.

## 6. Ordered steps

1. Write the fixture via `head -n 20`.
2. Update `noentry` and `notranscript` (criterion 6).
3. Add the new tests (criteria 1–3, 5).
4. `bun install` if needed; run `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` — must be fully green.
5. Commit both files. Commit message MUST end with trailer: `Test-Change: .claude/hooks/tests/pretool-skill.test.ts added host-version-floor tests and updated noentry/notranscript expectations for the new floor check; no other existing expectation changed` (rule: file is matched by `src/test-files.ts`).

Advisory size: 2 files, under 20 turns.

## 7. Commands

```bash
AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

`pretool-skill.test.ts` fully green including the new tests; changed-tests command passes; trailer on the commit. Report commit ID + test counts.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
