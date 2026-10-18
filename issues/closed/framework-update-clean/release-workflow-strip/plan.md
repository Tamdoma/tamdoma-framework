# Plan: release-workflow-strip

Leaf: `issues/open/framework-update-clean/release-workflow-strip` (repo: framework, worktree branch `release-workflow-strip`).

## Decisions

- **D1. One shared builder owns the release transform.** New zero-dependency script `.claude/skills/admin-factory-update/scripts/release-build.ts`. It exports `RELEASE_DROPS: readonly string[] = ["issues", ".github/workflows/release-branch.yml"]` as the single definition of the drop list, and `buildReleaseCommit(opts): string` doing read-tree -> `git rm -rq --cached --ignore-unmatch --` each drop -> write-tree -> prev-tree no-op check -> commit-tree. `opts`: `{ repoDir: string; ref: string; previousRef: string | null; drops?: readonly string[] }`. `previousRef` resolves a ref that must already exist locally (`"refs/heads/release"` for the test publisher, `"origin/release"` for the CLI, `null` for replay). Parents are `[prev?, ref]` in that order (previous release first, then the main commit), preserving first-parent order for `readShippedTuples`. Same-SHA message kept verbatim: `release: main <sha> without issues/` (locked: commit message carries the historical wording; no requirement renames it).
- **D2. The CLI lives in the same script and is what the workflow runs.** `import.meta.main` reads `GITHUB_SHA` from the environment (set by Actions; errors with usage when absent), resolves `previousRef: "origin/release"`, prints the kept `release already matches main without issues/` line and exits 0 on no-op, else pushes `commit:refs/heads/release` to origin. Bot identity and `GIT_INDEX_FILE` move inside the script (same values `github-actions[bot]` / `41898282+github-actions[bot]@users.noreply.github.com`, index under `mkdtempSync` in `os.tmpdir()`), so the step needs no env block and no `runner.temp`.
- **D3. The publish step becomes one line.** `.github/workflows/release-branch.yml` keeps trigger, permissions, concurrency, checkout fetch-depth 0, bun 1.4.2, and the bun.lock step verbatim. The publish step's `env:` block is deleted; its run is exactly `bun .claude/skills/admin-factory-update/scripts/release-build.ts`. The step name becomes `Publish main without issues/ and the release workflow as release`.
- **D4. Both test builders delegate to the script (design "one release-tree builder").** `test/release-publisher.ts` keeps exporting `publishRelease(frameworkDir, opts?: { drops?: readonly string[] })`, implemented as `buildReleaseCommit({ repoDir, ref: "main", previousRef: "refs/heads/release", drops })` plus `update-ref refs/heads/release`. `test/replay-consumer.ts` `buildRelease` delegates to `buildReleaseCommit({ repoDir: <bare>, ref: mainSha, previousRef: null })` plus `update-ref`; the planning-prompted `drops` option already added to `publishRelease` is the same `opts.drops` the delegate forwards. Answers the design's first "Open for the plan": these parameters serve all three callers without changing what each test proves.
- **D5. Legacy releases come from an option, not a new harness mode (design's second "Open for the plan").** `PairOptions` gains `oldReleaseDrops?: readonly string[]`; `buildFramework` forwards it to the first `publishRelease` call only. The second publish and `opts.publishRelease` behavior are unchanged. The criterion-3 fixture uses `oldReleaseDrops: ["issues"]` for a release that still shipped `release-branch.yml`, inside today's `setupPair` temp-repo setup.
- **D6. One new fixture file proves all three criteria.** `test/release-strip.fixtures.ts`, auto-discovered by `run-fixtures.ts`. Sections report PASS/FAIL independently and the file exits 1 when any failed (RefusalCase pattern).
- **D7. No updater, doc, or config change.** `planUpdate`'s remove-op rule (`n` absent, `i` present) already implements installed-ownership removal: unedited local copy → remove op, no local edit; hand-deleted copy → no op. No `.github/` file other than `release-branch.yml` is touched. `issues/config.yaml` unchanged. No human or agent doc describes the publish step's internals, so no doc line is affected.

Design/brief conflict note: none found. The standing-design line "not a merge check" describes intent; `test:factory-update` already sits inside `framework:verify:rest-a`, which `merge_checks.verify` runs — the plan changes no wiring either way.

## Read-first

- `.github/workflows/release-branch.yml` — locked step surface.
- `.claude/skills/admin-factory-update/test/release-publisher.ts` — publisher to delegate.
- `.claude/skills/admin-factory-update/test/replay-consumer.ts` — `buildRelease` (~line 280) to delegate; parent-order and no-op semantics must survive.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — `setupPair`/`buildFramework`/`PairOptions`; `publishRelease` re-export.
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` `planUpdate` — installed-ownership remove rule (D7), do not touch.
- `.claude/skills/admin-factory-update/test/markerless-first-parent.fixtures.ts`, `untouched.fixtures.ts` — fixture style: manual index-build pattern, assertion helpers.
- `docs/reference-index.md`, `.claude/skills/AREA.md`, `learnings/LESSONS.md` — grounding; lesson `2026-09-13 bun test <path> needs ./ prefix` noted (proof commands run `.ts` files directly, not `bun test`).

## Interfaces

```ts
// scripts/release-build.ts (new)
export const RELEASE_DROPS: readonly string[]; // ["issues", ".github/workflows/release-branch.yml"]
export type BuildReleaseOpts = { repoDir: string; ref: string; previousRef: string | null; drops?: readonly string[] };
export const buildReleaseCommit: (opts: BuildReleaseOpts) => string;
// CLI: GITHUB_SHA env required; prev = origin/release; push origin <sha>:refs/heads/release

// test/release-publisher.ts
export const publishRelease: (frameworkRepoDir: string, opts?: { drops?: readonly string[] }) => string;

// test/fixture-harness.ts
export type PairOptions = { ..., oldReleaseDrops?: readonly string[] };
```

## Checklist

### Wave 1

- **W1U1** `scripts/release-build.ts` (new): `RELEASE_DROPS`, `buildReleaseCommit`, CLI with `GITHUB_SHA` + push to `refs/heads/release`, embedded bot identity and temp index, bun builtins + git only, no repo imports.
  - Owns: `.claude/skills/admin-factory-update/scripts/release-build.ts`

### Wave 2 (each unit needs W1U1 landed)

- **W2U1** Workflow: publish step delegates (D3); env block and inline plumbing removed; trigger/permissions/concurrency/bun-setup/lockfile steps untouched.
  - Owns: `.github/workflows/release-branch.yml`
- **W2U2** `test/release-publisher.ts`: delegate to `buildReleaseCommit` + `update-ref` (D4); header comment updated.
  - Owns: `.claude/skills/admin-factory-update/test/release-publisher.ts`
- **W2U3** `test/replay-consumer.ts`: `buildRelease` delegates (D4); header comment updated; no other change.
  - Owns: `.claude/skills/admin-factory-update/test/replay-consumer.ts`

Owned paths are disjoint; all three share only the W1U1 prerequisite, so they share wave 2.

## Proof mapping

| Criterion | Observation (real boundary) | State before → after | Failure it catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1 | `git ls-tree` on a release commit built by the shared builder from a fixture framework holding `release-branch.yml`, `issues/`, `ci-checks.yml`; framework repo HEAD/status read before/after | release tree has `ci-checks.yml`, lacks `release-branch.yml` and `issues/`; HEAD and status identical | drop-list drift: file re-shipped or over-stripped; builder mutating the source checkout | `bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts` (section `release-strip`); suite route `bun run test:factory-update` | seconds / minutes | any edit to `release-build.ts`, `release-publisher.ts`, `fixture-harness.ts` |
| 2 | Publish step's `run` line extracted from live `release-branch.yml` via js-yaml and executed in a disposable repo + bare origin with no `node_modules`; `git ls-remote origin refs/heads/release` and commit fields read | no release ref → commit exists, parent `[GITHUB_SHA]`, bot author, workflow file and `issues/` absent; second run prints no-op line | publish step bypassing the builder; builder needing installed packages or npm deps | same file (section `workflow-step`); suite route `bun run test:factory-update` | seconds / minutes | any edit to `.github/workflows/release-branch.yml` or `release-build.ts` |
| 3 | `runRunner` inside `setupPair` consumers (`oldReleaseDrops: ["issues"]` legacy release, marker `old`); file presence in worktree/HEAD, runner exit code, commit delta | case A unedited copy: file present → absent, exit 0, no local-edit stop; case B hand-deleted: exit 0, file stays absent, marker commit lands | installed copies never removed (workflow token scope failure #250); false local-edit stop | same file (sections `installed-copy-removed`, `hand-deleted-copy`); suite route `bun run test:factory-update` | seconds / minutes | any edit to `release-build.ts`, `release-publisher.ts`, `fixture-harness.ts`, `run-factory-update.ts` |

Checks: `checks.cheap` (name `cheap`) covers typecheck/lint/skills scans; `merge_checks.verify` covers the full suite including `test:factory-update`. No criterion needs a whole `framework:verify` run beyond merge.

## Red evidence (planning pass)

`akrogon run-check --name release-strip-red -- bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts` exited 1; log `implementation/check-release-strip-red-1792261379996-1655814.log` under the leaf folder, check line `check release-strip-red: 1`:

- criterion 1 → `FAIL release-strip: release still ships .github/workflows/release-branch.yml`
- criterion 2 → `FAIL workflow-step: publish step run is not exactly \`bun .claude/skills/admin-factory-update/scripts/release-build.ts\``: current run block is the inline git plumbing
- criterion 3a → `FAIL installed-copy-removed: installed copy .github/workflows/release-branch.yml still present after update`
- criterion 3b → `FAIL hand-deleted-copy: hand-deleted consumer reported a local edit: exit=2 out=.github/workflows/release-branch.yml` — today the updater also treats a released-then-hand-deleted path as a local edit because the file is absent from both installed and incoming

## Planning test commit

Committed as `3a96de09d test(release-workflow-strip): reproduce release workflow strip criteria` on the leaf branch before product code: `test/release-strip.fixtures.ts` (new), `fixture-harness.ts` (`oldReleaseDrops` pass-through), `release-publisher.ts` (`opts.drops` on the current inline implementation), with `Test-Change:` trailers for the two changed existing test files.

## Blockers / credentials

None. `env: []`, `env_names: []`, no `Missing:` lines in `akrogon status`. Readiness proofs in `readiness.yaml` already cover the multi-path `git rm` on the real tree and confirm the Actions job installs no packages.
