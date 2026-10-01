# Implementation report: strategy-output-relocation

## Changed files and reasons

- `.claude/hooks/infrastructure/handoff-resolver.ts`: D3 binding. Added `clientSlug` to `ResolverInput`, `[client_slug]` to `interpolatePattern`, strategy-key interpolation in `draft()` with five-source precedence, fail-closed throws on missing or leftover tokens. Only the two strategy keys change.
- `.claude/hooks/checksums.json`: surgical entries for the edited resolver plus the new test. No full regen.
- `.claude/extensions/journey-strategy-buildout/extension.yaml`: D4. Six paths to D1 template, description without old path (151 chars).
- `.claude/extensions/journey-strategy-buildout/extension.md`: D5. Three refs to distilled rule plus binding note.
- `.claude/skills/test-audit-journey-strategy/SKILL.md`: D6. Default plus Step 1 to distilled rule, halt on missing client.
- `.claude/skills/test-audit-journey-strategy/subroutines/finalize/distill-business-strategy.md`: D6. Default, `outputs_written` to `[strategy_output_path]/`, procedure, verification, plus one-line stale description fix by A.
- `.claude/skills/test-audit-journey-strategy/kit/quickref.md`: D6. One default line.
- `.claude/skills/_shared/business-data-discovery.md`: D7. Strategy lane to `<strategy_path>/` nine rows, precedence plus staleness, raw rows unchanged.
- `.claude/hooks/tests/strategy-output-relocation.test.ts`: D9 D10. Six tests for criteria 1 to 3.

Checked and unchanged per D8 D11: three consumer skills, `skill-dependencies.yaml`, hook write rules.

## Done-criteria to evidence

1. 2x2 matrix plus unresolved rejection: `2x2 matrix resolves real producer plus five contributions to one concrete path`, `missing client slug placeholder is rejected`, `angle client slug placeholder is rejected`, `missing workspace placeholder is rejected` in `.claude/hooks/tests/strategy-output-relocation.test.ts`. Proves producer plus five contributions agree per cell for workspaces `website`/`acme` and clients `acme`/`globex-corp`.
2. Discovery: `discovery guide exposes nine strategy rows with precedence and staleness` in same file. Proves nine `<strategy_path>/` rows, four-dim precedence, `SOURCE.md` staleness, no `<business_data_path>/strategy/`.
3. Scan: `repo scan finds no legacy strategy hits outside fixtures and self` in same file. Supplements 1 and 2.
4. Contracts: `bun run contracts:verify` passes.

No real bug fixes. No before/after bug proofs needed.

## Commands run

Base: `e9b0104bd61490c3cbe5abf4145e93412c3bdc58`
Head: `469f9368eaf710f7bf526754ba327aba738e0290`

Lane changed tests after each cherry-pick (all exit 0):

- After U1 `774d66851`: `bun run hooks:parity` 17 pass, `bun run contracts:verify` ok.
- After U2 `a29fb2594`: same, 17 pass and ok.
- After U3 `c6a951ece`: same, 17 pass and ok.
- After U4 `469f9368e`: same, 17 pass and ok.

Final verification at head:

- `bun run hooks:selftest`: 2001 pass, 0 fail, 11856 expects, 128 files. Wall time 1m27s. Includes the 6 new tests.
- `bun run hooks:parity`: 17 pass, 0 fail. Seconds.
- `bun run contracts:verify`: ok (only pre-existing `test-audit-backlink-portfolio` warnings). Seconds.
- `bun run hooks:typecheck`: exit 0. Seconds.
- `bun test --isolate ./.claude/hooks/tests/strategy-output-relocation.test.ts` via U4 worktree: 6 pass, 247 expects. Seconds.
- Manual grep for old literals outside fixtures and self: no hits for `.spec/shared/business/strategy`, no hits for `<business_data_path>/strategy/`.

Worker evidence paths lived in removed worker worktrees and are folded here. Returns:

- U1 `3f55f3161`: resolver plus checksum, typecheck/parity/contracts/handoff-resolver green, 2x2 matrix verified.
- U2 `82864e5e2`: five doc files, parity/contracts green, noted stale description which A fixed in `a9cdbfcaa`.
- U3 `afc14c2c2`: discovery guide, parity/contracts green.
- U4 `aba5550aa`: new test plus checksum, single-file 6 pass, parity/contracts green.

## Known limitations

- D12 kept: downstream phases need the same `client_slug` via overlay or existing handoff, or a copy of the resolved distill value at merge. Code cannot invent the client.
- Kebab slugs only in tests. Underscore slugs fail the pre-existing spec-path lane, same as `run_path` today.

## Unverified criteria

None. All four done-criteria verified at the committed head.

## Repair round 1 (review-B F1, F2)

Before: `469f9368eaf710f7bf526754ba327aba738e0290` (reviewed head with overlay-first binding and pre-overlay throw).
After: `474e6a2353bd8f8dcd04ae8997be5274f6b24f68` (single post-overlay binding from the effective handoff client, explicit-conflict throw).

Worker `498fddc8d` (brief-5) reproduced both failures on old code (new tests: 6 pass, 2 fail), then repaired. Before/after evidence: F1 returned `globex-corp` path with `acme` client before, `acme` in both fields after; F2 threw missing-client before, RESOLVED concrete after.

Lane verification at the repair head: `bun run hooks:selftest` 2003 pass, 0 fail, 128 files, wall time 1m29s; `bun run hooks:parity` 17 pass; `bun run contracts:verify` ok; `bun run hooks:typecheck` exit 0; new-test file 8 pass, 263 expects.

No Nit work done. Review-A N1 (precedence coverage) disappears incidentally: F1/F2 regressions now commit overlay and existing-handoff coverage.
