# Implementation report: profile-check-helper

One delegated worker (single brief); B reviewed the diff, ran the full suite and blocking checks.

## Acceptance criteria results

1. **39 severities pinned.** `tests/validation-profile.test.ts` asserts the full pre-change table against `PROFILES` and `getAllProfiles()` (strict all-BLOCK; balanced 8 BLOCK + 5 WARN; fast 7 BLOCK + placeholders WARN + 3 OFF + 2 NOTICE).
2. **Canonical key order.** `Object.keys` asserted for all three profiles plus a spawned CLI dump per profile (`TAMDOMA_VALIDATION_PROFILE` env) matching the same 13-key order.
3. **Fatal-in-fast blocks.** Spawned `index.ts` Write `.spec/config.md` with `CLAUDE_PROJECT_DIR` = temp root missing `config.schema.yaml`, `TAMDOMA_VALIDATION_PROFILE=fast` → exit 2, stderr contains `yaml-schema-load`.
4. **Warnings-first allowed.** Spawned Write to `.spec/administration/logs/admin-activate-workspace/2026-09-14-test.md` (>1500 chars, `Route: whole-skill`, `Coverage: complete`) → exit 0, both log-size warning lines on stderr.
5. **Warnings-first blocked.** Same path without `Route:` → exit 2, log-size warning precedes the `[log-route]` block line on stderr.
6. **Unedited suites pass.** `write-lane-reachability.test.ts` 34/0; all `validate-*.test.ts` green under `--isolate`; `hooks:parity` 13/0; `contracts:verify` ok.
7. **Checksums last.** `generate-checksums.ts` ran as the final write; rows match committed bytes of the three touched files.

## What changed

- `.claude/hooks/index.ts`: module-local `runProfiledCheck` carries the gate shape (enabled skip → run → push → warnings → fatal/block-or-warn); `validateProfiledFrontmatter`, `validateWarnings` (unprofiled tail unchanged), `validateContentStructure` all route through it.
- `.claude/hooks/infrastructure/validation-profile.ts`: `SAFETY_BASE` = all 13 validators at BLOCK in canonical order; `strict`/`balanced`/`fast` built by spread + quality overrides, preserving insertion order.
- `.claude/hooks/tests/validation-profile.test.ts`: new, 6 tests.
- `.claude/hooks/checksums.json`: regenerated.

## Command evidence (B, final)

- `bun run hooks:typecheck` → exit 0
- `bun run hooks:selftest` → 1345 pass, 0 fail, 92 files (includes the new file's 6 tests)
- `AKROGON_BASE=5b3e0df2… bun run hooks:parity` → 13 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings on test-audit-backlink-portfolio `outputs_written`)
- Worker baseline: new test file green before the refactor (6 pass, 142 expects), still green after each refactor step.

## Deviations / notes for review

- **`checksums.json` key order.** The generator emits rows in filesystem readdir order, so the diff shows unrelated rows moved; every untouched file's hash is identical and only the three touched rows changed value.
- **validate-* co-run note.** `validate-yaml-frontmatter.test.ts` + `validate-log-route.test.ts` in one non-isolated `bun test` fail on baseline too (skill-registry pollution); green separately and under `--isolate` (which `hooks:selftest` uses). Pre-existing, not from this change.

## Known limitations

- The `fatal` path is reachable only via schema-load failure, so the harness exercises it through a temp `CLAUDE_PROJECT_DIR` missing the schema file (per plan).
- `warnings` printing is now part of the helper contract for every profiled check; today only `validateLogSize` produces warnings.

Changed files and reasons: index.ts (gate dedupe, S14), validation-profile.ts (profile maps from shared base, S15), tests/validation-profile.test.ts (new pin), checksums.json (regenerated).
Tests run: commands above, all green.
Known limitations: above.
Unverified criteria: none.
