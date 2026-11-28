# Brand break at save

## Question

Re-decided on new evidence (session signposts 2a, "re-decide a part-delivered remainder on the new evidence", and 1 "re-decide an earlier rejection on new evidence"). #863 site 4: the wordmark broke mid-word at 360px ("Circulatio / n Notes") with no overflow and no clip. header-fit-at-save landed (issues/closed/satellite-design-fit/header-fit/header-fit-at-save): the save check now measures the prepare preview's header at 360, 390, 1024 and 1440 with `measurePhoneHeader` / `measureHeaderFit` and judges it with `measuredStateFailures` (`.claude/skills/_shared/libraries/measured-state-failures.ts`), the same judge the rendered review imports. The phone measure (`EXPR_PHONE_HEADER`, `.claude/skills/_shared/libraries/page-measure.mjs`) returns `brand_clipped, brand_text, clip_ancestors, label_lines, overflow_x_px, toggle_visible` and has no word-split field; `label_lines` skips the brand (`isBrand`). The desktop measure (`EXPR_HEADER_FIT`) already counts `broken_labels`: top-level nav items with a word whose fragments form more than one line or straddle the right viewport edge, read through the shared `JS_LABEL_LINES` walk, judged zero at 1024 and wider. The earlier pick 4c (forks/header-fit-at-save.md) kept site 4 as a stated gap because the measured-field route "needs a paid re-record of the committed rendered-review recordings" while N5 was denied.

Q1. How does a brand word broken mid-word at phone width become known at design save?

- (a) The phone header measure gains the desktop's existing word-split rule as a judged field, and `measuredStateFailures` judges it at every header width, so the save check and the rendered review both refuse it through the one judge.
- (b) Keep the stated gap: the rendered review's model catches it, as it did on #863.
- (c) A CSS or renderer rule: package rules refuse `overflow-wrap: anywhere` or `word-break` reaching the brand, or the renderer resets them on the brand.

Q2. If a measured field: which phone-header text does the word-split rule count — the brand only, or the brand plus every shown phone control (the menu toggle's label included)?

Q3. The committed rendered-review cases (`.claude/hooks/tests/fixtures/unit-outcome/rendered-review/{stub,nav-wrap,photo-carry,distinct-15}`) hold header captures under `case/` (built by `build-review-cases.ts`, Chromium only) and copies inside `recording/files/` (paid `claude -p` runs, replayed by `.claude/workflow/scripts/check-unit-outcome-proof.test.ts`). A judged field missing from a capture fails as `REVIEW_CAPTURE_RECAPTURE` (`verify-rendered-review.ts`). How do the recordings follow the new field: re-derived in place with no model call (rubric re-bound, `re_derived` reason in `evidence.json`), or re-recorded with paid sessions under the standing 3b answer?

### Carries

- Intake: INTAKE.md `## Source: Tamdoma/tamdoma-framework#863` (site 4 paragraph).
- Session signposts: forks/signposts.md (copy of issues/chart/report-owner-sweep/forks/signposts.md), A's picks 1a to 7a: 1a one home per fact; 3a one executable contract every side imports; 5a a test exists only as a done-criterion's proof; 8a new walks only, no migration code; re-decide an earlier rejection on new evidence; paid launches under the standing 3b answer; 2a re-decide a part-delivered remainder; 3a (session) fix the earliest point and delete what it makes redundant; 6a deterministic test at the real boundary, a rendered run only where a fixture cannot hold the defect.
- Needs: standing 3b answer of 2026-11-23 covers paid launches (no operator approval); client files are evidence only.
- Operator instruction (2026-11-25, whole session): "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."
- Related forks: forks/header-fit-at-save.md (Taken 1a 2a 3a 4c, landed), forks/photo-as-supplied.md (landed).
- Off route today: CHART.md `## Off route` (#863 site 4 class).

## Findings

Blind notes slots/brand-break-A.md, slots/brand-break-C.md; merged slots/brand-break-merged.md; rebuttal slots/brand-break-rebuttal-C.md; final shape slots/brand-break-final-shape.md, checked by C: "no defect" (slots/brand-break-final-check-C.md). 2026-11-25, main 519043f186 to b401e29b9c. B dropped earlier this session; C only. Tier: better-than-training (HEAD code, commits, fixtures).

- The 4c reason is false on new evidence: the label-lines leaf added `label_lines` to every header capture and re-derived the rendered-review recordings with no model call (a904c2db53, label-lines D10); 641c9751a4 and the stub/distinct-15 `re_derived` blocks of 2026-11-25 repeat the route; `check-unit-outcome-proof.test.ts` replays recordings mechanically and carries `re_derived` as provenance (A,C).
- `EXPR_PHONE_HEADER` embeds `JS_LABEL_LINES` and discards the word fragments; `isBrand` keeps the brand out of `label_lines`; the desktop `broken_labels` rule counts only top-level nav items; `measuredStateFailures` judges `broken_labels` only at 1024 and wider; the rubric's phone rule names only `brand_clipped`, `overflow_x_px`, `toggle_visible` (`rendered-satellite-review.md` `header` entry) (A,C).
- The renderer's text roles carry `overflow-wrap: anywhere`, which chrome text inherits through the `text-role-*` carrier rule; the package stylesheet comes last in the same file, so a package reset at equal specificity wins (C, renderers/1.19.0 `packageStylesheetLines`).
- `build-review-cases.ts` builds only `distinct-15` and `nav-wrap`; stub and photo-carry have no generator (C R4). A free builder run at b401e29b9c drifted 6 nav-wrap files from the committed case: the committed cases already lag the builder (A).
- LESSONS 2026-11-13 (history/2026-11-13-rederived-capture-stale-fields.md): label-lines hand-added `label_lines: []` and left `broken_labels` stale; re-measure every field whose computation changed.

## Charting proofs

- 2026-11-25, A, free. `bun <scratchpad>/probe/brand-probe.ts` (scratch, deleted after). Inputs: the 19 committed `07-build/dist` trees under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/*/case/sites/`, served by `serveStatic`; one `launchIsolatedBrowser` (local managed Chromium, no account); an expression applying the desktop `broken_labels` word rule to the brand node set of `EXPR_PHONE_HEADER` and to shown `a[href], button, summary` controls in the chrome root. Result: at 360/390/1024/1440 on the 18 chromed sites (72 measures) 0 brand and 0 control word splits (stub u7-judge has no chrome). A forced mid-word brand break (injected `max-width:4.5em; word-break:break-all` on the brand anchor) was seen on 30 of 36 phone measures; the 6 misses are the logo-only nav-wrap brand and two distinct-15 sites the injected selector did not narrow. Cleanup: browser runtime removed (logged). Limits: a scratch expression, not the leaf's helper; home pages only (the only header captures); does not prove the save CLI refusal or the replay after re-derive.
- 2026-11-25, A, free. `bun .claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts --case nav-wrap` in a detached scratch worktree at b401e29b9c (node_modules linked). Exit 0, `nav-wrap gate: pass`, real captures through managed Chromium; 6 tracked files drifted (above). Cleanup: worktree removed, builder scratch `/tmp/u6-review-cases-*` removed. Limits: one case; does not prove stub or photo-carry re-capture.
- 2026-11-25, A, free. Baselines at main b401e29b9c, bun 1.4.5, `bun test --timeout=70000`: `check-site-design-header-fit.test.ts` 4 pass 0 fail; `verify-rendered-review.test.ts` 27 pass 0 fail; `check-unit-outcome-proof.test.ts` 40 pass 1 fail (`stub case seeds byte-identical pre-launch inputs`: the seeder writes `site_url` `https://u7-judge.example`, the stub mirror's `07-build/build-record.json` holds `https://u7-judge.example/`, since 0a9d885c12; `capture/manifest.json` also differs); `satellite-review-spine.test.ts` 3 pass 0 fail. The replay test runs in no `checks` or verify command. Cleanup none. Limits: green or red at head only.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-25, not operator words: 1a, 2 brand plus shown controls at every width, 3 re-derive in place, and C's raised questions Q4 yes, Q5 count. Final shape verbatim from slots/brand-break-final-shape.md, checked by C: no defect.

1a. The phone header measure gains a judged word-split field. One count helper inside `JS_LABEL_LINES` in `page-measure.mjs` counts shown header texts with a word whose fragments form more than one line or straddle the right viewport edge (the existing desktop rule). Both `EXPR_PHONE_HEADER` and `EXPR_HEADER_FIT` call it, replacing the desktop's own loop, and both return it as `broken_labels`. `measuredStateFailures` judges `broken_labels` zero at every header width (the line moves out of the desktop branch). The save check (`pinned-renderer-check.ts`, already measuring 360/390/1024/1440) and the rendered review then refuse through that judge. The rubric's header rule in `rendered-satellite-review.md` and one `SITE_PACKAGE_RULES` line state the rule in the checker's words, including that the brand inherits `overflow-wrap: anywhere` from its text role and the package's own header CSS resets it, that a soft hyphen, `<wbr>` or `hyphens: auto` split counts, and that a logo-only brand has no text to split.

2 (Q2 and Q4). Counted texts: the brand (the node set the phone measure already builds for `brand_clipped`, pooled first anchor or package text outside the menu) plus every shown chrome control from `labelLineList`'s set and its `shown` and size filters, at every width.

3. Recordings re-derive in place, no model call. Every case re-captures its committed dist trees through `captureSite` (the capture-only pattern `build-review-cases.ts` uses); the builder regenerates only where it has a case (`distinct-15`, `nav-wrap`), and nothing is typed by hand (stub peers included). Zero is a precondition the leaf proves, not a fact the chart asserts: the re-capture asserts `broken_labels` zero on every committed capture before any `re_derived` block or mirror copy lands, and a nonzero capture stops the re-derive for that case and is reported as the leaf's blocker. Each `recording/files/` mirror, `seeded-files.json` sha256 and bytes, `evidence.json` `re_derived` reason and `rubric_blob` follow in the same leaf as the measure and judge change.

Q5. `broken_labels` stays a count.

Reasons: signposts 3a (one executable contract every side imports) and session 3a/4a (fix at the earliest point, once, at the shared layer); 6a (deterministic proof at the real boundary); "re-decide an earlier rejection on new evidence" (the paid re-record behind 4c does not exist); the standing 3b answer is not needed, since lifecycle-rules asks a fresh paid run only when the change can reach the recorded property and the field is zero on every case.

Rejected: 1b keep the gap (one phase late, no written rule behind the model catch); 1c CSS or renderer rule (no brand hook, refuses one cause, a reset turns breaks into overflow); brand only (two tiers for one defect); paid re-record under 3b (no enforceable honesty gained, a re-roll can contradict `case.yaml`); hybrid partial re-derive (peers share the seeding byte-equality); an offender list (changes the landed desktop contract and its tests for a message gain).

Binding avoidance mechanisms: the proof runs a real package through the real prepare and save CLI, never hand-written header HTML (LESSONS 2026-11-03); every capture is re-measured through `captureSite`, never a typed field (LESSONS 2026-11-13); zero asserted before any `re_derived` block lands; measure, judge, rubric line, rules line and re-derived recordings land in one leaf; no `expect().rejects` around browser promises (LESSONS 2026-11-21).

```text
save CLI ── prepare preview ── measurePhoneHeader / measureHeaderFit
                                   │  broken_labels (one helper: brand + shown controls)
                                   ▼
                       measuredStateFailures (zero at 360/390/1024/1440)
                                   ▲
rendered review ── captureSite ────┘
```

Standing consultant dissent: C R1, fix the renderer's inherited `overflow-wrap: anywhere` in the renderer in the same leaf if it causes splits. A's reason against: the renderer has no brand hook, so a fix is a role-wide removal (turns breaks into overflow on long heading words) or a new brand hook plus a renderer version that reaches only new pins; the package owns header CSS and the rules line names the reset, so checker and designer share one rule.

Gives up: zero recapture on live networks (page-measure.mjs is a measurement source; a network re-entering review recaptures and re-reviews once, paid in the consumer walk), as header-fit 2a accepted.
