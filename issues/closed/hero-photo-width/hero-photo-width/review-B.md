# Review B: hero-photo-width

Date: 2026-11-18. Phase: check.review, initial blind review.
Base: `e5f8edf389f225d0588e51449fb39f9e35b9945c`.
Reviewed head: `520fb175c5954bc1440726a956f32ad3cea76887`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and contracts

Read the brief, design, plan including implementation notes, implementation report,
reference index, skills area entry, renderer SKILL.md, fixture-network README,
and check-issue references. Reviewed the full initial diff without reading the
peer review. No code edits or commits made.

`photoImg` applies the planned inline width/height limits to every photo img,
including source-only photos. Its shared callers cover inline and both hero
placements. Dimensions come from decoded source metadata in `site-dist.ts`.
The eager/lazy sizes expressions match the locked design and remain conditional
on srcset. Section backgrounds and the stated CSS/srcset limitations remain
outside this leaf's guarantee.

The only changed documented claim is that new sites use 1.18.1. The documented
package and pinned-version contracts remain consistent. No AREA.md changed.
The fixture-network README prescribes `chain-evidence:capture` for recapture.
The manifest change is necessary after the renderer version bump, uses that
writer, and changes metadata only. Its existing evidence payloads remain intact.

## Verification evidence

Logs below are under `implementation/` and were read with `akrogon log`.

- E1: Criterion 1's saved red run, `check-crit1-box-red2-1795023535313-1365934.log`,
  shows a 1824x1200 box for a 1599x1066 source. The separate height-only break
  in `check-crit1-height-red-1795023599315-1447172.log` fails at 1200 > 1066.
  Current test code measures both viewports and records currentSrc, actual
  selected-file dimensions and box position. The post-change proof is
  `check crit1-head: 0 implementation/check-crit1-head-1795023861989-1673653.log`:
  1 pass, wide box 1599x1066 at (48, 132.875), narrow box 264x1066 at
  (48, 132.875), selected files 1599x1066 and 640x426 respectively.
- E2: Criterion 2's red run,
  `check-crit2-sizes-red-1795023545815-1382416.log`, rejects the old 100vw
  value. `check-crit2-auto-red-1795023658806-1511844.log` separately rejects
  removing lazy auto. The rendered-output property assertions replace exactly
  the two design-authorized literal pins. The post-change proof is
  `check crit2-head: 0 implementation/check-crit2-head-1795023863292-1674376.log`:
  12 pass, 0 fail. The existing source-only no-sizes assertion remains.
- E3: Criterion 3 is supported by
  `check crit3-freeze: 0 implementation/check-crit3-freeze-1795023844938-1663014.log`
  (5 pass, including recordless version selection, frozen rendering and pin
  preservation), plus the saved renderer diff, version-line and expectations
  existence checks. Direct comparison of 1.18.0 and 1.18.1 bundles shows only
  the intended photo emission changes. Independent current-head integrity:
  `check review-B-release-integrity-current: 0 implementation/check-review-B-release-integrity-current-1795024605049-2084960.log`.
  All five closure hashes match, copied assets match their source files,
  expectations name 1.18.1, and all renderer changes are under 1.18.1.
- E4: Required checks passed on the reviewed head:
  `check cheap: 0 implementation/check-cheap-1795024436387-1935686.log`.
  The prior cheap failure explicitly reports CHAIN_EVIDENCE_STALE for
  renderer 1.18.0 versus installed 1.18.1. The prescribed recapture completed
  in `check-chain-evidence-capture-1795024391179-1708628.log`, followed by
  the green verify. This is a repaired leaf-caused failure, not known-red.

The planned commands retain their full file scope, timeouts and runner wiring.
No proof-command correction or skipped/disabled planned test was introduced.
The criterion proof runs follow the latest test/helper/product changes they
exercise. The final commit changes only the audit-evidence manifest, which
those criterion proofs do not consume. Full merge checks remain for merge.
Relevant check_end entries in issues/timings.jsonl agree with these saved logs.
No covered, paid or external operation was launched by this review.

The first supplemental release-integrity invocation used stdin, which run-check
did not forward, producing an empty log. It supplies no evidence. The corrected
python3 -c invocation above ran the assertions and printed their result.

## Test-Change trailers in base..HEAD

- T1, `e699071ffd`:
  `Test-Change: .claude/skills/dev-render-satellite/test/photo-display-bound.test.ts new test, criterion 1 proof — box vs source and viewport bounds measured in Chromium, red at base (box 1824 > source 1599)`
- T2, `e699071ffd`:
  `Test-Change: .claude/skills/dev-render-satellite/test/site-dist-photos.test.ts criterion 2 — literal sizes pins rewritten to the property, red at base (100vw yields no px slot)`
- T3, `e74161e7c0`:
  `Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.18.1.json recorded by freeze-renderer.ts for the new frozen version`
- T4, `520fb175c5`:
  `Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json recaptured under renderer 1.18.1 — CHAIN_EVIDENCE_STALE in test:satellite-fixture-network, keys re-bound`

Judgment: T1 implements criterion 1. T2 is explicitly required by criterion 2
and design signpost 4a. T3 is the new-version artifact required by criterion 3.
T4 cites the actual failing integration and its prescribed recapture. The
installed src/test-files.ts path rule matches all four paths. Every changed
existing test/fixture path has its trailer and justified source. No old
regression assertion or fixture payload was removed.

## Disposition

Request merge with verdict ready. No reusable Nit to record.

Phase command: `akrogon phase hero-photo-width merge --slot B --verdict ready`.
Actual result: `moved check.repair` (aggregate review outcome). This review's
ready verdict does not override the aggregate repair route.

## check.repair — 2026-11-18

Read both initial reviews, the current brief/design/plan/report and skill
references. Starting head: `520fb175c5954bc1440726a956f32ad3cea76887`.
The sole Fix is A's F1. No operator actions or items requiring handoff to A.

F1 repaired in `b0864172480e6bc7afc49f1916487942b26732ee`:
`.claude/skills/dev-render-satellite/kit/quickref.md:19` now describes
the eager/lazy sizes emitted by `photoImg`. Before:
`100vw` eager / `auto, 100vw` lazy. After:
`(min-width: <W>px) <W>px, 100vw` eager /
`auto, (min-width: <W>px) <W>px, 100vw` lazy, with W defined as photo width.
Compared the saved line with `render-page.ts:225-240`. Searched the skill's
Markdown for `100vw` eager / `auto, 100vw`; the quickref was the only stale
contract found. This corrects the initial review's missed documentation claim.

The repair changes one documentation line. No criterion proof's code, helpers,
fixtures, configuration, lockfile or other inputs changed. Retain the earlier
criterion proofs. No new test is needed for this documentation correction,
and no Test-Change trailer applies. No grants drawn or temporary files created.
Required checks passed through `akrogon verify` on the committed head:
`verify leaf b0864172480e6bc7afc49f1916487942b26732ee: green`.
Evidence: `check cheap: 0 implementation/check-cheap-1795024725830-2120697.log`
(21.8 seconds; final output read with `akrogon log`). No merge_checks run.
All Fixes resolved. No reusable Nits or Handed to A items. Request merge.
Phase command: `akrogon phase hero-photo-width merge --slot B`.
Actual result: `moved merge`.
