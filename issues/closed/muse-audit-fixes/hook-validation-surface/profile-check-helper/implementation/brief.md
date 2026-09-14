# Implementation brief: profile-check-helper

## 1. Goal

Implement plan.md D1–D7: one `runProfiledCheck` helper in `.claude/hooks/index.ts` replaces the repeated gate pattern at all eight profiled sites, and `PROFILES` in `.claude/hooks/infrastructure/validation-profile.ts` is rebuilt from one full-order BLOCK base plus per-profile quality overrides. Every severity, message, output order, and exit behavior is unchanged. A new test file pins the pre-change table and the two observable behaviors.

## 2. Acceptance criteria

1. `tests/validation-profile.test.ts` asserts all 39 severities equal the pre-change table: strict = all 13 BLOCK; balanced = spec-path, state-transition, handoff-schema, skill-invocation, phase-sequence, parallel-execution, placeholders, log-route BLOCK + body-blocks, paragraph-rhythm, section-contract, yaml-frontmatter, log-size WARN; fast = same 8 BLOCK except placeholders WARN, body-blocks/paragraph-rhythm/section-contract OFF, yaml-frontmatter/log-size NOTICE.
2. `Object.keys(validators)` equals the canonical 13-key order (spec-path, state-transition, handoff-schema, skill-invocation, phase-sequence, parallel-execution, placeholders, body-blocks, paragraph-rhythm, section-contract, yaml-frontmatter, log-size, log-route) for all three profiles, and a spawned `bun .claude/hooks/infrastructure/validation-profile.ts` per profile prints the same key order.
3. Harness run of `index.ts`: Write `.spec/config.md` with `CLAUDE_PROJECT_DIR` = temp root lacking `.claude/schemas/config.schema.yaml` and `TAMDOMA_VALIDATION_PROFILE=fast` → exit 2, stderr contains `yaml-schema-load` (fatal blocks at NOTICE severity).
4. Harness run: Write `.spec/administration/logs/admin-activate-workspace/2026-09-14-test.md` (>1500 chars, `Route: whole-skill` before `## Summary`, ending `Coverage: complete`) with `CLAUDE_PROJECT_DIR` = worktree root → exit 0, stderr contains both log-size warning lines.
5. Same path with no `Route:` line → exit 2, and the log-size warning appears in stderr before the `[log-route]` block line.
6. `write-lane-reachability.test.ts` and all `validate-*.test.ts` pass unedited; `bun run hooks:parity` and `bun run contracts:verify` pass.
7. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write; `checksums.json` rows match the committed bytes of the three touched files.

## 3. Read-first list

- `issues/open/muse-audit-fixes/hook-validation-surface/profile-check-helper/{brief,design,plan}.md` (authoritative checkout, not the worktree copy)
- `.claude/hooks/index.ts` — `validateProfiledFrontmatter`, `validateWarnings`, `validateContentStructure`
- `.claude/hooks/infrastructure/validation-profile.ts` — `PROFILES`, CLI dump block
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` (`fatal` only at schema-load, ~line 364), `validate-log-size.ts` (`warnings`, SOFT 1500 / MAX 2400), `validate-log-route.ts` (Route/Coverage contract)
- `.claude/hooks/tests/harness/run-hook.ts`, `harness/spec-sandbox-preload.ts`, `write-lane-reachability.test.ts` (~line 540) — spawn conventions
- `.claude/hooks/scripts/generate-checksums.ts`
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

- `.claude/hooks/infrastructure/validation-profile.ts`: add `const SAFETY_BASE: Record<string, Severity>` = all 13 validators at `'BLOCK'` in canonical order. Rebuild `PROFILES`: `strict.validators = { ...SAFETY_BASE }`; `balanced.validators = { ...SAFETY_BASE, 'body-blocks': 'WARN', 'paragraph-rhythm': 'WARN', 'section-contract': 'WARN', 'yaml-frontmatter': 'WARN', 'log-size': 'WARN' }`; `fast.validators = { ...SAFETY_BASE, 'placeholders': 'WARN', 'body-blocks': 'OFF', 'paragraph-rhythm': 'OFF', 'section-contract': 'OFF', 'yaml-frontmatter': 'NOTICE', 'log-size': 'NOTICE' }`. Overrides touch only existing keys so insertion order is preserved. Descriptions, `VALIDATOR_CATEGORIES`, cache, exports unchanged.
- `.claude/hooks/index.ts`: add module-local `runProfiledCheck(hookId: string, run: (filePath: string, content: string) => { allowed: boolean; message?: string; fatal?: true; warnings?: string[] }, filePath: string, content: string, results: any[]): boolean`. Body order: `isEnabled` skip → `run` → `results.push({ hook: hookId, ...result })` → `result.warnings?.forEach((w) => console.warn(w))` → if `!result.allowed`: `result.fatal || shouldBlock(hookId)` → return `false`, else profile-tagged `console.warn` → return `true`. Rewire: `validateProfiledFrontmatter` = two calls; `validateWarnings` = two calls + unchanged unprofiled tail; `validateContentStructure` = helper inside existing `{profile, run}` loop. Callers: `if (!runProfiledCheck(...)) return { allowed: false, results };`. `getContent`, CLI block, exports untouched.
- `.claude/hooks/tests/validation-profile.test.ts`: new file per criteria 1–5.

## 5. Do-not, reasons and exceptions

- Do not change any validator file, `getContent`, the CLI block, or the `EXPECTED_EXPORTS` surface — behavior preservation is the whole point.
- Do not export `runProfiledCheck` — module-local only.
- Do not use a 7-key base — it moves `log-route` to position 7 and fails the CLI-dump order criterion.
- Do not touch `checksums.json` by hand — generator only, and only as the last write.
- Do not write anything under `issues/` in the worktree — artifacts live in the authoritative checkout only.
- Do not weaken or skip the canonical-order assertion — it is the criterion most likely to catch a wrong base shape.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions exist because the leaf is a behavior-preserving refactor: any surface change is a defect, not a choice.

## 6. Ordered steps

1. Write `tests/validation-profile.test.ts` (criteria 1–5). Run `bun test ./.claude/hooks/tests/validation-profile.test.ts` against the unmodified code — must be green (it pins current behavior; record output).
2. Refactor `validation-profile.ts` per section 4. Rerun the test file — still green.
3. Refactor `index.ts` per section 4. Rerun the test file — still green.
4. Run `bun test ./.claude/hooks/tests/write-lane-reachability.test.ts` and `bun test ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts ./.claude/hooks/tests/validate-log-route.test.ts` — green, unedited.
5. Run `bun .claude/hooks/scripts/generate-checksums.ts` last; verify `git diff .claude/hooks/checksums.json` shows only the three touched files' rows plus `_generated`.

Advisory size: 3 files, under ~20 turns.

## 7. Commands

Changed-tests command (run as work lands): `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=5b3e0df2229d4afe3bd9c0e20c698734b4ec91b7`.

Targeted tests: `bun test ./.claude/hooks/tests/validation-profile.test.ts` (note the `./` prefix — bare path is a name filter that runs zero tests green).

## 8. Done-when, evidence and report

All seven criteria verified with pasted command output. The test file is green before and after the refactor (baseline output recorded). Checksums regenerated last with the diff evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
