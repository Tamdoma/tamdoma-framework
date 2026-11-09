# brief-1 — shared client-link projection helper + prep delegation (plan D1, D2)

## 1. Goal

Extract the writer-facing client-link projection into one pure helper in `content-weaver-contract.ts` and make `prepare-briefs.ts` use it, per plan D1 and D2. Byte-identical prep output.

## 2. Acceptance criteria

1. `content-weaver-contract.ts` exports `projectWriterClientLink(link)` returning `{ url, anchor_type, anchor_text, position: 'body' }` as a fresh object when `link !== undefined && link.position === 'body'`, else `null`. The output type is a fresh object literal with exactly those four keys.
2. `prepare-briefs.ts` `clientLinkFor` delegates to `projectWriterClientLink`; its existing local `LinkPlanPageEntry.client_link` shape (which includes `body_link_planning`) is unchanged and assignable to the helper's parameter.
3. Existing test `B1.1 prep maps only planned body links and drops body_link_planning` and new test `prep rejects a composed brief the page schema refuses` both pass (tests already committed on the branch — do not touch them).

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `ClientLink` type (~line 43), `LinkPlanPage`, `normalizeSuppliedFacts` (~line 381). Place the helper near `plannedBodyLink`/`effectiveClientAnchor`.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `clientLinkFor` (line 307-318), `BriefClientLink` interface (~line 300), imports block (lines 55-80, imports from `./content-weaver-contract`).
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — B1.1 (line ~1738), the new `repair-brief-projection prep guard` describe at file end.
- Ponytail: /home/ivan/.pi/agent/skills/implement-issue/ponytail.md

## 4. Change list and needed interfaces

Owned paths (this unit only): `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`, `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`. No test edits. No shared test resource. Depends on nothing; sibling unit U2 (verify-network.ts) lands independently.

- In `content-weaver-contract.ts`, export:

```ts
// Writer-facing projection: a plan page's client_link carries planner-only
// fields (body_link_planning); briefs receive only the four-field body link
// or none. Fresh object each call — callers must never see the plan row.
export function projectWriterClientLink(link: ClientLink | undefined): { url: string; anchor_type: string; anchor_text: string; position: 'body' } | null {
```

Structural input: a type that accepts `ClientLink` plus any extra fields — `ClientLink` is enough since TS structural typing lets a caller pass a wider object typed as `ClientLink` or a superset. `prepare-briefs`' `link` is typed with `body_link_planning?:` and `position: 'footer' | 'body'` — that is assignable to `ClientLink` only if `anchor_type` matches (`string` vs the contract's string — check both sides; `ClientLink.anchor_type` in content-weaver-contract is `string`, so fine).

- In `prepare-briefs.ts`: `clientLinkFor` body becomes `return projectWriterClientLink(inputs.linkPlanBySlug.get(slug)?.client_link);` and import the helper. Keep `BriefClientLink` as the declared return type (`position: 'body'` literal is assignable). The prep `LinkPlanPageEntry.client_link` type has `position: 'footer' | 'body'` — assignable to `ClientLink`; `body_link_planning` is an extra property on a named interface, assignable since the parameter is not a fresh literal.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — planned tests are A's; a red planned test after correct code is a mismatch return, not a test fix.
- Do not touch `verify-network.ts` or `assemble-page.ts` — owned by U2 / out of leaf scope.
- Do not change the helper signature from the literal interface in plan D1; if it cannot compile, return a mismatch with the exact error instead of widening the type.
- Do not add docstrings/comments beyond the one short comment above (repo already comments non-obvious contracts only).

Reasons restated: tests are locked; the helper signature is the plan's contract between U1 and U2; mismatches go back to A with evidence.

## 6. Ordered steps

1. Read `content-weaver-contract.ts` around `ClientLink` and `plannedBodyLink`; add `projectWriterClientLink` after `effectiveClientAnchor` (before `injectClientLink`). AC1.
2. Read `prepare-briefs.ts` lines 1-90 and 300-320; replace `clientLinkFor`'s projection with the helper call and add the import. AC2.
3. Run `bun install --frozen-lockfile --backend=copyfile` in the worktree (deps are not installed there), then the targeted tests in section 7. AC3.

Advisory size: 2 files, under 15 turns.

## 7. Commands

Run from the worktree root, each through `akrogon run-check`:

- `akrogon run-check --name u1-b11 -- bun test --isolate --timeout=30000 --test-name-pattern "B1.1" ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `akrogon run-check --name u1-prep-invalid -- bun test --isolate --timeout=30000 --test-name-pattern "schema refuses" ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `akrogon run-check --name u1-contract -- bun test --isolate --timeout=30000 ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`

If `bun test` fails on missing packages first, run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` once, then retry.

## 8. Done-when, evidence and report

Helper exists, prepare-briefs delegates, the three run-checks exit 0 citing their `check <label>: <exit> <path>` lines, one commit on the worktree HEAD (message like `feat(repair-brief-projection): shared writer client-link projection`), commit id returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
