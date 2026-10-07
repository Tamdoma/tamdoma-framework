# Brief 3 — release-owned-scan: selftest updates + consumer fixtures + doc line

## 1. Goal

Update `default-browser-policy.test.ts` for the new `identity` option, add git-backed consumer fixtures proving done-criteria 1, 2 and 4, and add one line to `.claude/docs/browser-default.md`. Plan decisions D3, D4 in `issues/open/consumer-repo-health/release-owned-scan/plan.md` (do not write to the leaf folder — report back).

## 2. Numbered acceptance criteria

1. Every existing `scanDefaultBrowserPolicy` call site passes `{ identity: 'source' }` — except the two live-repo tests (`repo tree has zero…`, `each scan root is walked exactly once on the live repo…`), which call `detectScanIdentity(process.cwd())` and pass `{ identity: <result> }`. On the framework repo (no `.claude/installed-release`, no `tamdomasource` remote) that resolves to `'source'`.
2. New test: git-backed consumer fixture in `os.tmpdir()` (never inside this repo — lesson 2026-09-30). Build: `git init -b main`, config user, commit a `.claude/` tree containing one file with a `.claude/services/browser-automation` reference **under a path the scanner collects** (e.g. `.claude/docs/relay-doc.md` or `.claude/skills/x/SKILL.md`), plus a clean file; write `.claude/installed-release` with that commit's SHA. Then assert on `scanDefaultBrowserPolicy(root, { identity: 'consumer' })`:
   - consumer-changed variant: edit a **consumer-only** doc (a path NOT in the installed tree) containing a relay reference → `violations` empty, `migrationFindings` names its path and a connector replacement.
   - unchanged-markerless variant: a second consumer-only relay doc, unchanged → same finding treatment.
   - shipped-file variant: a file present in the installed commit's tree (committed before the marker SHA or present in it) carrying a relay reference → lands in `violations`, naming that file.
   Simplest correct construction: commit v1 with `shipped.md` (clean) + consumer files absent; write marker = v1 SHA; then commit v2 adding a relay line to `shipped.md`? NO — that would make shipped.md differ but still owned (owned is name-based: `installed ∩ head`). Correct: `shipped.md` with the relay line already in v1 → owned + violation. And `legacy-unchanged.md`/`legacy-changed.md` added at v2 (absent from v1 tree) → findings. Then a consumer-side edit to `legacy-changed.md` (v3 or uncommitted — scan reads the filesystem, owned set comes from HEAD tree, so keep it committed) → still a finding.
3. New test: `scanDefaultBrowserPolicy(root, { identity: 'consumer' })` on a tmpdir repo whose `.claude/installed-release` is missing → throws `ReleaseIdentityMissing` (assert `err.name === 'ReleaseIdentityMissing'` or `instanceof` via import). Same for a marker containing garbage (not 40-hex).
4. Existing snapshot/fixture tests keep their assertions unchanged apart from the added `identity` option.
5. `.claude/docs/browser-default.md` Verifier Overview gains one sentence: on consumer checkouts the blocking verdict covers only release-owned files and other hits are reported as migration findings (not failures).
6. No committed fixture directories with `.git` inside — all git scratch under `os.tmpdir()` with cleanup in `finally`.

## 3. Read-first list

- `.claude/hooks/tests/default-browser-policy.test.ts` — the file you own; `withScannerFixture` tmpdir/cleanup pattern; `spyOn(fs, ...)` precedents.
- `.claude/hooks/infrastructure/default-browser-policy.ts` — new `identity`/`migrationFindings`/`detectScanIdentity` API after waves 1+2 (A lands them before you start; verify they exist).
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — `gitTry`/`git`/`commitAll`/`configRepo` conventions for tmpdir git fixtures; reuse the same style with `execFileSync`/`spawnSync` locally (do NOT import the harness — it pulls updater spawn helpers you don't need; copy the ~15 lines of git helper you need).
- `.claude/hooks/infrastructure/browser-policy.ts:102` — `RELAY_PATH_PATTERN` = `\.claude[\\/]services[\\/]browser-automation` — fixture lines must match it and must NOT hit `hasNegationContext` or a ` ```historical ` fence (write a plain sentence like `See .claude/services/browser-automation/relay.md for the old path.`).
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/default-browser-policy.test.ts` and `.claude/docs/browser-default.md` only.

Interfaces consumed (already landed): `scanDefaultBrowserPolicy(root, { identity, forceScanPaths? })` → `{ violations, migrationFindings, filesScanned, summary }`; `detectScanIdentity(root)` → `'source' | 'consumer'`; `ReleaseIdentityMissing` importable from `../../skills/admin-factory-update/scripts/run-factory-update`.

Key detail — which paths the scanner collects: `.claude/skills/**` (SKILL.md or `subroutines/` md + `scripts/` files), `.claude/hooks/**.ts`, `.claude/workflow/**`, `.claude/browser-packs/**/pack.{yaml,md}`, `.claude/workspaces/**/blueprints|scripts`, `.claude/scripts/**`, `.claude/docs/**` (md etc.), plus `.claude/mcp-tools.json` and `.mcp.json`. Fixture content should live under `.claude/docs/` or `.claude/skills/.../SKILL.md` for determinism.

Must land first: waves 1+2. Shared test resources: none (`os.tmpdir()` only).

## 5. Do-not, reasons and exceptions

- Do not weaken or delete existing assertions — update call sites only (identity option). The snapshot test's expected values must pass unmodified after adding `{identity:'source'}`; if a fixture scan now produces migration findings, that is a defect to report as mismatch, not to bake into the snapshot. Exception: none.
- Do not create `.git` inside the repo tree or commit fixture repos — scratch only, lesson 2026-09-30 (parent worktree discovery corrupts results). Exception: none.
- Do not import the updater's fixture-harness wholesale — it spawns runners and pulls release-publisher deps; copy only the tiny git helpers. Exception: none.
- Do not edit `browser-policy.ts`, `default-browser-policy.ts`, the updater, or the leaf folder. Exception: none.
- Return a mismatch with evidence for any conflict; the exception is a revised brief from A.

Restated: additive test changes only, tmpdir git fixtures, minimal copied helpers, one owned test file plus one doc file, mismatch over scope creep.

## 6. Ordered steps

1. Verify the wave-1/2 exports exist in your worktree; if not, stop and return a mismatch.
2. `bun install --frozen-lockfile --ignore-scripts`.
3. Update all `scanDefaultBrowserPolicy` call sites per AC1 (AC4 preserves assertions).
4. Add a small `consumerFixture`/`git` helper block + the new tests per AC2/AC3.
5. Add the doc sentence (AC5).
6. `bun test --isolate ./.claude/hooks/tests/default-browser-policy.test.ts` (the `./` prefix is required — lesson 2026-09-13) then the section-7 command; fix what you broke.
7. Commit. The commit changes an existing test file matched by the path rule in `src/test-files.ts`, so end the message with a trailer: `Test-Change: .claude/hooks/tests/default-browser-policy.test.ts plan wave-3 added consumer fixture cases and identity option; no existing expectation changed`. Report commit id.

Advisory size: 2 files, under ~18 turns.

## 7. Commands

```
cd <worktree> && export AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

ACs met; the scoped `bun test` file passes; section-7 passes; one commit with the `Test-Change:` trailer. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
