# Design: controlled-probe-visibility

## Binding decisions, verbatim

From chart `issues/chart/mockup-lane-false-stops`, fork `visible-measurement`, picked by A under autopilot on 2026-10-25 (operator values: simplicity, function over form, removing over adding, systems thinking, speed and price).

### Taken (visible-measurement)

A's pick under autopilot (2026-10-25), round 2 answer `1a 2a`:

- 1a: a motion-probe-local helper activates the tab and reads `document.visibilityState`, run after each click in `probeControls` (open and modal close) and before the snapshot in `loadState` (reduced-motion and script-disabled loads). Still hidden after activation records `status: 'unknown'`, `status_reason: 'document_hidden'` (and the `loads{}` value `unknown` with a `_reason`), never `not_visible`. `rendered-variant-review.md` judges a `document_hidden` unknown as a harness coverage gap: never P1, never a design repair, never pass evidence. No new status enum, so `motion-probe-judgment.test.ts`'s closed list is unchanged (B). Shared `page-measure.mjs` `evalOnPage` stays untouched (B). Scrolled and initial behaviour is preserved.
- 2a: in `clickSnapExpr`'s after-state poll, stable geometry does not end the poll while the target has a running animation or transition (`getAnimations({subtree: true})`); visible still ends it at once (B F3, C).
- Proof: a local integration test through production `runMotionProbe` and the installed browser adapter, failing before the fix: a toggle revealing its target with a 150-200 ms opacity transition records `visible`; a control that does nothing still records its failure; a forced hidden document records `unknown`/`document_hidden`. Local headless Chrome only, no model run.
- Rejected: new top-level harness status (widens two closed lists and judgment with no function `unknown` lacks); activation in shared `evalOnPage` (cost across unrelated probes); poll to deadline (full wait for every hidden target); fast-forward animations (changes what is proven).
- Attribution correction: B O1 was activation after every state-changing operation with verification, not a single controlled-branch call; 1a matches it.
- Standing dissent: none.

Excluded: the other two G1 forks (path-identity, review-verdict) belong to their own standalone issues and bind nothing here.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the product under test is the probe's own tab lifecycle, which a Playwright-driven page cannot exercise. The existing motion-probe runner (`.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js`) already runs the real probe CLI and its own browser over local fixture pages and compares it with an independent Playwright observer; that runner is the existing runtime-boundary check for this product, its probe records are the artifact the report names, and the Playwright trace covers only the observer stage, never the probe's lifecycle (B). Adding a fixture page and its entries in the runner's and observer's page lists is test input; the runner's comparison logic is not extended (B). The visibility logic (hidden, then visible after activation; still hidden) is proven at the probe's own activate-and-verify step with its page evaluator supplied by the test, the cheapest test that catches that failure (A,B,C). The visibility fix shows a fixture failing on current main and passing after. Local headless Chrome only, no model run, no outside call. The forced-hidden case uses real document visibility or a narrow seam in the probe's own visibility step, never an injected finished record. The rendered-variant-review text change is model-facing but no criterion depends on model output, so no fresh model run is made; agent compliance with that text is unproven and stated so in the report.

## Leaf architecture

- Owned surfaces: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` (`probeControls`, `loadState`, `clickSnapExpr`, a new probe-local activate-and-verify step whose page evaluator is a parameter so a test can supply it), `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` (status judgment for `document_hidden`), a new opacity-transition toggle fixture under `test/variant-review-fixtures/probe/`, its entries in `test/motion-probe/run.js` `PAGES` and in `test/motion-probe/motion-probe.spec.ts` (`PAGES`, `ITEMS`, `observe`) (B,C).
- Interface: unchanged status vocabulary `visible | not_visible | control_no_effect | unknown`; new `status_reason` value `document_hidden`; `loads{}` values gain `unknown` with a `<state>_reason` sibling, the same pattern unmapped items use.
- Stop rule (A,C): stable geometry ends the after-click poll only when no animation with finite iterations in `running` or `pending` play state targets the measured element or one of its ancestors; visible still ends it at once. An infinite spinner inside or around the panel cannot hold the poll to the deadline.
- Consumers relying on changed state: `test/motion-probe/run.js` `main` treats every `unknown` item as unmapped and requires `next_action`, so a `document_hidden` item must not reach it on the visible-tab fixtures (B); `rendered-variant-review.md` judgment of probe statuses (P1 on `not_visible`, `unknown` judged and never pass evidence); `.claude/hooks/tests/motion-probe-judgment.test.ts` closed status list (unchanged by this leaf); `.claude/hooks/tests/motion-probe-reasons.test.ts` reason vocabulary; any reader of `loads{}` values. Open for the plan: list every reader of `loads{}` and confirm each handles `unknown`.
- The activate-and-verify step uses `activateTab` from `.claude/skills/_shared/libraries/page-measure.mjs`, which swallows errors, so the step trusts only the measured `document.visibilityState`, never the call.
- Exclusions: `page-measure.mjs` `evalOnPage` and launch flags stay untouched; no new top-level status; the scrolled branch keeps its existing activation; the `loadState` step runs for every item's loads, and initial and scrolled statuses on the existing fixture pages are unchanged (C).
- Shared file: `gate-repair-verdict` (issue review-halt-repairs) also edits `rendered-variant-review.md`; whichever lands second rebases onto the other, no blocked-by.
