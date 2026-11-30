# Review A: motion-frontmatter-out

- Base: `bf8b485b5bbea521bb037ac38e97a86369cec8f0`
- Reviewed head: `ce5158a67e62d36b007b60d410096a5812474814` (commits `ef385bb0f3` test, `ce5158a67e` fix)
- Blind initial review; the peer's review was not read.

## Verification evidence read

- `implementation/check-c1-proof-final-*.log`: criterion 1 fixture green on head, `motion-coverage: ok`.
- `implementation/check-c2-proof-final-*.log`: criterion 2 fixture green on head.
- `implementation/check-c3-proof-final-*.log`: `PASS motion vocabulary fixtures (77 corpus, 9 drift)` — `embedded-style-offset` and the `script` offset row pass unchanged, D2-lock case passes.
- `implementation/check-c1-c2-base-red-final-*.log`: base red `MOTION_JS_PARSE_ERROR` exit 1 for criterion 1; `empty exit=0` for criterion 2 as charted.
- `implementation/check-cheap-*.log` + receipt line: `akrogon verify` green on the reviewed head.
- Violation demonstrations E1/E2/E3 in plan.md are backed by kept logs with the exact outputs the plan quotes.
- Spot-checks run by this seat: pitch CLI pass/fail fixtures and astro pass/fail fixtures still exit 0/1 as before (the pitch `pass` fixture carries frontmatter identical in shape to the astro one; losing its frontmatter js record changes nothing because drivers come from the observer file).

Docs: no documented behavior changed — the motion-vocabulary README and both consuming SKILL.md files make no frontmatter claim, so nothing is stale. No AREA.md in the diff.

## Fixes

### Fix 1 — Empty frontmatter followed by a template `---` line mis-closes the frontmatter and silently un-scans the page bulk

- Realistic source: a real `.astro` page an author writes. Empty frontmatter `---\n---` is ordinary scaffolding content (components with no server logic, commented-out logic, Astro's own docs examples), and a line starting with `---` inside the template is ordinary content: a horizontal-rule text line, or a line inside an embedded markdown string in a template `<script>` (markdown horizontal rules start lines with `---`). Traced end-to-end from that file through `analyzeAstroSource` — the exact entry point `verify-motion-coverage.js` and `verify-pitch-motion-coverage.js` call.
- Consequence today: everything between the true frontmatter close and the template's first bare `---` line — typically the bulk of the page including its `<style>` and `<script>` elements — is never scanned. Real undriven `[data-animate]` reveals in that region pass the motion gate silently, exit 0 with zero findings. Proof on the reviewed head (`implementation/check-review-a-fence-defect-1795912381372-3608080.log`): empty frontmatter + undriven reveal + a later template `---` line yields `[]`, while the identical input without the template `---` line yields `MOTION_HIDE_WITHOUT_DRIVER` at 4:18, and the same input with non-empty frontmatter yields it correctly at 5:18. Before this leaf the same file was fully scanned and reported, so the leaf introduces the silent coverage loss.
- Criterion/gap hit: the design's charted avoidance mechanism "empty frontmatter (`---` followed directly by `---`) is recognized as frontmatter and skipped" is implemented with wrong close semantics — the recognition regex extends empty frontmatter past its true close whenever the template holds a `---` line, so the template is not analyzed as criterion 2 requires. The C2 fixture cannot catch this because its template contains no `---` line.
- Root cause: in `/^---\s*\r?\n(?:[\s\S]*?\r?\n)?---/` the optional group is greedy-present, so its lazy content consumes the template up to the first template `---` line before the group-absent alternative is ever tried. Making the group lazy-presence `(?:[\s\S]*?\r?\n)??` closes at the true fence; verified in review on all shapes: empty+template-`---` closes at 7, plain empty closes at 7, blank-line empty closes at 8, non-empty unchanged at 20.
- Repair direction (the repair seat decides the shape): correct the close semantics and add a case that would catch it — the C2 fixture or a corpus case with an undriven reveal before a template `---` line — shown red against the defect.

## Nits

### Nit 1 — `TypeError` crash path slightly widened

In the inline-style scan, `template.slice(tagStart).match(...)[0]` throws an uncaught `TypeError` when `lastIndexOf` returns -1, i.e. a `style=` match with no `<` anywhere before it in the scanned region. Pre-existing crash for tagless html-like inputs; this leaf widens reachability: an astro file whose every `<` sits inside frontmatter and whose template holds `style=` text outside any tag (before the first tag) now crashes where the base found the frontmatter's `<` and mis-parsed instead. Reproduction: `---\nconst x = '<div>';\n---\nstyle="opacity: 0" text before any tag`. Deferred because the input is contrived on both halves (bare `style=` text before any tag in a real template); evidence that would promote it: a real `.astro` file from a real project hitting the crash, e.g. a template expression producing `style=` text before markup.

## Verdict

`fix` — one Fix (Fix 1), one Nit.
