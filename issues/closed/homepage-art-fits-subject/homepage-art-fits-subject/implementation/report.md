# Implementation report: homepage-art-fits-subject

Mode: serial-solo (one unit, one wave). A implemented it with no workers.

## Base and head

- Refresh at pass start: base `2ad6ddbc5e` to `41a7a83323`, head `174d09cf3e` (test commit) to `1fe066dbb3`. Clean rebase.
- Refresh after the implementation commit: `origin/main` still `41a7a83323`, no move.
- Final: base `41a7a83323b7ba930c018283a0a77399501a8159`, head `99be3eadec808bc0efc278de24d3cdf67d616251`.

## Changed files

- `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md`: rule 3 states the subject-fit rule with its sources (client `industry`, the site's `persona_angle` and `target_keywords`, overrides included), the abstract-geometry allowance and the unchanged name/domain ban. Rule 4 keeps the distinctness rule and moves variety to composition, typography, nav treatment, lockup, pinning and arrangements, never a borrowed theme (D1, D2).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`: one sentence in `## Session reading` on package artwork, the subject winning over an off-subject motif, and how a variety reason is met (D3).
- `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts`: the denylist exemption is now the network-wide subject-token set from `client.industry`, every `sites[].persona_angle` and `target_keywords`, and every `per_site_overrides[].overrides.target_keywords`. `ConfigSite` and `DirectionsConfigLike` gain the optional fields (D4, D5). One `tokensOf` helper replaces the two copies of the split/filter/lowercase chain.
- Test commit `1fe066dbb3` (rebased from `174d09cf3e`): `homepage-directions.test.ts` `subject-word exemption` describe, written at planning.

Docs: none affected (plan states why).

## Criteria

| Criterion | Proof | Commit | Result |
| --- | --- | --- | --- |
| 1 rule and sentence text | Reviewer reads the `subroutines/units/` diff. Function check: `akrogon run-check --name c1-instructions -- bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` | `99be3eadec` (working tree before commit, same content) | `check c1-instructions: 0 .../implementation/check-c1-instructions-1795590546908-835506.log`, 21 pass 0 fail |
| 1 model choice | No test (model-choice reading in plan.md). Unproven: motifs a real run picks. No run in this leaf. | n/a | unverified, stated |
| 2 subject-word exemption | `akrogon run-check --name c2-subject-exemption -- bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts -t "subject-word exemption"` | `99be3eadec` content | `check c2-subject-exemption: 0 .../implementation/check-c2-subject-exemption-1795590545330-835179.log`, 4 pass 0 fail (red before: `check-c2-red-current-1795572129431-1777353.log`, 0 pass 4 fail) |
| 2 regression, whole file | `akrogon run-check --name c2-directions-file -- bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` | `99be3eadec` content | `check c2-directions-file: 0 .../implementation/check-c2-directions-file-1795590545636-835284.log`, 34 pass 0 fail |

The proofs ran on the working tree that became `99be3eadec` with no edit between the run and the commit.

## Other commands

- `akrogon run-check --name related-design-tests -- bun test design-prep.test.ts log-outputs.test.ts homepage-chain-spine.test.ts`: `check related-design-tests: 0 .../implementation/check-related-design-tests-1795590579072-836260.log`, 94 pass 0 fail. Covers the second validator caller (`design-prep.ts`) and the fixture-mode chain.
- `akrogon run-check --name skills-typecheck -- bun run skills:typecheck`: `check skills-typecheck: 0 .../implementation/check-skills-typecheck-1795590584228-841052.log`.
- `akrogon verify` on `99be3eadec`: `verify leaf 99be3eadec808bc0efc278de24d3cdf67d616251: green`, wall 22s.

## Limitations

- Criterion 1's model choice is unproven: no network run is in this leaf and the `s2-network-design-plan` recording is deleted, so no recorded output replays the new rule.
- Consequence carried from the design: a city word in `target_keywords` is now allowed in a direction.

Paid runs: none. Test removals: none. Lessons: none new.
