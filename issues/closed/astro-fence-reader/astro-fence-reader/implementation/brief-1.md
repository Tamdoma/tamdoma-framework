# Sub-brief 1 (Unit U1): rewrite `splitFrontmatter` as a fence-line split

## 1. Goal

Implement plan decision D1: `splitFrontmatter(source)` in `scan-helpers.js` reads Astro frontmatter by fence lines so a closing fence at end of file and an empty block both match, while no-fence and unclosed-fence inputs keep today's `{frontmatter:'', body:source}` no-match result with no throw. Brief criteria 2, 3, 4.

## 2. Numbered acceptance criteria

1. `splitFrontmatter('---\nexport const prerender = false\n---')` returns `{frontmatter:'export const prerender = false', body:''}` (red today).
2. `splitFrontmatter('---\n---\n<main><Hero /></main>')` returns `{frontmatter:'', body:'<main><Hero /></main>'}` (red today).
3. `splitFrontmatter('<main><p>hi</p></main>')` and `splitFrontmatter('---\nexport const x = 1\n<main />')` both return `{frontmatter:'', body:<the source>}` exactly, no throw (green today, must stay green).
4. `splitFrontmatter` on `---\nconst s = "a --- b";\nexport const prerender = false\n---\n<body/>` returns frontmatter containing both statements and `body:'<body/>'` — `---` inline inside a string never splits (green today, must stay green).
5. All pre-existing tests in `test:sb-scan-helpers` stay green.

The planned tests already exist in the leaf diff at `.claude/skills/dev-build-astro/test/scan-helpers-frontmatter.test.js`; you write and edit no test. A planned test that is wrong or stays red once the code is correct is a mismatch returned to A, never a test fix.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js` — `splitFrontmatter` at ~line 21, its `module.exports`, and the lazy-regex shape it replaces.
- `.claude/skills/dev-build-astro/test/scan-helpers-frontmatter.test.js` — the committed contract cases this change must turn green.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js` only.

Replace `splitFrontmatter`'s regex match with a fence-line scan equivalent to:

```js
function splitFrontmatter(source) {
  const open = source.match(/^---[^\S\r\n]*\r?\n/);
  if (!open) return { frontmatter: '', body: source };
  const rest = source.slice(open[0].length);
  const close = rest.match(/^---[^\S\r\n]*(?:\r?\n|$)/m);
  if (!close) return { frontmatter: '', body: source };
  const frontmatter = rest.slice(0, close.index).replace(/\r?\n$/, '');
  const body = rest.slice(close.index + close[0].length);
  return { frontmatter, body };
}
```

Contract: same `{frontmatter, body}` return shape, no throw on any input; the closing fence is a line that is exactly `---` plus optional trailing spaces/tabs, matched at end-of-file through `|$`; `frontmatter` keeps today's shape (the newline before the closing fence stripped); `body` keeps the file's original bytes and line endings after the closing fence line. Fresh regex objects per call — no shared `lastIndex` state.

You must land first (U2 and U3 consume your new behavior). No shared test resource. Worktree creation commit: 07f6b0914821d48006881948e8ede68a5fa21189.

## 5. Do-not, reasons and exceptions

- Do not touch `verify-href-gate.js` or `composition-checks.js` — sibling units own them; the fix lands through their own requires.
- Do not add cases for a `---` line inside a template literal: the design excludes it, and it remains a real fence under this implementation.
- Do not write or edit any test file: the criterion cases are committed; a wrong or persistently red planned test is a mismatch returned to A with evidence, and the exception is a revised brief from A authorizing that change.
- Do not change the return shape or throw: every caller destructures `{frontmatter, body}` unguarded.
- You never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check base behavior use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick carries all the work.

Restated: stay in `scan-helpers.js`, keep the contract byte-for-byte on unchanged results, never stash, return mismatches instead of widening scope.

## 6. Ordered steps

1. Read `scan-helpers.js` and the new test file.
2. Run the targeted test; record its red output for the report (criteria 1-2 red).
3. Replace `splitFrontmatter` per section 4 (criteria 1-4).
4. Run the targeted test green; run the two other scan-helper files green (criterion 5).
5. Commit only `scan-helpers.js` with a message naming the bug fix.

Advisory size: about 1 file and under 6 turns; clearly beyond returns a mismatch with evidence.

## 7. Commands

Run in the worker worktree after `bun install --frozen-lockfile --backend=copyfile`:

- `bun test --isolate ./.claude/skills/dev-build-astro/test/scan-helpers-frontmatter.test.js`
- `bun test --isolate ./.claude/skills/dev-build-astro/test/scan-helpers-check5.test.js ./.claude/skills/dev-build-astro/test/scan-helpers-check2.test.js`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when `scan-helpers-frontmatter.test.js` is fully green and the two existing files show no new failure. Report: the commit ID, pasted `check <label>:` lines, and these fill-ins:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
