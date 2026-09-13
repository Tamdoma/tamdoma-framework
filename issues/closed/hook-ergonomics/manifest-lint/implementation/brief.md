# Implementation brief: manifest-lint

## 1. Goal

Add three manifest-lint rules to the live-manifest scan and retype four owned `type: object` manifest entries to `type: path`, so `hooks:selftest` passes with pre-existing debt catalogued in failing-when-stale allowlists. Plan decisions D1–D8 in `issues/open/hook-ergonomics/manifest-lint/plan.md` (registered checkout).

## 2. Acceptance criteria

1. The `input-manifest-vocabulary` describe rejects `type: object` on any manifest input (required and optional), rejects a subroutine-required key the owning skill marks optional, and checks each runner script's `inputs.*` read keys against the owning skill's declared keys — each rule with at least one negative fixture case and one live-tree assertion.
2. No `type: object` remains in the four named manifests; the live scan passes with allowlists carrying only pre-existing debt outside them.
3. `bun run hooks:selftest` exits 0 (B verifies; worker runs section 7 commands).

## 3. Read-first list

- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `input-manifest-vocabulary` describe ~line 1442; copy the `KNOWN_MANIFEST_DEFECTS` tripwire pattern (~1476) and extend `scanSkillManifests`/`scanSubroutineManifests`/`discoverMarkdownFiles`/`subroutineId` helpers (~1650–1727).
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillRegistry`, `getSkillInputs`.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `loadSubroutineInputs`, `resolveSubroutinePath`.
- `.claude/docs/input-manifests.md` — manifest schema.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/hook-ergonomics/manifest-lint/plan.md`.

## 4. Change list and needed interfaces

**File 1** `.claude/hooks/tests/validate-handoff-schema.test.ts` — inside `input-manifest-vocabulary`:

- Extend the scan to also walk `.claude/skills/_shared/subroutines/**/*.md` (identity `_shared/<id>`; exempt from rule 2 — no owning skill manifest).
- Add three allowlist sets; entries not observed in the live scan fail (stale tripwire), and observed non-allowlisted defects fail the rule's test.
- Three new tests, each with a synthetic negative fixture plus the live-tree assertion.

Rule 1: any `type: object` entry in required/optional/variants[].required of a skill or subroutine manifest is an error, keyed `skill[/subroutine]:key`. Allowlist `KNOWN_OBJECT_INPUT_DEFECTS` (all live object entries minus the four retyped files):

```
_shared/prep/unit-spec-generation — NONE after retype (retyped, do not list)
arch-create-analytics-config/apply/execute-api-sequence:desired_state
arch-define-entity:archetype_override
arch-differentiate-satellite-anatomy:geography
arch-discover-page-schema:geography, client, entity_intake
design-create-design-system:brand_colors, discovery_answers
design-create-mockup:asset_map
design-pick-from-pool:persona, anatomy, ledger, network_config
dev-build-astro:component_map (optional and variants.required — one entry)
dev-build-astro/phases/component-build:collection_types
dev-build-astro/phases/content-extraction:component_map
dev-build-astro/phases/image-prop-wiring:component_map
dev-build-astro/phases/page-assembly:component_map
dev-build-astro/phases/plugin-dependency-setup:component_map
dev-lens-connector/connectors/publish:gallery_presentation
meta-create-skill/phases/whole-skill-default:handoff
meta-update-skill-subroutines:context_targets
test-audit-backlink-portfolio:backlink_pull_result
test-audit-backlink-portfolio/analysis/anchor-classification:backlink_pull
test-audit-backlink-portfolio/analysis/anchor-cluster-keywords:backlink_pull
test-audit-backlink-portfolio/phases/whole-skill-analysis:handoff, backlink_pull_result
test-audit-backlink-portfolio/phases/whole-skill-pull:handoff
test-audit-backlink-portfolio/phases/whole-skill-review:handoff
test-audit-backlink-portfolio/phases/whole-skill-setup:handoff, discovery.declared_competitors
test-audit-technical-seo/phases/whole-skill-crawl:handoff
test-audit-technical-seo/phases/whole-skill-planning:handoff
test-audit-technical-seo/phases/whole-skill-setup:handoff
test-audit-technical-seo/phases/whole-skill-validation:handoff
write-network-link-plan:geography, link_payload_config, anchor_distribution, dilutor_count_range
```

Rule 2: for `prefix-name` skills only, a key in a subroutine's required/variants[].required that appears in the owning SKILL.md optional is an error, keyed `skill/subroutine:key`. Allowlist `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` — derive from `implementation/seed-a71.txt` (same dir as this brief), taking only `(skill-optional)` entries (74 keys across 52 subroutines; e.g. `test-audit-journey-strategy/*:run_path`, `dev-build-redirects/phases/*:existing_url_inventory_path`, `test-verify/verify/redirect-continuity:*`). Keys marked `(skill-undeclared)` are NOT errors under this rule.

Rule 3: for each `.ts`/`.mjs`/`.js` under a skill's `scripts/` that reads `inputs.*`, plus `_shared` scripts referenced by skill prose, extract keys matching `x.inputs.<key>`, `x.inputs['<key>']`, `Field(x.inputs, '<key>')`; each key must be declared (required+optional+variants[].required) in the owning skill's manifest. Owner = containing skill; `_shared` scripts' owner = skill whose markdown references the script path or its lib dir. Allowlist `KNOWN_RUNNER_KEY_DEFECTS` keyed `script:key` — full list in `implementation/seed-runner-keys.txt` (25 scripts; includes `_shared` libs owned by test-verify, admin-apply-framework-update, admin-satellite-network-decommission, cast-draft-changelog, cast-satellite-status-report, dev-anonymize-dom, dev-cf-workers-setup, test-audit-satellite-network, test-content-quality, test-verify). Comment on the set: entries may include producer-handoff reads static analysis cannot distinguish.

**Files 2–5** retype `type: object` → `type: path`, keep key names, adjust description to "path to":
- `.claude/skills/arch-create-analytics-config/SKILL.md` — `analytics_requirements`
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` — `analytics_requirements`
- `.claude/skills/_shared/subroutines/prep/unit-spec-generation.md` — `unit_type_map`, `shared_context`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — `word_count_targets`

**File 6** `.claude/hooks/checksums.json` — regenerate last via `bun .claude/hooks/scripts/generate-checksums.ts`.

Interfaces: existing exports suffice (`getSkillRegistry`, `getSkillInputs`, `loadSubroutineInputs`, `validateManifestStructure`). New test-local helpers inside the describe: `collectInputEntries(manifest)`, `runnerInputKeyReads(filePath)`, `runnerOwningSkill(scriptPath)`. No validator signature changes.

## 5. Do-not, reasons and exceptions

- Do not edit `.claude/hooks/validation/validate-handoff-schema.ts` — the object rule is lint-side only; a runtime rejection breaks ~10 un-owned manifests at dispatch (D2). Exception: none.
- Do not create a `test-input-manifest-vocabulary.ts` file — that name is stale; the describe lives in the owner file (D1). Exception: none.
- Do not fix allowlisted debt or retype `execute-api-sequence`'s `desired_state` — outside the four owned manifests; changes the apply-route contract. Exception: a revised brief from B.
- Do not flag `(skill-undeclared)` subroutine keys — rule 2 covers skill-optional only (D4). Exception: none.
- Do not rename input keys when retyping — key names stay to avoid route/prose blast radius (D6). Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing the change.

Restated: no validator edits, no new test file, no debt fixes, no undeclared-key flags, no key renames; scope/interface conflicts come back as a mismatch.

## 6. Ordered steps

1. `.claude/hooks/tests/validate-handoff-schema.test.ts`: add the three allowlist sets (seed data above + `implementation/seed-a71.txt`, `implementation/seed-runner-keys.txt`), the `_shared` subroutine walk, helpers, and the three tests with negative fixtures. Run the file; new tests must pass with allowlists exactly matching live debt (criterion 1).
2. Retype the four manifests (criterion 2).
3. Regenerate `checksums.json` (criterion 3 support).
4. Re-run section 7 commands; paste results into section 8.

Advisory size: ~6 files, under 30 turns.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts
AKROGON_BASE=e84cb611378bd537cb5c07c7fe352b8f66e02c21 bun run hooks:parity && bun run contracts:verify
```

The first is the targeted check for the changed test file; the second is the configured `test_changed`. B runs `bun run hooks:selftest` separately.

## 8. Done-when, evidence and report

Done when the three rules are enforced by tests with negative fixtures, the four manifests carry `type: path`, checksums are regenerated, and both section 7 commands exit 0. Limitations: allowlisted pre-existing debt is catalogued, not fixed; runner-key static analysis cannot distinguish producer-handoff reads.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
