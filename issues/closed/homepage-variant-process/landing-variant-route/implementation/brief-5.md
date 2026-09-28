# Brief-5: landing measures, review call site, and review fixtures

## 1. Goal

Measure landing evidence in the review script and judge it in the review subroutine. Plan D11, D12, D13. Criteria C11, C12, C14.

## 2. Numbered acceptance criteria

1. New `test-audit-design-impeccable/kit/scripts/lib/landing-measures.mjs` collects `first_screen` per viewport (360 and 1440: visible text plus interactive controls without scrolling) and `conversion_actions` (distinct destinations of links, buttons, forms; repeats to one destination count once). It writes no verdict field.
2. `review-variants.mjs` calls the module only when the loaded plan has `meta.landing: true` and merges both fields into each `variant-NN.json`; plans without `meta.landing` produce no landing fields.
3. `rendered-variant-review.md` gains a landing block after Step 2: when `meta.landing` is true the reviewer judges from measured fields that the first screen at 360 and 1440 shows offer, audience, and conversion action, that exactly one distinct conversion destination exists, and that the form works at 360; approved navigation is not a failure by itself; any landing failure becomes a `functional` repair entry.
4. New fixtures `approved-nav/variant-01.html` (header nav + hero offer/audience + form/buttons sharing one destination) and `two-actions/variant-01.html` (two distinct destinations), plus `_variant-assignments-landing.yaml` with `meta.landing: true`, wired into the self-test with a per-case `plan` override; self-test asserts one destination for `approved-nav` and two for `two-actions`.
5. `bun run test:variant-review` exits 0 in real Chrome with all pre-existing cases unchanged.

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`: `run()` plan load (~line 475), `reviewVariant` viewport loop + `planFields`, `SELF_TEST_CASES` + `selfTest()` structure
- `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/pass/variant-01-pass.html` and `../_variant-assignments.yaml` (fixture + plan shapes to copy)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` Step 2 (judge-block insertion point)
- This skill folder's `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)
- Pattern to copy: an existing `EXPR_*` eval string plus the per-viewport measure loop. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- New `kit/scripts/lib/landing-measures.mjs`: export eval strings `EXPR_FIRST_SCREEN` (elements with bounding rect inside the viewport: text snippets ≤40 chars, first ~20; controls among `a, button, input, select, textarea, [role=button]` as `{tag, text, href?}`) and `EXPR_CONVERSION_ACTIONS` (all `a[href]`, `button`, `form[action]` grouped by destination). Destination rule: anchor `href`; form `action || '#'+id || '#form'`; button inside a form takes the form destination, else `'button:'+text`. Return `[{destination, elements}]` counts.
- Edit `review-variants.mjs`: in `reviewVariant`, collect `first_screen[width]` inside the viewport loop (layout changes per width); collect `conversion_actions` once; gate both on `plan?.meta?.landing === true`. In `selfTest`, add optional per-case `plan` (default stays the current plan) and two cases with `check` asserting destination counts.
- New `_variant-assignments-landing.yaml` (copy current fixture plan shape: `meta: {project, total_variants, landing: true}`, one `variants` entry matching `variant-01` via `unit_id`, plus `section_ids`).
- New `approved-nav/variant-01.html`: nav links to `#features`/`#faq`, hero naming audience + offer + CTA, two `<a href="#signup">` plus `<form action="#signup">` (one destination). New `two-actions/variant-01.html`: `<a href="#signup">` plus `<form action="#demo">` (two destinations). Keep pages overflow-free and console-clean.
- Edit `rendered-variant-review.md` (criterion 3).

## 5. Do-not, reasons and exceptions

- Do not write any verdict or threshold in the script (measured fields only; the subroutine judges). Exception: none.
- Do not use Playwright (browser flow runs through browser-core per design). Exception: none.
- Do not change existing self-test cases or the default plan (non-landing output must be byte-stable in shape). Exception: none.
- Do not touch the variant-plan verifier or hook tests (briefs 3-4 own them). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: reasons are measured-vs-judged separation and worker ownership; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Write the two fixture HTML files + landing plan + self-test case entries with checks (criterion 4); run `bun run test:variant-review` to show red (missing module/fields). Allow up to 10 minutes per run; batch edits before running.
2. Write `landing-measures.mjs` + the `review-variants.mjs` call site and plan override (criteria 1, 2).
3. Add the subroutine landing block (criterion 3).
4. Run `bun run test:variant-review` to green with pre-existing cases unchanged (criterion 5).
5. Run the section 7 command.
- Advisory size: about 6 files, under 20 turns; browser runs are slow, so batch edits before each run.

## 7. Commands

Run from the worktree root with this base:

```bash
export AKROGON_BASE=e82caed8ab25b47f5f0ffed1c72ed1cf130934ce
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold and the section 7 command exits 0. Paste the red and green `test:variant-review` outputs and the section 7 result. E2E artifact: self-test log under `.temp/homepage-variant-process/rendered-variant-review/`; B reruns for the leaf log path.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
