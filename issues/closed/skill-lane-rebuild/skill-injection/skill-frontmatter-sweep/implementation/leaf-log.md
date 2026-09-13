# Leaf log: skill-frontmatter-sweep

## Script-lane audit (done-criterion 3)

Rule: `lane: script` on the 8 locked admin skills plus every skill whose subroutines are each one runnable script.

| Skill | Verdict | Evidence |
|---|---|---|
| admin-factory-update | script | locked list; single gated script run |
| admin-fetchmerge | script | locked list |
| admin-select-extensions | script | locked list |
| admin-pre-update-check | script | locked list |
| admin-project-init | script | locked list |
| admin-project-status | script | locked list |
| admin-schema-sync | script | locked list |
| admin-select-blueprint | script | locked list |
| dev-build-redirects | script | all 3 `phases/*` subroutines are each one `bun scripts/*.ts` call |
| dev-index-urls | rejected | subroutines carry fetch/validate/request-build steps around the script call |
| test-verify | rejected | 14 subroutines, multi-step prose procedures, no script call |
| test-content-quality | rejected | 3 subroutines, multi-step prose procedures |
| all other subroutine-bearing skills | rejected | zero-script or multi-step subroutines |
| skills without a subroutines folder | rejected | rule requires subroutines that are each one script |

## Deliberate exceptions (done-criterion 2)

- `claude-fable-5-1` pins kept on 11 skills (arch-create-ia, arch-define-entity, arch-design-landing-wireframe, cast-draft-changelog, design-create-design-system, design-create-mockup, meta-create-blueprint, meta-create-skill, write-draft-landing-copy, write-draft-pitch-copy, write-satellite-content): deliberate non-default models, already `effort: medium`.
- `effort: low` kept on the 4 `_shared/libraries/*/SKILL.md` files, `.claude/agents/_template/agent.md`, and both `meta-create-skill/kit/*-template.md` files: declared non-default effort, model flipped to `claude-opus-4-8` per the opus-5 sweep.
- `dev-build-redirects` drops `context: fork` and `allowed-tools` with `lane: script` — no forked worker exists on the script lane.

## Notes

- The brief's "48 skills" needing `context_loading` was stale: all 20 skills with non-empty `libraries.required` already carried tables; `scan-context-loading.ts` already fails on the missing-table case.
- `humanizer-contract/SKILL.md` had an HTML provenance comment before the `---` fence, so its frontmatter never parsed; the comment moved below the fence.
- `hooks:selftest` was red on the leaf's original base (`actor: system` on `info-gathering`); fixed by sibling leaf `selftest-green-and-blocking` on main, picked up by rebase.
- `hooks:typecheck` fails on `origin/main` (`run-status-boundaries.ts` uses js-yaml `maxAliases`, removed in js-yaml v4): pre-existing, outside this leaf's checks. Removing the option was tried and reverted — it breaks the `classify-merge-for-docs-review` alias-rejection self-test, so both states are red on main and the defect needs its own leaf.
- Orchestrator docs (`orchestrator.md`, `invoke-contract.md`, `delegation.md`) still describe harness rejection of flagged skills; owned by `orchestrator-docs-skill-lane`.
