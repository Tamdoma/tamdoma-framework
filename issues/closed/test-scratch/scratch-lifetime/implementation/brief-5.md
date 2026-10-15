# Unit U5: afterAll removal for five module-scope scratch roots

## 1. Goal

Plan D6, brief criterion 5 (module-root part): five test files create a module-scope `mkdtempSync` root that is never removed. Add an `afterAll` removal to each, copying the `batch-lane-*.test.ts` precedent (`afterAll(() => scratch.cleanup())` / `afterAll(() => fs.rmSync(TEMP, ...))`).

## 2. Acceptance criteria

1. `apply-change-routes.test.ts:36` — `tmpRoot` (`apply-change-routes-`) removed in `afterAll`.
2. `direct-variant-route.test.ts:27` — `specRoot` (`direct-variant-route-`) removed in `afterAll`.
3. `context-pages.test.ts:35` — `specRoot` (`context-pages-spec-`) removed in `afterAll`.
4. `audit-routes.test.ts:17` — `specRoot` (`audit-routes-spec-`) removed in `afterAll`.
5. `context-delivery.test.ts:31` — `TMP` (`context-delivery-`) removed in `afterAll`.
6. Each file imports `afterAll` from `bun:test` (extend the existing import if present; some files may already import it — check). `fs.rmSync(root, { recursive: true, force: true })`.
7. Each of the five files still passes: `bun test ./.claude/hooks/tests/<file>.test.ts`.
8. `bun run hooks:typecheck` clean.

## 3. Read-first list

- The five files at the lines above (check each file's existing `bun:test` import and whether it already has an `afterAll`).
- `.claude/hooks/tests/batch-lane-rewrite.test.ts:378` / `batch-size-fit.test.ts:580` — the `afterAll` precedent.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

- Owns exactly the five test files; no other path.
- One `afterAll` block per file, placed after the root's creation site or at file end per that file's convention; `fs` is already imported in all five (verify).

## 5. Do-not, reasons and exceptions

- Do not remove roots eagerly elsewhere or restructure the files — only `afterAll` additions plus the import edit.
- Do not touch `slot-scratch-artifact-*`/`effort-guard-artifact-*` or scratch-writer-isolation.test.ts — deliberately kept holders.
- Do not merge the five files' edits with any other unit's file — these paths are exclusively yours.

Restated: five `afterAll` additions only; anything else returns a mismatch.

## 6. Ordered steps

1. Grep each file for `bun:test` import and existing `afterAll`.
2. Add `afterAll` removal per file.
3. Run each file's test; run typecheck; paste outputs.

Advisory size: 5 files, under 20 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/apply-change-routes.test.ts` (slower — spawns children; allow a few minutes)
- `bun test ./.claude/hooks/tests/direct-variant-route.test.ts`
- `bun test ./.claude/hooks/tests/context-pages.test.ts`
- `bun test ./.claude/hooks/tests/audit-routes.test.ts`
- `bun test ./.claude/hooks/tests/context-delivery.test.ts`
- `bun run hooks:typecheck`

If `js-yaml` errors appear, run `bun install --frozen-lockfile --backend=copyfile` first.

## 8. Done-when, evidence and report

All five files green; typecheck clean; commit on the detached HEAD — your commit changes five `src/test-files.ts`-matched files, so end the message with one `Test-Change:` trailer per file citing the criterion-5 module-root afterAll removal. Return commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
