# Plan: ignored-path-reader

Debate: off (`debate: "no"`). Synthesized directly from brief and locked design.

## Decisions

- D1 (design Q3b): `checkout-guard-shared.ts` exports one pure parser of `git status --porcelain=v1 -z` stdout, `parsePorcelainZ(buffer: Buffer): PorcelainRow[]` returning `{ xy, relPath }` rows decoded utf8. A row whose `xy` contains `R` or `C` consumes the next NUL field as the rename/copy source and never yields it.
- D2 (design Q3b): `snapshotIgnoredEntries` runs `git status --porcelain=v1 -z --ignored` and feeds the stdout buffer through `parsePorcelainZ`, keeping `!!` rows only, the trailing-slash strip, `isScratchExcluded` exclusions and `walkIgnoredDir`. `--ignored` stays plain (not `--ignored=matching`).
- D3 (design Q4a): `snapshotIgnoredEntries` throws when `git status` or `git rev-parse --show-toplevel` exits non-zero or cannot spawn. The error names the git args, cwd, exit code and stderr, or the spawn `error.message`; never stdout. The `rev-parse` failure no longer falls back to `cwd`.
- D4: `run-with-checkout-guard.ts` `readPorcelain` keeps its args (`--porcelain=v1 -z --untracked-files=all`), its throw and `hashCheckoutEntry`; only its field loop is replaced by `parsePorcelainZ`.
- D5 (open question): the root-state guard reports the new throw the same way the checkout guard reports a snapshot failure. `ignoredBefore` failure: `console.error('[root-state-guard] <message>')` then `process.exit(1)` before the child spawns. `ignoredAfter` failure: the message is pushed into `violations`, reported as `[root-state-guard] <violations>; <child fact>` with exit 1.
- D6 (design Q4a): the check-scratch test "non-git cwd yields an empty snapshot and cannot fail the sensor" is deleted as a false expectation; criterion 4 replaces it.
- D7 (chart design, off route): `git-ops.ts` `parsePorcelainPath` and `step-baseline.ts` `parsePorcelainLine` stay unchanged; newline and non-UTF8 bytes in paths remain a known limitation shared with the parser's utf8 decode.

## Acceptance criteria (from brief)

1. In a git repo whose root path contains a space and which holds pre-existing ignored files that git lists individually, named with a space, a tab and a non-ASCII character, the checkout guard and the root-state guard with `--check-scratch` each run a child that changes nothing and exit 0.
2. In the same repo, a child that creates an ignored file named with a space makes each guard exit non-zero with a message naming that file's path.
3. With a staged rename whose source file name begins `!! `, both guard forms pass a child that changes nothing; the rename's source field never enters the ignored snapshot.
4. When `git status` or `git rev-parse --show-toplevel` fails for the ignored snapshot, including a cwd that is not a git repo, the root-state guard with `--check-scratch` exits non-zero before running the child, naming the git command and its error.

Standing-design reading: criteria 1 and 2 reproduce the proven ENOENT bug and are red on the base; criteria 3 and 4 are new behavior, shown by red-on-base (4) and by one deliberate break (3).

## Read-first paths

- `.claude/hooks/scripts/checkout-guard-shared.ts` — `snapshotIgnoredEntries`, `isScratchExcluded`, `walkIgnoredDir`
- `.claude/hooks/scripts/run-with-checkout-guard.ts` — `readPorcelain`, `snapshotCheckout`, `diffCheckouts`
- `.claude/hooks/scripts/run-with-root-state-guard.ts` — `--check-scratch` snapshot calls and violation reporting
- `.claude/hooks/tests/run-with-checkout-guard.test.ts`, `.claude/hooks/tests/run-with-root-state-guard.test.ts` — existing fixtures (`withCheckoutRepo`, `withScratchRepo`, `runScratchGuard`, `runCheckoutGuard`)
- `issues/chart/spaced-path-output/forks/spaced-path-readers.md` — locked Q3b/Q4a rationale and the readiness `proofs` record of `-z` behavior

## Needed interfaces

```ts
interface PorcelainRow { readonly xy: string; readonly relPath: string }
export function parsePorcelainZ(stdout: Buffer): PorcelainRow[]
```

Consumers: `readPorcelain` (tracked/untracked bucketing, hashing) and `snapshotIgnoredEntries` (`!!` rows → `relPath` → lstat/walk set).

## Work units

Every wave ends up holding one unit, so this is a serial-solo run: A implements.

- U1: Add `parsePorcelainZ` to `.claude/hooks/scripts/checkout-guard-shared.ts`; rewrite `snapshotIgnoredEntries` per D2/D3; switch `readPorcelain` in `.claude/hooks/scripts/run-with-checkout-guard.ts` per D4; wrap the two `--check-scratch` snapshot calls in `.claude/hooks/scripts/run-with-root-state-guard.ts` per D5. Owns those three script paths. Shared test resource: none (each run uses its own mkdtemp repo).

## Test additions (already written, red-first on the leaf branch before product code)

New `describe('spaced-path porcelain readers')` in `run-with-checkout-guard.test.ts` and new `describe('spaced-path scratch readers')` in `run-with-root-state-guard.test.ts`. Shared fixture: `withSpacedRepo` creates `mkdtemp(os.tmpdir() + '/guard spaced-')` + `/repo`, `git init`, `.gitignore` `*.tmp\n.temp/\n`, ignored files `a b.tmp`, `c<TAB>d.tmp`, `é.tmp` (git lists each individually — file-pattern ignore), tracked `tracked.txt`, initial commit.

- C1 test, both files: clean child `process.exit(0)` → guard status 0, no 'new ignored entries' in stderr.
- C2 test, both files: child writes `notes a.tmp` → guard status 1, stderr contains `new ignored entries` and `notes a.tmp`.
- C3 test, both files: `git mv '!! source.txt' renamed.txt` staged (file created and committed first so `git mv` works), clean child → status 0.
- C4a test (root-state file): cwd `plain/` not a git repo → status 1, stderr contains `git status --porcelain=v1 -z --ignored` and `not a git repository`, and the child's marker file does not exist (fails before the child). Replaces the deleted non-git-empty test.
- C4b test (root-state file): PATH-prepended `git` shim that exits 3 on `rev-parse`, delegates otherwise → status 1, stderr contains `git rev-parse --show-toplevel`, marker file absent.

## Done-criterion proofs

- C1 — boundary: each guard CLI over the spaced mkdtemp repo. Before: `lstat '<root>/"a b.tmp"'` ENOENT crash (uncaught), status 1. After: status 0. Catches the quoted-path lstat failure. Command: `akrogon run-check --name c1-spaced-clean -- bun test -t 'spaced repo with spaced ignored entries passes a clean child' ./.claude/hooks/tests/run-with-checkout-guard.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts`. Size: seconds. Rerun: any change to the parser or snapshot.
- C2 — boundary: same repo, child adds `notes a.tmp`. After: status 1 naming `notes a.tmp` under `new ignored entries`. Before: ENOENT on `a b.tmp` names only the pre-existing file, so the assertion fails red. Command: `akrogon run-check --name c2-spaced-plant -- bun test -t 'named with a space' ./.claude/hooks/tests/run-with-checkout-guard.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts`. Size: seconds. Rerun: parser/snapshot/violation-report changes.
- C3 — boundary: staged `R` row whose `-z` source field reads `!! source.txt`; if a parser yields it as a row it lands in `entries`, then `lstat` ENOENTs (the source no longer exists on disk). Command: `akrogon run-check --name c3-rename-bang -- bun test -t 'staged rename' ./.claude/hooks/tests/run-with-checkout-guard.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts`. Size: seconds. Shown red by a deliberate break: `snapshotIgnoredEntries` patched to parse `-z` itself without consuming the rename source field; that break makes both tests exit 1 (uncaught ENOENT on `!! source.txt`), reverted after the recording. Passes on base since the base reader never sees the field.
- C4 — boundary: `--check-scratch` CLI; marker file written by the child proves ordering. Before: `status` non-zero → empty set → clean run exits 0 (status-failure case) and `rev-parse` failure falls back to `cwd` (rev-parse case). After: exit 1 naming the git args and error, marker absent. Command: `akrogon run-check --name c4-git-failure -- bun test -t 'fails before the child runs' ./.claude/hooks/tests/run-with-root-state-guard.test.ts`. Size: seconds. Rerun: snapshot throw or reporting-path changes.

## Verification

- `checks.cheap` (`akrogon run-check --name 'cheap' -- sh -c 'flock ... bun install ... akrogon guard own-modules && bun run framework:verify:cheap'`) covers the leaf's tests through `hooks:selftest` inside `framework:verify` staging at merge; during implementation the per-criterion commands above plus `bun run hooks:typecheck` cover the touched files.
- No `merge_checks` addition; the brief names no whole-suite requirement.
- Docs: no agent or human doc is affected — `AREA.md` mentions the guard only as the verify wrapper, and the message prefix `[root-state-guard]` is unchanged.

## Recorded red runs

- C1: `check c1-spaced-clean: 1 implementation/check-c1-spaced-clean-1792604877014-104101.log` — both tests fail status 1; stderr shows `ENOENT ... lstat '<root>/"a b.tmp"'`, the incident crash.
- C2: `check c2-spaced-plant: 1 implementation/check-c2-spaced-plant-1792604885785-107994.log` — both tests fail: stderr carries the ENOENT on `"a b.tmp"`, never `new ignored entries` nor `notes a.tmp`.
- C3: `check c3-rename-bang: 0 implementation/check-c3-rename-bang-1792604908632-124747.log` (base green); deliberate break `check c3-break-nonconsuming: 1 implementation/check-c3-break-nonconsuming-1792604916315-128153.log` — non-consuming `-z` reader turns both tests red status 1.
- C4: `check c4-git-failure: 1 implementation/check-c4-git-failure-1792604899296-119051.log` — both cases exit 0 on base: empty set on `status` failure and `cwd` fallback on `rev-parse` failure.

Tests committed on the leaf branch ahead of product code: `c4995ab15`.
