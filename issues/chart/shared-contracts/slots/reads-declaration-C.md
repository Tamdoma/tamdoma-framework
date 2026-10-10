# Fork notes: reads-declaration, slot C

Blind notes. Code read 2026-10-10 at HEAD (abf845de2 plus uncommitted chart files). Paths relative to the framework root. Three sub-questions, five parts each.

## Q1. What the declaration holds

### Pick
A `reads:` list in subroutine frontmatter, beside `inputs:` and `outputs_written:`, and a `schema:` field on `outputs_written` entries. Each `reads` entry: `path` (same placeholder grammar as `outputs_written`, e.g. `[site_root]/04-content/dilutors.json`), `schema` (repo path of the writer's schema file), `format` (json|yaml). Pairing key is the `schema` path, not the file path: the writer entry and the reader entry name the same schema file. The reader's script must import that schema file (static import or `readSchema(new URL(...))`), and its type derives from it.
- Reason: subroutines are where file paths are already declared. 348 of 537 subroutine files declare `inputs`, 70 declare `outputs_written` (`contracts-verify.ts:171-240` walks and shape-checks both). SKILL.md frontmatter has no inputs/outputs grammar in `skill.schema.yaml` (keys at `:12-250`: no `inputs`, no `outputs`; `produces` at `:250` is key-level, handoff-bound). The schema file already exists on the writer side in 151 skill-local `*.schema.json` files; `write-network-link-plan/dilutors.schema.json` exists, the writer validates against it (`SKILL.md:123`, `arch-plan-satellite-network/scripts/link-allocator.ts:118`), and the reader never names it (`test-audit-satellite-network/scripts/audit-core.ts:143-145,924-925` reads `urls?`). The gap is reader-to-schema, so the declaration must bind the reader to the schema, not to the filename: both sides already agree on the filename and still mismatched.
- Cost: subroutine grammar extension in `contracts-verify.ts` (no subroutine schema file exists; `:171-240` is the shape checker); `schema:` added to each cross-skill `outputs_written` entry (0 of 70 carry one today); `reads` entries for the first instance set; readers replace hand interfaces with schema-derived types (`FromSchema` from json-schema-to-ts, type-level only, or imported schema plus ajv at read as `deploy-core.ts:89,708` does). One dev dependency if `FromSchema` is used.

### Rejected
- Skill-level `reads` on SKILL.md: no path grammar there; `write-network-link-plan/SKILL.md:61-64` `outputs:` is a one-off not in `skill.schema.yaml` (1 of 97 skills), and routes read at step granularity.
- Extend `produces.consumers` (16 skills): binds handoff keys to consumer `inputs` (`hooks/validation/validate-producer-consumer-bindings.ts:132`, `CONSUMER_INPUT_UNDECLARED`) and generates `workflow/skill-dependencies.yaml` (`check-skill-deps-sync.ts:27`). It is handoff plumbing, skill-level, and shape-blind. Satellite site files live under `[site_root]`, not handoff keys.
- Blueprint coverage rows `source_artifact`/`consumer_artifact` (`contracts-verify.ts:947-971`): pair code files, not data; scoped to `LIVE_BLUEPRINTS` (`validate-producer-consumer-bindings.ts:14-18`, three website blueprints), satellite excluded.
- Filename-only pairing: #184 proves filename agreement is not shape agreement.
- Runtime validation of the file at dispatch only: `dilutors.json` is valid against its schema and the reader is still wrong. Keep dispatch-time validation under step-checks 4a as a complement, not as the pairing mechanism.

### Evidence
- better-than-training · `.claude/schemas/skill.schema.yaml:12-250` top-level keys, 2026-10-10 · no inputs/outputs grammar; `produces` key-level.
- better-than-training · `contracts-verify.ts:171-240`, 2026-10-10 · subroutine `inputs` (key+type) and `outputs_written` (path+description+ownership) shape-checked; both return `warnings`, not findings.
- better-than-training · counts 2026-10-10 · 537 subroutine files, 348 with `inputs`, 70 with `outputs_written`, 0 `outputs_written` entries with a schema key; 151 skill-local `*.schema.json`; 5 non-test ajv importers in skills; `_shared/libraries/atomic-write/index.ts` uses ajv.
- better-than-training · `audit-core.ts:143-145,924-925` vs `write-network-link-plan/dilutors.schema.json:9-33` (`pages[].dilutors[]`, `additionalProperties:false`), 2026-10-10 · the #184 mismatch with a schema already present.
- better-than-training · `dev-cf-workers-setup/scripts/setup-core.ts:7`, `dev-cf-workers-deploy/scripts/deploy-core.ts:89,708`, `run-access-gate.ts:23`, 2026-10-10 · existing cross-skill shared-schema import pattern (deploy-accounts). Model instance for the rule.
- practitioner · `learnings/LESSONS.md:14,92` (2026-09-30, 2026-09-27) · writer/reader agreement lessons already recorded in this repo.

### Pitfalls
- Path placeholder mismatch (`[output_path]` vs `[site_root]/...`): pair on `schema`, use `path` only for the undeclared-read scan by basename.
- Declaration with no binding in code: require the reader script to reference the declared schema file (import or `readSchema` URL), and derive the reader type from it.
- Test fixtures that write the wrong shape: `test-audit-satellite-network/test/run-fixtures.ts:488,1468,1731` write `{ urls: [...] }`, which the schema rejects. Removal: fixture writers for declared reads validate against the same schema (shared test helper), which is the stub-recordings fork's "fixture must be true" rule applied to files.
- Byte reads (`_shared/libraries/build-record.ts:85` hashes dilutors.json): exempt from `reads`; only parsed reads declare.

### Questions the fork does not ask
- Where schema files live: keep them in the writer skill (151 already there) and let readers import across skills, as deploy-accounts does; or move paired schemas to `_shared`. Position: writer skill; moving is churn with no check gain.
- Are hand-written reader interfaces for declared reads banned (type from schema required)? Position: yes; without it "one shared schema" is a declaration, not code.
- Do `.spec/shared` operator files (deploy-accounts.yaml, google-analytics.yaml of #179) count as writer outputs? Position: yes, with the owning skill as writer (`dev-cf-workers-setup`), schema at the owner.

## Q2. Which skills must declare

### Pick
Every subroutine whose script parses a file that another skill's subroutine declares in `outputs_written` with a `schema`. Intra-skill reads are exempt. Adoption is driven by the writer: when a writer adds `schema:` to an output, every other skill whose scripts mention that output's basename must declare the read or the check fails. First set: the five satellite site files audit-core reads (`audit-core.ts:677-681`: persona.json, sitemap.json, link-plan.json, dilutors.json, tokens.yaml) across the six skill dirs that read dilutors/link-plan (admin-satellite-network-decommission, arch-plan-satellite-network, dev-render-satellite, _shared, test-audit-satellite-network, write-satellite-content; grep 2026-10-10), plus deploy-accounts.yaml (already schema-shared, declaration only).
- Reason: cross-skill is where drift has no owner; intra-skill drift is caught by the skill's own tests and typecheck. Writer-driven adoption keeps the rule enforceable from day one with no big-bang migration and no list to maintain.
- Cost: the scan (basename of each schema-bearing output against other skills' script sources) and the first-set declarations. 828 `readJson/readYaml/JSON.parse(readFileSync` calls exist in skill scripts; only those matching a declared basename are in scope.

### Rejected
- All readers of any file: unbounded (828 sites), most intra-skill.
- Only skills in live blueprints: the satellite instance (#184) is outside `LIVE_BLUEPRINTS`.
- Hand-kept list of shared artifacts: foreclosed by 2a (registry).

### Evidence
- better-than-training · `audit-core.ts:677-681,705,843-844,924,1339,1496`, 2026-10-10 · one skill reads five other skills' files by path literal.
- better-than-training · grep `dilutors.json|link-plan.json` non-test `.ts`, 2026-10-10 · six skill dirs read them.
- better-than-training · count 2026-10-10 · 828 parsed-read call sites in skill scripts (non-test).

### Pitfalls
- Basename collisions (`sitemap.json` in satellite vs website): scope the scan to scripts under skills that share a workspace, or match on the declared `path` tail (two segments) rather than basename alone.
- Reads inside `_shared/libraries` called by many skills: the calling subroutine declares; the library takes the schema as a parameter.
- Reads done by Markdown-only subroutines (agent reads a file, no script): declare the same way; the import check applies only when a script exists.

### Questions the fork does not ask
- Does a writer need a reader to pass? Position: no; an output with no reader is terminal. The failure is an unpaired or mismatched reader.
- Who adds `schema:` to existing `outputs_written`: the shared-contracts leaf for the first set, each bug chart for its own artifacts after.

## Q3. Does contracts-verify fail on unpaired or mismatched pairs

### Pick
Yes, as findings that set the exit code, never warnings. New findings: `reads-schema-missing` (schema file absent), `reads-unpaired` (no `outputs_written` names that schema), `reads-mismatch` (reader and a writer name different schemas for the same path tail), `reader-schema-unbound` (reader script does not reference the schema file), `undeclared-cross-skill-read` (another skill's script names a schema-bearing output's basename without a `reads` entry), `output-schema-missing` (cross-skill `outputs_written` entry without `schema:` once any reader declares it). `contracts:verify` already runs pre-merge as `checks.contracts` (`issues/config.yaml`) and inside `framework:verify:fast` (`package.json:166`), so a finding fails before the merge slot today.
- Reason: 2a says fail before merge; the existing subroutine shape checks (`contracts-verify.ts:171-240`) return `warnings` and would not. Exit code comes from `toExitCode(report)` (`:1169`), so the new collector must feed findings.
- Cost: one collector plus tests in `hooks/tests/contracts-verify.test.ts` (74 tests today, T45/T46 at `:646,655` are the pattern).

### Rejected
- Warning first, fail later: the stock of unpaired readers would keep growing while the warning scrolls past; the operator correction asks for the systemic stop.
- Fail only on mismatch, pass unpaired: an unpaired reader is exactly #184's state (reader bound to nothing).
- Runtime pretool block instead of contracts-verify: catches the consumer at dispatch, after merge; keeps the consumer-patch inflow.

### Evidence
- better-than-training · `issues/config.yaml` checks + `package.json:166`, 2026-10-10 · contracts:verify runs in both pre-merge sets.
- better-than-training · `contracts-verify.ts:1169-1220`, 2026-10-10 · exit code from report; `:171-240` warnings do not fail.
- better-than-training · `contracts-verify.ts:330-334` and carry · `context` enforced here but absent from `skill.schema.yaml`; same leaf adds `context` to the schema so the rule and the grammar are one.

### Pitfalls
- Warnings vs findings confusion: new checks go in a `collect...Findings` collector, with a test that a fixture tree with an unpaired `reads` exits non-zero.
- Schema version bumps (`dilutors.schema.json:10` `const "0.1.0"`, `additionalProperties:false`): a bump is a writer edit; readers importing the same file fail at typecheck or ajv, in the same leaf, before merge. Pitfall is a bump with no migration for files already on disk (satellite-frozen-read class); removal is step-checks 4a validating outside-route files at dispatch with a typed halt.
- Check cost: the basename scan reads every skill script per run; cache by file hash or restrict to skills with any `reads`/schema-bearing output. contracts:verify sits in the fast set that the merge-gate chart wants pre-merge.

### Questions the fork does not ask
- Should `framework:verify` also assert that every test fixture written for a declared read validates against its schema (closes `run-fixtures.ts:488`)? Position: yes, as a test-side shared helper, owned by stub-recordings or this fork.
- Does the handoff validator consume `reads` for 4a (validate outside-route read files at dispatch against the declared schema; in-route reads at the step boundary)? Position: yes, in step-checks; the declaration is written once and read by both checks.
