# Brief 2: review-variants script, fixtures, self-test

## 1. Goal

Build `kit/scripts/review-variants.mjs` plus `test/variant-review-fixtures/` and the `test:variant-review` package script per plan D4, D5, D6, D7, D8, D18.

## 2. Numbered acceptance criteria

1. `review-variants.mjs --variants-dir <dir> --plan <_variant-assignments.yaml> --out <dir>` writes `variant-NN.json` per top-level `variant-*.html`, plus `variant-NN-360.png` and `variant-NN-1440.png`; skips `assets/`; copies plan `section_ids`, `hard_requirements`, `industry_frame` into output for the reviewer.
2. Each `variant-NN.json` holds measured fields only, no verdict: `file`, `files[]` (`path`, `sha256`) for HTML + every local referenced asset, `browser`, `viewports` (`360`, `1440`, each `overflow_x_px` + `screenshot`), `console_errors`, `request_hosts`, `failed_requests`, `fonts_rendered`, `focus_order`, `contrast_pairs` (fg/bg + ratio, no pass/fail), `reduced_motion_visibility`, `js_off_visibility`, `motion_observed`, `root_absolute_refs`, `disallowed_files`, `structure_signature` (`section_order` from `data-section` in document order, `sections[]` with `section` + coarse `layout_shape` from computed style).
3. When no browser can start, the script exits non-zero with `BROWSER_UNAVAILABLE` on stderr and writes no files.
4. `--self-test` runs over `test/variant-review-fixtures/` in real headless Chromium: one passing fixture, plus fixtures failing on the right field each (360 overflow, JS-off hidden, reduced-motion hidden, console error, root-absolute ref, `.otf` in `assets/`, low-contrast pair), a no-motion fixture reporting `motion_observed: []` without crashing, and a missing-browser case pointing at a nonexistent browser path.
5. `package.json` gains `test:variant-review` running the script `--self-test`; it exits 0.

## 3. Read-first list

- Plan D4-D8 in `issues/open/homepage-variant-process/rendered-variant-review/plan.md` (authoritative checkout, read-only)
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` (fixture-runner pattern to copy)
- `.claude/browser-core/scripts/browser-core.mjs` op names/signatures from brief-1's landed diff (`git diff --stat`, `git diff` on that file)
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` for op semantics
- /home/ivan/.pi/agent/skills/implement-issue/ponytail.md
- `package.json` scripts block for the `test:variant-review` insertion point

## 4. Change list and needed interfaces

- New `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`: dependency-free node; spawns `browser-core.mjs` ops (`launch`, `open_tab`/`navigate`, `eval`, `screenshot`, `emulate_media`, `set_script_enabled`, `set_viewport`, `stop`) as subprocesses; one Chrome launch, one tab per variant. Eval snippets collect: `document.documentElement.scrollWidth - clientWidth` per viewport, console errors (via in-page hook installed before load where feasible, else CDP log surface if available; simplest working probe wins), `performance.getEntriesByType('resource')` hosts + failures, `document.fonts.status` entries, tab `focus_order` via sequential `press_key Tab` + `document.activeElement` descriptor, text-node fg/bg computed colors + contrast ratio, visibility counts under `emulate_media reduced-motion` and `set_script_enabled false`, animation/transition names, root-absolute `href/src` refs, disallowed extensions under `assets/` (`.otf` etc.), `data-section` order + per-section `display`/`gridTemplateColumns` shape.
- New `test/variant-review-fixtures/`: `pass/`, `overflow-360/`, `js-off-hidden/`, `reduced-motion-hidden/`, `console-error/`, `root-absolute/`, `otf-asset/`, `low-contrast/`, `no-motion/`; each a minimal `variant-01-*.html` (+ tiny `_variant-assignments.yaml` where the script needs plan fields; keep one shared minimal plan unless a case needs its own).
- `package.json`: add `"test:variant-review": "bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test"`.
- Self-test writes JSON/screenshots/log under `.temp/homepage-variant-process/rendered-variant-review/` and asserts per-fixture failing field; missing-browser case sets the browser path env to a nonexistent path and expects `BROWSER_UNAVAILABLE` + nonzero + no output files.
- Chromium is at `/usr/bin/chromium` via browser-core PATH discovery; do not hardcode the path except in the missing-browser case.

## 5. Do-not, reasons and exceptions

- Do not write verdicts into `variant-NN.json` (measured-only contract; the reviewer judges). Exception: none.
- Do not add npm dependencies or Playwright (plan binds to browser-core). Exception: none.
- Do not touch `cdp-core.mjs`, `browser-core.mjs`, or brief-1's test (owned by brief 1). Exception: return a mismatch with evidence if an op misbehaves.
- Do not change scope or an interface; return a mismatch with evidence instead. Exception: a revised brief from B authorizing the change.
- Restated: measured-only output, no new deps, brief-1 files untouched, mismatches return with evidence unless B revises this brief.

## 6. Ordered steps

1. Write the fixtures first (criterion 4 inputs): minimal HTML per case, each tripping exactly one field.
2. Write `review-variants.mjs` core (arg parse, plan read, per-variant run, JSON+screenshot writes) (criteria 1-2).
3. Add the `BROWSER_UNAVAILABLE` path: launch failure exits nonzero, writes nothing (criterion 3).
4. Add `--self-test` asserting the right failing field per fixture + missing-browser case (criterion 4). Demonstrate red (run self-test against a deliberately wrong expectation or unimplemented field) then green.
5. Add the `package.json` script and run `bun run test:variant-review` green (criterion 5).
6. Run section 7 commands.

Advisory size: ~12 small files, under 20 turns. If bigger, return a mismatch with evidence.

## 7. Commands

- `export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c && bun run hooks:parity && bun run contracts:verify` (this is the changed-tests command; there is no `test_changed` script)
- Targeted: `bun run test:variant-review`

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted output of both commands. E2E artifact path: `.temp/homepage-variant-process/rendered-variant-review/` (JSON, screenshots, log).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
