# Brief-12: P2-chrome tolerance + scrolled-anchor removal (#20, #19)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/brief-12.md`.

## 1. Goal

Implement two operator-decided calibrations in-branch: (#20) P2-chrome
fails a site pair only when it shares EVERY chrome slot (header and
footer modules), with spread guaranteeing each pair a distinct chrome
slot or a clear plan-time halt; (#19) remove the fixed scroll_y
scrolled-state anchor_covered verdict while keeping the
fragment-navigation anchor check.

## 2. Numbered acceptance criteria

- AC1 (#20 rubric): the P2 rubric's chrome paragraph mirrors the
  main-region tolerance: fail iff the pair shares header AND footer
  modules with the same peer; sharing exactly one passes. A
  rubric-content test pins both (same style as the brief-10 main
  pins test — find it first).
- AC2 (#20 spread): variant assignment draws pairwise-distinct
  (header_nav, footer) combos alongside the existing (hero,
  columns) spread; recorded files stay honored verbatim; when the
  chrome pool cannot cover the sites, the draw halts at plan time
  naming pool size vs site count. Tests: 4-site fixture draws
  distinct chrome combos; exhausted pool halts with the named
  counts; existing spread tests green.
- AC3 (#19): scrolled-state captures no longer produce an
  anchor_covered verdict (remove the field or the verdict path —
  worker picks the smallest honest seam after tracing consumers),
  while fragment-navigation captures still report covered/not
  faithfully. Tests: scrolled evidence carries no anchor verdict;
  a covered fragment-nav case still reports covered.
- AC4: existing review/audit/renderer suites green except
  individually justified pre-existing failures (each proven
  identical on clean HEAD via stash, with log names).
- AC5: section-7 command passes.

## 3. Read-first list

- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`
  Step 3 (P2 rule: `main` tolerance already landed there by
  brief-10; `chrome` paragraph is the #20 target).
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts`
  (`assignNetworkPairs`, `ensureNetworkAssignments`, occupancy,
  `VARIANT_SPREAD_EXHAUSTED`; brief-9's shape to mirror for
  chrome).
- `.claude/skills/_shared/libraries/page-measure.mjs`
  (`EXPR_SCROLLED_STATE`, `captureScrolled`, `captureAnchor`) +
  its consumers (who reads `scrolled.anchor_covered`? trace every
  one before choosing the #19 seam).
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`
  (what the gate merges from reviews vs what it checks itself).
- Existing tests beside each touched file (extend them).
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

1. P2 chrome rubric paragraph + rubric-content pins test.
2. Chrome spread in the assignment module + halt + tests.
   `header_nav` pool: brand-left, brand-center, nav-minimal;
   `footer` pool: single-line, grid (verify live; 3×2=6 combos
   cover 4 sites).
3. Scrolled anchor verdict removal at the traced seam + tests.
4. Expectations updates ONLY where the change legitimately moves
   output, each with a one-line why in the report (never
   re-record to silence a regression).
5. Report explicitly whether rendered bytes changed (re-freeze
   needed → B orders it; do NOT freeze in this brief).
6. No other files. No driver/checker/spec changes (B owns them).

## 5. Do-not, reasons and exceptions

- Do not touch the live-replay driver, checker, spec, or
  session-trace (B's files; concurrent resume work depends on
  them). No exception.
- Do not freeze a renderer or hand-edit frozen dirs. If rendered
  bytes changed, report it and stop there. No exception.
- Do not weaken P1, main-region P2, contrast, or the
  fragment-navigation anchor check. No exception.
- Do not run the live replay or any `claude -p` session. No exception.
- Restated: two calibrations + spread + tests, each evidenced.
  Only a revised brief from B authorizes a change.

## 6. Ordered steps

1. Trace all three seams (rubric text, spread code, scrolled
   consumers); write all new tests red.
2. Implement #20 rubric + spread; green.
3. Implement #19; green.
4. Neighbor suites + section-7; paste results.

Advisory size: about 6 files, under 26 turns. Work clearly beyond
it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=b88dbad71ecea9f5b21dfd529c323e55f705cb30
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted review/audit/renderer test commands for
red/green evidence. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted red then green output and a
passing section-7 run. State explicitly whether rendered bytes
changed. No end-to-end artifact is owed by this brief.
Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
