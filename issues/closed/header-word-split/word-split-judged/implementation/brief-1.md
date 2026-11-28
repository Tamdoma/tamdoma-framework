# Brief 1: U1 — word-split measure in page-measure.mjs (wave 1)

## 1. Goal

Implement plan decisions D1, D2, D3 of the word-split-judged leaf: one count helper inside `JS_LABEL_LINES` in `.claude/skills/_shared/libraries/page-measure.mjs` counts shown header texts whose words break across lines or straddle the right viewport edge; `EXPR_PHONE_HEADER` returns it as `broken_labels` over brand + shown controls; `EXPR_HEADER_FIT` returns the same helper's count, its own nav-items-only loop deleted. The proven starting point is the prototype diff `/home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged/plan-prototype/page-measure.mjs.diff` — every test value it produces is already validated; port it, do not redesign it. The prototype was written against base commit 2cfc1ab802; main since then did not touch page-measure.mjs, so it should apply nearly verbatim.

## 2. Numbered acceptance criteria

1. The four committed word-split tests in `page-measure.test.ts` pass: `phone-brand-broken.html` reads `broken_labels: 1` at 360/390 with `brand_clipped: false` and `overflow_x_px: 0`; `phone-toggle-broken.html` reads 1 at both widths; `phone-panel-broken.html`, `phone-brand-wrap.html`, `phone-logo-only.html` read 0; `pkg-brand-broken.html` reads 1 at 360 and 1024.
2. The inverted `shapes.html` assertion passes: the soft-hyphen-split CTA outside nav lists now counts `broken_labels: 1` in the phone measure.
3. All other pre-existing tests in `page-measure.test.ts` stay green unchanged.
4. `bun test --isolate --timeout=240000 ./.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts` stays green with its `broken_labels` expectations unchanged (the desktop count widening reads 0 on its packages).
5. `page-measure.d.mts`: `PhoneHeaderMeasure` gains `broken_labels: number`; `HeaderFitMeasure`'s comment stops scoping the count to nav items. `bunx tsc`-equivalent typecheck of the declaration is not separately wired; the repo checks it in tests' typing usage.
6. One deliberate-break demonstration on YOUR implementation: temporarily remove the control/brand dedupe, run the word-split tests through run-check, observe the `nested-broken` test reading 2 against its pinned 1 (red), restore. Cite the `check <label>: <exit> <path>` line.

The tests are already written and committed — you write and edit NO test. A planned test red with correct implementation is a mismatch returned to A, never fixed by you.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged/plan-prototype/page-measure.mjs.diff` — the validated implementation, port this.
- `.claude/skills/_shared/libraries/page-measure.mjs` lines 427-520 (JS_LABEL_LINES, EXPR_PHONE_HEADER) and 653-720 (EXPR_HEADER_FIT broken loop).
- `.claude/skills/_shared/libraries/page-measure.test.ts` lines 2393-2720 — the `label-lines header measure` describe with the committed word-split fixtures, and how fixtures are served.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (yours alone in this wave): `.claude/skills/_shared/libraries/page-measure.mjs`, `.claude/skills/_shared/libraries/page-measure.d.mts`.

Chunks that must land first: none — wave 1. Shared test resources: none beyond the file's own browser. Commit A created your worktree at: 1df4cd04edb69ead3619c8ebc39187e266ba492a.

Implementation notes from the plan (D1):

- Helper `brokenCount` inside the JS_LABEL_LINES template-literal snippet. A word's fragments (per-word Range rects `labelLines` already builds) are broken when any fragment straddles the right viewport edge or the fragments form more than one line under the existing `lineCount` tolerance.
- Counted texts: (a) the brand as one text — pooled chrome: the first anchor's own text/non-img content node set; package chrome: rendered text nodes outside `details.site-menu` (script/style/template/noscript excluded) — the SAME node sets the `brand_clipped` rules already walk, so brand means one thing for clip and split; (b) every shown chrome control from the enumeration `labelLineList` already uses (chrome-root `a[href], button, summary` plus `listItems`, deduped, `shown` filter, size and visibility filters), excluding brand nodes.
- DEDUPE: a control element whose every non-blank text node is inside the brand node set counts once, not twice — skip it in the control loop (the prototype hit this: nested-broken read 2 without it).
- `flattenTextNodes()` over brand host nodes; `wordRectsOfNodes()` per whitespace word.
- ESCAPING TRAP: regexes inside the template literal need the file-level double backslash — `split(/(\\s+)/)` in source. A single `\s` collapses to a literal `s` regex and silently corrupts word splitting. The prototype hit this; verify your ported file has the double backslash by reading the emitted JS string, not just the pattern shape.
- EXPR_PHONE_HEADER returns `broken_labels` in both the normal return AND the null-chrome early return (0 there).
- EXPR_HEADER_FIT's own list-items-only broken loop is deleted; it returns the helper's count.

## 5. Do-not, reasons and exceptions

- Do not edit `page-measure.test.ts` or any test file. A red planned test is a mismatch back to A. Exception: none.
- Do not redesign the prototype's shape — it is validated end-to-end. Exception: a real conflict with the live file (it may have drifted trivially since the prototype base) — resolve minimally and say what differed in your report.
- Do not touch `measured-state-failures.ts`, `satellite-site-capture.ts`, `run-fixtures.ts`, the rubric, or any fixture tree — sibling units own those.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 1df4cd04edb69ead3619c8ebc39187e266ba492a` and make the unit's one returned commit.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn. Re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; an undeclared value you need is a mismatch, not a formulation to work around. These exclusions exist because no human answers your commands and other workers run beside you; the only exception is what A revises in writing.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree (dependencies needed for tests).
2. Read the prototype diff and the live page-measure.mjs; port the change. Verify the escaping trap (step: read the emitted snippet string or grep the source for the exact backslash sequence).
3. Update `page-measure.d.mts` per D3.
4. Run the measure test slice through run-check (commands in §7). Expect green on everything including the committed word-split tests. Iterate on failures.
5. Run `package-desktop-nav.test.ts` through run-check. Expect green.
6. Deliberate-break demonstration: remove the dedupe condition, run the word-split subset, observe nested-broken red at 2 vs 1, restore the file exactly (`git checkout` the file or re-edit), confirm no lasting diff beyond your implementation. Record the run-check citation line.
7. Commit once: all of page-measure.mjs + page-measure.d.mts in a single commit. Message: `feat(word-split-judged): count mid-word header splits in the phone and desktop measures` or similar. No test file is in your commit, so no `Test-Change:` trailer is needed for tests — but IF you end up touching any existing test-matched file, the commit message must end with a `Test-Change: <exact path> <reason>` trailer, one single line per touched path.

Advisory size: 2 files, under 20 turns.

## 7. Commands

Targeted test commands, each kept through run-check (leaf path `/home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged`):

```
akrogon run-check --name u1-measure --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts
akrogon run-check --name u1-desktop-nav --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test --isolate --timeout=240000 ./.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts
```

For the deliberate-break run use `--name u1-violation-nodedupe`. Read a cited log back with `akrogon log <path>`. Paste only short excerpts in your report.

## 8. Done-when, evidence and report

Done when: both targeted test commands exit 0 cited through their `check <label>: <exit> <path>` lines, the deliberate-break red is cited, one commit holds the complete change, working tree clean. Report links each acceptance criterion to its evidence; limitations and unverified criteria explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
