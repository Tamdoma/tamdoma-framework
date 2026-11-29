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
