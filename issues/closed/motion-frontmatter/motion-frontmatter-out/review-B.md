# Slot B review

- Phase `check.review`, 2026-11-29
- Base `bf8b485b5bbea521bb037ac38e97a86369cec8f0`
- Reviewed head `ce5158a67e62d36b007b60d410096a5812474814`
- Verdict `fix`

## Findings

- **F1 (Fix)**. `motion-vocabulary/index.js:88-91` requires the opening fence at the first character and code on separate lines from both fences. Astro 7 accepts leading whitespace and same-line code at either fence. In a local copy of the Clinique La Roya consumer's `website/src` at `032601353`, the real `layouts/BaseLayout.astro` contains an analytics `<script>` string like the one reported in #889. Its unmodified source passed the gate. Inserting one blank line before the frontmatter or saving the layout as UTF-8 with BOM left compiler diagnostics at zero but failed the actual gate with `MOTION_JS_PARSE_ERROR` at `50:100` and `49:100`, respectively. The matcher misses the opening fence, so the scanner reads the server-side string as a browser script and blocks a valid project. This violates the brief's template-only requirement and leaves the criterion 1 failure reachable. The compiler and analyzer also disagreed for same-line fences in the planned driver fixture. [Astro compiler syntax specification](https://github.com/withastro/compiler-rs/blob/main/docs/SYNTAX_SPEC.md#2-component-script-frontmatter), [reported consumer failure](https://github.com/Tamdoma/tamdoma-framework/issues/889), `implementation/check-review-b-consumer-frontmatter-1795912381950-3141258.log`, `implementation/check-review-b-astro-boundary-1795911745026-3115738.log`.
- **F2 (Nit)**. `frontmatter-empty/src/index.astro:10` references `title`, which is declared only in the nonempty fixture. The compiler output still references it. The static motion gate does not evaluate this expression, so it does not affect criterion 2's visibility or driver check. A requirement to build or render this fixture would make the missing binding a Fix.

## Verification

- Criterion 1's canonical fixture failed with `MOTION_JS_PARSE_ERROR` on the base parser and passed on the reviewed head. Criterion 2's canonical fixture passed on both. E1 disabled the executable script scan and E2 moved the template start past the only driver. Both revealed `MOTION_HIDE_WITHOUT_DRIVER` in both fixtures. Read back the base, final CLI and deliberate-break logs cited in the plan and report.
- Criterion 3's planned corpus command ran on the reviewed head and passed 77 corpus and 9 drift cases. E3 changed the exact offset from 7:3 to 4:3 and failed as intended. The script offset row and runner are preserved. The D2 HTML case was red on the base parser and is green in the final corpus. No planned test, helper or runner configuration changed after the final proof inputs. The source diff between the frozen test state and reviewed head in these paths is only `motion-vocabulary/index.js`.
- Configured leaf check `cheap` and setup exited 0 on the reviewed head in verify receipt `ad5c39e1-03a8-4903-bdec-0c4d8c4bb18e`. Confirmed the kept logs and timing rows. No paid launch or live fixture.
- Opened the Motion Vocabulary Contract, Astro motion mount guide, Astro and EmDash motion gate entries, pitch gate entry, and mockup variant assembler. No documented behavior changed. No `AREA.md` changed.

## Test-Change trailers

All three trailers are on `ef385bb0f3b860037c476ebefc06e841cbb30ad1`.

| Trailer path | Review |
| --- | --- |
| `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/corpus.json` | Added the HTML leading-dashes case for D2. No existing case changed. |
| `.claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` | Deleted the frontmatter parse-error expectation, which contradicts the brief and design after #889. The deletion reason is in the same commit. |
| `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js` | Added the two CLI fixture cases for criteria 1 and 2. Existing cases and the runtime fixture invocation remain in place. |

Under `src/test-files.ts`, the changed corpus and all four new fixture project files are recognized as test paths. The new files have no previous expectations to cite. The two trailers for runner paths explain the proof changes even though those basenames do not match the test-path classifier.

## 2026-11-29 check.repair

Routed both Fixes on `ce5158a67e62d36b007b60d410096a5812474814` before editing. The existing planned proofs passed on that head. The review diagnostics reproduced the defects, and the checked-in cases do not cover either failing boundary. No repair commits or new verification runs in this pass.

### Handed to A

- **Review A Fix 1, empty frontmatter overrun.** Criterion 2 needs a matcher change and a red-first case that expects the undriven reveal finding before a later `---` line in the template. The existing empty fixture contains no such line and expects a green exit. The review diagnostic returned no findings for the broken case and `MOTION_HIDE_WITHOUT_DRIVER` for the control. Evidence in `implementation/check-review-a-fence-defect-1795912381372-3608080.log`.
- **Review B F1, valid fences missed.** The template-only requirement needs a matcher change and a red-first case for the compiler-accepted fence forms. The existing driver fixture starts at the first character and puts its fences on separate lines. The consumer's gate passed on the original layout and failed after a leading blank line or BOM. The separate analyzer probe reproduced the failure with code on either fence's line. Evidence in `implementation/check-review-b-consumer-frontmatter-1795912381950-3141258.log` and `implementation/check-review-b-astro-boundary-1795911745026-3115738.log`.

## 2026-11-29 check.review after check.fix

- Prior reviewed base and head: `bf8b485b5bbea521bb037ac38e97a86369cec8f0` / `ce5158a67e62d36b007b60d410096a5812474814`.
- Repair base and reviewed head: `6c96e32c85d08c318036c40e3e49a171198e268f` / `6fbd59d86eac9ee3edb511a59a386c05c51ceff7`.
- Verdict: `fix`.

### F3 (Fix). The repair can scan compilable frontmatter as a browser script again

In `motion-vocabulary/index.js:104-120`, the slash classifier only looks through whitespace for the dot before a property. In valid TypeScript such as `cms./* yield is a percent */yield / 100`, the intervening comment leaves `yield` classified as a keyword and sends the division slash through the regex scan. That scan consumes the closing fence. `frontmatterEnd` returns 0, and the gate reads the whole file.

The input is the framework's normal Astro/EmDash motion gate over `src/**/*.astro`. I inserted the two lines below just before the closing fence in a copy of the criterion 1 project, preserving its `<script>` string, top-level return, and driven reveal. Astro's pinned compiler 0.4.1 parsed and transformed the file with zero diagnostics. The prior reviewed implementation (the corresponding rebased commit is `146511e978`) passed the same project. The reviewed head exits 1 with `MOTION_JS_PARSE_ERROR:index.astro:2:26`. The same valid source edit in a copy of the #889 consumer's `layouts/BaseLayout.astro` at `032601353` gives zero compiler diagnostics and restores the reported false rejection at `49:100`. This violates the brief's template-only scan and criterion 1's outcome.

```ts
const cms = { yield: 100 };
const fraction = cms./* yield is a percent */yield / 100;
```

Astro 7.3.3 uses `@astrojs/compiler-rs` 0.4.1. That release pins Biome revision `b88f1ea3`, where the slash classifier after `yield` treats it as division. The port cited Biome revision `4eadd575` from a different compiler revision. [Compiler 0.4.1 dependency pins](https://github.com/withastro/compiler-rs/blob/v0.4.1/Cargo.toml), [pinned lexer](https://github.com/biomejs/biome/blob/b88f1ea368c727ff8ebeddcaf9448f6ddc7c4878/crates/biome_html_parser/src/lexer/mod.rs#L1956-L1964).

### Verification and trailers

- Ran `git range-diff` on the base/head pairs above. The two original commits map unchanged to `7e79da883d` and `146511e978`. Reviewed the four added commits and the resulting changes in `index.js` and `fixtures/corpus.json`. No `AREA.md` or documented behavior changed. Rechecked the motion vocabulary contract, Astro/EmDash and pitch gate definitions, motion mount guide and mockup assembler.
- Confirmed the prior two Fixes are covered. Read `implementation/check-t1-red-proof-1795913208082-30798.log` (empty-frontmatter case hid an undriven template reveal), `implementation/check-t2-red-proof-1795913236983-44687.log` (the four compiler-accepted forms failed), and `implementation/check-c3-fixtures-1795942873657-3369417.log` (82 corpus and 9 drift cases passed on the reviewed head). The two CLI proofs also passed on that head, in `implementation/check-c1-driver-1795942872607-3369198.log` and `implementation/check-c2-empty-1795942872986-3369312.log`. These commands match the plan. The two CLI fixtures, their runner and the offset assertions are unchanged in the repair.
- Read the configured green setup and cheap logs on the reviewed head (`implementation/check-setup-1795942879633-3370476.log`, `implementation/check-cheap-1795942900705-3370476.log`). No paid calls or live resources. The 44-case differential run did show two range mismatches on inputs the implementation report identifies as compiler-invalid. F3 demonstrates a compiler-valid mismatch outside that sample.
- The new `Test-Change:` trailers are on `33de427c56` and `52e846dde4`, both for `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/corpus.json`, a test path under `src/test-files.ts`. They add only the empty-frontmatter overrun reproduction and the four valid-fence reproductions, citing the matching initial findings. The three unchanged initial trailers are listed above.
- Read back the review probes. `implementation/check-review-b-c1-division-regression-1795943474284-3756698.log` shows the modified criterion 1 project compiling and passing the prior gate, then failing the reviewed gate. `implementation/check-review-b-real-fence-sweep-1795943474674-3711589.log` shows the consumer control passing and the modified layout compiling while failing the gate. The scanner matched all 1,576 diagnostic-free unmodified sources in that sweep. `implementation/check-review-b-pinned-astro-1795943473070-3577791.log` independently confirmed all 71 unmodified files from the #889 consumer. The probes exited 0 after reporting each gate's own exit.

## 2026-11-29 check.repair after F3

Reviewed head `6fbd59d86eac9ee3edb511a59a386c05c51ceff7`. F3 is the sole open Fix. Its slash classification was introduced by the lexer repair. The earlier defects involved detecting valid fence forms and stopping at the first closing fence in empty frontmatter, and their five regression cases pass. The unchanged criterion 1 fixture and corpus both pass on the broken head, so they cannot accept an F3 repair on their own. Read back their green logs and the red gate result recorded above. This pass made no commits or proof runs.

### Handed to A

- **F3, division after a comment-separated property name.** Repair the Astro boundary scan and add a regression case to the existing motion fixture runner. The case should keep the criterion 1 template and put `cms./* yield is a percent */yield / 100` in the frontmatter just before the closing fence. The pinned compiler accepts the source. The gate must inspect the template and pass. The reproduction is red on the reviewed head in `implementation/check-review-b-c1-division-regression-1795943474284-3756698.log`; the matching consumer repro is in `implementation/check-review-b-real-fence-sweep-1795943474674-3711589.log`. The product change and the case that accepts it go together under the repair split.

## 2026-11-29 check.review after F3 repair

- Prior base and head: `6c96e32c85d08c318036c40e3e49a171198e268f` / `6fbd59d86eac9ee3edb511a59a386c05c51ceff7`.
- Reviewed base and head: `9ee0f9594edf31c6ecfcd5fca254bf850f00f1ce` / `9f392942f7451ecb52cf2bf55ac9de1de619ad47`.
- Verdict: `ready`. F3 is closed. No new findings.

### Verification

- Independently ran `git range-diff` on the two base/head pairs. All six earlier commits map unchanged. Reviewed the three added commits and checked that the scanner now classifies division after `yield` without the keyword lookbehind that caused F3. The motion vocabulary contract and its gate definitions still describe the current behavior. No `AREA.md` changed.
- The new fixture adds the two F3 lines to criterion 1's frontmatter and preserves its entire template and observer contract. The same CLI was red on test commit `3e0dd825a7` (`implementation/check-f3-red-proof-1795943762770-3876960.log`, exit 1 with `MOTION_JS_PARSE_ERROR`) and green after `b5d0091418` (`implementation/check-f3-final-1795944660154-545481.log`, exit 0). Independently replayed the #889 project's control and F3 variant on the reviewed head. Both had zero compiler parse diagnostics and both gates exited 0. See `implementation/check-review-b-f3-consumer-1795944823482-586584.log`.
- Read the final runs of the three planned commands. Both CLI fixtures and the corpus passed, including the five previous regressions, the HTML case, and the original offset assertions (82 corpus, 9 drift). Logs are `implementation/check-c1-f3-1795944659340-545237.log`, `implementation/check-c2-f3-1795944659749-545340.log`, and `implementation/check-c3-final-1795944660869-545592.log`. No planned test or runner input changed after those runs. The self-test list adds F3 without skipping or changing existing cases.
- Verify receipt `dfa6eaa5-78c4-49d4-b34a-21c439e35167` is green (setup and cheap), on tree `8f502bc545743f240fcc92aa61f2dab0736c1009`. The trailer-only head has the same tree. Read the logs from the receipt. No paid calls or live resources.
- Added the release-revision lesson to the registered checkout's active list and history. It remains uncommitted.

### Test-Change trailers

- The initial three trailers now on `557dee8aae` and the two prior repair trailers on `eab1b57be4` and `a6da31be66` are unchanged by the rebase. The earlier reviews record their sources.
- `3e0dd825a7` names the new fixture directory and the self-test wiring. The fixture cites F3's red review evidence. The wiring adds an exit-0 case and preserves every existing expectation. Under `src/test-files.ts`, the two files under `fixtures/` are test paths, whereas the CLI runner filename is outside that classifier.
- Trailer-only commit `9f392942f7` cites the exact paths for the new `index.astro` and `src/scripts/motion-observer.js` files. The former is the red-first F3 case. The latter is identical to the existing pass fixture observer required by the CLI.
