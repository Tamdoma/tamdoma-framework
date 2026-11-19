# Brief 2: U2 snapshot core takes its spec root, discard fixture passes its own

## 1. Goal

Plan decisions D4, D5 (design decision 4 of `forks/temp-root-restore.md` Taken). The in-process deployed-snapshot write takes its spec root as an argument, so the discard fixture's late body (from a timed-out case) cannot write into the next case's root through `TAMDOMA_TEST_SPEC_ROOT`.

## 2. Numbered acceptance criteria

1. `deployed-snapshot.ts` exports `publishSnapshotIn(specRoot, networkId, siteId, siteRoot, meta)` holding today's `publishSnapshot` body, with the snapshot root computed from `specRoot`.
2. `publishSnapshot(networkId, siteId, siteRoot, meta)` keeps its signature and returns `publishSnapshotIn(rootSpecDir(), networkId, siteId, siteRoot, meta)`, so every other caller (`dev-cf-pages-deploy/scripts/deploy-core.ts`, `run-network.ts`, tests) still honours `TAMDOMA_TEST_SPEC_ROOT`.
3. The path segments live in one place: `network-paths.ts` gains `networkControlRootIn(specRoot, networkId)` and `networkControlRoot(networkId)` returns `networkControlRootIn(rootSpecDir(), networkId)`. `deployed-snapshot.ts` gains `deployedSnapshotRootIn(specRoot, networkId, siteId)` and `deployedSnapshotRoot(networkId, siteId)` delegates to it with `rootSpecDir()`.
4. `fixture.ts`: `buildSite` takes `specRoot: string` as its first parameter and calls `publishSnapshotIn(specRoot, ...)`; `createFixture` passes its existing `specRoot` (`join(project.root, '.spec')`) to both `buildSite` calls.
5. Existing tests stay green (section 7). `late-case.test.ts` stays red in your worktree until U1 lands; that is expected and is A's to prove.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` (whole; `publishSnapshot` at line 105, `deployedSnapshotRoot` at line 19)
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` (lines 1-6)
- `.claude/skills/_shared/libraries/repo-paths/index.ts:147-153` (`rootSpecDir`; `paths.ts` re-exports it — `network-paths.ts` already imports it from `'../../../../hooks/infrastructure/paths'`)
- `.claude/skills/admin-satellite-discard/test/fixture.ts:207-246` (`buildSite`), `:347` (`createFixture`)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `network-paths.ts`: `export function networkControlRootIn(specRoot: string, networkId: string): string` returning `join(specRoot, 'workspaces', 'seo', 'satellite-network', networkId)`; `networkControlRoot` delegates.
- `deployed-snapshot.ts`: `export function deployedSnapshotRootIn(specRoot: string, networkId: string, siteId: string): string` returning `join(networkControlRootIn(specRoot, networkId), 'deployed', siteId)`; `deployedSnapshotRoot` delegates with `rootSpecDir()`; `export async function publishSnapshotIn(specRoot: string, networkId: string, siteId: string, siteRoot: string, meta: Omit<SnapshotMeta, 'tree_hash'>): Promise<SnapshotMeta>`; `publishSnapshot` delegates. The first argument is a spec root (what `rootSpecDir()` returns), not a repo root.
- `fixture.ts`: as criterion 4. Swap the import to `publishSnapshotIn` if `publishSnapshot` becomes unused there.
- Owned paths: the three files above. Lands first: nothing. Shared test resource: none (temp dirs). Worktree: `/home/ivan/.akrogon/worktrees/framework/timed-out-case-keeps-its-root-u2`, created at commit `685efeff8`.

## 5. Do-not, reasons and exceptions

- Do not edit any test file (`*.test.ts`, `late-case.fixture.ts`): tests are locked after planning. `fixture.ts` is the one exception named by design decision 4, and only for criterion 4. A red planned test once your code is correct is a mismatch you return with evidence.
- Do not touch the harness files (U1 owns `spec-sandbox-preload.ts` and `temp-project-root.ts` in parallel). Exception: a revised brief from A.
- Do not change any other `publishSnapshot` caller or any of the 143 `rootSpecDir()` call sites: excluded by the design. Exception: none.
- Never run any `git stash` subcommand: every worktree shares one stash and a pop can lift a sibling's edit. To set work aside, make a WIP commit; before returning, `git reset --soft 685efeff8` and make the unit's one commit.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

Reasons and exceptions restated: tests are A's (exception: `fixture.ts` per design decision 4); owned paths keep the parallel unit disjoint (exception: revised brief); other callers and call sites are excluded by the design (no exception); the shared stash makes `git stash` unsafe (use a WIP commit and a soft reset instead).

## 6. Ordered steps

1. Run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Edit `network-paths.ts` and `deployed-snapshot.ts` (criteria 1, 2, 3).
3. Edit `fixture.ts` (criterion 4).
4. Run the section 7 commands; all exit 0.
5. Commit once with this message shape (the trailer is required because `fixture.ts` matches the test-file path rule):

```
fix(satellite): publish snapshots into an explicit spec root

<one or two lines of body>

Test-Change: .claude/skills/admin-satellite-discard/test/fixture.ts design decision 4 (forks/temp-root-restore.md Taken): buildSite publishes into the fixture's own spec root; no expectation changed
```

No co-author line.

Advisory size: 3 files, under 12 turns.

## 7. Commands

- `akrogon run-check --name u2-snapshot -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/deployed-snapshot.test.ts`
- `akrogon run-check --name u2-discard -- bun test --isolate --timeout=30000 --path-ignore-patterns=.claude/skills/admin-satellite-discard/test/late-case.test.ts ./.claude/skills/admin-satellite-discard/test/`
- `akrogon run-check --name u2-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

Done when the three commands exit 0 and the one commit exists. Paste the `check <label>: <exit> <path>` lines. Keep output only through `akrogon run-check`; read logs with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
