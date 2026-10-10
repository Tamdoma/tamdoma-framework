# Brief U4: Check 5 copy scan — strip script/style/comments, strict stop blocking

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/verifier-function-repairs-u4`
Plan: `issues/open/verifier-boundaries/verifier-function-repairs/plan.md` decision D6. Plan wave 1, unit U4. Issue #170.2.

## 1. Goal

`findLiteralTextContent` stops counting `<script>` bodies, `<style>` bodies and HTML comments as page copy, and Check 5 (`checkLiteralTextInPages` in `structure-checks.js` plus its wiring in `verify-astro-architecture.js`) never blocks — strict or not.

## 2. Acceptance criteria

1. `findLiteralTextContent(body)` in `scan-helpers.js` removes, in order, before the existing tag/comment stripping:
   - `<script\b[^>]*>[\s\S]*?</script>` elements including attributes (`is:inline`, `type=…`), self-closing `<script … />` needs no body rule but must not leave text,
   - `<style\b[^>]*>[\s\S]*?</style>`,
   - `<!--[\s\S]*?-->` comments.
   Order matters minimally: script/style first, then comments, so a comment inside a script body dies with the body and a comment containing the literal text `<script>` never orphans a closing tag.
2. Existing stripping behavior for real copy is unchanged: a `.astro` page body containing literal prose still returns `found: true` with line/preview.
3. `checkLiteralTextInPages(projectPath, strict)` ignores `strict`: returns `ok: true` whenever it returns today, `isWarning: hasViolations`. The `strict` parameter may be removed only if every caller is updated; otherwise keep it and ignore it.
4. `verify-astro-architecture.js`: the Check 5 block can never increment `failures` (it already can't once `ok` is always true — verify), the doc header line "WARNING by default (BLOCKING with --strict)" for check 5 is corrected (Check 7 stays blocking-under-strict — do not touch it), and the summary line `if (!textCheck.ok && strict)` is removed or adjusted since `textCheck.ok` is always true. Check 6 is untouched (warning-only already).
5. New `bun:test` file `.claude/skills/dev-build-astro/test/scan-helpers-check5.test.ts` covering:
   - script body with prose-like text (e.g. `gtag('consent', 'default', ...)` / a sentence of JS) → not found,
   - style body with prose-looking CSS values → not found,
   - HTML comment with sentence → not found,
   - `findLiteralTextContent` still fires on a paragraph of literal text,
   - `checkLiteralTextInPages` on a temp `src/pages/` project: strict=true still `ok:true, isWarning:true` (proves strict no longer blocks) and strict=false same.
   Extend `scan-helpers` usage directly (it is CJS — `require` it; the test file can be `.ts` or `.js`, bun runs both; prefer `.js` to match the library).
6. `package.json`: new script `test:sb-scan-helpers` wired (`bun test ./.claude/skills/dev-build-astro/test/scan-helpers-check5.test.ts`) and appended to the `test:sb-arch-selftests` chain. Do not add it to `framework:verify:core` unless the chain already lives there — it does not (`test:sb-arch-selftests` is the aggregate name used in core; appending to it is the correct wiring).

## 3. Read-first

- Plan `plan.md` D6.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js` (`findLiteralTextContent` at :121-160).
- `.claude/skills/dev-build-astro/scripts/lib/architecture/structure-checks.js` (`checkLiteralTextInPages` at :207-237).
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` header (:25-50), Check 5 block (:630-650), summary (:1015-1022).
- `ponytail.md` in the skill folder.

## 4. Change list and interfaces

Owns:
- `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js`
- `.claude/skills/dev-build-astro/scripts/lib/architecture/structure-checks.js`
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (header, Check 5 call site and summary line only — nothing else)
- `.claude/skills/dev-build-astro/test/scan-helpers-check5.test.ts` (new — pick `.js` or `.ts`, whichever typechecks/runs cleanest with the CJS import; `.js` is fine)
- `package.json` (`test:sb-scan-helpers` script + append to `test:sb-arch-selftests`)

Interfaces: none exported beyond existing `checkLiteralTextInPages(projectPath, strict)` — keep the signature stable even if `strict` is ignored inside.

## 5. Do-not, reasons, exceptions

- Do NOT touch Check 6 (`findSuspiciousTags`/`checkSuspiciousTagsInPages`) or Check 7 — both are out of this leaf's scope; Check 6 stays warning-only, Check 7 keeps its strict behavior.
- Do NOT change `DENIED_TAGS`/`ALLOWED_TAGS` — Check 2 is untouched.
- Do NOT remove the `strict` flag from argv parsing — it still drives Check 7 and render-coverage behavior.
- Do NOT add script/style stripping to `findFirstDisallowedHtmlTag` — Check 2 semantics unchanged.
- Conflicting requirement (e.g. a caller that depends on Check 5 strict failure) → return mismatch with evidence; exception is a revised brief from A.

Reasons restated: only the literal-copy check moves to a review finding; composition-tag and coverage checks keep their current severities.

## 6. Ordered steps (≈4 files + test; ~15 turns)

1. Read `scan-helpers.js`, `structure-checks.js`, the Check 5 wiring in `verify-astro-architecture.js`.
2. Write the test file first; run it red (script/style/comment cases fail today, strict-block case shows `ok:false` today).
3. Edit `findLiteralTextContent` stripping order per criterion 1; edit `checkLiteralTextInPages` to ignore strict.
4. Edit `verify-astro-architecture.js` header line + Check 5 block comment + summary line.
5. `package.json` script wiring.
6. Run `bun test ./.claude/skills/dev-build-astro/test/scan-helpers-check5.test.ts` green; `bun run test:sb-arch-selftests` green.
7. Commit. No existing test/fixture file is changed except none — the new test file needs no `Test-Change:` trailer; `verify-astro-architecture.js` is not a test file. Report commit id.

## 7. Commands

```
AKROGON_BASE=23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0 bun run hooks:parity && bun run contracts:verify
bun run test:sb-scan-helpers
bun run test:sb-arch-selftests
```

## 8. Done-when, evidence and report

New test green; `test:sb-arch-selftests` green; strict Check 5 cannot fail a run; commit id reported. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
