# Plan: path-segment-check

Pass: plan.synthesis, slot A. Sources: brief.md, design.md (Q2 correction + #836 + standing design), live checkout.

## Decisions

- **D1** — Replace the `includes('..')` test and the `sensitivePatterns` array with a single post-UNC pass: split `inputPath` once on `/` and `\`, lowercase each segment, and refuse per segment. Keeps the existing message strings (`traversal`, `sensitive`) — no caller parses them, but keeping them keeps every existing assertion green.
- **D2** — Refused segments: `..` → traversal; `.git`, `.env`, `.envrc`, `.env.local`, or `^\.env\..*\.local$` → sensitive (the `.gitignore:12-15` set, `.envrc` kept per B K4, `.*` so `.env..local` matches gitignore `*` semantics); a non-final `secret` or `secrets` → sensitive. `credentials` pattern deleted outright — it names no protected file.
- **D3** — Check order preserved: type → empty → windows → UNC → segment pass → prefix allowlist. Keeps `C:\secret\file.md` → 'absolute windows', `\\server\share` → 'unc', `../secret.md` → 'traversal' for existing tests.
- **D4** (answers "Open for the plan") — Tests set the active workspace via a `withActiveWorkspace` helper: a `mkdtemp` spec root containing `orchestrator/state.md` with `workspace: website`, pinned by `setTestSpecRoot()` (exported from `paths.ts`, resets `cachedWorkspace` and returns a restore callback). Per-test scope; no global mutation survives `finally`.
- **D5** — Diff confined to the body of `validatePathSecurity`: no new exported function, no new call site, signature unchanged. Callers `handoff-resolver.ts:192,197` and `validate-handoff-schema.ts:772,1021,1395` untouched.

## Read-first

- `.claude/hooks/infrastructure/path-security.ts` — the function.
- `.claude/hooks/tests/path-security.test.ts` — existing assertions + new cases.
- `.claude/hooks/infrastructure/paths.ts` — `activeWorkspace()`/`cachedWorkspace`/`setTestSpecRoot`.
- `.gitignore:12-15` — the env refusal set.
- `.claude/skills/dev-build-astro/kit/README.md:213-225` — committed URL-only env files.
- `learnings/LESSONS.md` — `bun test` needs `./` prefix; leaf artifacts live in the registered checkout's issues tree; grep the function across `*.test.ts` for sibling assertions.

## Needed interfaces

- `validatePathSecurity(inputPath: unknown, key: string): string | null` — unchanged signature.
- `setTestSpecRoot(specRoot: string): () => void` — existing, from `../infrastructure/paths`.

## Checklist (serial-solo: one unit)

- **Wave 1 / U1** — `.claude/hooks/infrastructure/path-security.ts`: implement D1–D3. Owns that file only; test file already landed (`6854352f`). Criteria 1–3 proven by commands below.
- Docs affected: none — every doc enumeration is generic "no path traversal" guidance; none names the substring set.

## Criterion proofs

1. **Criterion 1** (rest-route / env-file / credentials passes + leading-slash under active website workspace): `akrogon run-check --name path-security -- bun test ./.claude/hooks/tests/path-security.test.ts` → 34/34 green. Boundary: `validatePathSecurity` return `null`. Catches: #836 refusal, credentials false positive, committed-env refusal. Size: seconds. Rerun trigger: any diff to `path-security.ts` or the test file. Red before: check log `path-security-tests-red` (12 fails, below).
2. **Criterion 2** (refusal set): same command. Boundary: rejection string containing key + `traversal`/`sensitive`. Catches: nested `.env`/`.envrc` escape (anchored-to-start regex today), `a/../b` segment traversal. Red before on the six nested cases. The criterion holds for the path **as consumed** — including every normalization applied after validation — so the proof also covers the validator↔resolver invariant: any declared spelling whose repeated normalization (the consumer's `normalizePath` applied again inside `resolveRepoPathField`, e.g. `deliverable-verification.ts`) converges to a `..` or refused segment is rejected by `validatePathSecurity`, and legal spellings (rest-route names, `a..b`, literal interior `.. ` segments) pass.
3. **Criterion 3** (no step added): `git --no-pager diff origin/main...HEAD -- .claude/hooks/infrastructure/path-security.ts` — no `export function` added, no new call site; `grep -rn "validatePathSecurity\|isActiveNamedWorkspaceArtifactPath" .claude --include=*.ts` — caller list unchanged (handoff-resolver.ts:192,197; validate-handoff-schema.ts:772,1021,1395; test files). One segment loop in the file. Size: seconds. Rerun trigger: leaf diff.

## Checked conditions

- "under an active website workspace" (crit 1): D4 fixture pins `TAMDOMA_TEST_SPEC_ROOT` per test with restore+`rmSync` in `finally`; `cachedWorkspace` reset on both pin and restore — no leak between cases. Cases: three leading-slash tests.
- "nested `.env` cases failing before the change" (crit 2): `website/.env`, `.ENV`, `.env.local`, `.env.staging.local`, `x/.env/y`, `x/.envrc` all red before (log below).
- "non-final qualifier" (crit 2): `assets/secrets` passes (final segment), `x/secret/y` + `x/secrets/y` + `x/SECRETS/y` refuse — both directions in one run.
- Case-insensitivity kept: `website/.ENV` + `x/SECRETS/y` cases.
- `.env.<x>.local` boundary can't swallow committed files: `.env.staging.local` refuses while `.env.production`/`.env.development`/`.env.example` pass.
- Bare leading-slash outside an active workspace stays refused (design C): unreachable by this diff — the pass path is still the untouched prefix rule + unchanged `isActiveNamedWorkspaceArtifactPath`; the segment loop only adds refusals. Traced, no case needed.
- No condition on windows/UNC/empty/type: untouched early checks, covered by the 8 pre-existing tests.

## Red-at-planning record

`akrogon run-check --name path-security-tests-red -- bun test ./.claude/hooks/tests/path-security.test.ts` → exit 1, 12 fails / 22 pass, log `check-path-security-tests-red-1795467246777-770486.log`. Failing: `[...home].astro`, `a..b`, `credentials.astro` (relative + leading-slash forms); `website/.env`, `.ENV`, `.env.local`, `.env.staging.local`, `x/.env/y`, `x/.envrc`. Passing at base as expected: `.env.production`, `.env.development`, `.env.example`, `assets/secrets`, all traversal and pre-existing sensitive cases. Committed: `6854352f` (Test-Change trailer).

## Implementation notes

- 2026-11-23 (check.fix round 2, review-B F1): criterion-2 proof rule corrected — the traversal/sensitive refusal must hold for the path as consumed after repeated normalization, not only the validator's first normalization. `normalizePath` is non-idempotent: `x/..  "` → `x/.. ` (one application) → `x/..` (the consumer's second application inside `resolveRepoPathField`, resolving to the parent). The segment check therefore runs on the fixpoint spelling (iterate `normalizeRepoPath` to stability); the proof exercises the real consumer calls `normalizePath` + `resolveRepoPathField`.


- 2026-11-23: run is serial-solo — the single wave holds one unit, so A implements directly with no workers.
- 2026-11-23 (D3 refinement): the `..` segment test moved below the windows/UNC checks inside the same function so `C:\secret\file.md` keeps reporting 'absolute windows' — the traversal return text is unchanged.

## Notes

- No credentials named in design → no `Missing:` check required.
- No model-choice criteria; every criterion names a literal one-right-answer source.
- Open limitation: `.env.staging` (no `.local` suffix) passes — `.gitignore` only ignores `*.local` variants; consistent with the committed-files decision.
- Slow-run restart boundaries: n/a — proof is a seconds-scale bun test.
