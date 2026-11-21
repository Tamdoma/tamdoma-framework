# Implementation report: binding-form-rule

Slot A, serial-solo (single-unit wave per plan.md). 2026-11-21.

## Base and head

- Base (`AKROGON_BASE`): `45c0e04784eb0e6f1627c743f91f0a9be7fad71b` (origin/main, unchanged by refresh — rebase reported up to date)
- Committed head: `fe1369b88fa866a7e104441668274d5677351a38`

## Changed files

- `80f2245ce2` (tests, planning-era commit): 5 new action-check fixture cases (`form-optional-unshown`, `form-required-unbound`, `formless-link-unpaired-label`, `form-bound-unshown`, `form-shown-branch`), 2 new fixture components (`CompSectionFormRequired.astro`, `CompSectionFormCta.astro`), Buffalo `shown` edits in `form-unwired`/`marker-missing-submit` (`Test-Change` trailers), 1 new check-extracted-entries case (`form-optional-unshown`).
- `fe1369b88` (product): `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `isForm` moved inside the CTA rule and computed from `binding.shown` ∪ `binding.props` keys; the action/submit Props sweep hoisted out of `if (isForm)` and filtered to `props[name].required`; CTA-rule comment rewritten per contracts.md pick 4a.

No other file touched; no docs were affected (plan D8: contracts.md/forms-provision.md already describe binding-side outcomes; `action-check.js` and `check-extracted-entries.js` unchanged per D9).

## Commands and results

| Command | Commit | Result | Log |
|---|---|---|---|
| `bun .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` (C1–C4) | `fe1369b88` | exit 0, all cases pass | `implementation/check-impl-criteria-1795258732902-1043383.log` via `check impl-criteria: 0` |
| `bun run test:check-extracted-entries` (C1 extraction side) | `fe1369b88` | exit 0 | `implementation/check-impl-extraction-1795258744272-1049089.log` via `check impl-extraction: 0` |
| `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/writer-proof.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/binding-checks.test.ts ./.claude/hooks/tests/landing-composition.test.ts` (C5) | `fe1369b88` | 330 pass, 0 fail | `implementation/check-impl-replays-1795258772596-1064602.log` via `check impl-replays: 0` |
| `akrogon verify` (checks.cheap + rest) | `fe1369b88` | green receipt | `verify leaf fe1369b88fa866a7e104441668274d5677351a38: green` |

## Criterion mapping

1. Optional unshown `action?`/`submitLabel?` → 0 findings through both checkers; shown blank `submitLabel` still fails: `form-optional-unshown` (both suites) + `marker-missing-submit` — green.
2. Required `action` unshown/unbound/no `outside` → `blank-shown`: `form-required-unbound` — green.
3. Formless binding, valid href, absent paired label → link rule: `formless-link-unpaired-label` (`blank-shown ctaText`) — green.
4. `form-unwired`/`marker-missing-submit` keep expected findings — green.
5. Replay verdicts hold — green, no flipped verdict (nothing returned to operator).

## Known limitations

None new. Pre-existing: the form branch's fake-href check still reads literal `href` values only (unchanged); a `binding.props`-bound action outside `shown` marks the section a form by design (props arm, guarded by `form-bound-unshown`).

## Grants / credentials

No grants, no paid or live launches. `env_names: []`; all runs were local bun commands. One environment fix during planning: worktree `node_modules` installed via the configured `setup` (`bun install --frozen-lockfile --backend=copyfile`) — no proof-command correction needed.

## Proof-command corrections

None — every planned command ran as written.

## check.fix repair (review-B F1, 2026-11-21)

F1: criterion 1's "shown blank `submitLabel` fails" half had no committed extraction-boundary case. B's probe confirmed the checker behaves as required; the gap was proof only.

- `1a1df8eca` (test): new `test/check-extracted-entries/fail-blank-submit-label/` — `pass-action-literal` clone with `sections.form.submitLabel = ""`, expecting exit 1 and exactly `plumbing form blank-shown submitLabel dev-extract-batch`. `Test-Change:` trailer cites F1, one line per added path (the move guard demands a citation for every recorded test-file path; amended message-only, identical tree).
- Deliberate break (shown loop skips submit props): `[FAIL] fail-blank-submit-label expected exit 1, got 0` — `check fix-blank-submit-break: 1 implementation/check-fix-blank-submit-break-1795259231340-1379511.log`. Break reverted.
- Green on head `fe1369b88`+fixture (content identical to `da1b95912f` product): `check fix-extraction-green: 0 implementation/check-fix-extraction-green-1795259249445-1386700.log`.
- `akrogon verify` on committed head `1a1df8eca` (receipt `f36894c3-3be5-428e-bc06-4d79c76c7d1c`, identical tree to the verified `da1b95912f`): green.
- Rerun rule: only the extraction suite's inputs changed; action-fixture and replay proofs from `fe1369b88` stand (product and those suites unchanged).

## Criterion mapping (updated)

Criterion 1 now carries extraction-boundary proof for both halves: `form-optional-unshown` (pass side) and `fail-blank-submit-label` (shown blank submitLabel fails).
