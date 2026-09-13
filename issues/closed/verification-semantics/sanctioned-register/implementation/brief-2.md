# Sub-brief 2: composition-coverage gate integration + fixtures

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/sanctioned-register

## 1. Goal

Wire the sanctions register into `verify-composition-coverage.js` and prove it with fixtures. Plan decisions D4, D8. Depends on brief-1's resolver at `.claude/skills/_shared/libraries/sanctions-register/index.js` exporting `loadSanctions()` and `matchSanction(register, ruleId, scope)`.

## 2. Acceptance criteria

1. In `verify-composition-coverage.js`, after all violations are collected and before the render-coverage report is written: `loadSanctions()` once; partition `violations` into sanctioned/unsanctioned. A violation is eligible only when it contains an extractable `UPPER_SNAKE_CASE` code token (regex like `[A-Z][A-Z0-9_]{2,}`); rule_id = that code, scope = the leading `custom/<slug>` / `template/<type>` / `TS binding/<family>` prefix before the first `:`. Violations with no code token or no scope prefix are never sanctioned. Sanctioned violations move to `warnings` as `[SANCTIONED <rule_id> <scope> — <authority>: <justification>] <original message>` and are recorded in the report under `sanctions: { applied: [{rule_id, scope, authority, message}] }`. Malformed register → push `SANCTIONS_REGISTER_INVALID: <detail>` onto `violations` (fail-closed).
2. New fixture runner `.claude/skills/_shared/libraries/sanctions-register/scripts/verify-fixtures.js` (plain node, modeled on `verify-section-content-purity-fixtures.js`): builds a temp spec root (`TAMDOMA_TEST_SPEC_ROOT`) plus a minimal project + composition-maps dir producing exactly one coded violation (e.g. an orphan data key or missing data file), and asserts:
   - matching `sanctions.yaml` entry → gate exits 0 and output contains `SANCTIONED` + the authority/justification;
   - no register file → gate exits non-zero;
   - malformed `sanctions.yaml` → gate exits non-zero and output contains `SANCTIONS_REGISTER_INVALID`.
3. `package.json` gains `"test:sanctions-register": "node .claude/skills/_shared/libraries/sanctions-register/scripts/verify-fixtures.js"` beside the sibling fixture-test scripts.

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — violations/warnings/report/exit block at the end of `main()`.
- `.claude/skills/dev-build-astro/scripts/verify-section-content-purity-fixtures.js` — copy this fixture harness pattern (mkdtemp, writeJson, spawnSync `process.execPath`, assert).
- `.claude/skills/_shared/libraries/sanctions-register/index.js` — the resolver built in brief-1.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and interfaces

- Edit `verify-composition-coverage.js`: add `require('../../_shared/libraries/sanctions-register/index.js')` (verify the relative depth from `dev-build-astro/scripts/`), one sanctions pass before report writing.
- New `verify-fixtures.js` under the library's `scripts/` dir.
- Edit `package.json` scripts.

Resolver interface (already built): `loadSanctions()` → `{entries, path}` or throws `SANCTIONS_REGISTER_INVALID: ...`; `matchSanction(register, ruleId, scope)` → entry|null.

## 5. Do-not

- Do not change violation production anywhere else in the script — only the post-pass.
- Do not sanction uncoded free-text violations.
- Do not suppress the original message — it stays inside the WARN line.
- Do not let a missing register file change behavior (empty register = no-op).
- Mismatch → return evidence to B instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Write the fixture runner first with a minimal failing project (criterion 2) — confirm it fails red against the unmodified gate for the no-entry case.
2. Edit `verify-composition-coverage.js` (criterion 1).
3. Run the fixture runner — all three cases green.
4. Add the `package.json` script and run `node .claude/skills/_shared/libraries/sanctions-register/scripts/verify-fixtures.js` via it.
5. Run existing composition-coverage fixture suites that exist (`verify-section-content-purity-fixtures.js`, `verify-n1-content-source-fixtures.js`, `verify-canonical-data-source-fixtures.js`) to confirm no regression.

Advisory size: 3 files, under 16 turns.

## 7. Commands

`AKROGON_BASE=f64ac900b7534813c950a98f776d4aea72f36696 && bun run hooks:parity && bun run contracts:verify`

Plus: `node .claude/skills/_shared/libraries/sanctions-register/scripts/verify-fixtures.js` and the three existing fixture suites above.

## 8. Done-when, evidence and report

Gate downgrades a coded violation with a matching entry, fails without one, fails on malformed register; sibling fixture suites still pass; pasted outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
