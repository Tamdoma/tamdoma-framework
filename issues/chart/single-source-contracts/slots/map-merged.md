# Merged map: single-source-contracts

Sources: map-A.md, map-B.md, map-C.md, map-D.md, map-E.md (all blind, head `d96cde15e4`). Tags name the slots that wrote the line. The maps carry each seat's per-fork pick, rejected options, evidence and pitfalls, so they serve as the blind fork notes for the forks below.

## Reproduction at head

- None of the ten seeds is fixed at head (A,B,C,D,E).
- #636 reproduces: `emdash-env.template:3-6` says append to `.env.example` and fill values; 11 non-empty placeholders; real `parseExampleKeys` rejects line 20 (B). The template is a second copy of `.env.example:20-53` (A,B,C,D,E). Only readers: `emdash-profile.ts:139` hint and the literal pin `deploy-core.test.ts:6432-6446` "all eight env names" (A,B,C,D,E); the hint is pinned again at `emdash-profile.test.ts:460,557` (A,B,C,D).
- #637 reproduces: no `.env.example` row; `validators:verify-secret-env-index` exits 0 (B,C,D). Read via private `readEnvValue` (`admin-session.ts:59,345`), written beside `EMDASH_TOKEN` in one `upsertEnvValues` call (`setup-claim.playwright.ts:286-289`) into `<projectRoot>/.env` (`launch-core.ts:448,758`) (B,C). `EMDASH_TOKEN` is listed through `FRAMEWORK_DEFAULT_SECRET_NAMES` (`secret-env/index.ts:30-33`) (A,B,C,D,E). The passkey is never passed to `registerSecret`, so `redact()` cannot mask it (C). `admin-session.ts:14-15,56` default comment says `./.emdash-client.env (never <cwd>/.env)`, contradicting launch (B,C).
- #637 sibling escapes: `EMDASH_FLEET_FILE` (`run-register.ts:78`, documented at `admin-emdash-fleet/SKILL.md:61,84`, a file path not a secret) (A,B,C,D,E); `TAMDOMA_LEDGER_CF_ACCOUNT_ID`, `TAMDOMA_LEDGER_D1_TOKEN` (`hosting-ledger/index.ts:74-75`) and dynamic `CF_<acct8>_API_TOKEN` (C). Env names read outside `resolveSecret`: 109-177 distinct, most test knobs (D,E).
- #638 reproduces at `.env.example:65`; code confirms 9 commands call `exchangeLensPartnerSession`, including `partner.ts:11`, `refresh-mockup-host.ts:13` (B,C,D). Pointer to the README already on `:64` (A,B,D). Portal sibling `.env.example:73-74` not checked against code (A). `dev-lens-connector/subroutines/connectors/provision.md:32` holds a third per-command key table, not compared (D).
- #639 reproduces at `.env.example:25`; names come only from explicit `*_env` fields (`env-resolver.ts:6-14`, `emdash-profile.ts:147`); no label derivation in code (A,B,C,D,E).
- #642 reproduces: `verify-mockup-fidelity.js:67-71` 12 roles, membership test `:467`; contract `:196` has `hero` (A,B,C,D,E). Fixture run with `consumes_shape: ["hero"]` exits 1 with the seed's error (C). Contract file has no imports and a Bun `require` of a `.ts` file has precedent (`check-extracted-entries.js:81`); all invocations use `bun` (`fidelity-gate.md:78,95`) (C,D). Existing CJS babel reader `section-contract.js` `loadSectionShapeContract` (A,C,E); it needs `@babel/parser`, which a consumer site cwd may lack (`LESSONS.md:123`) (C). `scan-section-shape-alignment.ts` reads the source and owns the same error family, but runs on framework fixtures in `sections:scan`, not on a client's component map at build time (B,E). That scanner pins `SECTION_SHAPE_VOCABULARY.length === 13` at `:323-325` (B). Prose role copies: `section-shape-contract.md` (drifted on `cta`/`hero` required fields and `link` roles) (C,D), `design-create-compositions/kit/contracts.md:207-220` (D), `template-composition.md:134` (10 of 13, stale) (D).
- #653 reproduces: three identical synopses with `<json>`; resolver says `<json-file>` and reads files (`:1216,1244,1284-1287`) (A,B,C,D,E). Live repro gives ENOENT (B,C,E). `handoff-resolver.test.ts:1093-1114` pins `[--project <name>]` in all three runbooks (C). Unknown resolver flags are stored silently (`:1262`) (D). `invoke-contract.md` is edited by `walk-rewind` and `accepted-residue-close` in merge (C).
- #663 reproduces in part: with `[workspace]`→`website`, the project-level `manifest.yaml` is allowed (admitted by `1fd31c4455`, `validate-spec-path.ts:273-274`) and `_batch-assignments.yaml` is blocked "Malformed structured context path"; with `workspaces/website` all three block (B,C,D,E). No live skill uses the template shape (A,B,C,D,E). A third copy sits in `whole-skill-default.md:378-381`, the procedure meta-create-skill runs (C). Templates also teach removed `deliverable_path` and `subroutines:` (C). `unit-execution-lanes.test.ts` already runs every live SKILL.md pattern through `decideSpecPath` and cannot see templates (B,D,E). Template stock: `_template/SKILL.md` 396, `kit/skill-template.md` 252, `kit/partitioned-skill-template.md` 325 lines, 20-30% line overlap (A,C,D).
- #664 reproduces for `admin-satellite-republish` (A,B,C,D,E). `admin-satellite-network-decommission` is a handoff worker with no `user-invocable: true` and alias `admin-pbn-network-teardown`; adding it would fail `:447` and `:269` (B,C,D). E counts it in. The registry is filesystem-derived, so the existence checks are tautological once derived (D,E). Other hand lists: `render-network-header.ts:7-19` (12, has republish), `runbook.md:32-43`, `admin-satellite-help/SKILL.md:30-41` (12), its `:8` description (10) (B,C,D).
- #666 reproduces: 14 `when: {subroutines}` variants in `write-content` (6), `dev-build-astro` (7), `design-create-design-system` (1, missed by the seed) (A,B,C,D,E). C adds 9 `when: {target: connectors/...}` in `dev-lens-connector/SKILL.md:18-114` (A checked: the body at `:172` says never use a singular target field, while `:179` tells the model to read "per-target required inputs listed in frontmatter") and 2 `when: {mode: codebase}` in `test-audit-technical-seo/subroutines/validation/{content-cluster-validation,ecommerce-seo-validation}.md:104-109`, where `mode` resolves to `handoff.mode` (`blueprint|direct`), so `codebase_path` loses its only `type: path` declaration if deleted naively (C). Every subroutine named in the dead variants declares the same inputs in its own front matter (A,C). Receiving manifest is the first route entry's inputs, else the skill manifest (`subroutine-registry.ts:294-305`) (B,C). `validate-producer-consumer-bindings.ts:385-392` uses each variant as an "undetermined" branch for static producer proofs (D). Three variant matchers: `handoff-resolver.ts:155-163`, `validate-handoff-schema.ts:691-696,714-719`, `validate-producer-consumer-bindings.ts:487` (A,D). Manifest validation checks only that `when` is an object (`validate-handoff-schema.ts:507-527`) (E).
- #667 reproduces and is wide: 43-45 tables, 473-526 rows; 164 of 350 comparable rows omit a required key, 129 name tokens not in `inputs:`; 143 rows describe subroutines with no `inputs:` (C,D). Outputs leak into the inputs column (C,E). No code reads the column: `scan-skill-shape.ts` `parseCatalogTable` reads only `id` (B,C,D,E). Columns are optional by `skill-table.md:120`, `skill-shape-contract.md:23`, `common-boilerplate.md:112-114` (A,B,C). Producers of the column: `_template/SKILL.md:182`, `kit/skill-template.md:87`, `kit/partitioned-skill-template.md:98`, `whole-skill-default.md:397-400`, the updater `skill-table.md:86,108,120` (A,B,C).

## Mechanisms

- Prose or table copy of a machine contract with no reader: #636, #638, #639, #653, #663, #667 (A,B,C,D,E).
- Checker or test with its own copy of a list code owns: #642, #664 (A,B,C,D,E).
- Name index fed by collectors that miss a read path: #637 (A,B,C,D,E). B frames it as a scope decision for `.env.example`, not a collector gap.
- Dead condition on a removed field: #666 (A,B,D,E). C groups #666 with #667 as parent SKILL.md restating subroutine-owned manifests.

## Systems view

- Stocks: listed per seed above (A,B,C,D,E).
- Flow in: each contract change makes N stale copies; flow out: none except a seed after harm (A,C,D,E).
- R1 copy accretion through templates and docs (A,C,D,E). R2 a drift becomes a lesson or a sync check that is itself a copy (`deploy-core.test.ts:6432`, `handoff-resolver.test.ts:1093`) (A,C,D). R3 pass by tautology: a hand subset of a filesystem-derived registry can only under-test (D,E). B1 the env index verifier works and only balances names entering through its collectors (A,D,E). B2 residue acceptance relieves #642's pain so the stale checker stays (D).
- Rule proposed: a second statement of a contract stays only if a program reads or writes it (D); every cut names what still catches the failure (A,B,C,D,E).

## Forks (options with tags, pick tags, cost)

- F1 emdash-env.template: delete it, delete its pin test, repoint the hint and its two message tests, fix `.env.example:25` to say names come from each account's `*_env` fields (A,B,C,D,E). Rewrite in place (none).
- F2 `EMDASH_ADMIN_PASSKEY`: declare in `FRAMEWORK_DEFAULT_SECRET_NAMES` and add a `.env.example` row worded like the token row (A,C,D,E); also `registerSecret` the value for redaction (C). Narrow `.env.example:1` to an operator setup sheet and leave machine-written client values out (B). Widen the collector to `readEnvValue`/`process.env` reads (none; 109-177 names, an allowlist would be a new copy). `EMDASH_FLEET_FILE`: a path documented at its reader, not a secret row (B,D,E question); C asks to narrow the `.env.example:1` claim for ledger and pool tokens.
- F3 Lens consumer list: delete it and keep the README pointer (A,B,D,E); C prefers a complete five-group line to keep dataforseo-integration's "quick how-to" rule.
- F4 #642 role source: Bun `require` of the `.ts` contract by `__dirname` path (C,D); existing `loadSectionShapeContract` (A,E); "shared lookup with own-key membership" `SECTION_SHAPE_BY_ROLE` (B). Remove the scanner's length-13 pin (B). Reconcile `section-shape-contract.md` (C). Fix `template-composition.md:134` (D). Good case passes, bad role fails (A,B,C,D,E).
- F5 #653 one synopsis: in `handoff-drafting.md` (A,B,C) or `invoke-contract.md` (D,E); rewrite the 3-file pin test (C); make the reader name `<json-file>` on inline JSON (C). Accept inline JSON (none).
- F6 #663 templates: fix the patterns only (A,D); fix all three surfaces including `whole-skill-default.md` plus retired `deliverable_path`/`subroutines:` (C); replace concrete pairs with a reference to a tested live skill (B); extend `unit-execution-lanes.test.ts` to read templates (E; D calls it a scraper refused by 3a). Collapse the templates into one: fog/recorded (A,D).
- F7 #664: derive the set from the registry, filtered to user-invocable `admin-satellite-*` (B,C,D); all 13 folders with frontmatter aliases (E). Delete tautological existence assertions and keep a two-way header-vs-registry check (B,D). Add republish to the help description (C).
- F8 #666: delete the 14 `subroutines` variants (A,B,D,E) or all 25 including `target` and `mode: codebase`, moving `codebase_path` to `optional` (C). Add a manifest rule rejecting a `when` key that is neither a declared input nor a handoff field (E; C optional; A,B,D no under 3a). Record bindings-validator proofs before and after (D). Re-key on `route` (none).
- F9 #667: delete `key inputs` and `key outputs` in all tables and producers (C,D); delete `key inputs` only, leave outputs unless A includes (B); inputs plus decide outputs (E); A: both. Sync or generate (none).
- F10 Lessons: each removal leaf states its mechanism is gone (D); leaves should not hand-edit `LESSONS.md`, the `learn-issues` sweep owns it (C, citing agent-latitude Pending steps).

## Pitfalls

- Literal pins block copy deletion: `deploy-core.test.ts:6432`, `emdash-profile.test.ts:460,557`, `handoff-resolver.test.ts:1093-1114`, scanner length 13 (A,B,C,D). Removed by deleting or rewriting them in the owning leaf (4a).
- Consumer cwd module resolution for the fidelity gate: resolve the contract relative to `__dirname` and prove it from a temp cwd outside the repo (B,C).
- Deleting dead variants can drop static binding proofs and `codebase_path`'s path type (C,D). Removed by a recorded before/after bindings run and moving `codebase_path` to `optional`.
- `dev-build-astro/SKILL.md` is at 498 of 500 lines and `redirect-rebuild-route` edits it in merge (C,D).
- `.env.example` is release-owned; edits reach clients only through framework release (A,D,E). The #642 fix reaches Korvat only after its next framework update (D,E).
- Line citations in seeds and lessons are stale; briefs cite symbols (D).
- Scope creep into "scan all env reads" or "merge all templates" (D).

## Split proposals

- A: 4 leaves (env, list reads, doc copies, dead variants). B: 8 decisions/leaves. C: 6 (env, section shape, resolver, templates, satellite, subroutine manifests #666+#667). D: 6 (role list, satellite, env, doc pointers #653+#663, dead variants, catalog columns). E: 8 (fidelity, env docs, secret names, resolver, dead variants, templates, satellite, catalog).
- Order: #642 first, it blocks client builds (B,D,E). No real dependency anywhere (A,B,C,D,E); file overlaps only (#663/#667 templates, #666/#667 SKILL.md, #653 invoke-contract with merge-queue leaves).

## Points where slots differ

- #637 scope of `.env.example` (B vs A,C,D,E).
- #642 reading method (C,D require; A,E babel reader; B lookup object).
- #653 home of the kept synopsis (A,B,C vs D,E) and the inline-JSON error (C only).
- #663 breadth (A,D narrow; C wide; B reference; E test extension).
- #664 set definition (B,C,D user-invocable vs E all folders).
- #666 breadth (C 25 vs others 14) and the `when` rule (E yes vs A,B,D no).
- #667 outputs column (A,C,D cut; B keep; E decide).
- Lesson retirement in the leaf (D) vs by the operator's sweep (C).
