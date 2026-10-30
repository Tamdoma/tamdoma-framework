# Review A: design-prep-rerun-state

Base: `654f303d19` (origin/main). Reviewed head: `bdea35f0c6`.
Diff reviewed in full: `design-prep.ts` (emitter + reconcile),
`design-prep.test.ts` (6 new cases + hoisted helpers), SKILL.md,
runbook.md.

## Evidence

- `akrogon verify` on head `bdea35f0`: green (recorded in
  `implementation/report.md`; verify receipt).
- `check design-prep-final: 0` — file suite 32/32
  (`implementation/check-design-prep-final-1793290817549-972698.log`).
- `check homepage-suite: 0` — `bun run test:homepage-design` 100/100.
- Red evidence in `check-design-prep-red-*` (intended reds on base: id
  stayed `-1`, `site_ids` rewritten `[]`, malformed file exit 0,
  sequence legs at log-collision and lost member) and
  `check-design-prep-tempedit-*` (keep-rule red via discarded temp
  edit).
- `check typecheck: 0` scoped tsc; `check lint: 0` biome.

## Judgments

Criteria:

1. Handoff ids/log paths — proven: T1 exercises both emit branches on
   the real script and the real `pretool-skill` admission
   (`write-satellite-content`, status 0); T2 proves byte-identical keep
   and replace-on-done; sequence leg 2 shows the end-to-end case.
2. Upgrade reconcile — proven: T3 covers keep / at-target drop /
   missing-record drop / unconfigured drop / extra-field tolerance /
   `resolveRendererVersion` → `RENDERER_VERSION`; T4 covers admission
   beside a kept member; T5 covers five malformed shapes halting with
   the path; the existing plan-only byte-identical test covers the
   plan-only condition.
3. Sequence — proven: the leg collector reports both base defects
   (leg2 `[BLOCK][log-collision]`, leg5 `site_ids []`) and all legs
   green post-fix.

Decisions: D1/D2 as designed (1a/2a/3a bound), no reopening of locked
scope. Docs: SKILL.md step 5 and runbook row updated as the checklist
named; no other doc makes the stale claim (grep of design-satellite-
homepage dir, runbook, dev-render-satellite SKILL.md). No AREA.md in the
diff, so the area path-listing check does not apply. No lesson claims.

Tests use the real script, real pretool hook, real
`resolveRendererVersion` — no mocking of the unit under test.
Test-Change trailer present on `ba656869` as one line per the
2026-10-24 lesson.

## Findings

Nits:

- N1 — A malformed `renderer-upgrade.json` halts after handoffs/specs/
  manifest are emitted and request records consumed, but before
  `homepage-design-prep.json` is written; until the operator repairs
  the file, `prep.json` describes the previous run. Consequence today:
  cosmetic staleness; emitted handoffs stay dispatchable and the rerun
  is consistent. Promote to Fix only if a real operator flow reads the
  stale prep.json as authoritative while prep is broken.
- N2 — An existing display-copy handoff whose file holds valid JSON but
  no string `outputs.log_path` is kept forever (a garbage-but-parseable
  file blocks re-emission for that site). Same as the prior existsSync
  behavior; promotion would need a real corrupt file observed in a
  network. A malformed-JSON file now throws at `readJsonIf` (louder
  than the prior silent keep, consistent with the existing site-handoff
  read path two lines below).
- N3 — The `Test-Change:` trailer on `ba656869` omits the formula
  "no existing expectation changed" (the hoist of seating helpers does
  not alter existing expectations; a rerun under the same tests
  confirmed it). Cosmetic trailer formality.
- N4 — Sequence leg 3's byte-identical check observes a file the
  emitter never opened (site-1 has display copy at leg 3), so the
  emitter keep path itself is proven by T2, not by the leg. The leg
  still proves end-to-end stability; noted so the coverage claim isn't
  overstated.
- N5 — The module docstring's "an existing handoff is retained only for
  the same revision" now reads loosely next to the display-copy
  retention rule (kept while its log is not done); one-line doc drift
  inside the same file, no functional consequence.

## Verdict

nits
