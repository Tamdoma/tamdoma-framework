# Unit 1 sub-brief: apply-meta-row-edits script

Worktree: /home/ivan/.akrogon/worktrees/framework/meta-row-change-u1
Worktree creation commit (base of all your work): 017b151afaac0d8102a9d1b1507b4662988bdcdb
Leaf: meta-row-change; you implement plan decisions D1, D3–D8 and acceptance criteria of leaf criterion 2.

## 1. Goal

Write `.claude/skills/test-audit-technical-seo/scripts/apply-meta-row-edits.ts` plus an additive export in `.claude/skills/test-verify/scripts/meta-plan-summary.js`, so the already-committed test file `.claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts` (all 8 cases) passes. You write and edit no test, ever; a red or wrong-looking test is a mismatch returned, not a test fix.

## 2. Numbered acceptance criteria

1. `bun test --isolate --timeout=30000 ./.claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts` — 8 pass, 0 fail.
2. `bun run skills:typecheck` passes (the script is TypeScript under skills).
3. The test-verify suite still passes unchanged: `bun test --isolate --timeout=120000 ./.claude/skills/test-verify/test/meta-content-coverage.test.ts` (your export addition must not change `meta-plan-summary.js` CLI behavior).

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts` — the complete specification; read it whole first.
- `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` — `parseMetaMapping`, `normalizeRouteKey`, `splitMarkdownRow` semantics (escape handling).
- `.claude/skills/test-verify/scripts/meta-plan-summary.js` — `planViolations` function (line ~19); it is not exported today.
- `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts` — copy its `createRequire(import.meta.url)` pattern for requiring the CJS meta-slice library.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- Fixtures the tests copy: `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/meta-mapping.md`, `.../producer-national/output/meta-mapping.md`, `.claude/hooks/tests/fixtures/ia-spine/seo-planning/ecommerce/output/meta-mapping.md`, `.claude/skills/test-audit-technical-seo/kit/fixtures/meta-row-edits/no-summary.md`.

## 4. Change list and needed interfaces

Paths you own (edit nothing else):
- `.claude/skills/test-audit-technical-seo/scripts/apply-meta-row-edits.ts` (new)
- `.claude/skills/test-verify/scripts/meta-plan-summary.js` (one additive edit)

Interfaces:

```
apply-meta-row-edits.ts (bun, TypeScript)
  argv: --mapping <path> --edits <path-to-json-edits-file>
  edits file JSON: [{ "route": string, "field": "title"|"description"|"h1", "value": string }]
  stdout on success: a "plan_violations:" heading line, then one "<route>: <comma-separated codes or none>" line per edited route, in edit order.
  stderr on edit failure: reason naming the route (tests only check nonzero exit; name it anyway).
  exit 0 applied | 1 edit failure | 2 unreadable input (missing flag, unreadable mapping/edits file, mapping the parser cannot read)

meta-plan-summary.js edit (additive only):
  module.exports = { planViolations };  (the file already guards main() behind require.main === module)
```

Behavioral contract, traceable to the tests:

1. For each edit, three write targets in the raw mapping bytes:
   - Quick Reference row: the row whose first pipe-cell, normalized with `normalizeRouteKey`, equals the normalized edit route. Edited cell by column index from the Quick Reference header row: header cell lowercased `title tag` for title, `meta description` for description, `h1` for h1.
   - Page-by-Page block: scan `### ` sections; within the section containing the `**URL**` row whose value cell normalizes to the edit route, find the row whose first cell stripped of `*` and lowercased is `title tag` / `meta description` / `h1`; replace its value cell content. For title and description edits additionally: in that same row's Notes cell, replace the FIRST digit run with the decimal new length of value; every other byte of the Notes cell stays (`39 chars` stays `NN chars`, a bare `37` becomes the bare new number).
   - `## Summary` section, when the file has one: find the line `## Summary` (exact heading), its table header row and the row whose first cell normalizes to the edit route. For each column whose header cell lowercased contains the edited field token (`title`, `description` or `h1`):
     - if the cell content is a pure number (`^\d+$`) it becomes the decimal new length of value;
     - for h1 edits, if the cell content exactly equals the old h1 text it becomes the new value;
     - anything else (`yes`, `none`, mismatching text) stays byte-identical.
   - A file without a `## Summary` section gets no summary edit and no summary is added.
2. Byte exactness: replace ONLY the content bytes of targeted cells. Compute each target as a byte span in the raw line by scanning pipe delimiters (a `|` preceded by an odd-length backslash run is escaped, not a delimiter — mirrors `splitMarkdownRow`). Everything else in the file must remain byte-identical. The test oracle proves this by whole-file equality; see the test's `pad`-using rebuild for exact expected bytes of the targeted rows. Read the oracle carefully: it rebuilds the targeted ROW as `| ${newCell} |` joined with single-space padding — matching that is the simplest correct write: rewrite targeted rows as `| ` + cells.join(' | ') + ` |` with exactly the original cell contents in unmodified cells. (Original rows already have single-space padding, so either preserves bytes; pick the join rewrite.)
3. Notes-cell count: the digit-run replacement targets only the first run of digits; e.g. `37` → `42` inside `42 chars` keeps ` chars`.
4. Atomicity and validation, all before any write: parse the whole mapping with `parseMetaMapping` (throw → exit 2); for every edit validate that the route exists (unknown route → exit 1 naming the route), that every target span exists, and that no value contains `|` or `\n` (exit 1). Only then apply all edits in one in-memory pass and write the file once. A batch with one bad edit writes nothing.
5. After writing: re-read the file, re-parse, run the exported `planViolations` over the post-edit parse, and print violations per edited route: violation strings containing `:<route>` after the code (format is `CODE:route` or `CODE:route,route`) count for that route. Print `none` when empty.
6. Old h1 text for the summary rule: the h1 from the PRE-edit parse of the route (`parseMetaMapping` records).

No dependencies beyond what is installed; no new files beyond the script.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file or fixture. Reason: tests are locked after planning; a red or wrong-looking test is a mismatch returned with evidence. Exception: none.
- Do NOT change `meta-plan-summary.js` CLI behavior — only add the export. Reason: `meta-content-coverage.test.ts` exercises the CLI as-is; regression there means your diff broke a consumer. Exception: none.
- Do NOT write through string replacement of the old value. Reason: a value appearing twice in a line or overlapping the Notes cell corrupts bytes; the span mechanism is the point of the unit. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- You never run any `git stash` subcommand, because every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 017b151afaac0d8102a9d1b1507b4662988bdcdb` and make the unit's returned commit once.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time, waiting on its exit inside your turn. Re-express a harness denial of a command inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. Reason: no human answers a seat's command; there is no exception.
- Restated: no test edits, no CLI behavior change, no string-replacement writes, mismatches come back to A, never stash, unattended commands only — the exceptions above are the only ones.

## 6. Ordered steps

1. Read the test file whole and the oracle helpers (`rebuildRow`, `expectedBytes`, `pad`). Understand exactly which bytes the tests demand before writing anything.
2. `bun install --frozen-lockfile --backend=copyfile` inside the install flock: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` — you need typescript for the typecheck.
3. Write `scripts/apply-meta-row-edits.ts` implementing the contract in section 4 (criterion 1).
4. Add the additive export to `meta-plan-summary.js` (criterion 3).
5. Run the unit test; iterate until 8/8 pass (criterion 1).
6. Run the typecheck and the meta-content-coverage test (criteria 2, 3).
7. Commit all your files in ONE commit on top of the creation commit: `git add` your two owned paths, message `feat(meta-row-change): apply-meta-row-edits script rewrites meta rows byte-exactly`. If earlier iterations created several commits, `git reset --soft 017b151afaac0d8102a9d1b1507b4662988bdcdb` and make the one returned commit.
8. Reread section 8 and fill its report before returning.

Advisory size: about 2 files and under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
bun test --isolate --timeout=30000 ./.claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts
bun run skills:typecheck
bun test --isolate --timeout=120000 ./.claude/skills/test-verify/test/meta-content-coverage.test.ts
```

Keep test output through `akrogon run-check --name u1-<label> -- <cmd>` for the final passing runs of each, citing the printed `check <label>: <exit> <path>` line. Iterate with plain `bun` runs while red; only final green evidence goes through run-check.

## 8. Done-when, evidence and report

Done when criteria 1-3 pass on your final commit. Return: the commit id, changed files and reasons, pasted results citing the run-check lines, limitations and unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
