# Design: phone-chrome-fit

## Binding decisions, verbatim

### Phone chrome ([fork](../../../chart/satellite-visual-design/forks/phone-chrome.md))

A's pick (autopilot, 2026-10-21): `1a 2a`.

- Q1 1a: keep native `<details>`. The summary is one 44px button-sized toggle (icon plus label), painted above the open panel in every menu kind, showing a close affordance while open; the same control closes with JS on or off. Escape closes and refocuses it. Non-modal, no focus trap. The sanctioned script also closes the menu when focus leaves it, without redirecting focus. Focus returns to the toggle only on Escape or toggle close. Proof extends `captureMenuOpen`: tap close, assert closed and focus, and a JS-off open and close. Rejected 1b in-panel button (two close paths, load jump, desktop hiding rule), 1c retire overlay (changes chrome-plan and recorded-overlay upgrades). Cost carried: with JS off, Tab can move behind an open overlay.
- Q2 2a: brand wraps, no ellipsis on the business name, no line cap. Phone `header` state capture at 360 and 390 on the visible chrome (topbar on pinned-bar) fails on clipped brand text (visible text and clipping ancestors), overflow, or toggle off-screen; desktop `rows` rule unchanged. A renderer test at 320 with the longest names and menu labels across all header variants and behaviours, including brand-center and pinned-bar. Pinned offsets re-measured in the same leaf. Logo aligns to the first brand line. Rejected 2b (certifies clipped names).
- Standing dissent: B (in-panel close button hidden until JS), C (retire overlay; two-line cap with a font step).

### Review proof ([fork](../../../chart/satellite-visual-design/forks/review-proof.md))

A's pick (autopilot, 2026-10-21): `1a 2a`.

- Q1 1a: rubric plus a deterministic cross-check in `verify-rendered-review.ts`. A measured phone header or menu-close failure must appear as a P1 fail on the exact (url_path, width, state), else verify halts naming the tuple. Missing new fields halt naming recapture, never skip. One direction only: a model fail where measured passes does not halt. The rubric states the checker's rule, with an agreement test over shared cases and a test that a false-pass review over failing measured evidence is refused. The capture fields land before the cross-check, in the same leaf. Rejected 1b: one recorded response proves one response.
- Q2 2a: a prerequisite leaf extends `run-unit-outcome-proof.ts` so the rendered-review kind seeds from a committed case directory (one reviewed site plus up to fourteen peer manifests), computes hashes from the case files at seed time, and asserts each case's expected result down to the named P2 pair, page kind and region. The existing stub seed becomes the first committed case. Proof: the existing recording replays against its case and passes, and a changed expectation fails.
- The review-teeth leaf commits two real-capture cases at fifteen-site scale: a distinct network that passes, and a network with one pair of distinct recorded profile and module ids whose pages look alike, which fails on that named pair. P1 stays healthy in both. Peers beyond the judged pair carry only the compared kinds (home plus one shared kind) at the widths P2 reads. Borderline pairs stay unproven and the report says so.
- Every leaf that changes a model-facing input of the rendered review (rubric, pin, case bytes, output contract) re-records the affected recordings under its own covering grant, including at rebase. Historical recordings are never hand-patched.
- Grant numbers: at most two attempts per case recording, stop on exhausted attempts, pin mismatch or residue, and never repeat a launch only to replace an unwanted verdict (B).
- Rejected 2b: whole-run blast radius, and forcing alike fights the spreader. Rejected 2c: ships a blocking judgment untested.
- Standing dissent: C would put the phone cross-check in a separate audit-skill leaf.

### Grants (approved by the operator 2026-10-21T20:41:06Z, verbatim "1 granted, 2 granted, you should be able to access those variables through bun, not directly, 3 granted | go", item 3; no dollar ceiling)

- Shared proof before handoff: one one-line `claude -p --output-format json --model claude-opus-5-5 --effort medium` call in a scratch dir with `ANTHROPIC_API_KEY` unset, recording CLI version, session id, `total_cost_usd` and scratch absence. It proves login and model access only. The recorder's own pin and tier checks prove slot dispatch. One call serves both leaves' `proofs`.
- G1 `phone-chrome-fit`: the operator's Claude Code login on this host, no API key; model `claude-opus-5-5/medium` only; operations the proof call plus `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review` over the committed stub case with its child launches and cleanup; at most 2 attempts per recording, a rebase re-record counts as a new recording under the same bound; ceiling 5 top-level sessions; stop on attempts used up, pin or tier mismatch, any wish to hand-patch a recording or weaken an assertion, or cleanup residue; lifetime ends when the leaf merges. No deploys, DNS, purchases or public effects.
- G2 `review-profile-teeth`: same identity, model, stop lines and lifetime; operations the proof call plus `run-unit-outcome-proof.ts` over three cases (the stub case re-record, the distinct fifteen-site case, the look-alike fifteen-site case) with child launches and cleanup; at most 2 attempts per case recording, rebase re-records under the same bound; ceiling 9 top-level sessions. The operator may add a dollar ceiling to either grant at approval.
- `review-case-recorder`, `design-profiles` and `header-mark` launch no paid model call and need no grant.

This leaf owns Q1 of review-proof (rubric plus the verify cross-check, fields before the cross-check, in this leaf), the stub case re-record and grant G1.

Exclusions: Q2's case seeding belongs to `review-case-recorder` (prerequisite); the two fifteen-site cases and G2 belong to `review-profile-teeth`, which is blocked by this leaf so its cases are recorded once on this leaf's rubric and measured shape (C). Design profiles belong to `design-profiles`, which is blocked by this leaf; this leaf measures pinned offsets with today's fonts, and `design-profiles` re-measures them under each profile (B). The header mark belongs to `header-mark`; this leaf aligns whatever header image renders to the first brand line.

### Off route (chart)

- Restyling sites on older pinned renderers: simplify Q16 keeps recorded versions; the held sbb-scarsdale network gets the change only through an operator renderer upgrade.
- Calibrating or blocking on near-similarity: simplify Q11 needs operator-labelled pairs first.
- Wiring design-create-mockup or design-create-components into the blueprint.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: menu and header behaviour is browser behaviour, so criteria 1-3 are proven with the existing `@playwright/test` runner (devDependency 1.63.0) on renderer fixtures, headless Chromium, trace on. Criterion 4 runs the real capture consumers: `page-measure.mjs` drives the browser through blepsis CDP sessions with a Playwright-installed Chromium binary, so it is the product under test, not the Playwright trace mechanism. No new proof runner is built here (B,C). Criterion 5 is proven at the verify boundary with hand-written measured JSON and review records, including a false-pass review over failing evidence; the cross-check and the rubric share one rule definition, and criterion 6 is the agreement test over shared cases. The rubric is a model-facing input of the recorded rendered review, so criterion 8 makes one fresh recording through the existing recorder under G1, never a hand-patched recording; a rebase onto a changed rubric re-records under the same bound. Each new rule shows its test red before the change.

## Grant G1 (approved)

Operator's Claude Code login on this host, no API key; model `claude-opus-5-5/medium` only; operations: `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review` over the committed stub case with its child launches and cleanup; at most 2 attempts per recording; a rebase re-record counts as a new recording under the same bound; ceiling 5 top-level sessions; stop on attempts used up, pin or tier mismatch, any wish to hand-patch a recording or weaken an assertion, or cleanup residue; lifetime ends when the leaf merges. No deploys, DNS, purchases or public effects.

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` `siteMenu`, `headerModule` (brand wrap and image alignment only) and the sanctioned menu script.
- `.claude/skills/dev-render-satellite/templates/styles.ts`: header, brand, toggle and menu-kind rules, the brand ellipsis removed, pinned offsets re-measured.
- `.claude/skills/_shared/libraries/page-measure.mjs` `captureMenuOpen` (tap close, closed state, focus, JS-off cycle) and a phone header measurement (clipped brand text from visible text and clipping ancestors, overflow, toggle position) on the visible chrome.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` `stateCaptureJobs`: add the `header` state at 360 and 390 on home; `STATE_FIELD` and `STUB_STATE_MEASURE` follow the new measured shape.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` Step 2 `header` and menu rules.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`: the cross-check next to the D9 menu-open check; verify reads the capture manifest's measured JSON for the `header` and `menu-open` states.
- Renderer freeze through `freeze-renderer.ts`, `RENDERER_VERSION` in `render-sites.ts`; parallel renderer leaves refreeze at rebase (commit f4c0e6ac5).
- The rendered-review case directory from `review-case-recorder`: its measured JSON updated to the new capture contract, then re-recorded.

Changed state and its consumers:

- Measured JSON shape for `menu-open` and `header`: consumers are the rubric, the new verify cross-check, `satellite-review-records.ts` evidence parsing and `prepare-rendered-review.ts`. Open for the plan: which of them parse these fields and need the new keys.
- Halt direction: a measured fail without a P1 fail halts; a model P1 fail where measured passes does not.
- Missing fields: verify halts naming recapture; captures recorded before this leaf reach verify only for sites on older renderers. Open for the plan: which pinned-renderer review paths can still reach verify, and confirm their recapture route.
- Header capture at 1024 and 1440 keeps its `rows` rule.

Exclusions: no profile fonts, no favicon mark, no look-alike judgment.
