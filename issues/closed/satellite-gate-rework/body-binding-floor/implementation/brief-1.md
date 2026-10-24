# Sub-brief U1: transform extraction (body-binding-floor)

## 1. Goal

Extract the deterministic source-to-final-body block in `assemble-page.ts` into one exported pure function `finalBodyFor` that `assemble` itself calls (plan D2). Exported for later use by `lib/body-binding.ts`; this unit changes only `assemble-page.ts` behavior, which must stay byte-identical.

## 2. Acceptance criteria

1. `assemble-page.ts` exports `finalBodyFor(page: LinkPlanPage, sessionBody: string, swapRepair: boolean): { final_body: string; refusal: Refusal | null }`, plus the existing `UpdateBlock` interface and `swapContexts` function.
2. `assemble()` calls `finalBodyFor` with the same inputs it computes today: `planPage`-shaped page carrying `effectiveLink`, and `swapRepair = swapContexts(update, slug).length > 0`.
3. Behavior byte-identical: all existing `write-satellite-content` tests green unchanged. The moved block is exactly: `swapRepair` → `final_body = '\n' + sessionBody.trimStart()`; else `injectClientLink(sessionBody, page)` → `'\n' + injected.trimStart()`, propagating `MULTIPLE_BODY_LINK_HOSTS_EMITTED`.
4. `assemble` keeps its `body_link_sentinel_leftover` finding by testing the returned `final_body` (a sentinel survives `'\n' + trimStart`, byte-equivalent to the old `injected.includes(...)` check).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (read before editing).
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — the `assemble` function and its injection block; `UpdateBlock`, `swapContexts`, `main` live here.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `injectClientLink`, `BODY_LINK_SENTINEL`, `effectiveClientAnchor`, `Refusal`, `LinkPlanPage` types the transform uses.
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` — existing coverage that must stay green.

## 4. Change list and interfaces

Owned paths: `.claude/skills/write-satellite-content/scripts/assemble-page.ts` only.

- Add `export` to the existing `UpdateBlock` interface and `swapContexts`.
- Add `finalBodyFor` containing the moved block verbatim (logic, error propagation, sentinel handling). No new logic.
- `assemble` replaces its inline injection block with the call, keeping its result handling (`body_link_sentinel_leftover` finding, refusal recording, `final_body` write/evidence hashing) identical.

Interface other units consume (do not change):

```ts
export function finalBodyFor(
  page: LinkPlanPage,
  sessionBody: string,
  swapRepair: boolean,
): { final_body: string; refusal: Refusal | null };
```

Must land first: nothing. This unit's output (`finalBodyFor` export) is consumed by U2.

## 5. Do-not, reasons and exceptions

- Do not change any other file; the diff is confined to `assemble-page.ts`.
- Do not change behavior: no new checks, no reordered logic, no renaming of exported types beyond adding `export`.
- Do not write or edit tests; a planned test that fails returns a mismatch, never a fix.
- Do not touch `verify-network.ts`, the check, or call sites — later units own them.

Restating: any scope/interface conflict is a mismatch back to A with evidence and the smallest brief correction; only a revised brief authorizes change.

## 6. Ordered steps

1. Read `assemble-page.ts`; locate the injection block in `assemble` and the `UpdateBlock`/`swapContexts` definitions.
2. Add `export` keywords; write `finalBodyFor` above `assemble` (or after imports), moving the block verbatim.
3. Rewire `assemble` to call it; confirm `body_link_sentinel_leftover` and refusal handling unchanged.
4. Run the targeted test command; all green.

Advisory size: 1 file, under 10 turns.

## 7. Commands

Setup once in your worktree: `bun install --frozen-lockfile --backend=copyfile`

Targeted: `akrogon run-check --name u1-assemble -- bun test ./.claude/skills/write-satellite-content/test/`

Also: `akrogon run-check --name u1-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

All `write-satellite-content` tests and `skills:typecheck` green on the committed worktree HEAD. Commit message: `refactor: extract finalBodyFor transform from assemble (body-binding-floor U1)` — or similar; no test files touched so no `Test-Change` trailer needed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
