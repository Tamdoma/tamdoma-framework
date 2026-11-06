# Implementation report: heading-only-ref

Slot A, 2026-11-05. Delegated run (plan waves 2+1 units): U1 and U3 in
Wave 1 via worker worktrees, U2 in Wave 2 after U1 landed. All worker
worktrees removed.

## Refresh records

- Open of pass: fetched origin, branch already at origin/main
  (AKROGON_BASE 78ee9bb65c), no rebase needed.
- Pre-verify refresh: origin/main moved; rebased 4 commits, prior base
  78ee9bb65c → new base e429308afb, prior head ef59c0679f → new head
  d3ea4ee1b0. All proofs rerun on the new head.

## Changed files and reasons

- `.claude/skills/_shared/libraries/binding-resolution/index.js` (worker
  U1, cherry-picked 9caf71d5c → 6723afec28): D1 `parseRef` strips one
  trailing `@heading` and returns `headingOnly: true`; D2
  `resolveRefTargets` returns the heading unit alone for a unique
  heading-kind match, missing otherwise. Plain refs byte-identical.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
  (same commit): D3 `uniqueHeadingMatch` (any level) chosen over
  `uniqueH3Match` for headingOnly refs in the N:1 shared-source check.
- `.claude/skills/design-create-compositions/kit/contracts.md`,
  `subroutines/build/page-composition.md`,
  `subroutines/build/template-composition.md` (worker U3, cherry-picked
  f2f1c680c → ef59c0679f): D7 the `<source-id>#<slug>@heading` form and
  its bound-beside-steps/rows use at the ref-grammar spots.
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`
  (worker U2, cherry-picked a5aaceb1a → d3ea4ee1b0): D4
  `HEADING_FIELD_KEYS` emits heading-kind units for
  heading/headline/headingLine1/headingLine2 fields (no slug); D5
  `propTargetedProps` remaps `src#slug@heading` to `src#field-K@heading`
  with block-heading precedence.
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`
  (same commit): D6 `process-steps` sets `entry.heading` only when the
  section binding binds or shows `heading`.

## Worker returns

- U1 (brief-1): commit 9caf71d5c, `check u1-heading-only-ref: 0` —
  10 pass/0 fail. No limitations.
- U3 (brief-2): commit f2f1c680c, `check u3-heading-only-instructions: 0`
  — 4 pass/0 fail. No limitations.
- U2 (brief-3): commit a5aaceb1a, `check u2-heading-only-extraction: 0`
  (3 pass) + `check u2-extract-golden: 0` (all fixtures incl.
  pass-three-families). No limitations.

## Commands run (lane)

- `check wave1-u1-resolver: 0 implementation/check-wave1-u1-resolver-1793874245561-3628741.log`
  — `bun test --isolate ./.claude/hooks/tests/heading-only-ref.test.ts`,
  10 pass. After U1 pick, before rebase.
- `check wave1-u3-instructions: 0 implementation/check-wave1-u3-instructions-1793874248935-3629773.log`
  — instructions test, 4 pass. After U3 pick, before rebase.
- `check wave2-u2-extraction: 0 implementation/check-wave2-u2-extraction-1793874361156-3682190.log`
  — extraction test, 3 pass. After U2 pick, before rebase.
- `check final-resolver: 0 implementation/check-final-resolver-1793874369701-3684634.log`
  — all three criterion test files on rebased head d3ea4ee1b0, 17 pass.
- `check final-extract-golden: 0 implementation/check-final-extract-golden-1793874375268-3685014.log`
  — `bun run test:extract-template-family`, all fixtures pass on d3ea4ee1b0.
- `akrogon verify` on committed head d3ea4ee1b0: green
  (`verify leaf d3ea4ee1b0ca8b3644bfd2cc48c334eaf225d851: green`).

## Done-criteria proof

- C1 (heading prop value is heading text alone; Gates 12/13 pass):
  `check final-resolver: 0` on d3ea4ee1b0 — heading-only ref form cases
  green (`values.heading === 'How It Works'`, Gate-12/13 CLI exits 0).
- C2 (real extraction separates heading and steps; coverage +
  extracted-entry check pass): `check final-resolver: 0` on d3ea4ee1b0 —
  `entry.heading === 'How It Works'`, 3 step records, both scripts exit 0.
- C3 (plain refs unchanged): `check final-resolver: 0` on d3ea4ee1b0 —
  plain-ref, label-role, bare-source cases green.
- C4 (bad targets unresolved; unique-H2 N:1 passes): `check
  final-resolver: 0` on d3ea4ee1b0 — guard cases green.
- C5 (instructions state the form): `check final-resolver: 0` on
  d3ea4ee1b0 — instructions test green.
- Golden no-drift (D6 gate): `check final-extract-golden: 0` on
  d3ea4ee1b0 — `pass-three-families` and all fixtures pass.

Base: e429308afb (post-rebase). Committed head: d3ea4ee1b0.

## Known limitations

- D6/D9 recorded limitation stands: `process-steps` heading field name is
  fixed as `heading`; a differently named heading prop binding would need
  a follow-up record. `synthesize`/`auditCoverage` unchanged per design
  lock.

## Unverified criteria

None — every done-criterion has a green proof on the committed head.

## Grant usage

No grants, produces or env names configured; no paid or live launches.
