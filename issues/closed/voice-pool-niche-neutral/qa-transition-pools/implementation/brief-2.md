# Brief 2: QA voice-pool guard tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/qa-transition-pools`. All paths below are relative to it. Brief 1 (data fix) lands first; this unit tests the fixed pools.

## 1. Goal

Add the four-part guard test per plan D5 covering C2 and C3: vocabulary scan, pool-depth assertion, per-QA generation check, and a negative case proving the scanner detects taint.

## 2. Numbered acceptance criteria

- B2.1: A pure scanner helper plus a test scans `transitions.json`, `banned-transitions.json`, and `universal-bans.json` for the 14 design terms as lowercase substring matches and fails naming file plus phrase plus term. Verification: green on the fixed pools.
- B2.2: A depth test asserts every `BRAND_ARCHETYPES` value has at least 26 `transitions.json` entries. Verification: green on the fixed pools.
- B2.3: A per-QA generation test calls `generatePersona` once per QA archetype via `archetype_override` with `site_type: local_qa` and asserts 7 signature plus 7 banned transitions with empty intersection. Verification: green; schema alone (minItems 5) would not catch a shortfall, so lengths are asserted exactly.
- B2.4: A negative-case test feeds the scanner a deliberately tainted inline phrase (e.g. one of the three removed trade phrases) and asserts detection. This is the fail-first evidence for the bug fix. Verification: passes, proving the scanner would have caught the original defect.

## 3. Read-first list

- `.claude/skills/arch-define-entity/test/generate-persona.test.ts` (copy `baseHandoff`/`runPersona` and existing `describe`/`test` style)
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts:12-30` (`BRAND_ARCHETYPES`), `:460-493` (`composeVoiceSeed` draw of 7 and 7)
- `.claude/skills/arch-define-entity/data/voice-pools/` (the three pool files under test)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Edit only `.claude/skills/arch-define-entity/test/generate-persona.test.ts`: add a pure helper (e.g. `findTradeVocabulary(phrases, terms)` returning matches) plus tests inside the existing suite style. Reuse `BRAND_ARCHETYPES`, `generatePersona`, `baseHandoff` from the test file.
- 14-term vocab list (lowercase substring, fixed): `homeowner`, `contractor`, `technician`, `tradesman`, `crew`, `jobsite`, `in field terms`, `choosing a fix`, `install`, `repair call`, `service call`, `patient`, `clinic`, `treatment`.
- Pool file shapes: `transitions.json` and `banned-transitions.json` are `{ _schema_version, entries: [{ phrase, archetype_affinity }] }`; `universal-bans.json` is `{ _schema_version, phrases: string[] }`. Skill dir constant in the test file is `.claude/skills/arch-define-entity` (suite runs from repo root).
- Preceding worker output: brief 1 rewrote the 12 tainted entries and deepened each QA pool to 26 unique phrases; verify counts from the live file rather than trusting this summary.

## 5. Do-not, reasons and exceptions

- Do not edit pool JSON, `generate-persona.ts`, or any other file: this unit is the test file only. Exception: none; a data defect found here returns a mismatch with evidence.
- Do not weaken existing tests or the 14-term list: criteria are locked. Exception: a revised brief from B.
- Do not use temp fixture files for the negative case: an inline tainted phrase keeps the test hermetic. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: test file only (data defects go back as mismatch, not silent fixes); no weakened tests or terms (locked criteria); no temp files (inline negative case).

## 6. Ordered steps

1. `generate-persona.test.ts` (B2.4 red-side proof first): write the scanner helper plus the negative-case test and run it to show the scanner detects the tainted inline phrase; paste the evidence.
2. `generate-persona.test.ts` (B2.1, B2.2, B2.3): add the live-pool scan, depth assertion, and per-QA generation tests; run the suite green.
3. `generate-persona.test.ts` (all): rerun the section 7 commands for final evidence.
- Advisory size: about 1 file and under 6 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Configured changed-test command (AKROGON_BASE supplied):

```sh
AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted check derived from repo tools (the real red/green evidence; the configured command does not exercise skill tests):

```sh
bun test ./.claude/skills/arch-define-entity/test/generate-persona.test.ts
```

Run both from the worktree (note the `./` prefix). Do not run the full suite; B runs it after the final unit.

## 8. Done-when, evidence and report

Done when B2.1-B2.4 hold with pasted negative-case detection evidence, the targeted suite green, and the configured command green. No end-to-end artifact beyond the edited test. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
