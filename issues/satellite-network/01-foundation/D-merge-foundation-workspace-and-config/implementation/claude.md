# Position

The implementation `plan.md` for this phase is mostly empty placeholders. The real source of truth is the synthesized `planning/plan.md`, which already nails down the seven decisions, the artifact list, the schema shapes, and the slug rule. That makes the implementation phase an ordering and verification problem, not a redesign problem. Execution must: (a) sequence the foundation artifacts so each one is buildable from the prior outputs without back-tracking, (b) commit to one project-local JSON Schema validator and wire it into a callable surface so both the example validations and the bootstrap skill can use it without one-off installs, (c) treat `meta-create-skill` as a real dispatch with a real handoff JSON file rather than as a hand-wave, and (d) decide the stub-manifest question before starting any other workstream because the answer changes whether we own a `.claude/workspaces/seo/blueprints/satellite-network.md` file at all.

Two execution corrections to the brief deserve flagging up front.

**1. The `phases` field is required by `blueprint.schema.yaml`, with `min_items: 1`.** The planning plan's optional-stub language ("If a `phases` array is required for schema validity, use a single inert manual/system placeholder phase") quietly assumes a stub can pass schema validation. It can. But "single inert manual/system placeholder phase" is exactly the kind of foundation-as-final-looking artifact that Decision 7 was created to prevent. The runtime active-phase resolver fails closed on unregistered skills, so a stub with a `manual` actor + no skill is technically safe — but a stub with any future skill name is not. My read: the cost of getting this stub wrong is materially higher than the cost of leaves 02-05 not being able to run `admin-select-blueprint satellite-network`. **Recommendation: do not ship the stub manifest in this issue.** If a downstream leaf truly needs the blueprint to be selectable before Leaf 17, it can ship a one-line minimal stub via a tiny follow-up. Foundation should not pre-pay that risk.

**2. Cross-field invariants belong to the bootstrap skill, not the schema.** `sites[].length == package.size`, `site_id` enumeration `site-1`..`site-N`, and `per_site_overrides[*].site_id` referential integrity are not cleanly expressible in JSON Schema 2020-12. The synthesized brief flags this ("cross-field invariants not cleanly expressible in JSON Schema") but does not assign clear ownership in the implementation plan. They go in `admin-init-seo-network`'s validation step, not the schema. The schema enforces shape; the skill enforces consistency. This split keeps the schemas portable for any future reader (lint, docs, IDE autocomplete) while keeping the strict integrity gate in the executable owner.

Beyond those two, the planning brief is execution-ready and I do not propose to reopen any of the seven closed decisions.

# Recommended Direction

Execute in seven workstreams, sequenced as below. Workstreams that can run in parallel inside one phase are flagged.

## Phase 1 — Tooling foundation (must finish before Phase 2)

1. Add `ajv@^8` and `ajv-formats@^3` to `package.json` `dependencies`. Use `Ajv2020` (the draft 2020-12 constructor) so we don't drift to the legacy default. Run `bun install`.
2. Author `.claude/workflow/scripts/validate-json-schema.ts` as a thin shared validator. It exposes one function: `validateAgainst(schemaPath, dataPath): { ok: boolean, errors: AjvError[] }`. It is a Bun-runnable module — no compile step, no separate npm package. Both the foundation example-validation step and `admin-init-seo-network` import it.
3. Add `bun run schemas:verify` to `package.json` `scripts`. It validates every `*.example.json` under `.claude/workspaces/seo/blueprints/satellite-network/examples/` against the matching schema. Wire it into `framework:verify` so foundation regressions break CI-equivalent runs.

## Phase 2 — Foundation package skeleton (must finish before Phase 3)

1. Create `.claude/workspaces/seo/blueprints/satellite-network/`.
2. Create `schemas/`, `examples/`, `contracts/`, `per-site-template/` underneath.
3. Author `per-site-template/` directory tree with eight phase folders and a `.gitkeep` in each. The folders are an exact-name contract: `01-persona/`, `02-schema/`, `03-ia/`, `04-content/pages/`, `05-design-system/`, `06-images/pages/`, `07-build/`, `08-audit/`. Note that `04-content/pages/` and `06-images/pages/` are nested two levels — `.gitkeep` goes inside `pages/`, not the parent.
4. Confirm by `git status` that all eight `.gitkeep` files are tracked and no stray files were created under the seed-incorrect path `.claude/blueprints/satellite-network/`.

## Phase 3 — Schemas, examples, contracts (parallel within phase)

These four artifacts can be authored in any order; each is independent of the others. They must all complete before Phase 4.

1. **`schemas/pbn-network-config.schema.json`** — JSON Schema draft 2020-12. Strict closure (`additionalProperties: false`) at every object level. `_schema_version: "0.1.0"` (const). Top-level required keys per planning brief. `network_id` uses the combined slug regex (see below). `package.size` is enum `[5, 10, 15]`. `sites` is an array of objects with `additionalProperties: false`. `sites[].site_id` matches `^site-[1-9][0-9]*$`. `site_type` is enum `["fake_business", "info_or_blog", "review_or_comparison"]`. Closed-set fields elsewhere (`client.source`, infra rotation strategy, registrar, image strategy, indexing provider, deployment/hosting strategy fields) use enums per the parent seed. Defaults are inlined where the parent seed defines them.

2. **`schemas/ledger.schema.json`** — JSON Schema draft 2020-12. Strict closure. `_schema_version: "0.1.0"` (const). Network state enum is the full 13-state vocabulary (`pending | planning | building | audited | awaiting_approval | approved | deploying | live | halted | tearing_down | cooldown | archived | aborted`). Per-site state enum covers planned, building, built, audited, awaiting_approval, approved, domain_ready, deploying, live, handed_off, halted, tearing_down, archived, aborted. `phase_log[]` items require `phase`, `site_id` (nullable), `started_at`, `completed_at`, `status`, `input_hash`, `output_hash`, `deliverables`, `error` (nullable). Late-lifecycle fields (`drip_history`, `teardown`, `indexing`, `operator_intents`) ship as `null`-allowed empty objects/arrays so downstream leaves populate them without touching the top-level shape.

3. **`examples/pbn-network-config.example.json`** — fully populated 5-site fake-business HVAC network in Chicago for 2026-Q2. `network_id: "chicago-hvac-2026-q2"`. Every required field populated. Validates cleanly against the config schema. Use realistic-but-not-real values (e.g., placeholder client name, generic geography keywords).

4. **`examples/ledger.example.json`** — initial post-init ledger for the config example. `current_state: "pending"`, all five sites in `planned`, `phase_log: []`, all late-lifecycle fields as their schema-allowed empty/null shape. Validates cleanly against the ledger schema.

5. **`contracts/site-folder-ownership.json`** — array of eight entries, one per phase folder. Each entry: `folder` (e.g., `04-content/pages/`), `owner_leaf` (e.g., `04-content`), `owner_skill_name` (e.g., `dev-content-pbn-pages` — placeholder names from the parent seed; tagged as `planned: true` when the skill does not yet exist), `primary_artifacts` (filename globs), `allowed_write_globs`, `read_dependencies` (array of folder names), `notes`.

6. **`contracts/operator-intents.json`** — eight entries: `init`, `status`, `resume`, `approve`, `reject_or_halt`, `mark_handoff`, `drip`, `teardown`. Each: `intent_id`, `description`, `ledger_reads` (array of dotted ledger field paths), `ledger_writes`, `state_transitions` (array of `{from, to, scope: "network"|"site"}`), `preconditions` (array of declarative ledger predicates), `example_command` (optional, non-normative string explicitly labeled in README as illustrative).

7. **`README.md`** — single foundation README at `.claude/workspaces/seo/blueprints/satellite-network/README.md`. Documents: every artifact, the slug rule with examples, the migration policy for `_schema_version`, the rule that downstream leaves reference `intent_id` not slash-command filenames, the rule that the per-site template under `.claude/` is read-only source material and runtime writes go to `seo/satellite-network/<network_id>/<site_id>/`, and the rule that ledger control-state lives under `.spec/workspaces/seo/satellite-network/<network_id>/`.

## Phase 4 — Bootstrap skill generation (must finish before Phase 5)

1. Author the meta-create-skill handoff JSON at `.spec/workspaces/seo/handoffs/admin-init-seo-network.handoff.json`. Use `$schema: handoff-v1`. `objective` references the foundation issue. `inputs` carries `name`, `description` (40-80 words), `output-type: artifact`, `process-steps` (the eight steps from the planning brief, lightly edited for clarity), `validation-checks` (six checks from the planning brief). `outputs.log_path` points at `.spec/workspaces/seo/handoffs/admin-init-seo-network.log.json`.
2. Invoke `meta-create-skill` via the Task tool with the handoff path as the argument. Wait for completion and confirm the skill returns `DONE`.
3. Verify `.claude/skills/admin-init-seo-network/SKILL.md` exists, has the expected frontmatter (`workspace: meta`? — actually no, this is foundation bootstrap; check what `meta-create-skill` puts there and adjust if needed; expected `workspace: admin` since the prefix is `admin-`).
4. Do a directed post-generation review of the generated SKILL.md and quickref. Trim anything off-scope (no content/build/deploy/audit behavior). Add explicit references to:
   - `pbn-network-config.schema.json` and `ledger.schema.json` for shape validation
   - `site-folder-ownership.json` and `operator-intents.json` for contract registration in the initial ledger
   - `per-site-template/` as the copy source
   - `.spec/workspaces/seo/satellite-network/<network_id>/` for control state
   - `seo/satellite-network/<network_id>/<site_id>/` for site artifacts
5. Implement the cross-field invariant checks inline in the skill's process steps (or as a small helper module imported by the skill): package size vs sites count; site_id sequence; per-site override referential integrity. These are NOT in the schema.
6. Implement divergent re-init refusal: persist the post-init normalized config at `.spec/workspaces/seo/satellite-network/<network_id>/config.json`. On re-invocation, deep-equal compare the new config to the persisted one. On match, no-op with an info log. On mismatch, refuse with a structured error naming `network_id`, the existing config path, and the differing field paths.

## Phase 5 — Verification and acceptance (final)

1. `bun run schemas:verify` passes — both examples validate.
2. `bun .claude/hooks/infrastructure/skill-registry.ts manifest admin-init-seo-network` succeeds.
3. `bun run skills:scan --json` reports the new skill with no shape errors.
4. `bun run hooks:typecheck` passes.
5. `bun run framework:verify` passes end-to-end.
6. Manual smoke test: invoke `admin-init-seo-network` against `pbn-network-config.example.json`. Confirm it creates `.spec/workspaces/seo/satellite-network/chicago-hvac-2026-q2/` with `config.json` and `ledger.json`, plus `seo/satellite-network/chicago-hvac-2026-q2/site-1/` through `site-5/` each containing the eight phase folders. Re-invoke with the same config — confirm no-op. Mutate one field in a copy and re-invoke — confirm refusal with a useful error message.
7. Author a small additional ajv-based test under `.claude/hooks/tests/` (or extend `schemas:verify`) that asserts:
   - Adding an unknown top-level key to either example fails validation.
   - A malformed slug (`Chicago-HVAC-2026-Q2`, `chicago-hvac`, `chicago--hvac-2026-q2`) fails.
   - A wrong enum value for `package.size` (e.g., `7`) fails.
8. Confirm by file listing that no downstream leaf artifacts were created (no skills under `.claude/skills/` matching `dev-*-pbn-*`, `arch-*-pbn-*`, etc.).

## Combined slug regex (concrete)

The brief specifies a kebab rule plus a terminal time-token rule. Combining them into one anchored regex avoids two-pass validation in two places (schema and skill):

```
^[a-z0-9](?:[a-z0-9](?:-[a-z0-9])?){0,30}-(?:\d{4}-q[1-4]|\d{4}-(?:0[1-9]|1[0-2]))$
```

This anchors the head, forbids `--` (single hyphens between alphanumeric runs), constrains length implicitly via the run count, and forces a terminal `YYYY-qN` or `YYYY-MM` token. If this is too dense for the schema, fall back to the brief's two-step regex plus a separate `pattern` for the terminal token, but accept that the bootstrap skill must still re-check both because JSON Schema `pattern` is non-anchored in some implementations — wrap with `^...$` defensively.

# Risks

- **Ajv 2020-12 misuse.** Engineers reach for the default `new Ajv()` constructor and silently get draft-07 semantics. Mitigation: the shared validator module imports and exports only `Ajv2020`, with a one-line comment explaining why. Add a typecheck assertion that `meta` is `2020-12`.
- **Cross-field invariants drift.** Putting them in the bootstrap skill means downstream leaves that read configs cannot rely on the schema alone for integrity. Mitigation: document the split in `README.md` and require any future schema-only consumer to also call the bootstrap skill's check function (export it from a shared module the skill imports).
- **Stub manifest pressure during downstream work.** A leaf 02-05 author may try to `admin-select-blueprint satellite-network` and discover it's missing. Mitigation: the README explicitly documents "no stub yet by design" with a one-paragraph workaround (each leaf's planning phase can run without blueprint selection because the contracts are filesystem-resolvable).
- **meta-create-skill output overshooting scope.** The generator may scaffold partitioned-skill structure or boilerplate that exceeds the narrow init contract. Mitigation: Phase 4 step 4 explicitly trims. If the generator produces a partitioned skill, dispatch a second pass via `meta-update-skill-subroutines` or hand-edit to the whole-skill template form.
- **Ledger schema breadth opens too many wrong-time choices.** With 13 network states and 14 per-site states present from day one, downstream leaves may assume more is implemented than is. Mitigation: the README ledger section labels state values that have no implementation yet ("registered for downstream leaves; not produced by foundation tooling").
- **Path collisions across `seo` blueprints.** Even with `seo/satellite-network/<network_id>/` as the artifact root, a future `seo` blueprint might collide on `seo/<something>/<id>/`. Mitigation: the README ownership section reserves the `seo/satellite-network/` namespace explicitly and notes that future seo blueprints must namespace under their own slug.
- **`additionalProperties: false` on every object level is easy to miss.** The schemas have ~10 nested object types each. Mitigation: add a small audit script to `schemas:verify` that walks the schema AST and asserts every `type: object` carries `additionalProperties: false` (or the explicit value `true` if a specific exception is needed and documented in a comment).
- **Slug regex pathological inputs.** The combined regex is non-trivial; a malformed input could exhibit catastrophic backtracking on some engines. Mitigation: keep the regex linear (no nested quantifiers without a fixed bound) — the form above is bounded by `{0,30}` so backtracking is bounded.
- **Re-init divergence comparison ambiguity.** Whitespace, key order, or trailing-comma differences in JSON should not count as divergence. Mitigation: persisted config is normalized (sorted keys, no whitespace) before comparison; comparison is on parsed objects via deep-equal, not string match.
- **Worktree-vs-main path drift.** All implementation happens in this worktree; nothing should leak to main. Mitigation: planning's worktree rule is already handled by the workflow; no action item, just a reminder during Phase 5.

# Simpler Alternative

Cut Phase 1 entirely: ship the schemas as documentation, skip Ajv, validate examples by hand-eyeballing.

Pros: zero new dependency. Foundation completes in fewer steps.

Cons: `examples/*.example.json` regressions are silent. The bootstrap skill cannot validate config or ledger writes. Acceptance criterion "config and ledger schemas validate their reference examples" becomes operator-asserted rather than executable. Every downstream leaf then either reinvents validation locally or skips it, both of which defeat the contract-freeze purpose of foundation.

I do not recommend this. The cost of adding ajv (one dependency, one ~50-line wrapper) is materially smaller than the cost of foundation contracts that cannot be machine-verified.

A second simpler alternative would be: drop the cross-field invariant checks from the bootstrap skill in v1, accept that examples are manually constructed, and let drift surface during downstream implementation. Same anti-recommendation: the planning acceptance criteria explicitly require rejecting package/site count mismatches and override references to unknown `site_id`. Cutting this violates the contract.

# Checklist

## Phase 1 — Tooling

- [ ] Add `ajv@^8` and `ajv-formats@^3` to `package.json` `dependencies`.
- [ ] Run `bun install`; commit `bun.lock` change.
- [ ] Author `.claude/workflow/scripts/validate-json-schema.ts` exporting `validateAgainst(schemaPath, dataPath)` using `Ajv2020`.
- [ ] Add `schemas:verify` script in `package.json`.
- [ ] Wire `schemas:verify` into `framework:verify`.
- [ ] Confirm `bun run hooks:typecheck` still passes after the validator module is added.

## Phase 2 — Skeleton

- [ ] Create `.claude/workspaces/seo/blueprints/satellite-network/`.
- [ ] Create `schemas/`, `examples/`, `contracts/`, `per-site-template/`.
- [ ] Author all eight `.gitkeep` files in the per-site template, including the nested ones under `04-content/pages/.gitkeep` and `06-images/pages/.gitkeep`.
- [ ] Confirm via `git status` that all eight are tracked.
- [ ] Confirm no files exist under the seed-wrong path `.claude/blueprints/satellite-network/`.

## Phase 3 — Artifacts

- [ ] `schemas/pbn-network-config.schema.json` authored, draft 2020-12, strict closure, all required keys, slug regex, all enums per the parent seed.
- [ ] `schemas/ledger.schema.json` authored, draft 2020-12, strict closure, full state enums, `phase_log[]` with hash fields, late-lifecycle fields nullable.
- [ ] `examples/pbn-network-config.example.json` authored as 5-site Chicago HVAC 2026-Q2 network.
- [ ] `examples/ledger.example.json` authored as the matching initial ledger.
- [ ] `contracts/site-folder-ownership.json` authored with eight entries.
- [ ] `contracts/operator-intents.json` authored with eight entries.
- [ ] `README.md` authored covering all artifacts, slug rule, migration policy, intent-id reference rule, template read-only rule, ownership map rule, and explicit "no stub manifest" rationale.
- [ ] `bun run schemas:verify` passes locally.
- [ ] Add the schema-walker audit assertion that every `type: object` carries `additionalProperties: false`.
- [ ] Add the negative-test assertions (extra key, malformed slug, wrong enum) under `.claude/hooks/tests/` or as part of `schemas:verify`.

## Phase 4 — Bootstrap skill

- [ ] Author the handoff JSON at `.spec/workspaces/seo/handoffs/admin-init-seo-network.handoff.json`.
- [ ] Validate the handoff JSON against `handoff-schema.md` shape (manual or via the existing handoff validator).
- [ ] Invoke `meta-create-skill` via Task tool with the handoff path argument.
- [ ] Confirm `.claude/skills/admin-init-seo-network/SKILL.md` exists.
- [ ] Confirm `.claude/skills/admin-init-seo-network/kit/quickref.md` exists.
- [ ] Confirm placeholder text is absent in generated files.
- [ ] Post-edit the generated SKILL.md to add explicit references to foundation schemas/contracts/template paths.
- [ ] Implement cross-field invariant checks (sites count, site_id sequence, override referential integrity).
- [ ] Implement divergent re-init refusal with normalized config persistence.
- [ ] Verify the skill is narrow: no content/build/deploy/audit/status/drip/teardown behavior.
- [ ] Run `bun .claude/hooks/infrastructure/skill-registry.ts manifest admin-init-seo-network`.

## Phase 5 — Verification

- [ ] `bun run schemas:verify` passes.
- [ ] `bun run skills:scan --json` shows the new skill, no shape errors.
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run framework:verify` passes.
- [ ] Smoke test: init the example network, verify control-state and artifact directory trees.
- [ ] Smoke test: re-init with identical config — confirm no-op.
- [ ] Smoke test: re-init with mutated config — confirm structured refusal.
- [ ] Confirm no downstream leaf skills exist under `.claude/skills/` matching pbn/satellite-network domain prefixes (other than `admin-init-seo-network` itself).
- [ ] Confirm no `.claude/workspaces/seo/blueprints/satellite-network.md` was created (planning's preferred no-stub outcome).
- [ ] Confirm acceptance criteria from `planning/plan.md` line by line.

## Preservation constraints

- [ ] Do not modify existing `seo` blueprints (`backlink-portfolio-audit.md`, `technical-seo-audit.md`).
- [ ] Do not modify `admin-activate-workspace`, `admin-select-blueprint`, or any existing admin/meta skill.
- [ ] Do not author files under `.claude/blueprints/` (the seed's wrong path).
- [ ] Do not author files under `.spec/workspaces/seo/orchestrator/` (would collide with sibling blueprints).
- [ ] Do not embed slash-command filenames in any foundation artifact other than the `example_command` non-normative field of `operator-intents.json`.
- [ ] Do not author `.claude/commands/pbn/` files in this issue — that surface is owned by Leaf 17.

## Rebuttal Addendum

Codex's independent implementation position is sound and largely converges with mine on the load-bearing decisions. There are no real forks for the user — every difference is one position being more concrete than the other on a shared direction. Codex is right and I yield on three points I missed. I am sharper than Codex on five points and hold those positions. The remaining items are mutual agreement that synthesis can lock without further debate.

I read only Codex's independent position. Codex's `## Rebuttal Addendum` is still pending and was not consulted.

### Where Codex is right and I yield

**1. Smoke-test cleanup discipline is a real gap in my plan.**

Codex correctly identifies that `seo/` is a project-root artifact path that, unlike `.spec/`, is not in `.gitignore`. My Phase 5 smoke test ("Manual smoke test: invoke `admin-init-seo-network` against `pbn-network-config.example.json`...") creates `seo/satellite-network/chicago-hvac-2026-q2/site-1/...site-5/` with eight phase folders each — 40 directories of real artifact output that, if not cleaned, become permanent fixture noise in the framework repo. Worse, the same mess appears under `.spec/workspaces/seo/satellite-network/chicago-hvac-2026-q2/` for control state. My checklist did not address this and would have produced a dirty working tree on every smoke-test run.

Codex's mitigation is correct and I adopt it: the smoke test uses an explicitly disposable `network_id` (e.g., `smoketest-disposable-<random>-2026-q2`) and the test script removes both roots after assertions. The example config (`chicago-hvac-2026-q2`) stays as a static fixture that is never actually run through `admin-init-seo-network` in foundation; it is only validated against the schema. This separates "schema validation of an example config" (safe, repeatable, no side effects) from "executable smoke test of the bootstrap skill" (creates real files, must clean up).

Synthesis should adopt: (a) `examples/pbn-network-config.example.json` is schema-validated only, never run through `admin-init-seo-network` in foundation; (b) the smoke test uses a disposable `network_id` and a test runner that removes both `.spec/workspaces/seo/satellite-network/<smoketest-id>/` and `seo/satellite-network/<smoketest-id>/` after assertions.

**2. Rewriting `implementation/plan.md` before execution is a procedural step I omitted.**

Codex's first Recommended Direction item — "Rewrite `implementation/plan.md` into an execution-grade plan before coding" — is a workflow discipline point I treated as implicit. The consult-issue workflow expects `implementation/plan.md` to be the canonical execution brief after synthesis. I assumed the synthesized planning brief plus my consultant file were sufficient, but procedurally the synthesis pass should produce a rewritten `implementation/plan.md` that downstream `implement-issue` invocation can consume directly without cross-referencing two files.

Synthesis should adopt: the synthesizer rewrites `implementation/plan.md` to inherit the planning intent snapshot, the seven planning decisions verbatim, the merged execution sequence (my five phases with Codex's smoke-test cleanup), and the merged checklist. The two consultant files remain history; the rewritten `plan.md` is the execution contract.

**3. Grep audit for stale/wrong paths during verification.**

My checklist confirms "no files exist under the seed-wrong path `.claude/blueprints/satellite-network/`" but does not check for the second class of seed-wrong paths Codex flags: `.spec/workspaces/seo/deliverables/seo/satellite-network/` and `.spec/workspaces/seo/deliverables/satellite-network/`. The `deliverables/...` path was the user's pre-correction artifact root, and a careless implementation could resurrect it inside the bootstrap skill's logic.

Synthesis should adopt: the verification step explicitly greps the bootstrap skill's generated SKILL.md and any helper scripts for the strings `.spec/workspaces/seo/deliverables/seo/satellite-network`, `.spec/workspaces/seo/deliverables/satellite-network`, `.spec/workspaces/seo/orchestrator/`, and `.claude/blueprints/satellite-network/`. Any hit fails the implementation phase.

### Where I am sharper than Codex and hold position

**1. Ajv version and constructor must be specified, not "likely ajv".**

Codex's Recommended Direction item 3 says "Add project-local JSON Schema validation support, likely `ajv`, in `package.json`/lockfile rather than a global install." This phrasing leaves the version and constructor open. The default `new Ajv()` constructor uses draft-07 semantics and silently accepts 2020-12 schemas with the wrong meta-schema, which corrupts validation in ways that only surface on edge cases (e.g., `prefixItems` parsing differs between drafts). Without committing to `Ajv2020` (the named constructor for draft 2020-12), implementation hits a real bug trap.

Synthesis should adopt my specific commit: `ajv@^8` + `ajv-formats@^3` (for `format` keyword support — `date-time`, `uri`, `email`), import `Ajv2020` from `ajv/dist/2020`, and add a typecheck assertion that the meta-schema URI is `https://json-schema.org/draft/2020-12/schema`.

**2. The combined slug regex is a concrete deliverable, not a TODO.**

Codex documents the slug rule conceptually ("network_id slug rule with terminal time token") but does not write the regex. The combined regex is gnarly enough that anyone reaching for it at implementation time could produce a backtracking-pathological version. I wrote an anchored, bounded form:

```
^[a-z0-9](?:[a-z0-9](?:-[a-z0-9])?){0,30}-(?:\d{4}-q[1-4]|\d{4}-(?:0[1-9]|1[0-2]))$
```

The `{0,30}` bound prevents catastrophic backtracking. The terminal alternation forces `YYYY-qN` or `YYYY-MM`. Anchors are explicit because some JSON Schema implementations leave `pattern` non-anchored.

Synthesis should adopt this regex (or an equivalent with the same backtracking bound and anchored form) verbatim in both the schema and the bootstrap skill's pre-validation step, so the two enforcement points cannot drift.

**3. `additionalProperties: false` audit walker is a real defense, not boilerplate.**

Codex's Risk #4 mitigation says "close every object with `additionalProperties: false`" but does not propose how to verify it. With ~10 nested object types per schema (config has client, geography, infra, deployment, operational_toggles, page_anatomy, link_payload, sites items, per_site_overrides items, site_type_mix; ledger has sites items, phase_log items, drip_history items, teardown, indexing, operator_intents, etc.), the constraint is easy to miss at one level and impossible to detect in review without tooling.

Synthesis should adopt: `schemas:verify` walks each schema's AST and asserts that every `type: object` (including `properties.<key>` of type object, `items` of type object, `$defs` entries of type object) carries an explicit `additionalProperties` value (false by default; an explicit `true` allowed only with a sibling `description` documenting why). This catches drift mechanically.

**4. Normalized config comparison for divergent re-init.**

Codex's Checklist line "refuses divergent config with `network_id`, existing config path, and differing fields in the error context" specifies the error context but not the comparison method. String-equality on JSON files false-positives on whitespace, key order, or trailing commas; the operator gets a refusal for a config that is semantically identical. Conversely, naive `JSON.stringify` comparison misses semantic equivalence under different key orders.

Synthesis should adopt: persisted config under `.spec/workspaces/seo/satellite-network/<network_id>/config.json` is normalized (sorted keys, two-space indent, trailing newline) at write time. Re-init parses both the new and persisted configs, performs deep-equal on the parsed object trees, and on mismatch produces a structured diff naming the field paths that differ. This avoids both false-positive and false-negative comparisons.

**5. Negative-test assertions for the schema validator.**

Codex's verification step is "Run contract validation for schemas, examples, ownership map, and operator intents" — positive tests only. Positive tests confirm the example validates; they do not confirm the schema rejects invalid input. A schema that accepts the example AND accepts everything else is a useless schema.

Synthesis should adopt: `schemas:verify` runs at least three negative-test assertions per schema: extra top-level key fails, malformed slug fails (test all four invalid forms — wrong case `Chicago-...`, missing time token `chicago-hvac`, double hyphen `chicago--hvac-2026-q2`, wrong time-token format `chicago-hvac-2026q2`), wrong enum value fails (e.g., `package.size: 7`). These are cheap to write and catch the most common schema-bugs (forgotten `additionalProperties: false`, regex anchor errors, enum typos).

### Where we already agree (lock in synthesis)

These are not forks. Synthesis can adopt them without further debate:

- **Two-root path discipline** explicitly preserved: control state at `.spec/workspaces/seo/satellite-network/<network_id>/`, artifacts at `seo/satellite-network/<network_id>/<site_id>/`. Both positions emphasize this; Codex frames it as the highest-risk detail and that framing is correct.
- **Project-local validator, not global install.** Both positions; my Ajv specificity is an addition, not a disagreement.
- **Generate `admin-init-seo-network` via `meta-create-skill`, not hand-author.** Both positions, identical.
- **Post-generation review of the SKILL.md to point at foundation artifacts.** Both positions, identical. Codex frames this as "Enrich the generated skill only where necessary"; I frame it as "Post-edit the generated SKILL.md". Same step.
- **No temporary blueprint stub by default.** Both positions converge. My added evidence — `blueprint.schema.yaml` requires `phases` with `min_items: 1`, which forces any stub to contain a phase entry, which contradicts Decision 7 — strengthens the rationale Codex already had. Synthesis adopts no-stub firmly.
- **Cross-field invariants in the bootstrap skill, not the schema.** Both positions, identical.
- **All eight `.gitkeep` markers under `per-site-template/`.** Both positions, identical.
- **Verification chain: schemas:verify equivalent + skill registry manifest + skills:scan + hooks:typecheck + framework:verify.** Both positions cover the same checks.
- **Skill scope discipline: no content/build/deploy/audit/status/drip/teardown behavior.** Both positions, identical.

### Net effect on the synthesized implementation plan

If synthesis adopts the rebuttal-merged path, the implementation plan should:

1. Open with the inherited intent snapshot from planning, the seven planning decisions verbatim, and explicit two-root path discipline as the single highest-risk constraint.
2. Sequence execution as five phases: tooling foundation (Ajv 2020 + shared validator + `schemas:verify`) → package skeleton + per-site template → schemas/examples/contracts/README in parallel → bootstrap skill via real `meta-create-skill` handoff JSON → verification with three smoke tests.
3. Specify Ajv 8.x with the `Ajv2020` constructor, the combined slug regex, the schema-walker `additionalProperties: false` audit, normalized config comparison for divergent re-init, and negative-test assertions in `schemas:verify`.
4. Adopt Codex's smoke-test cleanup discipline: disposable `network_id`, both-root cleanup after assertions; `examples/pbn-network-config.example.json` is schema-validated only and never run through the bootstrap skill in foundation.
5. Adopt Codex's grep audit for stale paths (`.spec/workspaces/seo/deliverables/...`, `.spec/workspaces/seo/orchestrator/`, `.claude/blueprints/satellite-network/`) as part of verification.
6. Adopt Codex's procedural discipline: synthesis rewrites `implementation/plan.md` to be the canonical execution contract that downstream `implement-issue` consumes directly.

The implementation phase has no remaining user-choice fork. Synthesis can proceed without escalation.

## Synthesis Revision Addendum

This addendum is forward-only history. The Position, Recommended Direction, Risks, Simpler Alternative, Checklist, and Rebuttal Addendum sections above remain immutable. They describe the consultant's reasoning at the time each pass was written.

After the implementation synthesis closed and produced a five-phase / fourteen-deliverable execution plan (tooling foundation with Ajv 2020 + shared validator + `schemas:verify` integration, package skeleton, schemas/examples/contracts/README, bootstrap skill via `meta-create-skill` handoff, verification with smoke test and grep audit), the user surfaced the framework-pattern mismatch on the planning side and chose Option A: blueprint manifests stay one markdown file (Leaf 17's output via `meta-create-blueprint`), and foundation contract artifacts move to a sibling umbrella folder at `.claude/workspaces/seo/satellite-network/`. A series-wide cross-reference audit confirmed that the bootstrap skill `admin-init-seo-network`, the two JSON contract files (`operator-intents.json`, `site-folder-ownership.json`), the Ajv dependency, the validator wrapper, and the blueprint-local verifier/smoke scripts had **zero references** in any of leaves 02-17, while schemas and the per-site template are load-bearing in 6+ leaves.

The implementation plan was rewritten in place from a five-phase / fourteen-deliverable shape to a three-phase / six-deliverable shape:

- **Phase 1** (foundation umbrella skeleton) — create `.claude/workspaces/seo/satellite-network/` with `schemas/`, `examples/`, `per-site-template/`; ship the eight `.gitkeep` markers.
- **Phase 2** (schemas, examples, README) — direct-author the two schemas, the two reference examples, and the README.
- **Phase 3** (verification) — one-off schema/example validation, regression checks on `hooks:typecheck` and `framework:verify`, and confirmation that no out-of-scope files were created.

This consultant's load-bearing contributions to the original synthesis are mostly preserved or rendered moot:

- **Slug rule as four named anchored predicates** is preserved verbatim in the schema's `allOf` block and in the README. The combined regex this consultant originally proposed was already yielded to in the rebuttal round; the four-predicate form survives.
- **`additionalProperties: false` discipline** is preserved as a manual review item at Phase 2. The schema-walker AST audit this consultant proposed becomes moot because no walker is committed; with only six artifacts and two schemas in the issue, line-by-line review is sufficient.
- **Negative-test assertions** become moot because no committed verifier runs them. Schema rejection of extra keys, malformed slugs, and wrong enum values is verified by reading the schema (the four anchored predicates plus `additionalProperties: false` are inspectable by eye), not by an automated negative-test script.
- **Normalized config comparison for divergent re-init** is rendered moot because no bootstrap skill is generated. If the responsibility resurfaces in Leaf 17 phase 1, the deep-equal-on-parsed-objects design this consultant proposed remains the right shape.
- **Ajv 2020 specificity** (the `Ajv2020` constructor) is rendered moot because no validator is committed and no Ajv dependency is added. If a future leaf needs runtime schema validation, the same draft-2020-12 specificity applies.
- **Cross-field invariants split (schema enforces shape, skill enforces consistency)** is preserved as documentation: the schema enforces shape; the README documents the init-time invariants (sites length equals package.size, site_id values exactly `site-1..N`, per_site_overrides references valid) that Leaf 17 phase 1 inherits as init-time checks, matching the existing `backlink-preflight` precedent.
- **Smoke-test cleanup discipline** (yielded to Codex in the rebuttal round) is rendered moot because no smoke test is committed.
- **Grep audit for stale paths** (yielded to Codex) is rendered moot because no skill code or helper modules are committed; the only place stale paths could appear in this issue is the README, and the README is reviewed for path discipline at Phase 2.
- **Two-root path discipline** is preserved as the README's central convention.

The phase state stays at `I-synth`. This revision is a user-driven correction of synthesis wording, not a fresh rebuttal round; no new rebuttal-of-rebuttal pass was opened.

## Addendum Log

- Initial independent implementation position written from `implementation/plan.md` (mostly placeholders) and the synthesized `planning/plan.md`. `implementation/codex.md` was not read. Repo facts cross-checked: existing `seo` blueprint frontmatter shape (`backlink-portfolio-audit.md`), `blueprint.schema.yaml` (`phases` required, `min_items: 1`), `meta-create-skill/SKILL.md` (handoff JSON path argument, required inputs, output-type contract), and `package.json` (no current Ajv; `framework:verify` composition).
- Rebuttal addendum written after reading `implementation/codex.md`'s independent position only (lines 1-97). Codex's `## Rebuttal Addendum` was still pending and was not read.
- Synthesis revision addendum written after the user surfaced the framework-pattern mismatch and chose Option A. The implementation plan was rewritten from five phases / fourteen deliverables to three phases / six deliverables, dropping the bootstrap skill, the JSON contract files, the Ajv dependency, the validator wrapper, the blueprint-local verifier, and the smoke test. Earlier independent position and rebuttal preserved as immutable history.
