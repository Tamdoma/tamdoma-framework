# Brief U5: renderer expectations re-record (group A)

Worktree: /home/ivan/.akrogon/worktrees/framework/sourced-page-titles-u5 (detached at lane HEAD cfc19a912; work and commit there).

## 1. Goal

Plan D4 (expectations part): sourced `display_title`s changed the fixture-site seed bytes, so every shipped frozen renderer's recorded expectations must be regenerated through `test/record-expectations.ts --record <v>` (the only writer allowed to touch these files). This brief covers the 12 oldest versions; a sibling worker covers the rest.

## 2. Acceptance criteria

- Re-record, in the worktree, exactly these files under `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/`:
  `1.0.0.json 1.0.1.json 1.1.0.json 1.1.1.json 1.2.0.json 1.3.0.json 1.4.0.json 1.5.0.json 1.6.0.json 1.6.1.json 1.6.2.json 1.6.3.json`
- Method (the only sanctioned one): for each version V, from the worktree root run `bun .claude/skills/dev-render-satellite/test/record-expectations.ts <tmpdir-path> --record <V>` where `<tmpdir-path>` is a fresh empty dir under $TMPDIR (the first positional is the run root it owns and deletes). Each invocation rebuilds the fixture network — expect several minutes each; that is normal.
- The existing `<v>.json` files keep the same schema (`renderer_version`, `recorded_with_bun`, `site_url_pattern`, `sites`); only content changes.
- You may run up to 3 `--record` processes concurrently, each with its own run root — outputs are disjoint files. Do NOT run `git` writes concurrently with them; sequence: all records, then one commit.

## 3. Read-first

- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — header comment + `recordExpectations` (~L717) and `main()` argv parsing (~L789).
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` `buildFixtureSites` — what the rebuild runs.
- The committed leaf changes already in your worktree: `generate-sitemap.ts` sourced titles, `network-plan.ts` retitle, `render-page.ts` suffix rule, `renderers/1.8.8/`.
- ponytail.md (implement-issue skill folder).

## 4. Change list and interfaces

Only the 12 JSON files listed. Nothing else — no source, no tests, no other fixtures. Sibling unit U6 owns `1.7.0`–`1.8.8`.

## 5. Do-not

- Do not touch versions outside your list (U6 owns the rest) — overlapping writers on the same file would race.
- Do not edit `renderers/` bundles, `modules.json`, or any test file; the JSON files themselves are the only commit content.
- Do not write a custom recorder; `--record` is the only allowed writer. If a record run fails, retry once, then return the error as a limitation with the output.
- Do not commit temp run roots.
- Restating: scope is the 12 listed JSONs via the sanctioned writer; exceptions only via revised brief.

## 6. Ordered steps (~12 generated files, <40 turns)

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. For each V in your list: `akrogon run-check --name u5-rec-<V> -- bun .claude/skills/dev-render-satellite/test/record-expectations.ts $TMPDIR/rec-<V> --record <V>` — keep each printed `check ... <exit> <path>` line. (At most 3 in flight at once.)
3. Sanity: `bun .claude/skills/dev-render-satellite/test/record-expectations.ts $TMPDIR/verify -- ` runs the default verification of every version against its file — it must print `[PASS] expectations <V> reproduce` for YOUR 12 versions; FAILs on 1.7.0+ are expected (sibling worker owns them mid-flight) — report them as known limitations, do not re-record them yourself.
4. Commit `test(sourced-page-titles): re-record renderer expectations 1.0.0-1.6.3 for sourced titles` with a `Test-Change:` trailer per JSON file naming the re-record reason (sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record).

## 7. Commands

- `bun .claude/skills/dev-render-satellite/test/record-expectations.ts <tmpdir> --record <V>` per listed version
- `bun .claude/skills/dev-render-satellite/test/record-expectations.ts <tmpdir>` (verify; sibling-owned failures expected)
- Keep output via `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when and report

All 12 files re-recorded and committed; verify PASS lines for your 12; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
