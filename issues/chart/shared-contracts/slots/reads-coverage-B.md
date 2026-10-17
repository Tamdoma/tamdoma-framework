# Slot B: writer coverage, blind notes

## Q1 — Pick, reason and cost

Start discovery from the union of existing writer declarations: subroutine `outputs_written`, file-valued subroutine `outputs`, skill `outputs`, and skill `produces`. Do not wait for a declaration to have `schema:` before discovering its consumers. Otherwise missing schemas suppress exactly the coverage finding the check should raise.

Normalize the discovered file contracts into the locked subroutine `outputs_written` form, with explicit location and schema, at the actual writing operation. Skill-level exports remain discovery inputs and must resolve to those writer contracts. They must not become a second independently maintained schema authority. Scalar returns and directory outputs are not automatically file contracts. Expand directory outputs into their meaningful file patterns, and resolve key-only outputs from their owners instead of treating prose descriptions as a permanent machine-readable path source. No central registry file.

First pass covers this whole declaration inventory, not only the satellite case. Inspect each candidate cross-owner use and add `reads:` to its owning subroutine. Register modifying writers too: the original producer and a later updater must agree on the same contract. Reuse existing schemas. Add missing artifact schemas only for confirmed structured contracts, not one schema per declaration.

**Shared reads count.** A reusable `_shared` routine is not exempt because its files live outside a named skill. Its interface to an artifact owned elsewhere needs a read declaration. Declare that dependency once on the shared routine, with the caller supplying location bindings. For a shared library implementing a skill operation, attribute the read to the consuming operation, following its call into the library. Do not decide ownership solely from the source file's first directory segment.

Cost: this is an inventory-and-migration pass followed by blocking enforcement. It is materially larger than annotating 70 routines. A scripts-only filename scan cannot establish complete coverage of agent-authored prose readers or dynamically constructed paths.

### Measured first-pass size and limits

Read-only Python/PyYAML census at `35ac65ec9`, 2026-10-16: parse frontmatter from `SKILL.md` and Markdown under `subroutines`, excluding `_template`, tests, fixtures and node_modules. Counts are declaration sites, not distinct artifacts:

| Surface | Measured size |
|---|---:|
| Subroutines declaring `outputs_written` | 70, including 5 empty lists |
| Nonempty `outputs_written` writers | 65 routines in 8 skill folders, 122 entries |
| Skill `outputs` | 1 skill, 2 path entries |
| Skill `produces` | 16 skills, 40 entries |
| Subroutine `outputs` | 201 routines, 333 entries, including 183 `type: path` |
| Union before resolving overlaps | 497 entries in 221 documents across 33 skill folders |
| Entries already carrying `schema:` in that union | 0 |

The union contains 159 explicit `path`/`output_path_pattern` entries, including 60 JSON/YAML entries representing 56 distinct literal path patterns. These are not 56 missing schemas: some already have schemas, some are internal, and several paths can share a contract.

Reader sizing: a deliberately broad basename search from those explicit file paths plus the two link-planner exports found 342 cross-owner mentioning files in 57 folders, including 121 files under `scripts` and 110 under `subroutines`. The search considered production `.ts/.js/.mjs/.cjs/.py/.sh/.md`, excluding tests, fixtures, node_modules, `_template` and all `.env*`. These are review candidates, not 342 proven readers. It includes writers and documentation references and misses dynamic names. It supplies the inspection queue, not enforcement truth.

Schema files to create: the locked grammar work requires one new subroutine schema. The motivating dilutors contract needs **zero new artifact schemas** because `write-network-link-plan/dilutors.schema.json` exists. The repository contains 129 `*.schema.json` files under skills. An exact total of additional artifact schemas or confirmed reader operations is not established by the declarations. Do not promise a fabricated count. Before implementation handoff, finish classifying this bounded inventory and record the exact reused/new schema and reader counts in the plan. That inventory is required sizing work, not a new registry shipped with the framework.

## Rejected options

- **Only the 70 `outputs_written` sites:** misses #184 and ignores most declared output owners. Five of the 70 have no entries.
- **Add only skill-level `outputs`:** repairs the reported example but misses the 40 `produces` entries and 333 subroutine return entries.
- **Only schema-bearing outputs:** currently discovers none in the counted union. A missing schema becomes an escape from checking.
- **Every schema file is a writer:** schemas do not identify output location or ownership. Some describe handoffs or external responses, not emitted artifacts.
- **Satellite-only migration:** does not satisfy the chosen broad first pass.
- **Require empty reads everywhere:** records absence without establishing it and does not solve writer discovery. Retain the existing decision against that option.

## Evidence

- **operator**, `issues/chart/satellite-deploy-truth/INTAKE.md:24`–`:31`, read 2026-10-16: #184 reports the mismatch between `urls` and `pages[].dilutors[]`, and a missing actual probe. Shared contracts address the shape failure. The owning chart still must prove that URLs are visited.
- **better-than-training**, `.claude/skills/write-network-link-plan/SKILL.md:61`–`:67` and `:123`, read 2026-10-16: two skill-level path exports, with existing dilutors/link-plan schemas named in the writing instructions. Its subroutines have no `outputs_written`. The reopened concern is confirmed.
- **better-than-training**, `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:145` and `:1091`–`:1092`: the reader still uses a hand-written `DilutorManifest` and `(dilutors.urls || [])`. `write-satellite-content/scripts/finalize-network.ts:425`–`:426` modifies the same artifact, so counting only the first writer is incomplete.
- **better-than-training**, `.claude/skills/arch-create-analytics-config/SKILL.md:132` and `dev-build-emdash/SKILL.md:14`: file exports also live under `produces`, confirming that adding only `outputs` would leave a second discovery hole.
- **better-than-training**, `.claude/workflow/scripts/contracts-verify.ts:213`–`:238`: existing output checks validate path/description and ownership, not schemas or reader pairing. The census above independently measures the current declarations.
- **better-than-training**, `.claude/skills/_shared/subroutines/forms/formspark.md:39` and `:120`–`:132`: the actual read is the shared `formspark.yaml` provision receipt. It returns a form entry and explicitly does not write `forms.yaml`. Merely mentioning forms.yaml is not evidence of parsing it.

All code evidence and counts were read 2026-10-16. No outside operation or probe is needed for this recommendation.

## Pitfalls and what removes each

- A new exported file with no schema can disappear from a schema-first scan. Discover all declared file exports first, then fail unresolved writer ownership, location or schema before merge. Run the same check over the whole repository on subsequent changes.
- A new reader can use a split `join(root, '04-content', 'dilutors.json')`, a handoff variable or a shared helper instead of a literal two-segment tail. Include source/path construction and prose references in discovery, then review the candidates. Retain the locked tail-plus-schema pairing for declared contracts. Do not claim a literal substring search proves complete reads coverage.
- A new file omitted from every declaration remains a blind spot. Compare production file-write call sites and prose output instructions against declarations during the initial inventory and review of new output operations. The mechanical net catches discoverable omissions, but arbitrary dynamic I/O still needs owner review and behavior tests. State that limitation explicitly.
- Multiple writers drift. Pair each mutating writer and each consumer to the same schema file and location. Include the finalizer in the dilutors case.
- Hashing is mistaken for parsing. Preserve `mode: bytes` and omit a schema only for genuine byte-only reads. JSON/YAML parse-and-inspect readers cannot use that exemption.
- Filename mentions inflate reader counts. Classify actual consumption before assigning a read declaration. The formspark/forms.yaml example demonstrates why this matters.

## Question the fork also needs to settle

The locked “reader's script must load the schema and derive its type” rule cannot literally cover prose-only readers: `forms/formspark.md:39` instructs the agent to read a receipt and has no reader script to import a schema. How should those be checked?

I recommend a narrow clarification to 1a: every reader declares the same schema/location, executable readers load that schema and derive their type, and prose readers are instructed to validate the artifact against that schema before use. Their behavior remains proven at the owning workflow boundary. Do not invent an otherwise unnecessary script solely to satisfy an import-shaped rule. If the operator requires machine-enforced validation for every prose read, that is additional runtime enforcement work and must be sized explicitly. The present scripts-only scan cannot deliver it.
