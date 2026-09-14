# Implementation brief-6: repair routed subroutine input blocks (complete contract)

## 1. Goal

Every subroutine `.md` that sits on a route in its skill's `routes:` map and carries an `inputs:` block must declare the **complete effective contract for that entry** — not only the path keys the doc prose names. A subroutine `inputs:` block fully replaces the skill manifest for that entry (`validate-handoff-schema.ts:1179`, `loadSubroutineInputs(...) || skillManifest`), so any input the subroutine's execution reads but does not declare is silently dropped from validation. Plan D2 rule B; repairs the 14 failing tests in `validate-handoff-schema.test.ts`.

## 2. Acceptance criteria

1. `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 0 failures (currently 14).
2. `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` — 0 failures.
3. `bun run skills:scan` — exit 0.
4. For every routed subroutine with an `inputs:` block, the block preserves every skill-manifest entry the subroutine participates in or reads: shared `required` entries verbatim (including `path_class`, `values`, `path_pattern`, and every other field), the `variants`/`one_of` slices it participates in, optional entries its execution reads, plus its own declared path reads. Re-declared manifest keys keep the manifest's fields verbatim (no dropped `path_class`/`values`).
5. Unrouted subroutine files (not in any `routes:` list) are left as-is; their blocks are inert for validation.

## 3. Read-first

- `issues/open/evidence-input-contracts/frontmatter-evidence-inputs/plan.md` — D2 rule B
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest` :1169, `isManifestVariantActive` :679
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `loadSubroutineInputs` :140, `resolveRouteEntries` :134
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` — precedent: block declares what the subroutine reads
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` `inputs:` + `routes:` — the failing case
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — reads `deploy_action`, `build_poll_budget_seconds` from `handoff.inputs` (script-read inputs the doc prose omits)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Routed subroutine `.md` files with `inputs:` blocks (86 files; list below). For each: read the skill `SKILL.md` `inputs:`/`routes:`, determine which variant slice(s) the subroutine participates in and which inputs its execution reads (check the doc AND any `scripts/` it invokes), then make the block carry that complete contract.
- `validate-handoff-schema.test.ts` — only where a test's handoff is legitimately missing a now-required input in `verified_inputs` (precedent: `previous_phase_handoff_path` added to `verified_inputs` at :621 and :3688). Do not weaken assertions.

Routed files needing review (skill → count): test-verify 14, test-audit-technical-seo 12, admin-satellite-network-decommission 5, dev-build-astro 4, dev-cf-workers-setup 4, write-content 4, dev-cf-workers-deploy 3, dev-cf-domain-purchase 3, meta-update-skill-subroutines 3, write-satellite-publish-cadence 3, design-create-compositions 3, dev-build-redirects 3, test-audit-deliverable 1, test-audit-satellite-network 2, test-content-quality 2, write-satellite-content 2, arch-create-wireframe 2, cast-draft-changelog 2, cast-satellite-status-report 2, dev-anonymize-dom 2, dev-cf-pages-deploy 2, meta-create-blueprint 2, design-create-components 1, design-create-mockup 1, design-pick-from-pool 1, dev-lens-connector 1, write-network-link-plan 1.

## 5. Do-not, reasons and exceptions

- Do not change `resolveEffectiveInputManifest`, `loadSubroutineInputs`, or the variant resolver: locked design. Exception: none.
- Do not declare inputs the subroutine's execution does not read and does not participate in: the block is the contract for that entry, not a manifest copy. Exception: shared `required` entries and variant slices the entry participates in are carried even when the doc does not name them, because the block replaces the manifest.
- Do not weaken a manifest entry's fields when re-declaring it (no dropped `path_class`, `values`, `path_pattern`): replacement must preserve constraints. Exception: none.
- Do not add `inputs:` blocks to unrouted subroutine files for this repair. Exception: none.
- Do not edit files under `issues/` in the worktree. Exception: none.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: the block replaces the skill manifest for its entry, so under-declaring drops validation; over-declaring invents requirements. Preserve exactly the contract the entry participates in.

## 6. Ordered steps

1. Reproduce: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — capture the 14 failures.
2. For `dev-cf-workers-deploy` (the clearest case): give `prep/emit-deploy-config` the `deploy_action` required entry + `variants[deploy_action=prep]` slice + the optional entries prep reads (`build_poll_budget_seconds`, `repo_subdirectory`, `liveness_routes`, `analytics_config_path`, `subroutines`); give `phases/bring-up` the `bring_up` slice; give `phases/go-live` the `go_live` slice (incl. `confirm_cutover`). Keep each block's own path reads.
3. Repeat per skill for all routed files: read `SKILL.md` manifest + routes, map each subroutine to its variant slice(s) and script-read inputs, repair the block.
4. Where a test handoff is legitimately missing a now-required input in `verified_inputs`, add it (precedent at :621).
5. Rerun both test files + `bun run skills:scan` until green.

Advisory size: ~86 files reviewed, most already have blocks needing field completion; under 80 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`
- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts`
- `bun run skills:scan`
- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec` then `bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Both test files green with pasted output, `skills:scan` exit 0, test_changed green. Report lists each repaired file and what was added.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
