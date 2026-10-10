# Sub-brief 4: action fixture suite + package wiring

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/action-function-checks-u4

## 1. Goal

Prove the U1 CLI at its real boundary with a fixture suite covering every new rule, and wire both new test commands into `package.json`. Implements plan D10-second-half and the package half of D13.

## 2. Numbered acceptance criteria

1. New `test/verify-action-check-fixtures.js` (node, hero-check precedent `test/verify-hero-check-fixtures.js`): per fixture, shells the U1 CLI with the fixture's composition + writer root + component map + flags, and asserts stdout finding lines `page consumerId rule target producer` (all five fields) or exit-0/`UNVERIFIED` expectations. Exits 1 naming every failing fixture (aggregation property, no fail-fast).
2. New `test/action-check-fixtures/` cases (each: composition JSON, writer md, stub component map with `interface Props`, CLI flags): `action-missing` on a `cta`-role section with no action props; one placeholder case per D4 group (bare `#`, one token e.g. `TODO`, one `example.com` host); broken internal link; broken fragment; real-fragment pass; unwired form (blank action, blank submit — via `checkBinding` rules); phone match + mismatch; email match + mismatch; form provenance pass / mismatch-fail / absent-forms.yaml-`UNVERIFIED`; conditional required-missing fail + optional-absent pass. Each negative asserts the exact rule + producer; each pass asserts exit 0.
3. `package.json` gains `test:action-check` (runs the AC1 verifier) and `test:e2e:action-activation` (`node .claude/skills/dev-build-astro/test/action-activation/run.js`, plan-fixed path owned by U6), placed adjacent to the `test:hero-check` / `test:e2e:hero-small-h1` lines and into the same `framework:verify` list entries.
4. `bun run test:action-check` exits 0. One deliberate-break demo pasted: flip one fixture's expected rule to a wrong value → verifier exits 1 naming it → revert → green.
5. `bun run test:composition-rules` still exits 0 (no interference with U3's suite).

## 3. Read-first

- Leaf `plan.md` D4–D8, D10, Needed interfaces (CLI usage, finding lines, `UNVERIFIED` format).
- `.claude/skills/design-create-compositions/test/verify-hero-check-fixtures.js` — the verifier pattern to copy.
- U1's `scripts/check-candidate-bindings.js --help` behavior (flags, exit codes) as landed on the wave-2 base.
- `package.json` hero-check lines for wiring placement.
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns (U4 only):
- `.claude/skills/design-create-compositions/test/action-check-fixtures/` (new dir)
- `.claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` (new)
- `package.json` (two script lines + verify-list entries; U4 is the only unit touching this file)

CLI contract from §2.1 (U1 landed): positionals + `--phone/--email/--forms-config/--intake-root`, stdout lines, exit 1 iff findings. Wave: 2 of 2. Must land first: U1. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit the CLI or modules — U1 owns them; a CLI bug returns as a mismatch with failing output, not a drive-by fix.
- Do not touch the e2e dir (U6) or spine (U5).
- Do not add cases beyond AC2 without a named concrete consequence on a realistic path.
- Reasons: single-owner surfaces; suite stays minimal. Exception to any: a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the read-first files; run the landed CLI once by hand to confirm flags. (AC all)
2. Write fixtures per AC2 (derive from the real boundary: smallest composition + writer + Props per case). (AC2)
3. Write the verifier per AC1. (AC1)
4. Wire `package.json` per AC3. (AC3)
5. Run AC4–5 + deliberate-break demo + section 7 command. (AC4–5)

Advisory size: ~20 small files, ~40 turns (fixtures are data, not code).

## 7. Commands

Changed-tests command (run in the worktree):
`AKROGON_BASE=08a6c3a0de7de59c3dccbacaabbee0e68f7523a0 bun run hooks:parity && bun run contracts:verify`

Plus `bun run test:action-check`, `bun run test:composition-rules`. Install first if `node_modules` is absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`.

## 8. Done-when, evidence and report

All changes committed on detached HEAD, AC1–5 hold with pasted outputs, deliberate-break demo pasted. Commit: `test(action-function-checks): action fixture suite and package wiring`. No `Test-Change:` trailer (all test-path files are new; `package.json` is not test-path). Report the four lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
