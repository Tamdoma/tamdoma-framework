# Worker brief fix-1 — U1 apply-runtime repair (F1, F3, F8)

Worktree: /home/ivan/.akrogon/worktrees/framework/native-ads-tags-fix1 (filled at wave creation)
Creation commit: 6c007541cb

## 1. Goal

Repair the apply runtime for review-B findings F1, F3 and F8 so the reproduction tests in `test/apply-gtm-api.test.ts` turn green without touching them: method-switch retirement of signed Ads tags (F1), constant-resolved foreign conversion labels (F3), and the native record's exact shape at the schema (F8).

## 2. Acceptance criteria

1. `contentDiff` treats a live tag carrying the skill `SIGNATURE` in `notes` whose name+type key is absent from the expected shapes as a difference (one line per retired tag), so a rerun over a live version holding retired signed resources is never `readback-only`. Behaves identically for GA4-only files. No change to foreign/unsigned resources anywhere: they never count as retired and are never deleted.
2. `foreignAdsDuplicates` resolves `conversionLabel` through the same `rules.resolveConstant` indirection already used for `conversionId`: a constant-held foreign label equal to a recorded label halts; a constant-held label resolving to a different label, or a non-constant reference, never halts.
3. `googleAdsSchema` rejects a whitespace-only `source` for `native_tags` (and for `ga4_import`/`none` — one shared nonblank rule, since every method's source is the same operator-decision record) while still accepting every previously valid record; the strict two-label object already rejects extra keys — verify the discrimination actually rejects them (zod strictObject inside a discriminated union: confirm behavior, do not assume).
4. All 73 tests in `test/apply-gtm-api.test.ts` pass in one run; the five new reproductions flip green; the 68 pre-existing stay green. If a pre-existing test contradicts the retirement behavior, return a mismatch — never edit the test.
5. `bun run lint` exits 0.

## 3. Read-first list

- `scripts/apply-gtm-api.ts` — `contentDiff`, `shapeOf`/`stored`/`keyOf` area, `foreignAdsDuplicates`, `googleAdsSchema`, `build`'s own-resource replacement.
- `scripts/gtm-import-rules.js` — `resolveConstant`.
- `test/apply-gtm-api.test.ts` lines ~720-830 — the locked reproductions.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly: `.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts` and `.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js` (only if needed). No other file; tests are locked.

Guidance:

- For criterion 1: the expected shapes already exist in `contentDiff` (`expected.shapes` with `key` = `${kind}:${name}:${type}` or inspect how `stored` keys are built — read it first). A live tag with `notes === SIGNATURE` whose tag-key is not among expected shape keys is a diff line like `retired signed tag "<name>" (<type>)`. Signed triggers/variables need no detection: inert without their tag. Keep it inside `contentDiff` — that is the one convergence function both `ours()` and readback use.
- For criterion 2: `labels.includes(...)` currently compares `text(parameterValue(entry, "conversionLabel"))`; resolve through `rules.resolveConstant` first, matching the conversionId treatment.
- For criterion 3: use one `z.string().regex(/\S/)`-style nonblank rule for source across the three variants, or a tighter per-variant change if zod fights you — but ga4_import/none must accept their existing valid records unchanged.
- deps: `bun install --frozen-lockfile --backend=copyfile` before tests.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — reproductions are locked; a red or wrong test returns as a mismatch, never a test edit. Exception: none.
- Do not edit any file outside the two owned paths — other repairs run in parallel on disjoint paths. Exception: a revised brief from A.
- Do not delete or alter foreign/unsigned resources in any code path — the skill never touches unsigned resources (locked design). Exception: none.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no waiting on a human, no poll or sleep loops, slow commands once in the foreground with the timeout above the expected run time. Re-express harness denials inside the same grant, never around `.env` or secrets; unanswerable denials return as a mismatch with the denial text verbatim. Name no env file path on a command line.
- Restated: locked tests as the contract, parallel-worker path collisions, shared-stash corruption; the only exceptions are a revised brief from A and the WIP-commit replacement.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Implement criterion 2 (smallest), then 1, then 3.
3. Run the test command in §7; iterate until green.
4. Run `bun run lint`.
5. Commit one commit with all work.

Advisory size: 1-2 files, under 25 turns.

## 7. Commands

```
bun test --isolate ./.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts
```

All 73 must pass in one run. Keep output through `akrogon run-check --name fix1-apply-tests -- <cmd>` and cite the printed `check fix1-apply-tests: <exit> <path>` line. Run no other suite.

## 8. Done-when, evidence and report

73/73 pass, lint clean, one commit holds all changes. End the report with:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing the run-check log path>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
