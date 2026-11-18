# Sub-brief 2 (Unit U2): `frontmatterPrerendered` reads frontmatter through `splitFrontmatter`

## 1. Goal

Implement plan decisions D2 and D4a: in `verify-href-gate.js`, `frontmatterPrerendered` obtains an `.astro` file's frontmatter through `splitFrontmatter` instead of `indexOf('---', 3)` slicing, removing the mid-string cut that throws Babel's `Unterminated string constant` (#654). Brief criteria 1 and 2. Needs U1's `splitFrontmatter` rewrite already landed (creation commit contains it).

## 2. Numbered acceptance criteria

1. `node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test fence-string` exits 1 with `HREF_TARGET_MISSING:/:/gone:no-built-file:/gone`, `HREF_TARGET_GROUPED:/gone:https://fixture-href-gate.test/gone:1`, `HREF_TARGET_UNPROVEN:/locations/[slug]:2:` present — the page is read without a parser error and its links are checked (today it crashes).
2. `node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test fence-eof` exits 0 with `HREF_TARGET_UNPROVEN:/locations/[slug]:1:` — a closing fence at EOF after `export const prerender = false` is read as server-rendered.
3. `bun run test:href-gate` exits 0 — every existing self-test case still passes.

The cases are committed in the leaf diff (fixtures plus `SELF_TEST_CASES` rows); you write and edit no test and no fixture. A planned case that is wrong or stays red once the code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` — `frontmatterPrerendered` ~line 251, `readServerPatterns` ~303, the require block ~lines 16-27.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js` — `splitFrontmatter`'s landed contract.
- `.claude/skills/dev-build-astro/scripts/fixtures/href-gate/fence-string/` and `fence-eof/` — the two new fixture projects.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` only (the two added `SELF_TEST_CASES` rows stay).

- Add `const { splitFrontmatter } = require('./lib/architecture/scan-helpers.js');` to the require block.
- In `frontmatterPrerendered`, for `.astro` files set `code` to `splitFrontmatter(source).frontmatter`; for non-`.astro` files keep `code = source`. Delete the `indexOf`/`slice` logic. No other function changes.

`splitFrontmatter(source) -> {frontmatter: string, body: string}` never throws; an unmatched or unclosed file returns `{frontmatter:'', body:source}`, so today's unclosed-fence default (`code=''`) is preserved. Worktree creation commit: 169561bbc76af1e774b11d66ef1b73469c4d2708 (contains U1).

## 5. Do-not, reasons and exceptions

- Do not touch `scan-helpers.js` or `composition-checks.js` — sibling units own them.
- Do not add a Babel retry loop or any fallback: the design excludes it; the splitter is the single fix.
- Do not widen behavior: the same `ast` walk and default return stay; only the `code` extraction changes.
- Do not write or edit tests, fixtures or `SELF_TEST_CASES`: a wrong or persistently red planned case is a mismatch returned to A with evidence; the exception is a revised brief from A authorizing that change.
- You never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check base behavior use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick carries all the work.

Restated: one require plus one assignment change in one file, never stash, return mismatches instead of widening scope.

## 6. Ordered steps

1. Read the function, the fixtures, and `scan-helpers.js` as landed.
2. Run `node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test fence-string`; record the crash output for the report.
3. Make the edit; run the three commands in section 7 until green.
4. Commit only `verify-href-gate.js` with a message naming the #654 fix.

Advisory size: about 1 file and under 6 turns; clearly beyond returns a mismatch with evidence.

## 7. Commands

Run in the worker worktree after `bun install --frozen-lockfile --backend=copyfile`:

- `node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test fence-string`
- `node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test fence-eof`
- `bun run test:href-gate`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when all three commands are green. Report: the commit ID, pasted `check <label>:` lines, and these fill-ins:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
