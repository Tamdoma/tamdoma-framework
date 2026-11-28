# Report: path-segment-check

Serial-solo implement (single-unit wave), slot A. Base `49d70762bd`, head `481ba0541`. Branch was already on current `origin/main`; refresh was a no-op.

## Changed files

- `.claude/hooks/infrastructure/path-security.ts` — `validatePathSecurity`: substring `..` test and `sensitivePatterns` array replaced by one segment pass (split on `/`+`\`, lowercased): `..` → traversal; `.git`, `.env`, `.envrc`, `.env.local`, `^\.env\..*\.local$`, non-final `secret`/`secrets` → sensitive; `credentials` pattern deleted. Segment pass placed after the windows/UNC checks so existing message assertions hold.
- `.claude/hooks/tests/path-security.test.ts` — 26 new cases (plan pass): pass set, leading-slash workspace set via `withActiveWorkspace`/`setTestSpecRoot`, traversal and nested-sensitive refusal sets.

## Commands run

- `akrogon run-check --name path-security-tests-red -- bun test ./.claude/hooks/tests/path-security.test.ts` — planned red at `c819b568b`: 12 fail / 22 pass (`check-path-security-tests-red-1795467246777-770486.log`).
- `akrogon run-check --name path-security-tests -- bun test ./.claude/hooks/tests/path-security.test.ts` — green at `481ba05`: 34/34 (`check-path-security-tests-1795467416861-856228.log`).
- `akrogon run-check --name path-security-siblings -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/blueprint-resolution.test.ts ./.claude/hooks/tests/backlink-run-identity.test.ts ./.claude/hooks/tests/paths.test.ts` — green: 344/344 (`check-path-security-siblings-1795467432384-867073.log`).
- `akrogon run-check --name satellite-rework-review -- bun test ./.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts` — green: 3/3 (`check-satellite-rework-review-1795467448782-875301.log`).
- `akrogon run-check --name no-step-added -- <diff+grep>` — zero added `export function` lines; caller list unchanged (handoff-resolver.ts, validate-handoff-schema.ts + test files); one segment loop in file (`check-no-step-added-1795467461693-883172.log`).
- `akrogon verify` — `green` on `481ba0541174bdf2ab4bd43ffc0c6d9745da174f` (`check-cheap-1795467510617-893976.log`).

## Done-criteria

1. Rest-route / committed-env / credentials passes, leading-slash under active `website` workspace — criterion test green at `481ba05` (34/34); rest-route and nested cases were red before (`path-security-tests-red`).
2. Refusal set (`..` segment forms, nested `.env`/`.ENV`/`.env.local`/`.env.staging.local`, `.envrc` nested, `.git` final, non-final `secret`/`secrets`/`SECRETS`) — same run; the six nested env cases were red before.
3. No step added — `no-step-added` run: no new export, no new call site, single pass in the function.

## check.fix — F1 repair (2026-11-23)

Review-B F1: `validatePathSecurity` checked the raw spelling while the shared resolver (`repo-paths` `normalizePath`: trim + edge-quote strip + `\\`→`/`) rewrites the same field before joining — `x/.. "` passed the segment loop then resolved to the parent directory.

Reproduction test committed first: `ec882ca9a5`, red on head (`check-f1-repro-red-1795468190324-2566999.log`, 4 fails). Fix `f6c10c6645`: segment pass runs on `normalizeRepoPath(inputPath).toLowerCase().split('/')` — one line, matching the resolver's spelling. Corrected test expectation in the same commit: `'x/..  "'` resolves to literal `.. ` (trim runs before quote strip), so it is a pass case, not traversal — evidence: `check-f1-fixed-1795468204695-2614553.log` shows the fix closes 3/4 evasions and the fourth input's real resolved value.

Proof after repair on `f6c10c6645` (rebased onto `origin/main` `31ce50938f`):

- `akrogon run-check --name f1-final -- bun test ./.claude/hooks/tests/path-security.test.ts` — 39/39 (`check-f1-final-1795468222809-2637536.log`).
- `akrogon run-check --name path-security-siblings-f1 -- bun test` (4 sibling files) — 344/344 (`check-path-security-siblings-f1-1795468244456-2698403.log`).
- `akrogon verify` — green on `f6c10c664517f6e878cb332a2224c180a6eb315f`.

Refresh record: branch rebased `49d70762bd`→`31ce50938f` at check.fix start (prior head `481ba0541` → `6b01738da2`; B's docs commit became `dfe4449a1f`); post-repair refresh was a no-op. Criterion 3 re-verified by inspection: the fix changed one line inside the same loop — still one pass, no new export or call site.

### F1 round 2 (re-review finding)

B's re-review: `normalizePath` is non-idempotent — `'x/..  "'` converges to `x/..` only after the consumer's second application inside `resolveRepoPathField` (normalizeDeclaredOutputPath → resolveRepoPathField in `deliverable-verification.ts`). Single-normalization validation still accepted it.

Fix `f1975f16b`: the segment pass iterates `normalizeRepoPath` to a fixed point, so validation judges the spelling resolution converges to — the check holds for the path as consumed at every consumer depth. plan.md criterion-2 proof corrected accordingly (implementation note).

Reproduction `843b24c47` red on head `f6c10c6645` (`check-f1-round2-red-1795468921171-3897860.log`: 3 fails; the fixture assert confirms the real `resolveRepoPathField(normalizePath(p))` returns the parent). One correction folded into the same commit: `'x/.. "\''` needs three applications — beyond the consumer's two — and the validator's stricter fixpoint refuses it anyway, so it is dropped rather than asserted.

Proof on `f1975f16b`:

- `akrogon run-check --name f1-round2-final -- bun test ./.claude/hooks/tests/path-security.test.ts` — 40/40 (`check-f1-round2-final-1795469108315-3974018.log`).
- `akrogon run-check --name path-security-siblings-r2 -- bun test` (4 sibling files) — 344/344 (`check-path-security-siblings-r2-1795469119080-3977846.log`).
- `akrogon run-check --name satellite-rework-review-r2 -- bun test ./.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts` — 3/3 (`check-satellite-rework-review-r2-1795469122667-3979328.log`).
- `akrogon verify` — green on `f1975f16beb7a4fa4c865d89501afc872b4fdf77`.

## Known limitations

- `.env.staging` (no `.local`) passes — `.gitignore` ignores only `*.local` variants; committed-file decision kept.
- A `.git`/`secret`/`secrets`/`..` *final* segment for secrets is allowed as before; `..` and the env set refuse at any position.

## Unverified criteria

None.
