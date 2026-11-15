# Leaf review D: scriptless-menu

Slot D, 2026-11-14, read as the implementer. Disagreements only. The pick is not reargued.

- L1. Criterion 7 names a test script and a fixture path. It cites `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` and `test/fixtures/renderer-expectations/<version>.json`. The audit rule (shapes.md, Preflight and validation, implementer paragraph) refuses a criterion naming a test file. That script is also the body of the `test:renderer-expectations` package script (`package.json`), which runs inside `framework:verify:rest-d`. Restate it as the observable result: every existing `renderers/<version>/` folder and its recorded expectations are byte-identical to the base, and current source output equals the new frozen version's recorded output. The command can stay in the design as the way to observe it.

- L2. The design says "No model or outside stage exists in this leaf", but the leaf edits three model-facing inputs:
  - `design-satellite-homepage/subroutines/units/site-design.md`, the package designer's instructions.
  - `SITE_PACKAGE_RULES` in `_shared/libraries/site-design.ts`, printed into the designer's context by `_shared/scripts/context-build.ts` (`design-satellite-homepage/test/site-package-rules-context.test.ts` asserts it appears once).
  - `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, the reviewer's rubric. The recorded review cases under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/*/recording/handoff.json` reference that file.
  standing-design.md says an input whose effect on a model stage is unknown "is investigated, never silently reused". The design holds no such investigation and `readiness.yaml` has `grants: []`, so the implementer can neither re-record nor point to a reason the recordings stay valid. Fix: add one design line per file stating why the existing recordings stay valid (the edits remove or add one sentence about renderer behavior and change no pass rule or output contract), or name the recording to redo and its grant.

- L3. Two binding decisions have no done-criterion.
  - Decision 2, second half: "The package rules text names the value as reserved for the renderer." Criterion 8 lists four doc files and leaves out the rules text in `site-design.ts`. An implementer could meet all eight criteria without it.
  - Decision 6: "the `page-measure` suites pass, with focus cleared in capture setup if a capture trips the rule." No criterion states that an open-panel capture on new-version output still measures a visible panel. See L4 for why this one can be closed at charting.

- L4. The capture question is left "Open for the plan" but its remedy is outside ownership. The design says to "clear focus in that capture's setup" if a capture trips the rule. That code is `_shared/libraries/page-measure.mjs` (`captureMenuOpen`, `captureNavGroupsOpen`), which is not in Owned surfaces. What I found by reading it today:
  - `satellite-site-capture.ts` runs each state as its own job with its own URL load.
  - `captureMenuOpen` focuses the menu's own summary and tabs only until the last menu link, so focus never leaves the menu's `details`.
  - `captureNavGroupsOpen` sets `open` by eval and never focuses anything.
  So no capture should trip the rule, and the open item can be closed with that evidence. If the door prefers to keep it open, add `page-measure.mjs` to Owned surfaces, because the stated remedy cannot be applied without it. Not run: the capture against new-version output, which does not exist yet.

- L5. Criterion 5 rests on a browser behavior no recorded proof reached. It needs a closed `details` whose list shows in the page flow and whose links are reachable by Tab. Measured today in the repo's Chromium 153.0.8010.12 through `launchTestBrowser` (scratch page, deleted):
  - With `.site-menu::details-content { content-visibility: visible; display: block }` the closed menu's links are visible and Tab reaches them.
  - With only `.site-menu:not([open]) > ul { display: block }` the links are not visible and Tab skips them.
  So the criterion can be met, but only by a test package using `::details-content`. Add this observation to `readiness.yaml`, and say in the design which CSS the "desktop inline" test package uses, or the implementer may conclude the criterion is unreachable.

- L6. Criterion 5 does not reach the case the rule can actually break. The rule only matches `[open]`, so a closed inline menu passes with or without a correct rule, except for a rule missing `[open]`. The exposed case is the same inline desktop menu while its `details` is open (opened at phone width, then the window widens or the device rotates). There the rule hides the whole inline nav once keyboard focus is in the page. If that case is accepted, say so in decision 5's stated losses. If it is not, the criterion needs the open variant. I did not run this case.

- L7. `PKG_MENU` stays a hand copy. Decision 7 has the leaf update the hand copy of `packageMenuHtml` output in `_shared/libraries/page-measure.test.ts`. standing-design.md says a test never keeps a hand copy of another file's entries to compare against, and it reads the source instead. Nothing compares this copy to the emitter, so it has already drifted once in its line reference and will again. The simpler fix inside the same ownership is to build the string by calling `packageMenuHtml`, as `package-menu.test.ts` does. Minor, and the Taken text binds "updated", so this needs the door's call.

- L8. Decision 4 puts a package constraint into `site-design.md`, while the instruction check states the opposite home. `design-satellite-homepage/scripts/check-design-instructions.ts` (header comment) says the package rules reach the designer "printed once by the context builder from SITE_PACKAGE_RULES — no subroutine carries a copy". The reserved `name` (decision 2) goes into the rules text and the panel-styling sentence (decision 4) goes into the subroutine, so two facts about the same hooks get two homes. No check fails on it today (`checkSubroutines` scans forbidden tokens only), and `site-design.md` already carries a hooks line. I flag it against the "one named record per internal fact" signpost. The door decides whether the sentence belongs in `SITE_PACKAGE_RULES` instead.

Nothing found against criteria 1 to 4, 6 and 8, the upgrade path, or the frozen-version exclusions.
