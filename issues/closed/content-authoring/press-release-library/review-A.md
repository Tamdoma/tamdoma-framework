# Review A: press-release-library

Base: 20816b5b316de5a424eba23bb91363577a4fd98d
Reviewed head: bbccf9602 (write-content: press-release playbook library)
Diff: 2 files, +119 — new `.claude/skills/write-content/libraries/press-release/INDEX.md`, 3-line edit to `write-content/SKILL.md`.

## Verification evidence

- `bun run hooks:verify-libraries` — PASS (85 skills classified).
- `bun run contracts:verify` — ok (warnings are pre-existing, in unrelated `test-audit-backlink-portfolio`).
- `bun run hooks:parity` — 36 pass, 0 fail.
- Referenced paths resolve from the library dir: `../../../_shared/libraries/humanizer-contract/INDEX.md`, `digital-pr-angles/`, `digital-pr-angle-library.md`, `digital-pr-proof-ledger.md` all exist.
- All 11 cited humanizer rule IDs exist in the contract INDEX (`chatbot-artifacts` … `voice-and-rhythm`).
- `digital-pr-angle-library.md` §4 = Angle scoring matrix, §6 = Kill rules; proof-ledger contains the source-hierarchy section. Citations accurate.
- `libraries.optional` is schema-declared (`skill.schema.yaml`: array of path strings); `scan-context-loading.ts` ignores it, so no orphan failure. Matches plan D4.
- Port fidelity: kept sections (failure modes, Rule Zero, Steps 1, 3, 4, 6, 7) match INTAKE.md source verbatim; Step 2 keeps the seven factors + tension and adds the angle-library pointer; Step 5 replaces the four AI-tell pattern lists with the rule-ID pointer while keeping the rewrite loop, don't-over-edit, format exceptions, and dash scan. No rule lists restated — done-criterion 1 satisfied.
- SKILL.md names the library twice: frontmatter `optional:` and Step 2 bullet — done-criterion 2 satisfied.

## Findings

None.

Notes (not findings):
- Plan/brief wrote the shared-library path as `../../_shared/...`; implementation used `../../../_shared/...`, which is the correct depth from `libraries/press-release/`. Deviation from plan text, correct against reality.
- The Step 2 bullet is a sentence rather than a bare path like its siblings; it names the library for press-release units, which is what the criterion requires.
- No report file in the issue dir; brief §8 report content was not material to verification since all checks reproduce green.

## Verdict

ready

## Merge evidence (slot A)

Rebased `bbccf9602` onto `origin/main` `a06ed8d50` cleanly → head `adc714582`. AKROGON_BASE refreshed to `a06ed8d50d1bbd5dbc34d6e13bbc614b987c881a`.

- `bun run hooks:parity` — 36 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing warnings in unrelated `test-audit-backlink-portfolio`).
- `test` (parity + contracts) — green.
- `test_changed` with refreshed AKROGON_BASE — green.
- `bun run hooks:selftest` — 1455 pass, 0 fail.
