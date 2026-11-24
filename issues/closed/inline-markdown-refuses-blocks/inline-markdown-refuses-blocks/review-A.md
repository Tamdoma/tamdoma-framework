# Review A: inline-markdown-refuses-blocks

Base `9f7c505bc6`, reviewed head `4a86ea007` (5 commits). Verdict: **fix** — F1 below.

## Evidence reviewed

- Diff `9f7c505bc6...4a86ea007` (16 files, +287/−33) against `plan.md` D1-D9, brief done-criteria, design locks.
- `implementation/report.md` + kept logs: `check-c1-kit-test: 0` (9 pass), `check-c2-arch-selftests: 0`, `check-c3-walker: 0` (32 pass), `check-c3-sb-leak: 0` (`blockquote-leak` fires at fixture 19:10/20:10), `verify leaf 6b470dbaeb: green`. Tests committed first (`6dd16dccea`) with intended reds recorded in `plan.md`; `Test-Change` trailer for `package.json` landed via `4a86ea007`.
- `markdown-guard-check.js`: boundary `src/utils/markdown.ts` existence matches design; byte-equality via Buffer `.equals` on kit template; import check resolves the specifier to the guard file and binds `inlineMarkdown` (named/alias/namespace, type-only excluded) — mirrors `pageImports.localsOf`.
- Check 30 wiring: runner block after Check 29, summary line, header comment line, five `markdown-guard-*` self-test cases at the real CLI boundary.
- `kit/pattern-markdown-guard.ts`: forbidden set = {blockquote, list, heading, code, table, hr}, error contains full input, else `parseInline` — matches locked design verbatim.
- `whole-skill-default.md` Step 3b: install line, code block and sanitizer choice deleted, pointer to `content-rendering-helpers.md` present; `md()` hard rule kept.
- No AREA.md in the diff. `dev-create-pitch/scripts/verify-markdown-leak.js` correctly untouched (shared walker).
- No covered operation, no paid runs, no `.env` touch, no grant use.

## Fixes

**F1 — stale `mdInline` code block in `libraries/content-separation-patterns.md` (~lines 592-619).**
- Realistic source: a real `dev-build-astro` site build on the `component-build` route (and `whole-skill-default`, `targeted/apply-change`, `targeted/failing-checks`): SKILL.md context_loading loads this library for `phases/content-rendering-helpers` itself (SKILL.md:199) and for `phases/component-build` (:194), `page-assembly` (:203), `post-build-gate` (:205), `targeted/apply-change` (:227), `failing-checks` (:229).
- Consequence today: the library teaches `const raw = marked.parseInline(input, { async: false })` with no `markdown-guard.ts` copy and no `inlineMarkdown` import. A builder whose `markdown.ts` follows this block fails new Check 30 `missing inlineMarkdown import bound` at the pre-page/strict architecture gate — the exact failure mode this leaf introduces — and block markdown keeps flattening through `mdInline` for anyone who skips the subroutine. The subroutine's own frontmatter says subroutine + kit contracts take precedence, but nothing else points to them; the doc directly contradicts the new required shape.
- Hits: criterion 2's contract (guard + import mandatory whenever `markdown.ts` exists) and the leaf's whole point (guard cannot be dropped). Fix: update the library's `mdInline` block to import `inlineMarkdown` from `./markdown-guard` and add the byte-unchanged copy line, matching `content-rendering-helpers.md`.

## Nits

**N1 — SKILL.md subroutine-table description stale.** Row for `phases/content-rendering-helpers` (SKILL.md:356) still says two helper files; the subroutine now emits three (`markdown-guard.ts`). Why deferred: informational table only, the subroutine's own frontmatter (updated in the diff) is what dispatch reads; no gate or build outcome depends on it. Promoted to Fix if a checker or reader is shown to consume the table description.

**N2 — `prohibitions.md` line 173 names `(marked.parseInline)`.** Factual shorthand for `mdInline()`'s body; mildly stale now that the body routes through `inlineMarkdown`. Deferred: the prohibition (`<p set:html={md(...)}>` ban) is unaffected; a reader following `mdInline()` by name lands in the correct subroutine doc. Would need a builder writing `parseInline` outside `markdown.ts` to matter, and Check 30 catches only `markdown.ts` itself anyway.

## Deliberate-break / test judgment

- Criterion tests cover every done-criterion at the real boundary (kit unit test, CLI self-test cases, walker `scanHtml` + dist fixtures). Intended reds are recorded (`check-inline-markdown-kit-red: 1`, `check-walker-blockquote-red: 1`, Check-30 wiring crash). Green runs on `4a86ea007`/`6b470dbaeb` postdate all test content — no stale proof.
- Model-choice line: none applicable — all criteria have one-right-answer results (throw, byte-equal, regex presence); no model output judged.
- `test:markdown-guard` added to `rest-c` keeps it in the merge suite (`framework:verify` stages rest lanes); consistent with `test:markdown-leak-walker` placement.
- Report gap: report says "9 pass"; brief's "10" was a plan wording slip — immaterial.
