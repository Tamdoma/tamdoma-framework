# Review A: strategy-output-relocation

Base: `e9b0104bd61490c3cbe5abf4145e93412c3bdc58`
Reviewed head: `469f9368eaf710f7bf526754ba327aba738e0290`
Verdict: nits

## What was checked

Diff of 9 files against plan D1-D12, design exclusions, and live contracts. No AREA.md in diff, so no area listing. Changed behavior is resolver binding plus doc relocation; opened `handoff-drafting.md` and `extension-composition.md` for the changed behavior. No documented behavior changed there: neither page claims phase inputs pass through uninterpolated or describes placeholder binding, so no doc update is owed.

Verified: six extension paths share the D1 template verbatim, description 151 chars, no old literals anywhere outside the new test, discovery has nine `<strategy_path>/` rows with precedence plus staleness and raw rows untouched, consumers and `skill-dependencies.yaml` untouched, checksums surgical and matching, `outputs_written` substitution normalizes the trailing slash correctly.

## Verification evidence

At the reviewed head, clean worktree:

- `bun test --isolate ./.claude/hooks/tests/strategy-output-relocation.test.ts`: 6 pass, 247 expects.
- `bun run contracts:verify`: ok (only pre-existing backlink warnings).
- `bun run hooks:parity`: 17 pass.
- Report's full `bun run hooks:selftest`: 2001 pass, 0 fail, 128 files. Not rerun; no code change since that evidence and no specific concern.

## Findings

No Fix. Every done-criterion has a test that catches its failure, and no wrong behavior or broken contract with a concrete consequence today was found.

### N1: precedence sources have no committed test

Reproduction: the new tests pass the client only via the explicit `clientSlug` param. The five-source precedence in `resolveStrategyClientSlug` (explicit, overlay, existing, blueprint bindings, phase inputs) was verified manually by U1 across all five, but no committed test covers overlay or existing, which is the path the production CLI takes since it exposes no client flag.

Why deferred: the core done-criteria are proven. Agreement across all six templates plus rejection of all three placeholder forms is committed and green, and the manual precedence matrix passed. This is a coverage gap, not a behavior defect today.

Promote to Fix with: a failing precedence case (overlay or existing client ignored) or a real dispatch log showing a strategy throw when the client was supplied outside the explicit param.
