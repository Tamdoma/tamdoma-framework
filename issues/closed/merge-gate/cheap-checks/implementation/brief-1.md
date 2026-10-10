# Sub-brief 1: package.json script surface (cheap/fast/lint/rest-a)

## 1. Goal
Reshape `package.json` scripts per plan D1: add `bun:verify-pin` and `framework:verify:cheap`, rewrite `framework:verify:fast` to cheap + selftest, rewrite `lint` scope, drop `test:schema-version-bumps` from `framework:verify:rest-a`. Proves done-criteria 1-3's script surface; behavior proofs for the new members belong to other units — this unit changes text only.

## 2. Acceptance criteria
1. `"bun:verify-pin": "bun .claude/hooks/scripts/verify-bun-pin.ts"` exists in `scripts`.
2. `"framework:verify:cheap"` is exactly `bun run --sequential --no-exit-on-error bun:verify-pin hooks:parity contracts:verify hooks:typecheck hooks:typecheck:state-fixtures skills:typecheck fingerprint:typecheck lint test:schema-version-bumps validators:verify-secret-env validators:verify-secret-env-index` (assert first, then that order).
3. `"framework:verify:fast"` is exactly `bun run --sequential --no-exit-on-error framework:verify:cheap hooks:selftest`.
4. `"lint"` is exactly `biome lint .claude integrations shared`.
5. `framework:verify:rest-a` no longer contains the token `test:schema-version-bumps`; every other member and order unchanged.
6. `framework:verify`, `framework:verify:core`, `framework:verify:rest-b`, `test:schema-version-bumps` itself unchanged.
7. `package.json` stays valid JSON; `bun run framework:verify:cheap` is NOT runnable yet (verify-bun-pin.ts arrives in another unit) — do not create it, do not run cheap.

## 3. Read-first
- `package.json` scripts block (lines ~8-19, ~127-131, ~162-166, ~171-176); pin at `devDependencies.bun` (~:242).
- ponytail.md (skill folder) — smallest diff wins; pure text edits here.
- Plan context: `/home/ivan/Work/infra/tamdoma/framework/issues/open/merge-gate/cheap-checks/plan.md` D1/D2/D5.

## 4. Change list and interfaces
Owns: `package.json` only. No prerequisite units; no shared test resource. Placement: add `bun:verify-pin` in the scripts block near the other verify entries (with `framework:verify*` or alphabetically beside existing `bun`-tooling entries — match local grouping); add `framework:verify:cheap` adjacent to `framework:verify:fast`/`core` lines (~:162-166). Keep file formatting (2-space indent, trailing commas as present).

## 5. Do-not
- Do not create `verify-bun-pin.ts` or any other file — another unit owns it. Reason: parallel workers, disjoint paths.
- Do not touch `framework:verify`, `rest-b`, `core`, or any script not listed. Reason: locked design names exact members.
- Do not edit `issues/config.yaml`, `biome.json`, or `tsconfig.*`. Reason: design exclusions (door step; biome includes already correct).
- Do not reorder `rest-a` beyond removing the one token. Exception to any of the above: a revised brief from A.

## 6. Ordered steps
1. Read `package.json` scripts; locate the six lines to touch. (AC all)
2. Apply the edits per criteria 1-5.
3. `bun -e 'JSON.parse(require("fs").readFileSync("package.json","utf8")); console.log("ok")'` → `ok`. (AC 7)
4. Run the commands in section 7.
5. Commit on the worktree branch: message `chore(verify): add framework:verify:cheap, scope lint, rewire fast` or equivalent; NO `Test-Change:` trailer needed (package.json is not a test path). Return commit SHA.

Advisory size: 1 file, under 6 turns.

## 7. Commands
Changed-test command (resolved from `akrogon config` test_changed), run in the worker worktree after `bun install --frozen-lockfile`:
```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```
with `AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188` exported. Both must exit 0; paste tails.

## 8. Done-when, evidence and report
All criteria true; commands above green; commit SHA returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
