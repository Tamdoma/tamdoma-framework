# Plan: motion-frontmatter-out

## Decisions

- D1: In `extractMarkupSourceRecords` (`.claude/skills/_shared/libraries/motion-vocabulary/index.js`), detect leading frontmatter with `/^---\s*\r?\n(?:[\s\S]*?\r?\n)?---/` (the base regex plus an optional group around the content so empty frontmatter matches), slice the content at the match end, and run the `parseHtml` validation, the `<style|script>` element scan and the `style=` attribute scan on the slice only. No frontmatter `js` record is produced. Every extracted record is built with `embeddedRecord` on the original record at `scanStart + match.index + match[0].indexOf(content)`, so `locationAt` still counts from the file start and template lines/columns stay exact. `parseJsRecord` keeps its current options; template scripts with a top-level `return` still fail as before.
  - Verified at planning (check probe-parse-regex): base regex does not match `---\n---\n`; the new regex matches empty frontmatter ending at the first closing `---` line and never extends into template `---` lines (lazy content backtracks out). Babel fails any top-level `return` in both script and module source types, so the base red holds regardless of frontmatter imports.
- D2 (answers the design's `Open for the plan:`): the frontmatter match and skip apply to kind `astro` only. HTML has no frontmatter; content after a leading `---` in an `.html` input is real markup and must stay scanned. Cost is one kind check; the alternative silently un-scans real HTML content.
- D3: The `frontmatter` row of the offset table in `motion-vocabulary/scripts/verify-fixtures.ts` is deleted; its reason rides in the test-commit message (deletion and reason in one commit), no comment is added, matching the file's comment-free style. The `script` row is untouched. The brief and design agree; no conflict note needed.
- D4: Proof vehicles: two new fixture projects under `dev-build-astro/scripts/fixtures/motion-coverage/` (`frontmatter-driver`, `frontmatter-empty`) wired into the `--self-test` cases list of `verify-motion-coverage.js` with expected exit 0, plus one `html` corpus case locking D2. Each fixture is `src/index.astro` plus `src/scripts/motion-observer.js` (copied verbatim from the `pass` fixture; the CLI requires it for the contract check). The template holds the hide rule, the terminal rule and one real executable `<script>` driver exactly as criterion 1 names. The rules use `visibility` and a terminal class `shown` — never the observer contract's `motion-visible` class — so the CLI's own observer file can never count as the driver and coverage depends on the template script being parsed. The `<script>` element opens on the template's first line and precedes the `<style>` block, so the base fake-match swallows the driver element while the `<style>` block survives: candidates exist, the frontmatter parse error is reached, and the base red is `MOTION_JS_PARSE_ERROR` for any correct fixture construction. A vacuous pass is impossible: the candidate itself lives in the template, so any implementation that fails to scan the template produces `MOTION_HIDE_WITHOUT_DRIVER` instead of passing.
- D5: Serial-solo. One unit owns every path below; implement-issue's rule has A implement it directly with no workers.
- D6: No consumer change: `analyze`, `normalizeSourceRecords`, `collectAstroSourceRecords` and the three CLI consumers keep their call shapes; the module's exports are unchanged.

## Read-first paths

- `.claude/skills/_shared/libraries/motion-vocabulary/index.js` — the library, `extractMarkupSourceRecords` at line 86.
- `.claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` — fixture runner, corpus loop, offset table.
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/corpus.json` — corpus cases incl. `embedded-style-offset`.
- `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js` — gate CLI and its `--self-test`.
- `.claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/{pass,fail}/` — existing fixture project shape.
- `.claude/skills/_shared/libraries/motion-vocabulary/README.md` — contract prose (verified: no frontmatter claim).

## Needed interfaces

No new or changed interface. `analyzeAstroSource`, `analyzeMockupHtml`, `collectAstroSourceRecords`, `extractObserverContract`, `MotionVocabularyInputError` keep their signatures; only the record list for `astro`/`html` inputs changes as charted.

## Wave checklist

### Wave 1 — U1 (sole unit, serial-solo)

Owns:
- `.claude/skills/_shared/libraries/motion-vocabulary/index.js` (product edit, D1/D2)
- `.claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` (test: delete `frontmatter` offset row, D3)
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/corpus.json` (test: D2-lock case)
- `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js` (self-test cases list gains `['frontmatter-driver', 0]`, `['frontmatter-empty', 0]`)
- `.claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/frontmatter-driver/{src/index.astro,src/scripts/motion-observer.js}` (test)
- `.claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/frontmatter-empty/{src/index.astro,src/scripts/motion-observer.js}` (test)

No shared test resource (fixtures are static files, no live account or server). No dependency on other units.

Docs: no agent or human doc is affected — grep for `frontmatter` over the motion-vocabulary library docs and the `dev-build-astro`/`dev-create-pitch` SKILL.md files finds claims only in the two owned code files.

## Done-criterion verification

### Criterion 1 — frontmatter with `<script>` string and top-level `return` passes after, fails on base with `MOTION_JS_PARSE_ERROR`

Test: fixture project `frontmatter-driver`. `src/index.astro` frontmatter holds `const example = '<script>'` and a top-level `return`; the template holds one executable `<script>` adding class `shown` to every `[data-animate]`, a `<style>` block with hide rule `[data-animate] { visibility: hidden; ... }` and terminal `[data-animate].shown { visibility: visible; }`, and the `<section data-animate>` element. `src/scripts/motion-observer.js` is copied verbatim from the `pass` fixture for the CLI contract check.

Proof command: `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js .claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/frontmatter-driver` — exit 0, stdout `motion-coverage: ok`. Size: seconds. Rerun trigger: any change to `motion-vocabulary/index.js` or the fixture files.

Base evidence (recorded at planning against the committed test state, check c1-c2-base-red-final): exit 1, stderr `MOTION_JS_PARSE_ERROR:index.astro:5:3:babel: 'return' outside of function. (4:2)`. Records probe (check probe-base-failure-shape) confirms the base also cuts the fake script element `js@2:26 len=182` spanning from the frontmatter string through the template driver's `</script>`.

Conditions and their cases:
- "no frontmatter JavaScript record is produced" — the violation is the base behavior itself; the base-red above is the demonstration.
- "scans run only on the template; the template script is parsed (the pass must come from the driver, never vacuous)" — case: the fixture itself, shown red by violation edit E1 (temporary implementation with the `<script>` scan disabled, check e1-script-scan-disabled): exit 1 `MOTION_HIDE_WITHOUT_DRIVER:index.astro:12` for the driver fixture and `:7` for the empty fixture — the candidate is the template `<style>` block itself, so no implementation that skips the template can pass vacuously.
- "scan boundary is exact" — case: the same fixture, shown red by violation edit E2 (scan starts one line late): the driver script opening on the template's first line is eaten, exit 1 with `MOTION_HIDE_WITHOUT_DRIVER`. The fixture template places the `<script>` opening tag on the first line after the frontmatter close so this violation is observable.

### Criterion 2 — empty frontmatter (`---` directly followed by `---`) gives the same result

Test: fixture project `frontmatter-empty`, byte-identical template to `frontmatter-driver` behind `---\n---\n`, same observer copy.

Proof command: `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js .claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/frontmatter-empty` — exit 0, stdout `motion-coverage: ok`. Size: seconds. Rerun trigger: same as criterion 1.

Base state: green on base (verified at planning, check c1-c2-base-red-final: `empty exit=0`), as the brief states; the test is a regression guard, shown red by violation edits E1 (check e1-script-scan-disabled) and E2 (check e2-scan-start-late), same as criterion 1. Honest limit, recorded for review: scanning over the inert bytes `---\n---` finds no records, so the test cannot distinguish "empty frontmatter recognized" from "not recognized" on its own; its teeth are boundary correctness under recognition (E2) and driver visibility (E1). This is inherent to the criterion, not a missing case.

### Criterion 3 — template findings keep their location

Proven by existing tests; no new test. `corpus/embedded-style-offset` (frontmatter before a `<style>` block, expects `MOTION_HIDE_WITHOUT_DRIVER` at line 7 column 3) and the `script` row of the offset table both pass unchanged on the after state.

Proof command: `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` (the exact invocation of configured check `validators:verify-motion-vocabulary-fixtures`) — exit 0, no `FAIL corpus/embedded-style-offset` or `FAIL offset/script` lines, and no `offset/frontmatter` row remains in the source. Size: seconds. Rerun trigger: any change to the library or fixture files.

Condition "offsets count from the file start (rebase through `embeddedRecord` on the original record)": case is the existing `embedded-style-offset` expectation, shown red by violation edit E3 (temporary implementation that forgets the `scanStart` rebase, check e3-rebase-dropped): `FAIL corpus/embedded-style-offset: expected 7:3, got 4:3`.

### D2 lock — `.html` inputs keep scanning content behind a leading `---`

Test: new corpus case `html-leading-dashes-not-frontmatter`, kind `html`, source `"---\n<style>[data-animate] { opacity: 0; transition: opacity .2s; } [data-animate].shown { opacity: 1; }</style>\n---\n<section data-animate>x</section>"`, expectedCodes `["MOTION_HIDE_WITHOUT_DRIVER"]`. Green after only when html is not frontmatter-skipped; red if the skip is applied uniformly. Same proof command as criterion 3. This case is red on the base (check verify-fixtures-test-state: `FAIL corpus/html-leading-dashes-not-frontmatter: expected MOTION_HIDE_WITHOUT_DRIVER, got MOTION_JS_PARSE_ERROR`) because the base produces a frontmatter `js` record holding the `<style>` text, which fails babel parsing; it is green with the correct implementation (check impl-correct-all-green, `PASS motion vocabulary fixtures (77 corpus, 9 drift)`). The uniform-skip violation inverts exactly this case, so the case is its own violation demonstration.

## Proof run summary

| Proof | Command (run inside `akrogon run-check --name <label> --`) | Size |
|---|---|---|
| C1 after-green | `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js .claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/frontmatter-driver` | seconds |
| C2 after-green | `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js .claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/frontmatter-empty` | seconds |
| C3 + D2 lock | `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` | seconds |

No paid calls, no live resources, no env inputs (`akrogon status` shows no `Missing:` lines and `env_names` is empty). Not a slow-run leaf; no restart boundaries needed. No `merge_checks` additions.

## Violation demonstrations at planning (executed; temporary implementation reverted before the test commit)

- E1 (check e1-script-scan-disabled): implementation with the executable-`<script>` scan disabled — C1 fixture exits 1 `MOTION_HIDE_WITHOUT_DRIVER:index.astro:12`, C2 fixture exits 1 `MOTION_HIDE_WITHOUT_DRIVER:index.astro:7`.
- E2 (check e2-scan-start-late): implementation with scan start one line late — same exits and findings as E1.
- E3 (check e3-rebase-dropped): implementation without the `scanStart` rebase — `FAIL corpus/embedded-style-offset: expected 7:3, got 4:3`.
- Correct-implementation control (check impl-correct-all-green): both fixtures exit 0 `motion-coverage: ok`; verify-fixtures passes all 77 corpus + 9 drift cases including the D2-lock case.
- Kept logs live under `implementation/` beside this file: check-c1-c2-base-red-final, check-verify-fixtures-test-state, check-e1-script-scan-disabled, check-e2-scan-start-late, check-e3-rebase-dropped, check-impl-correct-all-green, check-probe-parse-regex, check-probe-base-failure-shape.

## Implementation notes

- 2026-11-29 (check.fix): review-A Fix 1 and review-B F1 both repair D1's matcher. The regex means in D1 could not give the stated result for compiler-accepted fence forms (red: check-t2-red-proof log; green after the replacement: check-u1-verify-fixtures log), so under the locked-decisions rule the means is replaced, not the decision. The replacement is a faithful port of the Astro compiler's own frontmatter lexer (`biome_html_parser`'s `JsScanner` subset at biome rev `4eadd575`, embedded in `@astrojs/compiler-rs` 0.4.1, the compiler Astro 7 consumers install): the `source_has_astro_frontmatter` opener scan (first `---` run anywhere before `<`/`{`/`}`), the `parse_astro_fence` immediate-close rule (markup as the first content token ends frontmatter at once), and the fence scan (strings, template literals with nested interpolation, line/block comments, regex literals with the compiler's exact keyword/operator disambiguation, `{` nesting hiding `---`, unclosed frontmatter yielding no exclusion at all — the compiler renders the dashes as template text, and the probe `never-closed` confirms `parse` reports a zero-length frontmatter there). An earlier approximation of this port was committed in this pass and corrected after byte-level review against the Rust source: it missed the opener scan's plain-text tolerance, the `{` nesting rule, and the `.`/`#` guard that keeps property reads like `pool.yield / 100` division rather than regex. The port is verified differentially against `@astrojs/compiler-rs` 0.4.1 `parse` frontmatter ranges on 44 boundary cases: exact byte-for-byte match on every compilable input; the only divergences are inputs the compiler itself rejects with parse diagnostics (a `---` run inside a regex or unterminated string), which can never build and so can never reach the gate (see implementation/report.md).
- 2026-11-29 (check.fix round 2): review-B F3 shows the `4eadd575` port mis-repairs D1's means on compilable input — its keyword table classifies `yield` as a regex-start context, and the whitespace-only lookbehind misses the dot in comment-separated property reads like `cms./* yield is a percent */yield / 100`, so the regex scan eats the fence and the whole file is scanned as template. The citation was wrong: `@astrojs/compiler-rs` 0.4.1 (the release Astro 7.3.3 installs, per its Cargo.toml pins) embeds biome rev `b88f1ea368c727ff8ebeddcaf9448f6ddc7c4878`, not `4eadd575` — a different revision of the same file with a different scanner. Under the locked-decisions rule the means is re-corrected: the port is rebuilt on the pinned revision exactly. Its scanner is simpler than the newer one: no keyword logic anywhere in slash classification — `slash_starts_regex` reads the last non-whitespace byte before the slash and starts a regex unless that byte is an identifier byte, `$`, `)`, a digit, `+`, `-` or a backtick — so a division after any name, keyword or comment-separated property stays division. JSX/TypeScript type-argument tracking exists in the pinned scanner but never activates in frontmatter scanning (`jsx: false` — `<` in frontmatter is a type assertion operator, per the pinned scanner's own test). Brackets `[`/`]` do not nest in frontmatter scanning (only `ArgumentEnd` pushes `]`). The `>`/`<` operand-start machinery of the newer port disappears entirely because the pinned scanner has no `<` case in code context. Red-first proof of the defect: `implementation/check-f3-red-proof-1795943762770-3876960.log` (new fixture `frontmatter-comment-division` fails with `MOTION_JS_PARSE_ERROR` on the pre-fix head); the reproduction case was committed before the fix per the check.fix test exception.
