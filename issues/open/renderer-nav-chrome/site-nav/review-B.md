# Review B: site-nav (check.review, initial)

Base: `e159f17eb62d5208b2faabed85d9dc70744f4c13`
Reviewed head: `d016d335b5aeb4e3dec23b044394f8c4503ffedd`
Worktree clean, no worker worktrees remain. Blind review; no peer review read
(none present at review time). `debate: no`, so missing debate artifacts are
expected. `learnings/LESSONS.md` is not review input.

## Scope checked

65 files, all inside the plan's owned surfaces. No `AREA.md` in the diff (the
per-AREA existence check is vacuous). Old `renderers/1.[023]*` trees untouched;
`apply-review-repair.ts` untouched (criterion 3C holds structurally: repair
lookup stays `kind: "assignment"` only). Design exclusions honored: no
chrome-copy, 404, or photo-logic changes (only fixture/test adaptations).

Live contract probes (all pass):

- Renderer emits no scroll listener (only the Escape `keydown`) and no `menu`
  role; chrome-plan is read only from `03-ia/chrome-plan.json`, never from
  `variant-assignment.json`.
- Quota formula implemented verbatim (`staticSeats` line 82); halts
  `CHROME_MIX_IMPOSSIBLE` / `CHROME_PLAN_MISSING` / `CHROME_PLAN_INVALID` /
  `REVIEW_MENU_EVIDENCE_MISSING` present with site-naming messages.
- Lane e2e artifact `/tmp/site-nav-e2e-fX5o1I/result.json`: 284 checks, 0
  failed; `plan.mix` is pinned 3 / pinned-bar 3 / static 1 with menus 3/2/2;
  per-site menu-open, scrolled, anchor, header and overflow checks plus both
  named negatives all present and green.
- Static dist has no topbar and no sticky element; pinned-bar dist carries the
  sticky topbar plus the static header; frozen 1.4.0 bundle contains the
  summary role class and the per-variant offsets.

Tests match acceptance criteria; no mocks of leaf surfaces (fixtures stand in
for agent-written content only, per plan). Blocking checks ran green on the
reviewed head: `hooks:parity` 17 pass, `contracts:verify` ok; affected suites
(chrome-plan 14, network-plan 34, build-record 11, review-records 25, capture
2, gate 5, render-page 21, photo-emission 19, geometry 11, assignment 18,
client-link 6, photos 12, photo-gate 8, frozen-list 1, run-render-sites 12,
chrome-copy-e2e 1, operator-photos-e2e 4, page-measure 4, site-nav-e2e 1)
all green, plus `test:renderer-expectations` and `skills:typecheck` clean.
No check rerun was needed for this review beyond the head evidence (no code
change by the reviewer; one plan-note wording fix below, doc-only).

## Findings

### F1 (Fix): review doc fails static sites on the scrolled capture

`test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`
step 2 rules that a `scrolled` P1 entry fails on "`pinned_visible` false".
Static sites have no pinned element, so the implementation (correctly)
reports `pinned_visible: false` for them — the e2e judges it
behaviour-aware (`pinned_visible === (behaviour !== "static")`,
`site-nav-e2e-run.ts:541-543`). A review agent following the doc as written
fails every static site (~1/5 of sites). Cites brief criterion 4/6 (scrolled
review rule) and the doc-behavior contract.

Repair: qualify the rule — `pinned_visible` false fails only on
pinned/pinned-bar sites; static sites expect `pinned_visible` false with
`anchor_covered` false.

### Nits (non-blocking, recorded with reasons)

- N1: desktop forcing relies on `::details-content` plus a `display: block`
  fallback; only Chromium is probed (e2e + unit fixtures). Other engines may
  keep the panel hidden on desktop. Reason: disclosed U2 limitation; the
  project's browser is Chromium, but the fallback is unverified.
- N2: e2e fixture sizing rides on `layout_variance_seed_offset=14` as a pure
  reseed knob; fixture config/pool changes may need re-picking root counts.
  Reason: disclosed in the report; brittle but explicit.
- N3: `site-nav-e2e` runs ~330s with spawn/test timeouts at 780/800s (capture
  ops ~10s each plus harness scheduling). Reason: necessary for the real
  surfaces; slows future verification.
- N4 (fixed in review, doc-only): plan Implementation notes said the overflow
  metric compares against the "row rect"; final code uses the header container
  rect. Note corrected; no code or check impact.
- N5: `site-nav-e2e-run.ts` comment above the `cap.overflow_x` assert still
  describes the ul-rect comparison the container-bound metric replaced. Stale
  comment only; suggest refreshing it inside the F1 repair.

## Verdict

`fix` — one concrete wrong claim (F1) that would corrupt real review verdicts
on static sites; everything else meets the plan, design, and criteria. Repair
is a one-line doc qualification (plus the N5 comment refresh if convenient),
then merge.
