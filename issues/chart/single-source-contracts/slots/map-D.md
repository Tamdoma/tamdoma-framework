# Map D: single-source-contracts

Slot D, 2026-11-18, framework head `d96cde15e4` (working tree dirty only under `issues/`). Facts were gathered by three read-only agents and the lines the picks depend on were re-opened by D. Paths are relative to the framework root.

## 1. Reproduction at head

All ten seeds reproduce. None is fixed at head. #663 reproduces in part.

| Seed | Result | Evidence |
|---|---|---|
| #636 | Reproduces | `dev-cf-workers-deploy/data/emdash-env.template:3-6` says append to root `.env.example` and fill values. Lines 20-26, 31, 33, 35, 37 hold non-empty placeholders. `secret-env/scripts/verify-secret-env-index-shared.ts:79-80` rejects non-empty values and `:83-84` rejects duplicate names, and 10 of the template names are already in `.env.example`. No production code reads the template content. `emdash-profile.ts:139` prints its path in two halt messages. One test reads it: `dev-cf-workers-deploy/test/deploy-core.test.ts:6432-6446` (8 substring pins). |
| #637 | Reproduces | `grep EMDASH_ADMIN_PASSKEY .env.example` has no hit. `bun run validators:verify-secret-env-index` exits 0 ("secret-env index verifier ok"). The name is read at `dev-build-emdash/scripts/admin-session.ts:345` through a file-local `readEnvValue` (`:59`) and written at `:409` and `setup-claim.playwright.ts:288`. The verifier's six name sources (`verify-secret-env-index.ts:175-182`) are `resolveSecret` literals, browser-pack `secret_env`, deploy accounts, `FRAMEWORK_DEFAULT_SECRET_NAMES` (`secret-env/index.ts:30-33`), integration credentials and integration settings. None covers this read. |
| #638 | Reproduces, at new lines | `.env.example:65` says "Used by mint-key, rotate-key, and the ensure-* provisioning commands". `integrations/lens/README.md:42` adds `partner` and `refresh-mockup-host`. Code agrees with the README: nine command files call `exchangeLensPartnerSession`, including `commands/partner.ts:11` and `commands/refresh-mockup-host.ts:13`. |
| #639 | Reproduces | `.env.example:25` says "`<LABEL>_` matches the account's label". `deploy-accounts.example.yaml:3` has `label: tamdoma-primary` and `:4-14` name `TAMDOMA_*`. No code derives a name from the label: `env-resolver.ts:6-14` reads explicit `*_env` fields and a grep for label-to-env derivation returned zero hits. The template repeats the wrong rule at `emdash-env.template:3-5`. |
| #642 | Reproduces | `dev-build-astro/scripts/verify-mockup-fidelity.js:67-71` lists 12 roles with no `hero`. `:467-468` raises `COMPONENT_SHAPE_UNDECLARED`. `_shared/schemas/section-shape-contract.ts:196` declares `role: 'hero'`. |
| #653 | Reproduces | `handoff-resolver.ts:1244` usage says `<json-file>` and `:1284-1287` read all four flags with `readJsonFile`. `orchestrator/handoff-drafting.md:11`, `input-resolution.md:52` and `invoke-contract.md:44` carry one identical synopsis with `<json>`. `parallel.md:108` and `admin-mini-blueprint/SKILL.md:19` show a file. |
| #663 | Reproduces in part | `meta-create-skill/kit/partitioned-skill-template.md:38-39` and `_template/SKILL.md:131-132` teach the project-level shape. An agent ran `decideSpecPath` (`validate-spec-path.ts:561`) on the substituted shapes: `.spec/website/context/site/manifest.yaml` is allowed (root lane `:273-274`), `.spec/website/context/site/_batch-assignments.yaml` is `BLOCKED: Malformed structured context path`. No live skill uses either template shape. Live skills use `[output_path]/manifest.yaml` (3) or `/.spec/workspaces/[workspace]/context/<category>/[project]/unit-specs/manifest.yaml` (3), for example `arch-create-wireframe/SKILL.md:137`. The seed and the lesson say both values are blocked. Only one is. |
| #664 | Reproduces, wider | `workflow/scripts/test-satellite-network-blueprint.ts:119-131` and `:133-145` hold 11 names each. 13 `admin-satellite-*` folders exist. `admin-satellite-republish` and `admin-satellite-network-decommission` are missing. The script exits 0 with `PASS admin-satellite-skills` and `PASS discoverability`. |
| #666 | Reproduces, wider | 14 `when: {subroutines: [...]}` variants in 3 skills: `write-content/SKILL.md:63-125` (6), `dev-build-astro/SKILL.md:90-125` (7), `design-create-design-system/SKILL.md:96-97` (1, not in the seed). `validate-handoff-schema.ts:1069-1076` rejects `handoff.subroutines` and `inputs.subroutines`, so the three runtime matchers (`validate-handoff-schema.ts:691-696`, `:714-719`, `handoff-resolver.ts:155-163`) can never match them. |
| #667 | Reproduces, far wider | `arch-create-analytics-config/SKILL.md:213` lists `container_type, tracking_spa_mode, consent_mode` for `api/fetch-docs`, whose frontmatter (`subroutines/api/fetch-docs.md:1-18`) has no `inputs:` block. 45 SKILL.md files carry the column. No code reads it: `parseCatalogTable` (`hooks/scripts/scan-skill-shape.ts:377-425`) reads only the `id` column. |

## 2. Root mechanisms

Four mechanisms. The seeds do not all share one.

- **M1. A checker or test keeps its own code copy of a list that code already owns** (#642, #664). The source is importable. The fix is to read it and delete the copy.
- **M2. Prose restates a code-owned contract and no program reads the prose** (#636, #638, #639, #653, #663, #667). Nothing can notice drift, so the copy is wrong some share of the time. The fix is to delete the copy or cut it to a pointer. Syncing the text only resets the clock.
- **M3. A manifest keeps conditions on a field that was removed** (#666). It is dead configuration, not a copy. The fix is deletion.
- **M4. A name is read outside the one declared lane** (#637). The index verifier is a working source-reading check, and this read bypasses its sources. The fix is to declare the name in the existing source list, not to add a scanner.

Seeds better solved by deleting the copy than by syncing it:

- #636 and half of #639: delete `emdash-env.template`. `.env.example` already holds every name it documents except `EMDASH_FLEET_FILE` and already carries per-key comments.
- #638: delete the command list from `.env.example:65`. The README owns it.
- #653: two of the three identical synopses go.
- #664: both test lists go.
- #666: the 14 variants go.
- #667: the `key inputs` and `key outputs` columns go.

## 3. Systems view

### Stocks (hand copies counted at head)

| Stock | Count | Evidence |
|---|---|---|
| Section role lists written by hand | 4 full (1 stale) plus 1 stale partial | `verify-mockup-fidelity.js:67-71` (stale), `design-create-compositions/kit/contracts.md:207-220`, `_shared/schemas/section-shape-contract.md:9-21`, `hooks/tests/scan-section-shape-alignment.test.ts:28-42`, and `design-create-compositions/subroutines/build/template-composition.md:134` (10 of 13 roles, stale) |
| Ways code reads the role contract | 3 | TS import (`generate-emdash-block-map.ts:46`), babel parse of the `.ts` text (`scripts/lib/composition/section-contract.js:94-96`), hand copy |
| Satellite command lists | 3 | two in the test (11 each), `cast-satellite-status-report/scripts/render-network-header.ts:7-20` (12, has `/satellite-republish`) |
| Arrays of 5+ skill names in non-test scripts | 7 | 4 of them in `test-satellite-network-blueprint.ts`, also `contracts-verify.ts:234` `SCRIPT_LANE_SKILLS` (10) |
| Prose files listing 3+ env names | 14 (low confidence on 6) | besides `.env.example` and the 4 machine-read configs |
| Env names read outside `resolveSecret` | 177 distinct, 91 test-only, lower bound | agent scan, raw list at `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/053f15af-ed8f-4563-80e7-607c3d3de7da/scratchpad/bypass.txt` |
| Resolver synopses in docs | 3 identical wrong, 2 partial right | section 1, #653 |
| Skill authoring templates | 3 | `_template/SKILL.md` (396 lines), `kit/skill-template.md` (252), `kit/partitioned-skill-template.md` (325). Exact-line overlap 30% and 20%. No code reads the kit templates. |
| Catalog rows with a `key inputs` cell | 473 rows in 41 skills (scripted, rough) | 143 rows point at subroutines with no `inputs:` block. Of the other 330, 251 differ from the declared set. Hand sample: 8 of 10 rows mismatch. |
| Dead `subroutines` variants | 14 in 3 skills | section 1, #666 |
| Lesson lines about drift, stale or copies | about 30 of 192 | `learnings/LESSONS.md`, whole-word count |

### Flows

- Inflow: every new contract surface is written once in code and then restated in a README, a template, a catalog row, a runbook or a test list. Nothing limits this.
- Outflow: none. A copy leaves only when someone notices it is wrong.
- Delay: drift shows when a client run hits it. #642 was found on Korvat on 2026-11-14 and blocks the component build on "close to every site" (INTAKE #642, Urgency).

### Loops

- **R1, lessons as copies.** A copy drifts, a lesson is written ("grep the parent catalog row", `LESSONS.md:96`), the lesson asks every future change to remember one more grep, changes miss it, more copies drift, more lessons. The lessons themselves cite line numbers that have since moved (`LESSONS.md:96` cites catalog row `:181`, now `:213`). A lesson is one more unread copy.
- **R2, checks that carry copies.** Drift leads to a proposed sync check. The check needs a list to compare against and often hard-codes it. `test-satellite-network-blueprint.ts` and `deploy-core.test.ts:6432` ("all eight env names", the template now has 12) are checks that became the stale copy. The check stock grows and verify gets slower (open leaf `verify-load`).
- **R3, pass by tautology.** The satellite test compares its own list to the registry, and the registry is built from the filesystem (`skill-registry.ts:4`). It can only prove that the names someone remembered to type exist. Green output raises trust in a check that sees nothing new.
- **B1, source-reading verifier.** `verify-secret-env-index` reads six sources and fails on drift in both directions. It works. It balances only names that enter through those sources (#637 shows the edge).
- **B2, operator acceptance.** `record-residue-acceptance.ts` lets a blocked phase close (#642 workaround). It relieves the pain, so the stale checker stays.

### What to remove so the class cannot recur

One rule covers M1 to M3: **a second statement of a contract stays only if a program reads it or writes it.**

- S1. Code that needs a list imports the owner. No list literal of another module's vocabulary in a checker.
- S2. Prose names the owner and gives a path. It does not restate lists, flags or patterns that the owner prints.
- S3. A table column no program reads and no row keeps true is deleted.
- S4. A lesson whose mechanism is removed is retired by `learn-issues`, not kept as a standing instruction (agent-latitude pending step, `issues/chart/agent-latitude/CHART.md` Pending steps).

This adds no check. It satisfies locks 2a and 3a.

## 4. Material forks

**K1. How the fidelity checker gets the role list (#642).**
- O1: `require` the `.ts` contract and use `SECTION_SHAPE_VOCABULARY.map((e) => e.role)`. Precedent: `check-extracted-entries.js:81` requires a `.ts` file, and every invocation found uses `bun` (`fidelity-gate.md:78`, `:95`).
- O2: reuse the babel text parser in `section-contract.js`. Keeps a third reading method alive.
- O3: add `hero` to the copy. The next role repeats the outage.
- Pick O1. It removes the copy. Risk: the script would stop working under plain `node`. No such invocation was found. Proof per 4a: one map with `consumes_shape: ["hero"]` passes, one with an undeclared role fails. Low confidence: the `require` was not executed.

**K2. `emdash-env.template` (#636, #639).**
- O1: delete the file and its test, point `EMDASH_ENV_DOC_HINT` at `.env.example`, and update the two message pins in `emdash-profile.test.ts:460`, `:557`.
- O2: rewrite the template with empty values and a correct naming note. Leaves two files documenting the same names.
- Pick O1. What still catches a missing name: `verify-secret-env-index` reads `deploy-accounts.example.yaml` (source S3) and fails when `.env.example` lacks a registry name. Open detail: `EMDASH_FLEET_FILE` appears only in the template (`:37`) and is read at `admin-emdash-fleet/scripts/run-register.ts:78`. The leaf decides whether it is a secret. It reads like a path setting, not a secret.

**K3. Naming note in `.env.example:25` (#639).**
- O1: replace with "Names are whatever the account's `*_env` fields in deploy-accounts.yaml hold."
- O2: make code derive names from the label. Changes a live contract for a comment's sake.
- Pick O1.

**K4. `EMDASH_ADMIN_PASSKEY` (#637).**
- O1: add it to `FRAMEWORK_DEFAULT_SECRET_NAMES` beside `EMDASH_TOKEN` (`secret-env/index.ts:30-33`) and add a `.env.example` row with the same "written by the launch setup claim" comment shape as `:52-53`. The existing verifier then enforces it in both directions.
- O2: declare machine-written names out of scope. Contradicts the `EMDASH_TOKEN` row and the header claim at `.env.example:1`.
- O3: widen the verifier to scan `process.env` and env-file helpers. 177 names, most of them fixture switches. That is a new check with a large false-positive surface, against 3a.
- Pick O1. It could invite: the default-names list growing into a dumping ground. Two entries become three, which is acceptable.

**K5. Lens comment (#638).**
- O1: cut `.env.example:65` to the pointer already on `:64` ("issued via the partner bootstrap chain in integrations/lens/README.md").
- O2: add the two missing commands. Drifts again on the next command.
- Pick O1. `dev-lens-connector/subroutines/connectors/provision.md:32` holds a third per-command key table. It was not compared with code (low confidence). The leaf checks it and applies the same rule.

**K6. Resolver synopsis in runbooks (#653).**
- O1: keep one synopsis in `invoke-contract.md` with `<json-file>`. `input-resolution.md:52` and `handoff-drafting.md:11` link to it.
- O2: fix the placeholder in all three. Three copies remain.
- O3: make the CLI accept inline JSON too. Two input modes for one flag, more code, more to document.
- Pick O1. The resolver throws its usage only when `draft` or the skill name is missing (`handoff-resolver.ts:1243`), so the docs cannot simply say "run it for usage". One doc copy must stay.

**K7. Template path patterns (#663).**
- O1: change both templates to the live `unit-specs/` shape and add no check.
- O2: add a test that runs template patterns through `decideSpecPath`. `_template/SKILL.md` is placeholder YAML that does not parse (`context-paging-walk.test.ts:164`) and its block is commented out, so the test would need a text scraper. That is a "notices" check, refused by 3a.
- O3: fold `_template/SKILL.md` and the two kit templates into one. Removes two of three copies of the authoring shape. Larger than the seed.
- Pick O1 for this chart. Record O3 as fog. `unit-execution-lanes.test.ts` already runs every real skill's patterns through `decideSpecPath`, so a skill created from a wrong template fails there.

**K8. Satellite lists in the blueprint test (#664).**
- O1: delete both lists and the two registry-existence assertions (`:438-450` names and aliases, `:703`). Keep one assertion: the header's `operatorCommands` equals the set of aliases of user-invocable `admin-satellite-*` skills read from the registry.
- O2: add the two missing names. The next skill repeats it.
- O3: derive the lists from a glob and keep all assertions. The existence checks then compare the filesystem to itself. `admin-satellite-network-decommission` has no `user-invocable` line and would fail the frontmatter assertion.
- Pick O1. What still catches a broken skill folder: `skills:scan` and the registry tests. Low confidence that `skills:scan` checks `name` equals folder. The leaf names the owner before deleting. The header list stays hand-written because order matters to the operator, and it gains a real two-way check against the source.

**K9. Dead `subroutines` variants (#666).**
- O1: delete all 14 in the 3 skills.
- O2: re-key to `route`. The lesson history records that `route` is a scalar and cannot express per-subroutine matching.
- Pick O1. It could break: `validate-producer-consumer-bindings.ts:385-392` treats each such variant as an "undetermined" branch and still proves its `required` list against producers. Deleting the variants drops those static branches. The leaf must show which keys those branches prove today and what else proves them. In write-content the three keys are unit handoff fields and `unit_spec_path` is already an optional input at `:51`.

**K10. Catalog `key inputs` and `key outputs` columns (#667).**
- O1: delete both columns from all 45 tables and from the authoring templates. Subroutine frontmatter stays the one statement of inputs.
- O2: generate the columns from frontmatter. 143 rows have no frontmatter `inputs:` to generate from, and a generator adds a build step and a staleness check.
- O3: add a cross-check to `contracts:verify`. It would fail on about 250 rows on day one and many cells are free prose ("deploy result").
- Pick O1. It could break: an agent choosing a subroutine loses a hint. The hint is wrong in most sampled rows, and `purpose` and `use when` stay. Low confidence: a test may pin the six-column header. `parseCatalogTable` needs only `id`.

**K11. The four lesson lines** (`LESSONS.md:57`, `:58`, `:82`, `:96`).
- O1: each leaf states in its done-criteria that its lesson's mechanism is gone, so the next `learn-issues` run retires the line.
- O2: leave them.
- Pick O1. It is the outflow that R1 lacks.

## 5. Pitfalls over the work's lifetime

- P1. A leaf "fixes" a doc copy by syncing it. Removed by writing the delete-or-pointer rule (S2) into each brief's done-criteria.
- P2. Self-tests pin the new literal list (for example a test listing 13 roles). Removed by 4a: one passing case and one failing case.
- P3. `.env.example` is replaced in client projects on every update, and a client edit blocks the update (INTAKE #636). Adding the passkey row is safe because the file is release-owned. No leaf writes a client file.
- P4. Fixing #642 at head does not reach Korvat until its next framework update. The leaf's broadcast should say so. The acceptance workaround stays in use until then.
- P5. The 45-file catalog edit collides with open leaves that edit SKILL.md files. `redirect-rebuild-route` touches dev-build-astro and `contracts-verify.ts` (`issues/open/redirect-rebuild-route/redirect-rebuild-route/plan.md:16`, `:73`). Removed by landing the catalog leaf last and scripting the column removal so a rebase is a rerun.
- P6. Deleting dead variants silently drops static binding proofs (K9). Removed by the leaf recording the before and after output of the bindings validator on the three skills.
- P7. Line-number citations in seeds and lessons are stale (`.env.example:52-53` is now `:65`, fidelity `:507` is now `:467`). Briefs should cite symbols.
- P8. Scope creep into "scan all env reads" or "merge all templates". Both are real but larger than these seeds. Removed by recording them as fog.

## 6. Proposed split

Six leaves, one per mechanism and file area.

| Leaf | Seeds | Mechanism | Observable outcome |
|---|---|---|---|
| `role-list-import` | #642 | M1 | `verify-mockup-fidelity.js` has no role literal. A component map with `consumes_shape: ["hero"]` passes the gate and one with an undeclared role fails. `template-composition.md:134` names the contract instead of listing roles. |
| `satellite-command-set` | #664 | M1 | The test has no skill-name lists. Removing `/satellite-republish` from the header, or adding a user-invocable `admin-satellite-*` skill without a header entry, turns the test red. |
| `env-example-owner` | #636 #637 #638 #639 | M2, M4 | `emdash-env.template` is gone. `.env.example` has the passkey row, the corrected naming note and no Lens command list. Removing the passkey row makes `verify-secret-env-index` fail. |
| `doc-pointers` | #653 #663 | M2 | One resolver synopsis remains and it says `<json-file>`. Both templates' `manifest_path_pattern` and `batch_assignments_pattern`, substituted, are allowed by `decideSpecPath`. |
| `dead-variants` | #666 | M3 | No `when: {subroutines` in any SKILL.md. The bindings validator output for the three skills is recorded before and after with no lost proof left unowned. |
| `catalog-columns` | #667 | M2 | No SKILL.md catalog table and no authoring template has a `key inputs` or `key outputs` column. `skills:scan` passes. |

Order and dependencies:

1. `role-list-import` first. It blocks live client builds.
2. `env-example-owner`, `satellite-command-set` and `dead-variants` are independent of each other.
3. `doc-pointers` before `catalog-columns`. Both edit `_template/SKILL.md` and the meta-create-skill kit.
4. `catalog-columns` last, and after `redirect-rebuild-route` and `dead-variants` settle (P5).

`doc-pointers` and `satellite-command-set` are small enough for the direct route if the door prefers.

## 7. Practitioner questions and surprises

Questions:

- Q1. Does any workflow run `verify-mockup-fidelity.js` under plain `node`? None found. Two tests spawn it and their spawn command was not read (`internal-gate-function.test.ts:44`, `wireframe-readers-move.test.ts:33`).
- Q2. Is `EMDASH_FLEET_FILE` a secret that belongs in `.env.example`, or a path setting that belongs in docs?
- Q3. Which producer-consumer proofs do the 14 dead variants still supply, and what else supplies them?
- Q4. Does any batch worker or the orchestrator read the `key inputs` cell to build a handoff? No code does. Model-facing use was not measured.
- Q5. Which existing check owns "skill frontmatter `name` equals folder" once the satellite test stops asserting it?
- Q6. Should the Korvat operator be told when the #642 fix is released, since the block persists until that install updates?

Surprises:

- X1. #663 is half stale as filed. The validator now allows the template's manifest path. The lesson's evidence line also no longer holds.
- X2. #664 misses a second skill, `admin-satellite-network-decommission`, and a third hand list in the header script disagrees with the test (12 against 11).
- X3. #666 misses a third skill, `design-create-design-system`.
- X4. #667 is not a few stale rows. About three quarters of comparable rows differ from the declared inputs and 143 rows describe inputs for subroutines that declare none. The column was never a copy of the manifest. It is free prose.
- X5. A test written to guard the env template is itself stale ("all eight env names", `deploy-core.test.ts:6432`). It is R2 in one line.
- X6. Unknown resolver flags are stored without error (`handoff-resolver.ts:1262`). A typo such as `--overlays` is ignored silently. Not in a seed. Worth a `/seed-issue`.
- X7. `upsertEnvValues` is defined twice (`admin-session.ts:83`, `setup-claim.playwright.ts:37`) and env-file readers exist under three names. Same class, in code. Not in a seed.
- X8. The role contract is read three different ways. After K1 the babel text parser in `section-contract.js` is the odd one out. Fog, not this chart.

## Low confidence

- Counts from scripted scans: the 177 env names, the 473/251/164/143 catalog numbers, the 14 prose env-list files. The hand samples agree in direction.
- `require` of the `.ts` contract from the `.js` checker was inferred from precedent and not run.
- Whether a test pins the six-column catalog header.
- Whether `skills:scan` covers what the satellite frontmatter assertion covers.
- Call order of the handoff validator before the variant matchers was not traced. The "can never match" claim rests on `validate-handoff-schema.ts:1069-1076` applying to every dispatched handoff.
