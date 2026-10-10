# Implementation report: foundation-check-split

Executed inline: spawned subagents had no working tools in this environment
(two workers ended immediately reporting no exec/file access; a relaunch with
explicit tool instructions confirmed `exec` unavailable), so A implemented all
five plan units in wave order directly on the lane. Briefs 1-5 remain under
`implementation/` as the unit record.

Base: 9d839dc0bb0b022437788e26c9576845851eb1f7
Head: dc43c9a02 (6 commits, all on `foundation-check-split`, tree clean)

## Changed files and reasons

- `.claude/skills/_shared/scripts/gate-repairs.ts` (U1): D3 ROUTE_KINDS
  entries for the two split phases; D5 exported REPAIR_OWNERS table.
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` (U1): new ROUTES entries,
  cross-kind refusal both directions, D8 script-producer case.
- `.claude/skills/test-verify/SKILL.md` (U2): foundation-data and
  foundation-component routes plus legacy note; `foundation` entry unchanged.
- `component-coverage.md`, `content-extraction-coverage.md` (U2): new-phase
  mapping rows (D4 component kind, D8 producer naming); old rows frozen.
- `dev-build-astro/.../targeted/apply-change.md` (U2): optional `repair`
  object input on the subroutine manifest; doc reads it.
- `.claude/workflow/orchestrator/parallel.md` (U2): direct-dispatch component
  repair lane. verification.md untouched (grep: no foundation mention).
- `.claude/skills/_shared/scripts/context-build.ts` (U3): D6
  `cross-owner-write` refusal in the batch branch and the new repair-input
  branch; imports REPAIR_OWNERS.
- `.claude/hooks/tests/inject-context.test.ts` (U3): refusal and acceptance
  cases both directions; existing `batch-unmapped-repair-kind` pin green.
- Three blueprints (U4): split frontmatter phases per D1/D2, re-pointed
  handoff/barrier/example rows (new PCC-LBW-937, PCC-LAND-931), renumbered
  phase tables, landing prose list. Barrier pairs converge on the data check
  (checker requires one shared downstream target). national-brand, ecommerce,
  seo blueprints: zero diff.
- `.claude/hooks/tests/blueprint-phase-split.test.ts` (U4): test (d) migrated
  per D10 (explicit allowlist), new test (f) split assertions.
- `.claude/hooks/tests/foundation-split-acceptance.test.ts` (U5, new):
  composition plus acceptance proof. No committed fixtures needed (runtime
  `.temp`/temp-root scratch, both ignored).
- `.claude/hooks/checksums.json` (U5 + repair): regenerated after the final
  hook-tree edit each time.
- Selftest repair (A, one commit): phase-actor, hook-state, user-phase-gate,
  validate-handoff-schema (catalogued `repair` object input),
  validate-phase-sequence expectations follow the split; each Test-Change
  trailer cites brief criterion 5 or D7.

## Commands run with results

- `bun test ./gate-repairs-adapter.test.ts`: 27 pass (4 new cases red before
  the source edit, green after).
- `bun test ./inject-context.test.ts`: 45 pass (3 refusal cases red before
  the source edit, green after).
- `bun test ./blueprint-phase-split.test.ts`: 6 pass.
- `bun test ./foundation-split-acceptance.test.ts`: 4 pass; deliberate break
  (cross-handoff asserted accepted) turned red, then reverted green.
- Scoped five-file run: 94 pass, 0 fail.
- `bun run hooks:parity`: 23 pass.
- `bun run contracts:verify`: ok (only pre-existing backlink warns).
- `bun run hooks:selftest`: 2510 pass, 2 todo, 0 fail across 176 files.
  First run showed 10 failures, all caused by this diff (phase counts,
  indices, skippedPhases names, object-input vocabulary); repaired in-lane
  with cited brief outcomes, then green. Wall time ~102s.
- `bun run hooks:selftest` wall time ~102s; all other proofs seconds.
- `git diff base...HEAD --name-only | grep ^issues/`: empty.

## Done-criteria proof

1. Mixed dispatch: U5 mixed-failure test (batch handoff carries
   repair/spec_path/path; apply-change handoff carries repair inputs and
   inject-context accepts) + U1 envelope tests.
2. Cross-owner refusal: U3 inject-context cases both directions + U1
   cross-kind emit refusal.
3. Acceptance: U5 replay test (own empty-envelope closes each phase;
   cross-handoff, non-empty and stale dispatches refused; data, component,
   prep sequence enforced).
4. Producer naming: U1 script-producer case (envelope written, no
   `unmappable`) + subroutine doc row.
5. Blueprint split: U4 test (f), contracts:verify ok, empty diff on
   out-of-scope blueprints.

## Known limitations

- Durable generator-script fixes stay human follow-up with a named producer
  (plan D8, preserved).
- No live model run: agent cross-reference starts at the crafted findings
  record (plan D12).

## Unverified criteria

None.
