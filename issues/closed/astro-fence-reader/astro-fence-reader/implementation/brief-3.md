# Sub-brief 3 (Unit U3): `extractRenderOrder` uses `splitFrontmatter`'s body

## 1. Goal

Implement plan decisions D3 and D4b: in `composition-checks.js`, `extractRenderOrder` takes its template body from `splitFrontmatter(pageContent).body` instead of `pageContent.split('---')`, so `---` and component tag text inside frontmatter strings never enter render order. Brief criterion 5. Needs U1's `splitFrontmatter` rewrite already landed (creation commit contains it).

## 2. Numbered acceptance criteria

1. `bun test --isolate -t "decoy component tag" ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` passes — Check 16 reports `Render count mismatch` for the usluga unit whose page holds `---` and `<Decoy />` inside frontmatter strings but renders them nowhere (today Check 16 `[PASS]`es on the false read).
2. `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` exits 0 — every existing case still passes; a no-fence file still scans the whole source as body, identical to today's `parts.length < 3` fallback.

The case is committed in the leaf diff; you write and edit no test. A planned test that is wrong or stays red once the code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` — `extractRenderOrder` ~line 204 and its `checkCompositionParity` consumer ~line 103.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js` — `splitFrontmatter`'s landed contract (same directory).
- `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` — the new `#654` case and the shared `materialize`/`runArchitecture` helpers.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` only.

- Add `const { splitFrontmatter } = require('./scan-helpers.js');` to the top requires.
- In `extractRenderOrder`, replace the `split('---')`/`slice(2)` lines with `const templateBody = splitFrontmatter(pageContent).body;`. Keep the tag-scan loop unchanged.

`splitFrontmatter(source) -> {frontmatter: string, body: string}` never throws; unmatched and unclosed-fence inputs return `body` = the whole source, preserving today's fallback exactly. Worktree creation commit: 169561bbc76af1e774b11d66ef1b73469c4d2708 (contains U1).

## 5. Do-not, reasons and exceptions

- Do not touch `scan-helpers.js` or `verify-href-gate.js` — sibling units own them.
- Do not change the tag regex or the returned array: only the body extraction changes.
- Do not write or edit tests: a wrong or persistently red planned test is a mismatch returned to A with evidence; the exception is a revised brief from A authorizing that change.
- You never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check base behavior use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick carries all the work.

Restated: one require plus one line change in one file, never stash, return mismatches instead of widening scope.

## 6. Ordered steps

1. Read `extractRenderOrder`, `splitFrontmatter` as landed, and the new test case.
2. Run the decoy case; record its red output for the report.
3. Make the edit; run both commands in section 7 until green.
4. Commit only `composition-checks.js` with a message naming the fix.

Advisory size: about 1 file and under 6 turns; clearly beyond returns a mismatch with evidence.

## 7. Commands

Run in the worker worktree after `bun install --frozen-lockfile --backend=copyfile`:

- `bun test --isolate -t "decoy component tag" ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts`
- `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when the full file passes. Report: the commit ID, pasted `check <label>:` lines, and these fill-ins:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
