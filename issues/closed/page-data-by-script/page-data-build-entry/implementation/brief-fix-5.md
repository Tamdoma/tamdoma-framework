# Worker brief fix-5: forward the configured media-map destination into derivation (check.fix round 2, review item B F9)

## 1. Goal

Repair the derivation half of the configured media-map destination. The build entry already accepts `--map-path` and forwards it to the publisher's `map` and `publish` commands, but `derive-page-data.ts` reads only the default `<project>/public/site-media-map.json` — a producer that publishes to a configured destination publishes fine and then the derivation halts `INVALID_INPUT: missing required --site-media-map` inside the extractor, or silently reads nothing. Plan correction 7 in `plan.md` `## Implementation notes — check.fix corrections round 2, 2026-11-25` is the binding record. The red-first reproduction is committed on your worktree HEAD and must turn green.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/page-data-build-entry.test.ts -t 'a configured map destination reaches derivation'` passes. The test writes the producer map to `<root>/media-map-output/site-media-map.json` with the real publisher `map` command and `--map-path`, deletes the default `<project>/public/site-media-map.json`, and runs the entry with `--map-path <custom>`: derivation must consume the custom destination.
2. `bun test --isolate ./.claude/hooks/tests/page-data-build-entry.test.ts` passes in full (the behavioral suite, 15+ tests). Every pre-existing case keeps passing — the default stays `<project>/public/site-media-map.json` for every invocation that carries no override, including direct `derive-page-data.ts` callers.
3. `bun test --isolate ./.claude/hooks/tests/page-data-build-entry-docs.test.ts` passes.
4. `bun run hooks:typecheck` passes.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/scripts/derive-page-data.ts` — the runner whose `siteMediaMap` resolution you extend (lines ~100-235: `siteMediaMap` is built unconditionally from `<project>/public/`, passed to the extractor only when it exists)
- `.claude/skills/dev-build-astro/scripts/build-entry.ts` — the entry composition (the derive step's `deriveArgs` at lines ~185-198)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — confirms `--site-media-map` is already the extractor's required flag (the runner forwards it; read the invocation assembly at derive-page-data.ts ~line 102-120)
- The committed repro: `.claude/hooks/tests/page-data-build-entry.test.ts`, test `a configured map destination reaches derivation (B F9)` — read it, never edit it
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/page-data-build-entry/review-B.md` — B F9 under `## 2026-11-25 check.repair round 2` → `### Handed to A`

## 4. Change list and needed interfaces

You own exactly these files:

a. `.claude/skills/dev-build-astro/scripts/derive-page-data.ts`:
   - `parseArgs` gains the optional `--site-media-map` flag (same singles pattern as the existing flags).
   - The `siteMediaMap` resolution (currently `join(args.project, 'public', 'site-media-map.json')` then `existsSync(...) ? ... : undefined`) becomes: the override replaces the default path wholesale; the `existsSync` gate applies to whichever path won. That is the whole semantics: an explicit override naming a missing file resolves to `undefined` exactly as the default does today, and derivation then behaves exactly as a default-destination run with no committed map. Do not add existence halts, fallback chains, or existence-conditional override logic.
   - The usage comment block at the top gains the flag in one line.

b. `.claude/skills/dev-build-astro/scripts/build-entry.ts`:
   - The derive step: when `args.mapPath !== undefined`, append `--site-media-map', args.mapPath` to `deriveArgs` (read how the flag list is built — `--component-map`/`--meta-lookup` are the pattern).
   - The usage comment block gains the forwarding note in the `--map-path` line if it has one; smallest correct edit.

Nothing else. No test edits, no doc-file edits beyond the two usage comments.

Worktree: `/home/ivan/.akrogon/worktrees/framework/page-data-build-entry-u5`, created detached at commit `572bf84ec5500ccaa3c89eeae8a19acf9b33a413` (the lane HEAD with both committed repro tests). First run `bun install --frozen-lockfile --backend=copyfile` in the worktree. No other unit's output is consumed; no shared test resource (your sibling worker fix-6 edits other files and runs other test files; the `page-data-build-entry.test.ts` file is yours alone this wave).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file: a red repro means the product is wrong — fix the product. A planned test that is wrong or stays red once your code is correct is a mismatch returned to A, never a test fix in your worktree.
- Do NOT change the existsSync-omission semantics for the default destination, do not add halts for a missing override file, and do not touch the media-map refresh/publish steps — the publish side is repaired and frozen; the defect is derivation-only.
- Do NOT touch `batch-lane.ts`, the blueprints, or the annotation subroutine docs — sibling worker fix-6 owns those.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling's edit. To check behavior on the base, use a second worktree of the base. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 572bf84ec5500ccaa3c89eeae8a19acf9b33a413` and make the unit's returned commit once, so A's cherry-pick carries all the work in one commit.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: the publish side and the default behavior are frozen because the reproduction pins exactly the missing forwarding and nothing else; any broader change either weakens a pinned behavior or is out of scope. The only sanctioned deviation is a mismatch return.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the repro test, `derive-page-data.ts`, and `build-entry.ts`. Run the repro red and capture the output (it must fail with `DERIVE_FAILED family service` / `missing required --site-media-map` — if it fails differently, that is evidence for a mismatch).
3. Edit `derive-page-data.ts` (criterion 1, 2).
4. Edit `build-entry.ts` (criterion 1).
5. Run the repro green, then the full behavioral file, then the docs file, then typecheck. Iterate.

Advisory size: 2 files, under 25 turns. The behavioral suite runs real astro builds — a full run takes several minutes; run it in the foreground with a timeout of 300+ seconds.

## 7. Commands

```
bun test ./.claude/hooks/tests/page-data-build-entry.test.ts -t 'a configured map destination reaches derivation'
bun test --isolate ./.claude/hooks/tests/page-data-build-entry.test.ts
bun test --isolate ./.claude/hooks/tests/page-data-build-entry-docs.test.ts
bun run hooks:typecheck
```

Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line in your report. Never run `akrogon verify`.

## 8. Done-when, evidence and report

All four criteria green, one commit on top of `572bf84ec5`, and the report below filled. Link each done-criterion to its evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
