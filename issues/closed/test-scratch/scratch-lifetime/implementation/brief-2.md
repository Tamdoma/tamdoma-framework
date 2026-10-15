# Unit U2: csp-spine prep/freshness scratch cleanup

## 1. Goal

Plan D2, brief criterion 1: in `.claude/hooks/tests/csp-spine.test.ts`, a `runSpinePrep` that throws after `createScratchRepo` must not strand its `csp-spine-` root, and the freshness test's `csp-spine-fresh-embeds-` root must be removed even when a step fails. The committed red test "a throwing spine prep leaves no csp-spine-* scratch under os.tmpdir()" must go green.

## 2. Acceptance criteria

1. `runSpinePrep` (~:297-347) removes `scratch.root` and rethrows when any step after `createScratchRepo` throws. Minimal change: wrap from the first `fs.symlinkSync` through `await runPrep(...)`/`resetRepoRootCache` return in try/catch removing `scratch.root` (or `scratch.cleanup()` since it is in scope) and rethrowing.
2. Both callers pass `await runSpinePrep(...)` inside their `try` (currently before it at ~:564-578), so a throwing call no longer skips cleanup of prior state — after D2's fix the returned `fixture` may be absent; callers keep removing `fixture.root` in `finally` only when it exists (restructure so `const fixture` lives inside `try`).
3. The freshness test (~:510-553) removes its `embedDir` (`scratchDir('csp-spine-fresh-embeds-')`) in a `finally`, covering all `spawnSync`/`expect` throws between creation and current tail `fs.rmSync(embedDir...)` :552.
4. The committed red test passes; all other tests in the file still compile (run the lifetime case only — the full file needs minutes; targeted run named below).
5. `bun run hooks:typecheck` clean.

## 3. Read-first list

- `.claude/hooks/tests/csp-spine.test.ts` — `runSpinePrep` :297-347; stage-5 tests :560-578; freshness test :510-553; the new 'scratch lifetime' describe (~:655-676).
- `createFixtureRoot` note: `fx` root is cleaned on process exit already — do not touch it.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

- Owns: `.claude/hooks/tests/csp-spine.test.ts` only.
- `runSpinePrep(distRoot: string): Promise<PrepFixture>` — signature unchanged.
- Inside it, after `const scratch = createScratchRepo('csp-spine-')`: `try { ...existing body... } catch (error) { scratch.cleanup(); throw error; }`. Keep `resetRepoRootCache()`/`setRepoRootOverride` calls and the existing inner `finally { resetRepoRootCache() }` around `runPrep` as-is inside the try.
- Callers: move `const fixture = await runSpinePrep(...)` inside `try`, keep `fs.rmSync(fixture.root, ...)` in `finally` only when `fixture` was assigned — simplest: `let fixture: PrepFixture | undefined` is disallowed by the no-nullable style; instead declare `const fixture` inside try and move the assertions inside the same try (they already are). Just ensure `runSpinePrep` is awaited inside `try`.
- Freshness test: wrap statements after `const embedDir = scratchDir('csp-spine-fresh-embeds-')` in `try { ... } finally { fs.rmSync(embedDir, { recursive: true, force: true }); }`, deleting the tail `fs.rmSync` line.

## 5. Do-not, reasons and exceptions

- Do not edit the committed lifetime test's expectations — locked; a red it keeps after correct code is a mismatch to A.
- Do not touch `scratchDir`, `createFixtureRoot`/`fx`, other stages, or `scratch-repo.ts` (owned by another unit) — shared path; exception: revised brief.
- Do not alter `runPrep` semantics or the handoff contents — only placement of statements changes.

Restated: same-file minimal restructure only; anything else returns a mismatch to A.

## 6. Ordered steps

1. Read the three regions.
2. Wrap `runSpinePrep` body in try/catch with cleanup+rethrow.
3. Move both `await runSpinePrep` calls inside `try`.
4. Wrap freshness test in try/finally for `embedDir`.
5. Run targeted test; run typecheck; paste outputs.

Advisory size: 1 file, under 10 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/csp-spine.test.ts -t 'no csp-spine'`
- `bun run hooks:typecheck`

If `js-yaml` errors appear, run `bun install --frozen-lockfile --backend=copyfile` first. The `-t` filter must run only the lifetime case (fixture setup still runs at module scope; that is expected).

## 8. Done-when, evidence and report

Lifetime case green; typecheck clean; commit on the detached HEAD with `Test-Change:` trailer: `Test-Change: .claude/hooks/tests/csp-spine.test.ts <reason>` citing criterion-1 scratch cleanup of runSpinePrep/callers/freshness test. Return commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## Amendment (2026-10-15, A follow-up)

Also add `afterAll(() => fx.dispose())` to csp-spine.test.ts after `const fx = createFixtureRoot(SOURCE, { installs: ['site'] })`: `createFixtureRoot`'s `process.on('exit', dispose)` never fires under `bun test` (verified — runner exits natively without emitting `exit`), so without an explicit dispose the `csp-spine-<rand>` fixture root leaks on every run and breaks criterion 1's passing arm. Import `afterAll` from `bun:test` in the existing import. Same `Test-Change:` trailer coverage. This is a second commit on your worktree; `8a275f32` stays.
