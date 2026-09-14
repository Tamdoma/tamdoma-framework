# Plan: profile-check-helper

Synthesized directly from `brief.md` + `design.md` (`debate: "no"`; no positions or rebuttals exist). Resolves S14 (gate pattern written at three sites in `index.ts`) and S15 (7 of 13 profile keys repeated across three maps) against live code at base `5b3e0df`.

## Decisions

- **D1 — One `runProfiledCheck` helper in `index.ts` carries the whole gate shape.** Signature: `runProfiledCheck(hookId: string, run: (filePath: string, content: string) => { allowed: boolean; message?: string; fatal?: true; warnings?: string[] }, filePath: string, content: string, results: any[]): boolean`, returning `false` when the pipeline must stop. Body, in order: `if (!isEnabled(hookId)) return true` → `const result = run(filePath, content)` → `results.push({ hook: hookId, ...result })` → `result.warnings?.forEach((w) => console.warn(w))` → if `!result.allowed`: return `false` when `result.fatal || shouldBlock(hookId)`, else `console.warn(`[tamdoma][WARN][${hookId}] ${result.message} (profile: ${getProfile().name})`)` → return `true`. This preserves every current behavior: the `result.fatal ||` extra only yaml-frontmatter produces, warnings printed before the block decision (log-size today; log-route declares `warnings?` but never sets it), message strings, result ordering, and the disabled-check skip. Printing `warnings` unconditionally is safe: no other profiled validator returns that field (`PlaceholderResult`, `YamlFrontmatterResult`, and the three content-structure results lack it).
- **D2 — All eight profiled gates route through the helper; the three unprofiled checks stay inline.** `validateProfiledFrontmatter` becomes two calls (`placeholders`, `yaml-frontmatter`). `validateWarnings` becomes two calls (`log-size`, `log-route`) followed by the unchanged size-warning/tool-budget/skill-naming tail. `validateContentStructure` keeps its `{profile, run}` table and calls the helper inside the loop. The brief's "three profiled checks" refers to the three gate sites the audit names (`index.ts` `validateProfiledFrontmatter`, `validateWarnings`, `validateContentStructure`); routing all eight through the helper removes the pattern class instead of leaving four hand-rolled copies. Callers use `if (!runProfiledCheck(...)) return { allowed: false, results };`.
- **D3 — `PROFILES` built from one full-order base plus quality overrides.** `const SAFETY_BASE: Record<string, Severity>` lists all 13 validators at `'BLOCK'` in the current canonical order: `spec-path, state-transition, handoff-schema, skill-invocation, phase-sequence, parallel-execution, placeholders, body-blocks, paragraph-rhythm, section-contract, yaml-frontmatter, log-size, log-route`. Then `strict.validators = { ...SAFETY_BASE }`, `balanced.validators = { ...SAFETY_BASE, 'body-blocks': 'WARN', 'paragraph-rhythm': 'WARN', 'section-contract': 'WARN', 'yaml-frontmatter': 'WARN', 'log-size': 'WARN' }`, `fast.validators = { ...SAFETY_BASE, 'placeholders': 'WARN', 'body-blocks': 'OFF', 'paragraph-rhythm': 'OFF', 'section-contract': 'OFF', 'yaml-frontmatter': 'NOTICE', 'log-size': 'NOTICE' }`. Because overrides only touch existing keys, JS spread preserves the base insertion order, so the CLI dump and `getAllProfiles` iteration order stay byte-identical — a narrower 7-key base would move `log-route` to position 7 and fail done-criterion 1. The 7 safety keys (including `log-route`) are the ones never overridden, which makes their BLOCK severity structurally invariant. Descriptions, `VALIDATOR_CATEGORIES`, cache, and all exported functions stay untouched.
- **D4 — New `tests/validation-profile.test.ts` pins the pre-change table and both behaviors.** Contents: (a) a hardcoded 39-entry expected table (strict: all 13 BLOCK; balanced: the 8 BLOCK + 5 WARN; fast: 7 BLOCK, `placeholders` WARN, three OFF, two NOTICE — exactly the map-A-simplicity S15 table) asserted against `PROFILES`/`getAllProfiles()`; (b) `Object.keys(validators)` equals the canonical 13-key list for all three profiles, plus a spawned `bun .claude/hooks/infrastructure/validation-profile.ts` run per profile (`TAMDOMA_VALIDATION_PROFILE` env) whose `key: SEVERITY` line order matches the same list — the literal CLI-dump criterion; (c) harness runs of `index.ts` per D5.
- **D5 — Harness assertions on `index.ts`.** Spawn `bun .claude/hooks/index.ts` with stdin `{tool_name: 'Write', tool_input: {...}}`, `TAMDOMA_TEST_MODE: 'true'`, and inherited `TAMDOMA_TEST_SPEC_ROOT` (the bunfig preload sandbox keeps state writes out of the worktree). Cases: (1) fatal-in-fast — `CLAUDE_PROJECT_DIR` = a `mkdtemp` root with no `.claude/schemas/config.schema.yaml`, `TAMDOMA_VALIDATION_PROFILE=fast`, Write `.spec/config.md` → exit 2 and stderr contains `yaml-schema-load` (schema-load `ENOENT` → `fatal: true` → blocks even at NOTICE severity); (2) warnings-first allowed — `CLAUDE_PROJECT_DIR` = worktree root (real skill registry), Write `.spec/administration/logs/admin-activate-workspace/2026-09-14-test.md` with >1500-char body, one `Route: whole-skill` line before `## Summary`, ending `Coverage: complete` → exit 0 and stderr contains both log-size warning lines; (3) warnings-first blocked — same path with no `Route:` line → exit 2 and `stderr.indexOf` of the log-size warning is below the `[log-route]` block line. `admin-activate-workspace` qualifies because its category is `administration`, `output-type: log`, and it has no `subroutines/` dir, so `whole-skill` is its valid route.
- **D6 — Checksums regenerate last.** `bun .claude/hooks/scripts/generate-checksums.ts` is the final write before commit and is rerun after any rebase (it walks all `.ts` under hooks including tests, so the new test file gets a row). Never hand-edit `checksums.json`.
- **D7 — Nothing else moves.** `getContent`, the CLI block, the `EXPECTED_EXPORTS` surface (`preWriteValidation`, `verifyDeliverables`, `generateExpectedPaths`), the unprofiled warning checks, and every validator file stay unchanged. `runProfiledCheck` is module-local, not exported.

## Read-first paths

- `issues/open/muse-audit-fixes/hook-validation-surface/profile-check-helper/{brief,design}.md`
- `issues/chart/muse-audit-fixes/slots/map-A-simplicity.md` — S14/S15 evidence and the severity table
- `.claude/hooks/index.ts` — three gate sites: `validateProfiledFrontmatter`, `validateWarnings`, `validateContentStructure`
- `.claude/hooks/infrastructure/validation-profile.ts` — `PROFILES`, `VALIDATOR_CATEGORIES`, CLI dump block
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` (`fatal` at schema-load), `validate-log-size.ts` (`warnings`, `SOFT_MAX_CHARS`/`MAX_CHARS`), `validate-log-route.ts` (Route/Coverage contract)
- `.claude/hooks/tests/harness/run-hook.ts` + `harness/spec-sandbox-preload.ts` + `write-lane-reachability.test.ts` — spawn conventions, `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` usage
- `.claude/hooks/scripts/generate-checksums.ts`, `.claude/hooks/checksums.json`
- `learnings/LESSONS.md` — artifacts to authoritative checkout, `bun test ./` prefix, checksums last

## Needed interfaces

- `index.ts`: `function runProfiledCheck(hookId: string, run: (filePath: string, content: string) => ProfiledCheckResult, filePath: string, content: string, results: any[]): boolean` where `ProfiledCheckResult = { allowed: boolean; message?: string; fatal?: true; warnings?: string[] }`.
- `validation-profile.ts`: `const SAFETY_BASE: Record<string, Severity>`; `PROFILES` entries built by spread. No signature or export changes.

## Ordered checklist

1. `validation-profile.ts`: add `SAFETY_BASE` (13 keys, canonical order, all BLOCK); rebuild `strict`/`balanced`/`fast` via spread + quality overrides per D3.
2. `index.ts`: add `runProfiledCheck` per D1; rewire `validateProfiledFrontmatter`, `validateWarnings`, `validateContentStructure` per D2.
3. `tests/validation-profile.test.ts`: severity table, key-order (object + CLI dump), fatal-in-fast and warnings-first harness cases per D4/D5.
4. Run verification below; every command must exit 0.
5. `bun .claude/hooks/scripts/generate-checksums.ts` as the last write; confirm `checksums.json` rows match committed bytes of `index.ts`, `validation-profile.ts`, `tests/validation-profile.test.ts`.

## Verification

- `bun test ./.claude/hooks/tests/validation-profile.test.ts` → exit 0 (note the `./` prefix; bare path is a name filter that runs zero tests green).
- `bun test ./.claude/hooks/tests/write-lane-reachability.test.ts` and `bun test ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts ./.claude/hooks/tests/validate-log-route.test.ts` (plus remaining `validate-*.test.ts`) → exit 0, unedited.
- `bun run hooks:selftest` → exit 0 (runs the new file under `--isolate`).
- `bun run hooks:parity && bun run contracts:verify` → exit 0 (blocking `checks.test`).
- `bun .claude/hooks/infrastructure/validation-profile.ts` with `TAMDOMA_VALIDATION_PROFILE` ∈ {strict, balanced, fast} → dump order identical to pre-change output.
- `git diff .claude/hooks/checksums.json` → only rows for the three touched files (plus `_generated`) changed.

## Open limitation

The `fatal` path is reachable only through a schema-load failure, so the harness exercises it via a temp `CLAUDE_PROJECT_DIR` missing the schema file rather than a realistic corruption. Also, `warnings` printing is now part of the helper contract for every profiled check; today only `validateLogSize` produces warnings, so any future validator adding a `warnings` field will start printing — intended, but worth knowing.

## Dependencies

None. Sibling leaves of `hook-validation-surface` touch disjoint files; no ordering required.
