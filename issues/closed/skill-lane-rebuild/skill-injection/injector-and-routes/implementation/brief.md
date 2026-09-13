# Implementation brief: injector-and-routes

## 1. Goal

Ship the skill-lane injector: `.claude/skills/_shared/scripts/inject-context.ts` prints principles, kit/contracts, route-mapped libraries and route subroutine docs for a forked skill at dispatch; every SKILL.md carries a two-`!`-line injected block; `routes:` frontmatter on every skill with `subroutines/`; `replay-injection.sh` reproduces any handoff's injected prompt; one injector test. Plan decisions D1–D13 in `../plan.md`.

## 2. Acceptance criteria

1. `inject-context.ts <skill> <handoff> [route]` resolves repo root from `import.meta.dir` (never cwd/`CLAUDE_PROJECT_DIR`), resolves the route per D1, prints sections separated by `---`, exits non-zero with the path on any missing listed file or D7 condition.
2. Every skill with `subroutines/` declares `routes:` with `default` (D6); `routes:` documented in `skill.schema.yaml`, `skill-shape-contract.md`, `_template/SKILL.md`.
3. Every SKILL.md (excluding `_shared`, `_principles`) and `_template` carries the two `!` lines (D4).
4. `replay-injection.sh <handoff>` prints declared vs injected lists (D11).
5. `test-inject-context.ts` wired into `hooks:selftest` passes (D12).
6. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` all exit 0.
7. Batch conditional per-unit lines confirmed expressible via script output or `jq` (D13) — note in leaf log, no code.

## 3. Read-first

`../plan.md` (D1–D13, read-first list), consumer original `~/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.claude/skills/_shared/scripts/inject-context.ts`, `.claude/skills/_shared/libraries/repo-paths/index.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/skills/dev-build-astro/SKILL.md`, `.claude/hooks/tests/test-blueprint-call-refs.ts` + `harness/test-harness.ts`, `ponytail.md` in the implement-issue skill folder.

## 4. Units

- `brief-1.md` — `routes:` authoring on all `subroutines/` skills + schema/contract/template docs (criteria 2).
- `brief-2.md` — `inject-context.ts` + `test-inject-context.ts` (criteria 1, 5, 7).
- `brief-3.md` — `!` blocks in all SKILL.md + `_template`, `replay-injection.sh` (criteria 3, 4).

## 5. Do-not

- Do not import `resolveBlueprint`/`paths.ts`/`detectRepoRoot` (D2, D3 — cwd hazard, null-on-no-workspace).
- Do not add `handoff.subroutines` fallback, batch skills, validator changes, or `context_loading` tables for flat-list skills (sibling leaves own those).
- Do not touch files under `issues/` on the branch; artifacts stay in the registered checkout.
- Mismatch → return evidence to B, never widen scope.

## 6. Commands

`test_changed`: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=d9116efc8f2dc75cb71a3548e7c003942f24685f`.

## 7. Done-when

All criteria verified with pasted command output; full suite + selftest green on the leaf branch; code committed; report filled.

## Report (B, inline — subagent spawn failed 3x at infra level, executed inline)

Changed files and reasons:
- `.claude/skills/_shared/scripts/inject-context.ts` (new): injector per D1–D9; `import.meta.dir` root, `resolveRepoPathWithOps` handoff resolution, filename-scan blueprint lookup (workspaces + extensions), prefix-derived principles, strict errors.
- `.claude/skills/_shared/scripts/replay-injection.sh` (new): replays `!` lines, diffs declared vs injected.
- `.claude/hooks/tests/test-inject-context.ts` (new): 7 tests, wired into `hooks:selftest` in `package.json`.
- 41 SKILL.md files: `routes:` map (default + named routes mined from blueprint phase `subroutines:` lists).
- 69 SKILL.md files + `_template`: two-`!`-line injected block (handoff cat + injector call).
- `.claude/schemas/skill.schema.yaml`, `.claude/workflow/skill-shape-contract.md` (`#named-routes`), `_template` comments, `.claude/skills/AREA.md`: `routes:` documentation.

Tests run:
- `bun --preload spec-sandbox-preload .claude/hooks/tests/test-inject-context.ts` → 7 passed, 0 failed.
- `replay-injection.sh dev-build-astro .temp/inj-test/handoff.json` → declared = injected, MATCH.
- `bun run hooks:parity` → 34 passed, 0 failed.
- `bun run contracts:verify` → ok (warnings pre-existing).
- `bun run hooks:selftest` → 2 pre-existing failures (phase-actor `expected "user", got "system"` on local-business-website); verified identical on clean base via stash.

Known limitations:
- `hooks:selftest` exits 1 on the base commit (2 pre-existing phase-actor failures, unrelated to this diff).
- `cat` `!` line handles marker-rooted and repo-relative `$ARGUMENTS`, not native absolute paths; `$ARGUMENTS` shape pinned by orchestrator-docs-skill-lane.
- `tsc` not installed; `hooks:typecheck` cannot run in this env (not a configured check).
- D13: batch conditional per-unit lines are expressible as plain `jq` `!` lines (reference: write-batch.SKILL.md lines 56–60); no injector support needed.
- Smoke dispatch (design Q38a) is an operator chunk, not yet run.

Unverified criteria: criterion 8 (operator smoke dispatch) — requires a fresh operator session.

## Repair report (check.fix round 1)

Findings addressed:
- F1 (Fix): `replay-injection.sh` now takes `<handoff>` only; skill derived from `handoff.skill`. Verified: `replay-injection.sh .temp/inj-test/handoff.json` → MATCH (direct mode); `.temp/inj-test/h-bp.json` (blueprint, arch-create-ia) → MATCH. Also fixed a real defect found during verification: missing trailing newline between eval'd `!` lines glued `## Principles` onto the handoff JSON's last line; added `echo` separator. Dropped the `[route-name]` arg — `!` lines are static so an override could only skew the declared side.
- N1 (Nit): added literal `dev-build-astro` assertion — default route prints exactly `always` + route-mapped set (12 libraries, set-equality). 8 tests pass.
- N2 (Nit): consumer diffs recorded explicitly — (a) route input: `handoff.subroutines` → skill frontmatter `routes:` + blueprint phase `route:`; (b) workspace→principles map → skill-name prefix → `_principles/principles-<prefix>.md`; (c) flat `libraries.required` fallback retained for skills without `context_loading`.

Tests run: test-inject-context.ts 8/8; hooks:parity 34/0; contracts:verify ok.
Repair commits: f331fcbec (initial) → 03626d45 (fix).

## Repair report (check.fix round 2 — post-rebase merge-gate failure)

Finding: `test-scan-skill-shape.ts` T-LIVE/T-LIVE-CLI failed after rebase onto `becf2a1a3` — `write-content/SKILL.md` at 506 lines vs HARD_THRESHOLD 500 (484 on base + routes block + `!` block).

Repair: compacted `write-content` `routes:` to YAML flow style (506 → 496 lines). Also registered `test-inject-context.ts` in `test-hooks-selftest-sandbox-wiring.ts`'s pinned target list — the selftest drift check failed without it.

Tests run: test-scan-skill-shape 52/0; hooks:selftest exit 0 (all green — the sweep's base fixed the earlier phase-actor failures); hooks:parity 34/0; contracts:verify ok.
Repair commits: 03626d45 → a0a87fb8 (on rebased branch).
