# `expect().rejects`/`.resolves` on a browser-heavy promise inflates every await inside it

## Case

deploy-core-waits, 2026-11-21. `deploy-core.test.ts`'s test `join prep hands the live candidate dist to the check and discards it after failure` (added by `f54bb4c100`) took ~105-128 s in every run while its twin pass test took ~1-2.5 s. The only difference was `await expect(runPrep(...)).rejects.toMatchObject(...)` versus `await runPrep(...)` in try/catch.

## Evidence

- Solo `bun test -t` runs in the leaf worktree: `.rejects` shape 104-108 s; try/catch shape 0.92 s (checks `join-prep-rewrite`, `join-prep-rewrite2` under the leaf's `implementation/`).
- `.resolves.toBeDefined()` on the same heavy promise: 109 s — the wrapper, not rejection.
- `.rejects.toBeInstanceOf(...)`: 108 s — not the matcher.
- Instrumented marks showed no hung request; every Playwright and fs await inside the promise ran ~50-100x slower under async-expect. Minimal reproductions (plain browser launch, routed page, Bun.spawn, mock.module, direct captureSite) did not reproduce it; the exact bun-internal trigger is unisolated.
- All sibling halt tests in the file already use `let thrown; try { await ... } catch {}; expect(thrown).toMatchObject(...)`.

## Learning

Never wrap a promise that launches a browser or runs heavy async work in `expect().rejects`/`.resolves` in bun:test; assert the thrown value in try/catch instead. `.rejects` is fine for promises that reject early (the same file's receipt-missing test costs 0.28 s), so the rule is about the weight of the awaited work, not the syntax. Checkable: a lint banning `.rejects`/`.resolves` on calls that reach `launchTestBrowser`/`captureSite`/`runJoinPrep` would catch recurrence.

History: leaf `deploy-core-waits` plan trace, `issues/open/suite-regrowth/deploy-core-waits/plan.md`.
Report: https://github.com/Tamdoma/tamdoma-framework/issues/798
