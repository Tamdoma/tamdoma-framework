# Sub-brief 2: Bun runtime assert script + test

## 1. Goal
Create `.claude/hooks/scripts/verify-bun-pin.ts` (plan D2) and `.claude/hooks/tests/verify-bun-pin.test.ts`. Proves done-criterion 5: passes on the pinned runtime (installed `node_modules/bun` = `1.4.2-canary.20261008.1+620b50f`, that binary's `Bun.revision` starts `620b50f6a`) and exits 1 with a named JSON error on revision mismatch or pin mismatch.

## 2. Acceptance criteria
1. `bun .claude/hooks/scripts/verify-bun-pin.ts` resolves repo root as `path.resolve(import.meta.dir, "../../..")` (never cwd) and checks, in order:
   a. `node_modules/bun/package.json` absent or unparsable → stderr JSON `{error: "BunPinPackageMissing", ...}`, exit 1.
   b. Installed `version` has no `+` suffix → `{error: "BunPinMissingRevisionHash", ...}`, exit 1.
   c. Root `package.json` `devDependencies.bun` !== installed version minus the `+<hash>` suffix → `{error: "BunPinMismatch", ...}` naming pin and installed version, exit 1.
   d. `Bun.revision` does not start with the installed version's `+`-suffix hash → `{error: "BunRuntimeRevisionMismatch", ...}` naming revision and required prefix, exit 1.
   e. All hold → one stdout line naming the pinned revision, exit 0.
2. Test file `.claude/hooks/tests/verify-bun-pin.test.ts` (bun:test) proves: green on this repo (spawn `node_modules/.bin/bun` explicitly — the pinned binary — on the real script; assert exit 0), and each named error via a temp dir holding only a copied script, a `package.json`, and a fabricated `node_modules/bun/package.json` (for `BunPinMismatch`: pin edited to differ; for `BunRuntimeRevisionMismatch`: fabricated installed version suffix like `+deadbeef`, any bun binary works since `deadbeef` never prefixes a real revision; for `BunPinPackageMissing`: temp dir without `node_modules/bun`; `BunPinMissingRevisionHash`: fabricated version `9.9.9` with no suffix). `Bun.spawn`/`spawnSync` any bun on PATH is fine for the temp-dir cases since the failure is deterministic; only the green case needs the pinned binary.
3. The script is strict-TS-clean (`hooks:typecheck` covers `.claude/hooks/**/*.ts`) and lint-clean under `biome lint .claude`.
4. No mutation of inputs; pure reads.

## 3. Read-first
- `.claude/hooks/scripts/run-with-root-state-guard.ts` — sibling script style under this dir (imports, error JSON shape, exit codes).
- `.claude/hooks/tests/bun-runtime-pin.test.ts` — the precedent test and `PINNED_REVISION_PREFIX = '620b50f6a'`; note it asserts the *running* runtime, yours must not (assert the spawned pinned child's behavior only).
- `package.json` `devDependencies.bun` value (pin source) and `node_modules/bun/package.json` (installed source).
- ponytail.md (skill folder) — smallest check that fails if the assert breaks.
- Plan D2 + Implementation notes at `/home/ivan/Work/infra/tamdoma/framework/issues/open/merge-gate/cheap-checks/plan.md`.

## 4. Change list and interfaces
Owns: the two new files. No prerequisite; no shared test resource (temp dirs under `os.tmpdir()`). Interface consumed by others: package script name `bun:verify-pin` = `bun .claude/hooks/scripts/verify-bun-pin.ts` (added by unit 1).

## 5. Do-not
- Do not edit `package.json`, `biome.json`, or any existing test (including `bun-runtime-pin.test.ts`). Reason: unit 1 owns package.json; the existing test is deliberate and unchanged by this leaf.
- Do not write `Bun.revision` comparisons into module state or cache; keep the script a pure three-step check. Reason: criteria demand one readable assert.
- Do not spawn `bun run` inside the test for the green case — `bun test` runs on the host binary here (host revision `744846f…`), so `bun run` inside it would resolve the worktree `.bin` correctly anyway BUT the green path's contract is the pinned binary; spawn `node_modules/.bin/bun` directly. Reason: the contract being proven is the pinned runtime's own `Bun.revision`.
- Temp dirs: `mkdtempSync` under `os.tmpdir()`, cleaned in `afterEach`/`finally`. Reason: repo lesson — predictable tmp names and stray scratch.
- Exception to the above: a revised brief from A.

## 6. Ordered steps
1. Read `run-with-root-state-guard.ts` for style; write `verify-bun-pin.ts` to satisfy AC1. Deliberate-break check before tests exist is folded into step 3's cases.
2. Write the test file with the five cases in AC2 (green, missing pkg, missing hash, pin mismatch, revision mismatch).
3. Run `bun test ./.claude/hooks/tests/verify-bun-pin.test.ts` — `./` prefix is required (bare path is a name filter). All green.
4. Manual live check: `node_modules/.bin/bun .claude/hooks/scripts/verify-bun-pin.ts` → exit 0; `/usr/bin/bun .claude/hooks/scripts/verify-bun-pin.ts` → `BunRuntimeRevisionMismatch` exit 1 (host is 1.4.2). Paste both outputs.
5. `bunx tsc --noEmit -p tsconfig.hooks.json` → clean.
6. Run section 7 command.
7. Commit: `feat(verify): assert pinned bun runtime` or equivalent. New test file → no `Test-Change:` trailer required. Return SHA.

Advisory size: 2 files, under 12 turns.

## 7. Commands
After `bun install --frozen-lockfile` in the worktree:
```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```
with `AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188` exported. Plus the targeted run `bun test ./.claude/hooks/tests/verify-bun-pin.test.ts`. Paste tails.

## 8. Done-when, evidence and report
AC1-4 true; targeted test green; check command green; commit SHA returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
