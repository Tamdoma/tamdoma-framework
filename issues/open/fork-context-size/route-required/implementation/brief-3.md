# Brief 3 — route-required U4: contracts-verify route coverage + hooks:verify:core

## 1. Goal

The commit check (plan D1, D2): `contracts:verify` fails naming file and phase when a covered phase lacks `route:`, passes on the repo, and `hooks:verify:core` runs `contracts:verify`. Done-criterion 1.

## 2. Acceptance criteria

AC1: `runBlueprintCoverageChecks` in `.claude/workflow/scripts/contracts-verify.ts` gains findings `phase-route-missing` and `phase-route-unknown` covering:
- every phase of every `discoverBlueprints` file (raw blueprints + `_template.md` — already in its walk),
- every phase of every `.claude/extensions/*/extension.yaml` (walk that dir; `.claude/extensions/*/extension.yml` not needed — yaml only),
which together cover composed phases (composition inserts manifest phases verbatim).
AC2: Rule per phase: resolve `skill:` to `.claude/skills/<skill>/SKILL.md` frontmatter. Skip when SKILL.md is absent (manual/internal/external like `blepsis`), when the skill's frontmatter has a `batch:` key, or when it has no non-empty `routes:` map. Otherwise: no `route:` key → `phase-route-missing` naming file + phase; `route:` value not a key in the routes map → `phase-route-unknown`.
AC3: `CoverageFindingKind` in `.claude/hooks/infrastructure/phase-contracts-coverage.ts` (:46-66 union) gains both kinds.
AC4: `package.json` `hooks:verify:core` includes `contracts:verify` in its sequential chain.
AC5: Tests in `.claude/hooks/tests/contracts-verify.test.ts` (extend the existing fixture-tree harness — `setupFixture`/`blueprint()` helpers ~:15-55): fixture cases for raw blueprint missing route, extension.yaml phase missing route, `route:` naming an unknown key, exempt cases (manual skill, batch skill, map-less skill produce no finding), and a fixture-blueprint-with-template-shape case. Each failing case asserts the finding names file and phase. A green-repo assertion already exists implicitly; add one explicit "routed phase passes" case if none covers it.
AC6: `bun run contracts:verify` passes on this repo (all rows landed already — red means a missed row, which you report, not fix).
AC7: `bun run hooks:verify:core` runs and includes the contracts step (it chains hooks:typecheck + selftest + parity + more — full run takes minutes; run it).

## 3. Read-first list

- `.claude/workflow/scripts/contracts-verify.ts` — `discoverBlueprints` ~:585, `runBlueprintCoverageChecks` ~:740, `makeCoverageFinding` usage patterns, `readPhaseInfo` ~:560 (name+parallel-with only — you need `skill`/`route` too)
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts` — CoverageFindingKind union :46-66, `makeCoverageFinding` signature
- `.claude/hooks/infrastructure/extension-registry.ts` — ExtensionPhase shape :30-45 (do NOT import its loader; it uses a global repo root — write a small root-parameterized yaml load, `js-yaml` is already imported in contracts-verify)
- `.claude/hooks/tests/contracts-verify.test.ts` — harness :1-80 and one existing finding test for the assertion pattern
- `.claude/skills/_shared/scripts/inject-context.ts` Frontmatter type for what a skill's `routes:`/`batch:` frontmatter looks like
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf plan D1-D2: `/home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/route-required/plan.md`

Pattern to copy: `checkNoBlockingRows`/`checkBlockingRows` shape + `makeCoverageFinding(root, filePath, kind, message, sourceLine)` calls.

## 4. Change list and interfaces

Owned paths:
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/tests/contracts-verify.test.ts`
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts` (union only)
- `package.json` (`hooks:verify:core` line ~:162)

Land-first: none (its dependency U2 is already committed on your HEAD — verify by grepping `route:` on `technical-seo-audit.md` `seo-spider-crawl` before writing code).
Shared test resource: none.
Interfaces produced: the two new finding kinds.

## 5. Do-not

- Do NOT change validator/injector code — U1 landed it.
- Do NOT add findings for `manual`/`internal`/batch/map-less skills — they are exempt by D1.
- Do NOT parse extension `.md` files — `extension.yaml` is the manifest.
- Do NOT touch `.claude/hooks/tests/fixtures/**` — contracts-verify never scans them.
- Return a mismatch if a blueprint/extension phase with a routed skill still lacks `route:` — that's U2's miss, report it, don't fix it.

## 6. Ordered steps

Advisory: 4 files, ~30 turns.

1. Extend `CoverageFindingKind` (AC3).
2. In contracts-verify.ts: parse blueprint frontmatter phases for `skill`+`route` (extend `readPhaseInfo` output or add a sibling reader — readPhaseInfo currently drops them), walk `.claude/extensions/*/extension.yaml`, load each skill's SKILL.md frontmatter once (cache per root), emit findings per AC2. Wire into `runBlueprintCoverageChecks`.
3. `package.json`: insert `contracts:verify` into `hooks:verify:core` chain.
4. Tests per AC5 — red before code where feasible (write one fixture case, run, confirm it fails on missing implementation).
5. `bun run contracts:verify` + `bun test ./.claude/hooks/tests/contracts-verify.test.ts` + `bun run hooks:verify:core` (AC6, AC7).

## 7. Commands

`export AKROGON_BASE=11b0b9270bc47c82587ebdf49b9751a5c4e276e7 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Plus targeted: `bun test ./.claude/hooks/tests/contracts-verify.test.ts`, `bun run hooks:typecheck`, and `bun run hooks:verify:core` (slow, minutes — run it last, background with log if needed).

Run `bun install` first — the worktree has no node_modules.

## 8. Done-when, evidence and report

Done when AC1–AC7 hold with pasted outputs. Commit on this worktree's HEAD, e.g. `feat(contracts): require route on routed-skill phases in contracts-verify`. Commits changing existing files under `tests/` need `Test-Change: <path> <source and reason>` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
