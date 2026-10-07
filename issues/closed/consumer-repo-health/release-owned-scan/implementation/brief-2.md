# Brief 2 — release-owned-scan: scan scope, migration findings, identity

## 1. Goal

Make `scanDefaultBrowserPolicy` take an explicit `identity: 'source' | 'consumer'`; in consumer mode scope the blocking verdict to release-owned paths via the updater's `ownedPaths` + `loadReleaseTrees`, and demote every violation on a non-owned path to `migrationFindings`. Add `detectScanIdentity`. Plan decisions D3, D4, D5 in `issues/open/consumer-repo-health/release-owned-scan/plan.md` (do not write to the leaf folder — report back).

## 2. Numbered acceptance criteria

1. `scanDefaultBrowserPolicy(root, { identity: 'source' })` behaves exactly as today: all detected violations in `violations`, `migrationFindings` is `[]`, `filesScanned` and existing allowlist/negation/MCP logic untouched.
2. `scanDefaultBrowserPolicy(root, { identity: 'consumer' })` calls `loadReleaseTrees(root)` and computes `owned = ownedPaths({ installed, head, incoming: new Map(), excluded })`. A violation whose `filePath` is in `owned` stays in `violations`; any other violation (file scan or MCP registry) moves to `migrationFindings` carrying `filePath`, `lineNumber`, `lineContent`, `expectedReplacement` (the same `DefaultBrowserPolicyViolation` shape).
3. `identity` is a required field of `DefaultBrowserPolicyScanOptions`. Missing/unreadable marker or trees in consumer mode propagates `ReleaseIdentityMissing` to the caller unwrapped.
4. `detectScanIdentity(root): 'source' | 'consumer'` returns `'consumer'` when `<root>/.claude/installed-release` exists OR `git remote get-url tamdomasource` exits 0 at `root`; otherwise `'source'`. Use `execFileSync`/`spawnSync` with cwd `root`, no shell.
5. `filesScanned` counts scanned files exactly as today (the collection pass is unchanged; partition happens on the violation list, not on which files are read).
6. `summary` gains the migration-finding count, e.g. `default-browser-policy: 0 violations across N files scanned, 3 migration findings` — phrasing up to you, keep it one line.
7. No edits to `browser-policy.ts` (D5). The `violationKind` is not added to the result types.

## 3. Read-first list

- `.claude/hooks/infrastructure/default-browser-policy.ts` — whole file; `scanDefaultBrowserPolicy` ~`:382`, `RootListings`/`collectCandidateFiles`/`collectInstructionSurfaceFiles`, `scanMcpTools` ~`:340`.
- `.claude/hooks/infrastructure/browser-policy.ts` — `classifyStaticBrowserText` and `StaticBrowserPolicyViolation` types; reference only, no edit.
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — after wave 1: exported `ownedPaths`, `loadReleaseTrees`, `ReleaseIdentityMissing`, type `Tree`. Your worktree HEAD may predate that commit — A lands wave 1 into your worktree base before you start, so it will be present; verify the exports exist before coding.
- `.claude/skills/admin-factory-update/scripts/root-files.ts` — `SHARED_ROOT_PATHS`.
- `.claude/hooks/infrastructure/paths.ts` — `repoRoot`, `normalizePath` usage precedent; also shows cross-tree static imports of skill libs are accepted (`../../skills/_shared/libraries/repo-paths`).
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/hooks/infrastructure/default-browser-policy.ts` only.

1. `import { ownedPaths, loadReleaseTrees, ReleaseIdentityMissing, type Tree } from '../../skills/admin-factory-update/scripts/run-factory-update';` — the relative specifier precedent is extensionless (`repo-paths` style); match repo style. If `tsc` (`bun run hooks:typecheck`) cannot resolve it, report a mismatch — do not switch to a `require` workaround yourself.
2. `DefaultBrowserPolicyScanOptions`: add `identity: 'source' | 'consumer'` (required).
3. `DefaultBrowserPolicyScanResult`: add `migrationFindings: DefaultBrowserPolicyViolation[]`.
4. In `scanDefaultBrowserPolicy`: after computing `allViolations` exactly as today, branch on `options.identity`:
   - `'source'`: `violations = allViolations`, `migrationFindings = []`.
   - `'consumer'`: `const { installed, head, excluded } = loadReleaseTrees(rootDir);` `const owned = ownedPaths({ installed, head, incoming: new Map() as Tree, excluded });` then `violations = allViolations.filter(v => owned.has(v.filePath))`, `migrationFindings = allViolations.filter(v => !owned.has(v.filePath))`. (`filePath` values are repo-relative normalized already — same key space as tree paths.)
5. `detectScanIdentity(rootDir: string)`:
   ```ts
   if (fs.existsSync(path.join(rootDir, '.claude', 'installed-release'))) return 'consumer';
   try { execFileSync('git', ['remote', 'get-url', 'tamdomasource'], { cwd: rootDir, stdio: ['ignore','pipe','ignore'] }); return 'consumer'; } catch { return 'source'; }
   ```
6. `summary` includes the findings count (one line).

Must land first: wave 1 (updater exports). Shared test resources: none. Consumed by wave-3 tests.

## 5. Do-not, reasons and exceptions

- Do not change which files are collected/scanned or the per-line classifiers — the brief scopes only the verdict partition; scanner rules stay identical. Exception: none.
- Do not filter `filesScanned` by ownership — it reports coverage, not verdict. Exception: none.
- Do not swallow `ReleaseIdentityMissing` or convert it to a finding — criterion 2 requires a thrown named error. Exception: none.
- Do not infer identity inside the scan (`identity` stays required; no default, no marker sniffing inside `scanDefaultBrowserPolicy`). Exception: none.
- Do not edit tests, `browser-policy.ts`, or the updater file — owned by other units/their owners. Exception: none.
- Do not write to the leaf folder. Return a mismatch with evidence for any interface conflict; the exception is a revised brief from A.

Restated: identical detection, partition-only change, named error propagates, one owned file, mismatch over scope creep.

## 6. Ordered steps

1. Verify `ownedPaths`/`loadReleaseTrees`/`ReleaseIdentityMissing` exports exist in `run-factory-update.ts` in your worktree (wave-1 landed). If absent, stop and return a mismatch — do not implement them yourself.
2. `bun install --frozen-lockfile --ignore-scripts`.
3. Apply changes from section 4.
4. `bun run hooks:typecheck` — must stay clean (import resolution included).
5. Run section-7 command; fix what you broke.
6. Commit, message naming the leaf and unit (e.g. `release-owned-scan U2: consumer-owned scan scope`), report commit id.

Advisory size: 1 file, under ~14 turns.

## 7. Commands

```
cd <worktree> && export AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

ACs met; `hooks:typecheck` clean; section-7 command passes; single commit contains only `default-browser-policy.ts`. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
