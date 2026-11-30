# Implementation report: motion-frontmatter-out

## Base and head

- Base: `bf8b485b5bbea521bb037ac38e97a86369cec8f0` (origin/main at implement end)
- Committed head: `ce5158a67e62d36b007b60d410096a5812474814`
- Refreshes: branch rebased `70c01326cb`→`3674ca9aca` before the first unit (no conflicts), then `3674ca9aca`→`bf8b485b5b` after the implementation commit (no conflicts); both touched only unrelated lanes (cf-workers-deploy, lens).

## Run mode

Serial-solo per plan D5: the single wave holds one unit, A implemented with no workers, no sub-briefs, no worker worktrees. No paid calls, no live resources.

## Changed files and reasons

| File | Reason |
|---|---|
| `.claude/skills/_shared/libraries/motion-vocabulary/index.js` | Product fix (D1, D2): `extractMarkupSourceRecords` detects leading frontmatter for kind `astro` only, empty frontmatter included, scans the template slice alone, produces no frontmatter `js` record, and rebases every extracted record through `embeddedRecord` on the original record so template lines/columns count from the file start. |
| `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/corpus.json` | Test (commit `ef385bb0f3`): `html-leading-dashes-not-frontmatter` case locking D2. |
| `.claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` | Test (commit `ef385bb0f3`): `frontmatter` offset row deleted; its parse-error expectation is false once frontmatter is no longer parsed as JavaScript; reason rides in the commit message per plan D3. |
| `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js` | Test wiring (commit `ef385bb0f3`): `frontmatter-driver` and `frontmatter-empty` added to the `--self-test` cases with expected exit 0. |
| `.claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/frontmatter-driver/`, `frontmatter-empty/` | Test (commit `ef385bb0f3`): criterion 1 and 2 fixture projects. |

No doc is affected: grep for `frontmatter` over the motion-vocabulary docs and the `dev-build-astro`/`dev-create-pitch` SKILL.md files finds claims only in owned code files. No AREA.md under 40-line constraint applies.

## Done-criterion proof

### Criterion 1 — fixture with `<script>` string constant and top-level return passes; base fails with `MOTION_JS_PARSE_ERROR`

- After: `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js .claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/frontmatter-driver` on head `ce5158a67e` — exit 0, stdout `motion-coverage: ok`. Log: `implementation/check-c1-proof-final-1795911565725-3049614.log`.
- Before (base): same command on the base state — exit 1, stderr `MOTION_JS_PARSE_ERROR:index.astro:5:3:babel: 'return' outside of function. (4:2)`. Log: `implementation/check-c1-c2-base-red-final-1795910899997-2559212.log`.

### Criterion 2 — empty frontmatter gives the same result

- After: same CLI on `frontmatter-empty`, head `ce5158a67e` — exit 0, `motion-coverage: ok`. Log: `implementation/check-c2-proof-final-1795911566093-3049750.log`.
- Base state green as charted (`empty exit=0` in the same base log); regression guard whose violation demonstrations sit in plan.md (E1/E2 logs beside this report).

### Criterion 3 — template findings keep their location

- `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` on head `ce5158a67e` — exit 0, `PASS motion vocabulary fixtures (77 corpus, 9 drift)`: `corpus/embedded-style-offset` still expects and gets 7:3, the `script` offset row passes unchanged, no `offset/frontmatter` row remains, and the D2-lock corpus case passes. Log: `implementation/check-c3-proof-final-1795911566703-3049957.log`.

## Configured checks

`akrogon verify` on committed head `ce5158a67e`: setup exit 0 (`check-setup-1795911572847-3052114.log`, ~2 s), cheap exit 0 (`check-cheap-1795911597987-3052114.log`, ~25 s) — `verify leaf ce5158a67e62d36b007b60d410096a5812474814: green`. Wall times well under a minute each; no command in this leaf is sized minutes or more. merge_checks not run by this seat — the land run owns them.

## Known limitations

- Criterion 2's fixture cannot distinguish "empty frontmatter recognized" from "not recognized" on its own: scanning over the inert bytes `---\n---` finds no records either way (recorded in plan.md for review). Its teeth are boundary correctness under recognition (E2) and driver visibility (E1).
- The design's exclusion stands: a `---` line inside a frontmatter template string ending the frontmatter early is pre-existing, unreported, not charted, and unchanged here.

## Incidents

- `akrogon run-check` queued silently for minutes twice because a merge batch land run held the framework repo; per the lifecycle rule this is a wait, not a failure. Proofs ran after the batch drained at 00:18:41Z. No retry needed; every recorded result is from a completed run.
- One stray `MOTION_JS_PARSE_ERROR` stderr line ordering in combined logs is stderr/stdout interleave, not a second failure.

## Unverified criteria

None. All three done-criteria proven green on the committed head; no blocked checks.

---

# check.fix pass, 2026-11-29 (second repair round)

## Input

Newest `review-B.md` entry, `2026-11-29 check.repair`, section `Handed to A`, two items: review-A Fix 1 (empty frontmatter overrun) and review-B F1 (compiler-accepted fence forms missed). Reviewed base `bf8b485b5bbea521bb037ac38e97a86369cec8f0`, reviewed head `ce5158a67e62d36b007b60d410096a5812474814` at handoff. F2 is a Nit; no work.

## Run mode

Both findings repair the same matcher in the same file (`extractMarkupSourceRecords`/frontmatter scan in `motion-vocabulary/index.js`): shared path, shared resource, one repair unit. The unit was implemented directly; the red-first cases and the two red-first test commits precede the fix commits, as the check.fix test exception requires. No paid calls, no live resources.

## Refreshes

| Prior base | New base | Prior head | New head | Conflicts |
|---|---|---|---|---|
| `bf8b485b5b` (implement end) | `e07eb178a2` | `ce5158a67e` | `8a310545ef`..`c243b673` series | none — main touched only unrelated lanes |
| `e07eb178a2` | `6c96e32c85` | `c243b673`-series + port correction | `33de427c56`..`6fbd59d86e` | none |

`AKROGON_BASE` refreshed from `akrogon config` after each: now `6c96e32c85d08c318036c40e3e49a171198e268f`.

## Repair commits (before → after per finding)

| Finding | Red-first test commit | Fix commit(s) |
|---|---|---|
| review-A Fix 1, empty frontmatter overrun | `33de427c56` (red: `implementation/check-t1-red-proof-1795913208082-30798.log`, `astro-empty-frontmatter-template-dashes` expected `MOTION_HIDE_WITHOUT_DRIVER` got pass) | `061f420be0`, corrected by `6fbd59d86e` |
| review-B F1, valid fences missed | `52e846dde4` (red: `implementation/check-t2-red-proof-1795913236983-44687.log`, `astro-fence-blank-prefix`, `astro-fence-bom-prefix`, `astro-fence-inline-open`, `astro-fence-inline-close` expected pass got `MOTION_JS_PARSE_ERROR`) | same pair |

`061f420be0` was a first approximation of the compiler lexer port; byte-level review of the Rust source found three divergences, and `6fbd59d86e` replaced it with the faithful port. Both test commits carry the reproduction-test `Test-Change:` trailers citing the review evidence logs.

## What the replacement does

The regex matcher could not express compiler-accepted fence forms, so D1's means is replaced (the decision itself unchanged — template-only scanning of real frontmatter). The port follows the compiler's own scanner (`biome_html_parser`'s `JsScanner` subset embedded in `@astrojs/compiler-rs` 0.4.1, the package Astro consumers install):

- Opener scan: first run of three `-` anywhere before any `<`, `{`, or `}` byte — plain text, comments and short dash runs before the fence are tolerated exactly as the compiler tolerates them; markup or braces first mean no frontmatter.
- Immediate close: markup as the first content token after the opener ends the frontmatter at once.
- Body scan: strings, template literals with nested interpolation, line and block comments skipped; `{`/`}` nesting hides `---` inside braces; regex/division disambiguation mirrors the Rust keyword and operator tables including the property-read guard (`pool.yield / 100` stays division); `---` closes only at nesting depth zero.
- No closing fence: no exclusion at all — the compiler renders the dashes as template text and the gate does the same.
- HTML input never treats leading `---` as frontmatter (D2 untouched).

## Differential verification

`implementation/check-differential-port-1795942919197-3387731.log`: 44 boundary cases compared byte-for-byte against `@astrojs/compiler-rs` 0.4.1 `parse` frontmatter ranges. Exact match on every compilable input, including leading whitespace/BOM/text before the opener, inline open/close fences, indented and four-dash closes, dashes inside strings/template literals/comments/regexes, division after property/name/number/contextual keyword, brace nesting, CRLF empty frontmatter, unicode content, and the real-world layout shape from the consumer report. The only two divergences (`string-linestart-dashes`, `regex-after-return`) are inputs the compiler itself rejects with parse diagnostics (`Unterminated regular expression` et al.) — files that can never build, so the gate never sees them. One correction to the design's exclusion note: the compiler does not close frontmatter at a `---` inside a template literal (probe `template-linestart-dashes` compiles cleanly), and the port matches; the historical exclusion is narrower than believed and irrelevant either way since the port now mirrors the compiler.

## Proof after repair (all on rebased head `6fbd59d86e`, base `6c96e32c85`)

| Proof | Command | Result | Log |
|---|---|---|---|
| C1 | `node .../verify-motion-coverage.js .../fixtures/motion-coverage/frontmatter-driver` | exit 0, `motion-coverage: ok` | `implementation/check-c1-driver-1795942872607-3369198.log` |
| C2 | same on `frontmatter-empty` | exit 0, `motion-coverage: ok` | `implementation/check-c2-empty-1795942872986-3369312.log` |
| C3 + handed red-first cases | `bun .../motion-vocabulary/scripts/verify-fixtures.ts` | exit 0, `PASS motion vocabulary fixtures (82 corpus, 9 drift)` | `implementation/check-c3-fixtures-1795942873657-3369417.log` |

All proof inputs (`index.js`) changed since the implement-end green runs, so all three reran per the implement-end rerun rule. The 82 corpus count includes the five handed red-first cases, all green.

## Configured checks

`akrogon verify` on committed head `6fbd59d86eac9ee3edb511a59a386c05c51ceff7` with `AKROGON_BASE=6c96e32c85`: setup exit 0 (`check-setup-1795942879633-3370476.log`), cheap exit 0 (`check-cheap-1795942900705-3370476.log`) — `verify leaf 6fbd59d86eac9ee3edb511a59a386c05c51ceff7: green`. merge_checks not run by this seat.

## Removals

None in this pass.

## Unverified criteria

None. All three done-criteria green on the committed head after repair; the two handed items each have their red-first reproduction green in the corpus.

---

# check.fix pass, 2026-11-29 (third repair round — F3)

## Input

Newest `review-B.md` entry, `2026-11-29 check.repair after F3`, section `Handed to A`: one item, F3 (division after a comment-separated property name misread as regex). Reviewed base `6c96e32c85d08c318036c40e3e49a171198e268f`, reviewed head `6fbd59d86eac9ee3edb511a59a386c05c51ceff7`. No Nits and no plan corrections named.

## Run mode

One finding, one shared path (`motion-vocabulary/index.js` scanner), one unit per wave — under the worker protocol a regrouping where every wave holds exactly one unit is serial-solo, so A repaired directly with no sub-briefs or worker worktrees. No paid calls, no live resources.

## Root cause and repair

The first port cited biome rev `4eadd575`; `@astrojs/compiler-rs` 0.4.1 actually pins biome rev `b88f1ea368c727ff8ebeddcaf9448f6ddc7c4878` (its Cargo.toml). The newer revision's keyword table (`yield`, `return`, ...) classifies the division slash in `cms./* yield is a percent */yield / 100` as a regex start — the whitespace-only lookbehind misses the comment-separated dot — and the regex scan eats the closing fence. The pinned scanner has no keyword logic: a slash starts a regex unless the byte before it ends an operand (identifier byte, `$`, `)`, `]`, backtick, `+`, `-`), so a division after any name or keyword stays division and only the last byte matters. The `atOperandStart`/`<` operand machinery of the newer port disappears with it; JSX/type-argument tracking never activates in frontmatter scanning (`jsx: false`, `<` is a type assertion operator there per the pinned scanner's own test). The plan note is re-corrected under the check.fix rule (means re-corrected, decision untouched).

## Repair commits (before → after)

| Finding | Red-first test commit | Fix commit |
|---|---|---|
| F3, division after comment-separated property | `3e0dd825a7` (red on the pre-fix head: `implementation/check-f3-red-proof-1795943762770-3876960.log` — `MOTION_JS_PARSE_ERROR:index.astro:2:26` on input the pinned compiler accepts with zero diagnostics) | `b5d0091418` |

The test commit adds fixture `frontmatter-comment-division` (criterion 1's template kept verbatim, the two division lines inserted just before the closing fence per B's hand) plus its self-test wiring, with the `Test-Change:` trailers citing B's reproduction logs. Green after the fix: `implementation/check-f3-after-1795944191230-65961.log` and the final proof below.

## Differential verification

`implementation/check-differential-f3-1795944631205-499278.log`: 52 boundary cases (the original 44 plus F3 variants: comment-separated property, comment-before-keyword, plain yield division, type assertion `<string>x`, closing tag before regex, division inside a function body) compared byte-for-byte against `@astrojs/compiler-rs` 0.4.1 `parse` frontmatter ranges. Exact match on every compilable input. The only two divergences remain `string-linestart-dashes` and `regex-after-return` — inputs the compiler itself rejects with parse diagnostics, which can never build and never reach the gate.

## Refresh

Rebased `6c96e32c85`→`9ee0f9594edf31c6ecfcd5fca254bf850f00f1ce` after the repair commits, no conflicts (prior head `41e5d3546c`-era, new head `b5d0091418f4f6ce7e5f14f09188dbf689b6a7f6`). `AKROGON_BASE` refreshed from `akrogon config`.

## Proof after repair (all on head `b5d0091418`, base `9ee0f9594e`)

| Proof | Result | Log |
|---|---|---|
| C1 `frontmatter-driver` | exit 0, `motion-coverage: ok` | `implementation/check-c1-f3-1795944659340-545237.log` |
| C2 `frontmatter-empty` | exit 0, `motion-coverage: ok` | `implementation/check-c2-f3-1795944659749-545340.log` |
| F3 `frontmatter-comment-division` | exit 0, `motion-coverage: ok` | `implementation/check-f3-final-1795944660154-545481.log` |
| C3 fixtures | exit 0, `PASS motion vocabulary fixtures (82 corpus, 9 drift)` | `implementation/check-c3-final-1795944660869-545592.log` |

All proof inputs changed (`index.js` scanner), so all rerun per the implement-end rerun rule. The earlier C3 run on this pass before the rebase is `implementation/check-c3-fixtures-f3-1795944196205-114371.log` (same green, superseded by the post-rebase run).

## Configured checks

`akrogon verify` on committed head `b5d0091418f4f6ce7e5f14f09188dbf689b6a7f6` with `AKROGON_BASE=9ee0f9594e`: setup exit 0 (`check-setup-1795944666168-546340.log`), cheap exit 0 (`check-cheap-1795944691815-546340.log`) — `verify leaf b5d0091418f4f6ce7e5f14f09188dbf689b6a7f6: green`. merge_checks not run by this seat.

## Incidents

Two `akrogon run-check` invocations waited on the `framework/research-sourced-facts` land run with no output until it drained; per the lifecycle rule a land wait is not a failure. The F3 differential run needed a second foreground invocation for the same reason; both kept logs are from completed runs.

## Removals

None in this pass.

## Unverified criteria

None. All three done-criteria plus the F3 reproduction green on the committed head after repair.

Phase guard addendum: the citation guard required each new fixture file named in its own `Test-Change:` trailer; `9f392942f7` is the trailer-only commit (the sanctioned exception to the no-empty-commit rule) carrying them. It is empty — no proof input changed after the green verify.
