# Brief 1: v2 manifest, blueprint test, contracts, runbook

## 1. Goal

Ship `satellite-network-v2.md` (plan D1, D8, D9) with both-manifest test coverage and the runbook new-route section. Covers plan steps 1, 2, 3, 21 and criteria C1, C2, C3, C4, C5, C11, C13.

## 2. Numbered acceptance criteria

1. `.claude/workspaces/seo/blueprints/satellite-network-v2.md` exists with `version: "2.0.0"` and exactly the 14 phases in section 4 (names, skills, routes, flags, close branches).
2. Frontmatter declares `bindings: [network_id]` and `entry_phases: [review-prep]`; Workflow block matches the phase list; pre-gate STATUS is phase 11's job and final STATUS phase 14's (no status phase).
3. Manifest names no `test-audit-design-impeccable` except as parent of the review batch worker, neither old impeccable phase, none of `dev-anonymize-dom`/`dev-build-astro`/`arch-discover-page-schema`, no `admin-bootstrap-operator-ds` pre-invoke, no `site-phase-handoffs.ts`, no per-site deploy inventory; nothing follows the human gate except domain purchase and network deploy.
4. Phase Contracts table covers every cross-phase handoff; each blocking row's `enforced_by` names a script or test that runs (reuse live owners: handoff-schema hook, advance-phase CLI, named test files from later briefs only if they exist — otherwise a hook/CLI owner).
5. `test-satellite-network-blueprint.ts` asserts both manifests (v1 phases byte-identical expectation, v2 phase list, absence checks, no model/effort pin diffs in named skills) and passes; `contracts:verify` passes for both manifests.
6. `git diff $AKROGON_BASE -- .claude/workspaces/seo/blueprints/satellite-network.md` is empty.
7. Runbook gains a new-route section: new networks use v2, running networks stay on v1, planned domain names (+assigned accounts, spend caps) shown in pre-gate STATUS are approved with the gate.

## 3. Read-first list

- `.claude/workspaces/seo/blueprints/satellite-network.md` (copy its frontmatter + Phase Contracts shape)
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (extend, do not fork; lesson 2026-09-13 satellite-skill-enumeration-drift)
- `.claude/workflow/scripts/contracts-verify.ts` and `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `.claude/workflow/scripts/advance-phase.ts` (close-branch flag spellings)
- `.claude/workspaces/seo/satellite-network/runbook.md` (append new-route section)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New `.claude/workspaces/seo/blueprints/satellite-network-v2.md`. 14 phases:
  1. foundation-init: arch-plan-satellite-network, route `init`, actor system, closes on completion.
  2. network-research: arch-discover-providers, completion.
  3. network-plan: arch-plan-satellite-network, route `plan`, completion.
  4. content-prep: write-satellite-content, route `prep`, completion.
  5. content-writing: write-satellite-batch, `parallelizable`, closes `advance-phase --from content-writing --manifest`.
  6. content-finalize: write-satellite-content, route `finalize`, completion.
  7. content-verify: write-satellite-content, route `verify`, `repairs_with: write-satellite-batch`, closes `advance-phase --from content-verify --gate-handoff`.
  8. network-build: dev-render-satellite, route `run`, completion after every site audit + network comparison pass (per-site `site-render` receipts are not completion).
  9. review-prep: test-audit-satellite-network, route `rendered-review-prep`, completion.
  10. network-rendered-review: test-rendered-satellite-batch, `parallelizable`, closes `advance-phase --from network-rendered-review --manifest`.
  11. network-review-verify: test-audit-satellite-network, route `rendered-review-verify`, `repairs_with: test-rendered-satellite-batch`, closes `advance-phase --from network-review-verify --gate-handoff`, writes pre-gate STATUS.
  12. network-human-gate: manual, checkpoint, actor user, operator approval (admin-satellite-approve).
  13. per-site-domain-purchase: dev-cf-domain-purchase, route `default`, completion only when every site domain ready.
  14. network-deploy: dev-cf-pages-deploy, `deploy_mode: satellite-network`, completion only when every site deployed at current dist hash, writes final STATUS.
- Edit `test-satellite-network-blueprint.ts`: add v2 expectations alongside v1; assert legacy manifest unchanged vs base via git; assert absence list in criterion 3; assert each named skill's SKILL.md still carries model+effort pins and they match base (read base via `git show $AKROGON_BASE:<path>`, compare model/effort lines only).
- Edit `contracts-verify.ts`/coverage inputs only if v2 rows need a new enforced_by owner; prefer existing owners.
- Edit `runbook.md`: append `## Satellite Network v2 Route` section per criterion 7.
- Do not touch `satellite-network.md`, wrapper, phase-input map, per-site CLIs, or any SKILL.md pins.

## 5. Do-not, reasons and exceptions

- Do not edit `satellite-network.md` or any legacy file: C1 requires a byte-identical legacy route for resumable networks. Exception: none.
- Do not change any skill model/effort pin: C4 forbids it in this leaf. Exception: none.
- Do not invent producer routes or rename phases: sibling leaves own producers; the manifest only names them. Mismatch with evidence to B instead. Exception: revised brief from B.
- Do not add `enforced_by` owners pointing at tests that do not exist yet: C5 requires each named enforcer to run. Use hook/CLI owners or land the test in this brief. Exception: revised brief from B.
- Restated: legacy files and pins are frozen (resumability + C4); scope/interface changes return as mismatch unless B revises the brief.

## 6. Ordered steps

1. Manifest file (criteria 1-3): write v2 frontmatter + phases + Workflow + contracts table, mirroring v1 file shape.
2. Blueprint test (criterion 5): extend script with v2 assertions; run red (v2 assertions fail before manifest lands — order: test first, watch fail, then manifest green) where practical.
3. Contracts (criterion 5): run contracts-verify, add only missing coverage.
4. Legacy-diff + pins check (criteria 4, 6): run the git comparisons.
5. Runbook (criterion 7): append section.
6. Run section 7 commands.

Advisory size: about 4 files and under 16 turns; beyond that return mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=4755f583eae9b5b2b8d74a17a23faad9a16b79ab
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun .claude/workflow/scripts/test-satellite-network-blueprint.ts
git diff $AKROGON_BASE -- .claude/workspaces/seo/blueprints/satellite-network.md
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted command results. No end-to-end artifact required of this unit.

Changed files and reasons:
- .claude/workspaces/seo/blueprints/satellite-network-v2.md (new): v2 manifest, version 2.0.0, 14 phases per section 4, bindings: [network_id], entry_phases: [review-prep], Workflow block matching the phase list, Phase Contracts table covering all 13 consecutive handoffs plus 2 deterministic barriers and 1 deploy-hash skill-gate row; enforced_by owners are live (handoff-schema hook, orchestrator verification, existing dev-cf-pages-deploy test).
- .claude/workflow/scripts/test-satellite-network-blueprint.ts (extended, not forked): added expectedPhasesV2 + normalized compare, bindings/entry_phases asserts, exact Workflow chain assert, absence-token list (retired v1 phases/skills, admin-bootstrap-operator-ds, site-phase-handoffs, status phases, deploy inventory), post-gate order assert; added git checks (legacy manifest diff empty, named-skill model/effort pins equal to $AKROGON_BASE); route/repairs_with keys added to BlueprintPhase/normalizePhase and v1's per-site-design-system literal gained its existing route: satellite.
- .claude/workspaces/seo/satellite-network/runbook.md: appended "Satellite Network v2 Route" section (new networks use v2, running networks stay on v1, planned names + accounts + caps approved with the gate).
Tests run:
- export AKROGON_BASE=4755f583eae9b5b2b8d74a17a23faad9a16b79ab; bun run hooks:parity -> 17 pass 0 fail
- bun run contracts:verify -> contracts: ok (pre-existing subroutine warnings in test-audit-backlink-portfolio, unchanged at base)
- bun .claude/workflow/scripts/test-satellite-network-blueprint.ts -> 27 PASS, 0 FAIL (blueprint-v2-frontmatter, legacy-manifest-unchanged diff-bytes=0, v2-skill-pins drifted= empty)
- git diff $AKROGON_BASE -- .claude/workspaces/seo/blueprints/satellite-network.md -> empty
- bun run hooks:typecheck -> clean
Known limitations:
- advance-phase close branches are documented in the manifest prose (Close Branches section), not as contract rows: the enforced_by enum has no workflow-CLI owner and .claude/workflow/scripts/ paths satisfy no evidence predicate, so rows reuse hook owners instead. Close-order behavior itself is brief-2's dispatch tests.
- v2 names producer routes owned by sibling leaves; route existence on each SKILL.md was verified by inspection, not by a dispatch test (brief-2 scope).
Unverified criteria: none
