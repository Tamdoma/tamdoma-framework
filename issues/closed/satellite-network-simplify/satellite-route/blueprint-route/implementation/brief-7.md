# Brief 7: repair hooks:verify fallout (6 failures)

## 1. Goal

Repair the 6 `hooks:verify` failures caused by this leaf's diff (plan D1, D2, D8). All fail on the diff and pass at base `4755f583e` (verified in a base worktree).

## 2. Numbered acceptance criteria

1. `blueprint-checkpoint-cadence.test.ts` passes: `seo/satellite-network-v2` added to `EXPECTED_CHECKPOINTS` with its reviewed checkpoint set (the v2 gate phase), and the source-inventory count follows.
2. `blueprint-resolution.test.ts` "shipped blueprint scope partitions remain explicit" passes: v2 added to `EXPECTED_NAMED_BLUEPRINTS`.
3. "input-manifest-vocabulary / shared vocabulary" passes: `dev-cf-pages-deploy.inputs.variants[deploy_mode=satellite-network].network_root` added to `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS`.
4. "live runner scripts carry no unlisted undeclared input reads" passes: `run-network.ts:deploy_at_planned` resolved by declaring `deploy_at_planned` in the `satellite-network` variant inputs (check how the per-site path declares it first; mirror that), not by allowlisting.
5. "every non-manual shipped phase has a complete canonical handoff encoding" passes for every v2 phase: align each v2 manifest `route:` value to the owning skill's declared route key (live SKILL.md `routes:`). Known first failure: `network-build` says route `run` but dev-render-satellite declares only `default` — the design named the subroutine (`phases/run`), the manifest field takes the route key. Iterate until all 13 skill phases validate.
6. Full `bun run hooks:verify` passes with no new failures.

## 3. Read-first list

- `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` (EXPECTED_CHECKPOINTS shape)
- `.claude/hooks/tests/blueprint-resolution.test.ts` (EXPECTED_NAMED_BLUEPRINTS)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` around lines 2352, 2462, 5983 (binding list, runner-read scan, phase-route check)
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (brief-1 output; route fields to align)
- Owning SKILL.md `routes:` blocks for each named skill (ground truth for criterion 5)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit the three test files' reviewed-set constants (criteria 1-3). These are reviewed exact sets: adding the new blueprint/binding entries is the intended maintenance, matching how sibling leaves extended them.
- Edit `.claude/skills/dev-cf-pages-deploy/SKILL.md` variant inputs (criterion 4) and/or `scripts/run-network.ts` read site.
- Edit v2 manifest `route:` fields (criterion 5). Failing output pasted:
  - `production blueprint inventory drift: expected [...11 names...], got [... + "seo/satellite-network-v2"]`
  - `blueprint source inventory drift: [...14 sources incl. satellite-network-v2.md]`
  - `named-scope blueprint population changed: + "seo/satellite-network-v2"`
  - `Workspace artifact-root manifest bindings ... Received + "dev-cf-pages-deploy.inputs.variants[deploy_mode=satellite-network].network_root"`
  - `New runner input reads undeclared by the owning skill manifest: .claude/skills/dev-cf-pages-deploy/scripts/run-network.ts:deploy_at_planned`
  - `seo/satellite-network-v2:network-build should have a complete canonical handoff encoding: ["phase-route-unknown: route run is not declared in dev-render-satellite routes (declared: default)"]`

## 5. Do-not, reasons and exceptions

- Do not weaken the tests (no deleted assertions, no blanket allowlists): they are framework invariants; add the reviewed entries only. Exception: none.
- Do not change producer SKILL.md routes to match the manifest: sibling leaves own producers; the manifest aligns to declared route keys. Mismatch with evidence if a needed route does not exist. Exception: revised brief from B.
- Do not touch the legacy v1 manifest or pins. Exception: none.
- Restated: invariants stay strict (framework safety), producers are read-only (ownership), legacy frozen; missing routes return as mismatch unless B revises the brief.

## 6. Ordered steps

1. Reviewed-set additions (criteria 1-3): one test file at a time, each green standalone.
2. Runner-read declaration (criterion 4): mirror the per-site declaration pattern.
3. Route alignment (criterion 5): check every v2 phase's route against live SKILL.md, fix manifest, iterate to green.
4. Full `bun run hooks:verify` green (criterion 6) + section 7 commands.

Advisory size: about 5 files and under 14 turns; beyond that return mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=4755f583eae9b5b2b8d74a17a23faad9a16b79ab
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun run hooks:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
