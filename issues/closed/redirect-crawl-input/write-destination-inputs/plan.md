# Plan: write-destination-inputs

Direct synthesis (`debate: no`). Sources: `brief.md`, `design.md` (locked), live hook/skill surfaces in the worktree. Brief and design agree; no conflict to record. Concrete failure verified today: a `test-verify` direct handoff on route `redirect-continuity` with an absent `redirect_coverage_report_path` is refused with `Input path "redirect_coverage_report_path" references non-existent file`.

## Acceptance criteria (from brief, before tests)

1. `MANIFEST_PATH_CLASSES` contains `workspace-artifact-root` and `write-destination`; each of the 6 keys declares `path_class: write-destination` while staying required.
2. A hook test from a fresh temp workspace validates the 5 redirect-continuity phase handoffs in order; before each, only earlier phases' outputs it reads as ordinary inputs exist, its own destinations stay absent; every handoff accepted.
3. Same test proves: existing destination accepted (rerun), missing ordinary required input refused, `write-destination` path failing existing `validatePathSecurity` (`.claude/hooks/infrastructure/path-security.ts:80-95`), e.g. `..` traversal, refused. No new containment policy.
4. Real `pretool-skill` invocation on each of the 5 handoffs (same setup as 2) allows dispatch; one with a missing ordinary required input is refused. Outputs saved to a file under the test temp directory; implementation report names that path.
5. `verified_inputs` handling does not re-impose existence on the 6 keys, shown by 2 and 4 passing through the full gatekeeper path.
6. `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` updated if any listed entry changes; stale check passes.
7. `bun run hooks:verify`, `bun run contracts:verify`, `bun run test:redirect-continuity` exit 0.

Credentials: none. Brief names none and design names no variables, so no env check and no human-only blocker.

## Decisions

- D1: Append `'write-destination'` to `MANIFEST_PATH_CLASSES` in `.claude/hooks/types/contracts.ts:2`. `ManifestPathClass` derives from the const; no other type change.
- D2: In `validateManifestInput` (`.claude/hooks/validation/validate-handoff-schema.ts:862-887`), extend the `forwardPath` condition with `input.path_class === 'write-destination'` so labeled entries route through `validateForwardPathInput` (existing `validatePathSecurity` only, no existence). No change to `validateForwardPathInput` (already security-only for non-`workspace-artifact-root` classes), `validatePathInput`, or the closed-set malformed check (derives from `MANIFEST_PATH_CLASSES`). Rerun passes because the forward path never stats.
- D3: Add `path_class: write-destination` to exactly the 6 required entries in the 5 subroutine files; keys stay required; no other frontmatter edits; parent `SKILL.md` optional entries untouched (routed subroutine manifests replace the skill manifest).
- D4: `verified_inputs` semantics unchanged. `requiresVerification` still covers all `type: path` entries including labeled ones; the 6 keys stay listed; `validateVerifiedInputs` is listing-only. Other `existsSync` sites audited as non-applicable: PCC-DLPR-003 gate (other blueprint/skill), `absentByDecisionKeys` (`skipped_phases`, blueprint-only), invariant-declaration presence, output parent-dir warning. Proven by criteria 2 and 4 through the full path.
- D5: Extend owner test files in place: new `describe('handoff-schema-write-destination')` in `.claude/hooks/tests/validate-handoff-schema.test.ts` (criteria 2, 3); new sibling `describe` in `.claude/hooks/tests/pretool-skill.test.ts` (criterion 4). No new test files (one test file per source module).
- D6: Each new `describe` owns a temp root: `createTempProjectRoot` + `cpSync` of live `.claude/{skills,schemas,workflow}` (subroutine-contracts precedent), then append test-only single-subroutine routes to the temp copies' `SKILL.md` frontmatter (`propose-only`, `review-only`, `emit-only` on dev-build-redirects; `inventory-only` on test-audit-technical-seo; test-verify uses the live `redirect-continuity` route). Temp subroutine files stay byte-identical to live. Reason: validation derives entries only from `skill.routes` via `handoff.route`/`phase.route`/`default`; live routes union (dev-build-redirects `default`, audit `prep`), and union duplicates carry unlabeled ordinary entries that would still refuse absent destinations; no `outputs_written` in-phase exemption exists by design. In-process tests reset all three caches after rebinding: `resetRepoRootCache()` (import from `.claude/skills/_shared/libraries/repo-paths`), `resetWorkspaceCache()`, `invalidateSkillRegistryCache()`.
- D7: Hook-test matrix per `.claude/extensions/redirect-continuity/extension.yaml` order (inventory, propose, review, emit, verify): direct-mode handoffs with `handoff.route` set to the isolated route, predecessor outputs created only as ordinary inputs require, own destinations absent, assert valid. Then: rerun with destinations present (valid), missing ordinary input (invalid, names key), `..` traversal destination (invalid), unknown `path_class` and non-path `path_class` (malformed; update the existing closed-set assertions for the 2-value set).
- D8: Prettool proof mirrors the `runSkill` spawn precedent (`cwd` + `CLAUDE_PROJECT_DIR` = temp root, `TAMDOMA_TEST_SPEC_ROOT`, `TAMDOMA_TEST_MODE=true`): real `pretool-skill.ts` on each D7 handoff asserts exit 0; one missing-ordinary-input handoff asserts refusal. Per-handoff `{exit, stdout, stderr}` JSON goes to a file under the temp root that this suite does not delete; the implementation report names that path.
- D9: `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` expected unchanged (`path_class` alters neither required nor optional key sets); run the stale check and edit only if the scan output differs.
- D10: Docs and checksums last. Update the 5 contract docs' closed-set statements and verify procedures (grep each for every claim about the changed surface). Surgically update `checksums.json` entries for touched hook files via the exported `generateChecksum` after the final hook-tree write; confirm `hooks:parity` green.

## Open limitation

- O1: Live `skill.routes` still union (dev-build-redirects `default`, audit `prep`), and extension.yaml per-phase `subroutines:` is parsed but never read by validation. A production dispatch through a union route would still refuse fresh destinations via unlabeled duplicate ordinary entries. Per-phase production addressing is outside this leaf's locked scope; flagged for check/review as possible follow-up. Tests prove per-subroutine handoffs only.

## Read-first

- `.claude/hooks/validation/validate-handoff-schema.ts:237-400,417-446,739-795,862-890,906-1050,1330-1360`
- `.claude/hooks/types/contracts.ts`, `.claude/hooks/infrastructure/path-security.ts:46-110`, `.claude/hooks/infrastructure/subroutine-registry.ts:155-200`
- `.claude/hooks/tests/harness/temp-project-root.ts`
- `.claude/hooks/tests/validate-handoff-schema.test.ts:1585-1600,2263-2290,2410-2430,3660-3700`
- `.claude/hooks/tests/pretool-skill.test.ts:20-60,341-360,860-875`
- `.claude/docs/input-manifests.md`; `.claude/workflow/orchestrator/handoff-schema.md`, `input-manifest.md`, `input-resolution.md`, `invoke-contract.md` (`path_class` sections)
- `.claude/extensions/redirect-continuity/extension.yaml` (phase order and per-handoff inputs)
- `learnings/LESSONS.md`: 2026-09-28 repo-root-cache, 2026-09-26 surgical-checksum and shared-process-ordering, 2026-09-13 bun-test-path-./, 2026-09-12 routed-subroutine-manifest-replacement

## Needed interfaces

- `validateHandoffSchema(handoff, invokedSkill?)` full path; exported `resolveEffectiveInputManifest`, `validateManifestStructure`, `validateVerifiedInputs`
- `validatePathSecurity(value, key)`; `createTempProjectRoot(prefix)`; `resetRepoRootCache`, `resetWorkspaceCache`, `invalidateSkillRegistryCache`
- `spawnSync('bun', [pretool-skill.ts], ...)` per `runSkill`; `generateChecksum` for surgical `checksums.json` update

## File/criterion checklist (in order)

1. `.claude/hooks/types/contracts.ts` — D1 — criterion 1.
2. `.claude/hooks/validation/validate-handoff-schema.ts` — D2, D4 — criteria 1, 2, 3, 5.
3. `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md` (`existing_url_inventory_path`) — D3 — criterion 1.
4. `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md` (`proposed_redirect_map_path`, `mapping_decisions_path`) — D3 — criterion 1.
5. `.claude/skills/dev-build-redirects/subroutines/phases/review-and-freeze.md` (`approved_redirect_map_path`) — D3 — criterion 1.
6. `.claude/skills/dev-build-redirects/subroutines/phases/emit-map.md` (`public_redirects_path`) — D3 — criterion 1.
7. `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` (`redirect_coverage_report_path`) — D3 — criterion 1.
8. `.claude/hooks/tests/validate-handoff-schema.test.ts` — D5, D6, D7, D9 — criteria 2, 3, 5, 6.
9. `.claude/hooks/tests/pretool-skill.test.ts` — D5, D6, D8 — criteria 4, 5.
10. `.claude/docs/input-manifests.md` — closed `path_class` set gains `write-destination` with security-only semantics — D10.
11. `.claude/workflow/orchestrator/handoff-schema.md` — `path_class` bullet covers the new class — D10.
12. `.claude/workflow/orchestrator/input-manifest.md` — closed qualifier and validation sections cover the new class — D10.
13. `.claude/workflow/orchestrator/input-resolution.md` — orchestrator verify step treats destinations as security-only, still listed in `verified_inputs` — D10.
14. `.claude/workflow/orchestrator/invoke-contract.md` — invoke verify rule covers destinations — D10.
15. `.claude/hooks/checksums.json` — surgical entries for touched hook files — D10 — criterion 7.
16. No human-facing doc under `docs/` mentions `path_class`; no human doc is affected.

## Concrete verification

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` (`./` prefix required) and `bun test ./.claude/hooks/tests/pretool-skill.test.ts`; `hooks:selftest` (`--isolate`) is authoritative if shared-process ordering flakes.
- `bun run hooks:verify`, `bun run contracts:verify`, `bun run test:redirect-continuity` all exit 0.
- Stale `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` test passes; pretool artifact path recorded in the implementation report.
