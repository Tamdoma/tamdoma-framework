# Territory map: single-source-contracts, slot E

Written independently, before reading other seats' maps. Head: `d96cde15e4` on `main` (`git --no-pager log --oneline -5`, 2026-11-17 session). Locks applied: signposts 2a, 3a, 4a, 6a, 7a.

## 1. Seed reproduction at head

All ten seeds reproduce. None is already fixed. Two are wider or narrower than filed (F3, F4).

### #636 emdash-env.template vs empty-value rule. Reproduces.

- Template instructs append to root `.env.example` then "fill in the values", with non-empty placeholders: `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template:3-6`, `:20-26`.
- Rule: `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts:80` ("committed .env.example values must be empty").
- Live repro: appended template lines 20-26 to a temp copy of `.env.example`, ran `parseExampleKeys` from `verify-secret-env-index-shared.ts` via `bun -e`. Output: `THROW: .env.example:139: committed .env.example values must be empty` (7 lines).
- `.env.example` is release-owned in client projects: `.claude/skills/admin-factory-update/test/replay-consumer.ts:290-292`. The intake's `admin-factory-update/SKILL.md:14,31` citation no longer greps; the test file carries the same fact.
- Template is still the cited values doc: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts:139` (`EMDASH_ENV_DOC_HINT`), used at `:151`, `:342`.
- F1: a test pins the template's literal names: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:6432-6445` ("emdash env template carries all eight env names"). Any template fix must rewrite or delete this pin (lock 4a).

### #637 EMDASH_ADMIN_PASSKEY invisible to the index verifier. Reproduces.

- Written: `.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts:288`; read and rewritten: `.claude/skills/dev-build-emdash/scripts/admin-session.ts:345-347`, `:409`, through local `readEnvValue`, not `resolveSecret`.
- `grep -n EMDASH_ADMIN_PASSKEY .env.example` finds nothing. `bun run validators:verify-secret-env-index` passes (run in this session, exit 0, "secret-env index verifier ok").
- Why: the verifier unions six collected sources (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`, `collectDeclaredNames`: resolveSecret literals, browser-pack `secret_env`, deploy accounts, framework defaults from `../index`, integration profile credentials, integration settings envs). `readEnvValue` is none of them. The file itself warns at its maintenance note ("new credential-resolution mechanism => add a reader + a coverage row", `verify-secret-env-index.ts:55` area). That step relies on memory and was missed.
- Precedent inside the same system: sibling machine-written name `EMDASH_TOKEN` is declared in `.claude/skills/_shared/libraries/secret-env/index.ts:32` and listed at `.env.example:52-53` ("written by the launch setup claim"). So "machine-written, therefore unlisted" is not the house rule.
- `.env.example:1` claims it "names every secret the framework reads". That claim is false today.
- F2 (surprise, same mechanism, not in any seed): `EMDASH_FLEET_FILE` is read at `.claude/skills/admin-emdash-fleet/scripts/run-register.ts:78` via `deps.env.EMDASH_FLEET_FILE`, appears only in the template (`emdash-env.template:37`), and is absent from `.env.example` and from every verifier source. Set difference template-names minus example-names = exactly `EMDASH_FLEET_FILE` (ran `comm -23` on both name lists).

### #638 Lens partner-key comment. Reproduces.

- `.env.example:63-66`: "Used by mint-key, rotate-key, and the ensure-* provisioning commands."
- `integrations/lens/README.md:42` and `:46` also list `partner` and `refresh-mockup-host`; scope table at `README.md:76-87` confirms both exchange the partner key.

### #639 `<LABEL>_` naming note. Reproduces.

- Note: `.env.example:25` ("<LABEL>_ matches the account's label"); template: `emdash-env.template:3-5`.
- Registry: `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml:3` has `label: tamdoma-primary` while its env fields (`:4-14`) name fixed `TAMDOMA_*` strings. UPPER_SNAKE of the label would be `TAMDOMA_PRIMARY`.
- Code confirms names come from the `*_env` fields, never from the label: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts:7-9` reads `entry.cf_account_id_env`; `emdash-profile.ts:147-148` reads `entry.emdash.email_sender_domain_env`. No label-to-name derivation greps in `scripts/`.

### #642 verify-mockup-fidelity missing `hero`. Reproduces. Highest harm in this chart (blocks client component builds).

- Copy: `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js:67-71` lists 12 roles, no `hero`; membership test at `:467-469` raises `COMPONENT_SHAPE_UNDECLARED`.
- Source: `.claude/skills/_shared/schemas/section-shape-contract.ts` declares 13 roles (`grep -n "role:"` lines 3-196), `hero` at `:196`.
- F3 (surprise): the same-named check already exists reading the source. `.claude/hooks/scripts/scan-section-shape-alignment.ts:1-40` imports `SECTION_SHAPE_BY_ROLE, SECTION_SHAPE_VOCABULARY` from the contract and owns a `COMPONENT_SHAPE_UNDECLARED` finding family. It runs as `sections:scan` in `framework:verify:cheap` (`package.json:181`, `.claude/skills/AREA.md:34`). I found no invocation of it against a client project's component map during a client build (grep over `.claude/skills/**/*.md` finds only AREA.md). So the property has a correct owner for framework fixtures, and the fidelity gate is the only per-client-build runner, with the wrong list. Low confidence on "only": a phase could invoke it by a name I did not grep.
- A JS bridge to the source already exists in the same skill: `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` parses `SECTION_SHAPE_VOCABULARY` out of the `.ts` contract with babel (`:104-121`) and exports per-role maps. The fidelity script already requires a sibling lib (`verify-mockup-fidelity.js:18`, `./lib/comp-section-scan.js`) and is invoked with bun (`subroutines/phases/fidelity-gate.md:78`, `:95`). Reading the source costs one `require`, no new machinery.
- The contract also has a hand-kept prose twin, `.claude/skills/_shared/schemas/section-shape-contract.md`, which currently does list `hero` (13 rows). 27 files under `.claude/` mention `service-area-grid` outside recordings (grep count), so role names are restated widely in prose; only the `.js` list is machine-enforced and wrong.

### #653 runbooks say `--overlay <json>`. Reproduces, live-run.

- Three runbooks carry the full synopsis with `<json>`: `.claude/workflow/orchestrator/invoke-contract.md:44`, `input-resolution.md:52`, `handoff-drafting.md:11`.
- Source says `<json-file>`: `.claude/hooks/infrastructure/handoff-resolver.ts:1244`; reader is `fs.readFileSync` (`handoff-resolver.ts:126` for YAML loader; the JSON file flags read paths the same way).
- Live repro in this session: `bun .claude/hooks/infrastructure/handoff-resolver.ts draft test-audit-technical-seo --mode blueprint --blueprint technical-seo-audit --phase seo-spider-crawl --scope crawl --workspace seo --overlay '{"inputs":{"target_url":"https://example.com"}}'` → `ENOENT: no such file or directory, open '{"inputs":...}'`.
- Two other copies already say "file": `.claude/workflow/orchestrator/parallel.md:108`, `.claude/skills/admin-mini-blueprint/SKILL.md:17`. Stock is 5 prose restatements of one CLI line, 3 wrong.

### #663 templates teach blocked path patterns. Reproduces, with nuance (F4).

- Templates: `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md:37-39` and `.claude/skills/_template/SKILL.md:130-132` teach `/.spec/[workspace]/context/[project]/{unit-specs/,manifest.yaml,_batch-assignments.yaml}`.
- Live skills use a different shape with `workspaces/` and a category segment: `arch-create-wireframe/SKILL.md:136-138`, `test-audit-deliverable/SKILL.md:82-84`, `test-audit-technical-seo/SKILL.md:282-284`, `write-content/SKILL.md:176-177` all read `/.spec/workspaces/[workspace]/context/<category>/[project]/unit-specs/...`; two more use `[output_path]/...` (`design-create-compositions/SKILL.md:36-38`, `design-create-mockup/SKILL.md:117-119`).
- F4: `decideSpecPath` verdict depends on how the author fills `[workspace]` (ran it via `bun -e` against `.claude/hooks/validation/validate-spec-path.ts`):
  - Filled as the existing test fills it (`[workspace]` → `website`, giving `.spec/website/context/site/...`): `unit-specs/page-1.yaml` allowed, `manifest.yaml` allowed, `_batch-assignments.yaml` at project level **BLOCKED** ("Malformed structured context path"; batch assignments must sit under `unit-specs/`).
  - Filled as `workspaces/website` (matching every live skill, giving `.spec/workspaces/website/context/site/...`): all three **BLOCKED**, missing the `[category]` segment.
  Either reading teaches a shape that fails or lands files in a legacy lane no live skill uses. The seed's "decideSpecPath blocks that shape" is right in effect, imprecise in detail.
- The right owner already exists and is blind to templates: `.claude/hooks/tests/unit-execution-lanes.test.ts` substitutes placeholders in every `.claude/skills/*/SKILL.md` frontmatter `unit_execution` pattern and runs `decideSpecPath`. It cannot see the kit template (not a `SKILL.md`) or `_template` (patterns are commented out, lines 130-132 start with `#`).
- Lesson provenance checks out: `learnings/history/2026-09-14-template-path-convention-drift.md` describes the same miss after `unit-specs-lane` moved the convention.

### #664 satellite test lists omit two skills. Reproduces.

- Hardcoded lists: `.claude/workflow/scripts/test-satellite-network-blueprint.ts:119-131` (11 names), `:133-145` (11 aliases). Assertions at `:439-449` (registry + frontmatter) and `:269`, `:703` (aliases).
- Folders: `ls -d .claude/skills/*satellite*` shows 13 `admin-satellite-*` folders. The two omitted: `admin-satellite-republish` (alias `satellite-republish`, its `SKILL.md:2-4`) and `admin-satellite-network-decommission` (alias `admin-pbn-network-teardown`, its `SKILL.md:2-4`). The second alias breaks the `satellite-*` spelling pattern, so deriving aliases from names would still miss it; deriving from frontmatter would not.
- The registry the test queries (`getSkillByName`, `test-satellite-network-blueprint.ts:11`) is filesystem-derived skill registry (`.claude/hooks/infrastructure/skill-registry`). A hardcoded subset of a derived registry can only under-test. `admin-satellite-help/SKILL.md:36` already lists `/satellite-republish`, so help text is ahead of the test.
- Test is wired as `test:satellite-network-blueprint` (`package.json:198`). I did not run it (large fixture integration test); reproduction is by inspection, which lock 6a allows.

### #666 dead `variants[].when: {subroutines: ...}`. Reproduces, wider than filed (F5).

- Filed: `write-content/SKILL.md:64-135` area (6 variants, `when:` at lines 64, 76, 88, 100, 112, 124), `dev-build-astro/SKILL.md:91-130` (7 `subroutines` variants plus one live `blueprint` variant).
- F5: a third skill carries one: `design-create-design-system/SKILL.md:96-97`. Repo total: 14 `subroutines:` when-keys (`grep -rh -A1 "    - when:" .claude/skills/*/SKILL.md`). Two other grep hits (`design-bootstrap-image-slots:74`, `dev-render-satellite:85`) are prose about routes, not variants.
- Dead, mechanically: both consumers resolve `when` keys against `inputs[key] ?? handoff[key]` and test `expected.includes(value)` (`.claude/hooks/infrastructure/handoff-resolver.ts:155-165`; `.claude/hooks/validation/validate-handoff-schema.ts:691-698`, `:714-720`). But `handoff.subroutines` and `inputs.subroutines` are rejected outright (`validate-handoff-schema.ts:1069-1076`). The value is always `undefined`, the variant never fires, its `required` inputs are never enforced by this path. Subroutine selection now comes from the blueprint phase route or `handoff.route` (same lines; route is a string naming a routes-map key, `validate-handoff-schema.ts:1223-1226`).
- The existing manifest structural validator checks only that `when` is an object (`validate-handoff-schema.ts:507-527`). It never compares when-keys to declared inputs or known handoff fields.
- Stock of when-keys repo-wide: `subroutines` 14, `scope` 10, `target` 9, `deploy_action` 4, `deploy_mode` 3, `mode` 2, `blueprint` 2, `route` 2, `parked_handoff_role` 1 (same grep). Unverified: whether every non-`subroutines` key is a declared input or real handoff field in its skill. `target` in `dev-lens-connector` is one to check (Q3).

### #667 catalog `key inputs` columns unchecked. Reproduces.

- Example holds: `arch-create-analytics-config/SKILL.md` Subroutines table, row `api/fetch-docs`, lists key inputs `container_type, tracking_spa_mode, consent_mode, fetched_docs, fetch_errors`. The subroutine source `subroutines/api/fetch-docs.md:1-16` declares **no inputs at all**, and `fetched_docs`/`fetch_errors` are its declared *outputs*. The catalog row is wrong in two ways.
- Stock: 43 `SKILL.md` files carry a `| key inputs |` header, 45 mention "key inputs" (`grep -rln` over `.claude/skills/*/SKILL.md`). About 637 catalog rows (`grep -rh "^| \`"`, approximate, includes non-catalog tables; low confidence on exact count).
- Source coverage is partial: 569 subroutine `.md` files exist under `.claude/skills`; 362 declare `inputs:` in frontmatter, about 207 declare none (grep counts). A cross-check would have nothing to read for a third of rows.
- Existing catalog checker reads only row ids: `.claude/hooks/scripts/scan-skill-shape.ts:379-432` parses the `## Subroutines` table for `catalog_presence` / `id_shape` / surjection, and `catalog_presence` is report-only (`:167`). `contracts-verify.ts` (1132 lines) has no catalog cross-check (grep for `catalog`/`key inputs` finds nothing).
- Same-copy risk sits in the adjacent `key outputs` column, unfiled. The fetch-docs row proves outputs already leak into the inputs column.

## 2. Root mechanisms

- M1: A checker keeps a private copy of a vocabulary because importing the source felt costly (#642). The cost was already paid: a JS loader (`section-contract.js`) and a TS scanner (`scan-section-shape-alignment.ts`) both read the contract. The copy is pure duplicate of a property with a correct owner. Delete-the-copy applies, with one caveat in D2.
- M2: The env-name index is a union of registered collectors; any read channel that is not registered is invisible, and registration is a memory step (#637, plus F2 `EMDASH_FLEET_FILE`). Scale of the blind spot: `resolveSecret("...")` literals name only 6 unique names repo-wide (grep over `.claude/`, `integrations/`), while `process.env`/`Bun.env` property reads in `.claude/skills` name 109 unique names (many are test/fixture knobs, so most are rightly unlisted; the point is the main collector covers the smallest channel). Meanwhile docs around the index restate its contents and rules and drift separately (#636 template, #638 comment, #639 note). #636/#638/#639 are doc copies (M3 family); #637 is a collector-coverage hole. They share files but not one fix.
- M3: Prose restates a machine contract and nothing feeds the prose back through the machine (#653 resolver synopsis ×5, #638 command list, #639 naming rule, #636 template instructions). Agents read the prose first, so the copy is the effective contract until a machine rejects it late (ENOENT at draft time, verifier throw at commit time, `decideSpecPath` block at write time).
- M4: Skill-authoring surfaces encode frontmatter contracts that existing validators never evaluate (#663 templates vs `decideSpecPath`; #666 when-keys vs legal fields; #667 catalog columns vs subroutine frontmatter). In each case a validator exists but stops one step short: it scans live `SKILL.md` only, checks `when` is an object only, checks catalog row ids only.
- M5: A test hardcodes an enumeration that the filesystem and registry already derive (#664). The list can only shrink coverage over time; it can never notice a new skill.

Seeds that do not share a mechanism: #642 (M1) and #664 (M5) are code/test copies with derived sources available at runtime; #653/#638/#639/#636 (M3/M2-docs) are prose copies where deletion means pointing at the source, not importing it; #637 (M2) is a missing registration, fixed by declaring the name in the one registry, not by deleting anything.

Better solved by deleting the copy than syncing it: #642 role list (read loader), #664 lists (derive), #653 two of three synopses (point at one), #638 command enumeration inside the comment (say "partner commands in integrations/lens/README.md"), #639 naming note (registry fields are the truth; the note should say that, not restate a derivation), #667 `key inputs` column (subroutine frontmatter is read before a subroutine runs anyway), #666 dead variants (delete if their required inputs are enforced elsewhere; see D5/Q2).

## 3. Systems view (operator message 4)

### Stocks (counted this session)

- S1 Section roles: 13 roles, 1 source (`.ts`), 1 prose twin (`.md`, currently in sync), 1 enforced wrong copy (12 roles in `verify-mockup-fidelity.js`), 27 files mentioning a role name.
- S2 Env names: 28 rows in `.env.example` (lines 9-138); `emdash-env.template` restates 11 of them plus 1 unlisted (`EMDASH_FLEET_FILE`); 6 verifier collectors; at least 3 read channels outside the collectors (`readEnvValue`, `upsertEnvValues` writes, `deps.env.X` property reads); 6 unique `resolveSecret` literal names.
- S3 CLI usage in docs: 5 prose copies of the `handoff-resolver draft` line (3 wrong, 2 file-correct), 1 usage string in code.
- S4 Skill lists in tests: 11 names + 11 aliases hardcoded vs 13 `admin-satellite-*` folders.
- S5 Catalog tables: 43 skills with `key inputs` columns, ~637 rows; 569 subroutine files, 362 declaring `inputs:`.
- S6 Variant conditions: 47 `when:` blocks across skills (sum of the key counts in #666 section); 14 keyed on a removed field.
- S7 Template patterns: 2 authoring surfaces teaching the old path shape; 6 live skills on the new shape.

### Flows

- Inflow: every new role, Lens command, satellite skill, or removed handoff field creates one required edit per copy. Nothing enumerates the copies at change time, so inflow to the "stale copy" stock is the default outcome of normal feature work.
- Outflow: near zero. A copy leaves the stale stock only when it breaks loudly in front of an operator (#642 blocked builds; #653 cost one failed call each time and was worked around until filed). Lesson mining is currently the main outflow pump: 4 of these 10 seeds (#663, #664, #666, #667) arrived via `/learn-issues`, months after the drift (lesson histories dated 2026-09).

### Loops

- R1 Copy-to-be-safe (reinforcing): a checker author avoids an import (`.js` gate, `.ts` contract) and pastes the list. The paste works until the source grows, then fails correct work. The failure is absorbed by operator residue acceptance (#642's workaround, per intake), which removes the pressure to fix the copy. Next author sees pasting as the local pattern and pastes again.
- R2 Prose-is-the-contract (reinforcing): runbooks and templates are the entry point agents read. A wrong prose contract produces work the machine rejects late, at spawn or write time. The late rejection gets patched case-by-case (retry with a file, rename a path), and the prose stays wrong for the next reader.
- R3 Lesson-to-check (reinforcing): drift becomes a lesson, the lesson becomes a seed asking for a noticing check, the new check contains its own copy (#664's lists are exactly a check that became a stale copy). Lock 3a cuts this loop; this chart should not re-open it.
- B1 Index verifier (balancing, partial): `validators:verify-secret-env-index` runs in `framework:verify:cheap` (`package.json:181`) and does hold `.env.example` to its six sources. It under-corrects because unregistered channels are invisible by construction (M2).
- B2 Existing validators one step short (balancing, partial): `unit-execution-lanes.test.ts`, manifest structural validation, `scan-skill-shape` each cover the live/structural slice and miss the authoring/semantic slice (M4). Each gives green output that reads as coverage of the whole property.

### What to remove or simplify so the class cannot recur

1. Where a runtime source exists, read it through the bridge that already exists: fidelity gate reads roles from `section-contract.js`; satellite test derives names and aliases from folders/frontmatter via the registry it already imports; template patterns go through the `decideSpecPath` test that already exists.
2. Where the copy is prose, delete the restatement and point: one resolver synopsis, Lens comment pointing at the README, env naming note pointing at the registry `*_env` fields, template shrunk or deleted in favour of `.env.example` + `deploy-accounts.example.yaml`.
3. Where a field was removed, make the illegal state unrepresentable in the existing validator: `validate-handoff-schema` manifest validation rejects a `when` key that is neither a declared input of that skill nor a known handoff field (D5). This is one added rule inside an existing owner, reading the manifest itself, not a new check program.
4. Cut whole copy surfaces: `emdash-env.template` as a second env doc (D1), the catalog `key inputs` column (D6), two of three resolver synopses (D3). Each cut names what still catches the failure: the verifier plus registry for env names; subroutine frontmatter, read at dispatch, for inputs; the one kept synopsis plus the usage error for the CLI.

## 4. Material forks

- D1 (#636, #639) Fate of `emdash-env.template`.
  - O1 Delete the file. Point `EMDASH_ENV_DOC_HINT` (`emdash-profile.ts:139`) at `.env.example` and `deploy-accounts.example.yaml`. `.env.example` already carries per-name comments for all 7 TAMDOMA names plus OAuth and token rows (`.env.example:20-53`); the registry example carries the `*_env` names. Delete the pinning test at `deploy-core.test.ts:6432-6445`. Break risk: the template's per-name "Read by..." comments (template `:8-17`, `:28-37`) are slightly richer than `.env.example`'s; the `<LABEL>` second-account story needs one replacement sentence in `deploy-accounts.example.yaml` or `.env.example:24-25` saying names come from the registry fields.
  - O2 Keep the file, rewrite it as a `.env` snippet (not `.env.example`), with registry-true naming text. Keeps a second env doc that can drift again; still needs the pinning test rewritten.
  - Pick: O1. The verifier makes `.env.example` complete by construction for registered names; a second hand list is the defect. `EMDASH_FLEET_FILE` handling follows D4.
- D2 (#642) Fidelity gate role check.
  - O1 Delete only the hardcoded list; take roles from `./lib/composition/section-contract.js` (existing loader, parses the `.ts` source). Keep the "must declare consumes_shape" presence error and the membership error, now against 13 roles.
  - O2 Delete the membership branch from the fidelity gate entirely, on the ground that `scan-section-shape-alignment.ts` owns `COMPONENT_SHAPE_UNDECLARED`. Break risk: that scanner appears to run only in framework verify against framework roots (F3), so per-client-build membership checking would silently vanish. Lock 2a requires naming what still catches the failure; on current evidence nothing does at client build time.
  - Pick: O1. It reads the one source through an existing bridge and keeps the per-build property. Revisit O2 only if the chart proves `sections:scan` runs on client component maps in the component-build phase (Q1).
- D3 (#653) Resolver synopsis copies.
  - O1 Fix `<json>` to `<json-file>` in all three runbooks. Three copies remain to drift on the next flag change.
  - O2 Keep one full synopsis in `invoke-contract.md` (the entry point, Step 2), replace the synopses in `input-resolution.md:52` and `handoff-drafting.md:11` with a pointer to it.
  - Pick: O2. Break risk is small: an agent reading only `handoff-drafting.md` follows one pointer. The wrong-text class then has one home, next to the step that runs it.
- D4 (#637, F2) Invisible env readers.
  - O1 Declare the machine-written/client-env names in the existing registry: add `EMDASH_ADMIN_PASSKEY` to `secret-env/index.ts` beside `EMDASH_TOKEN` (`:32`) and a comment row in `.env.example` under Per client site, worded "written by the launch setup claim" like `:52`. Decide `EMDASH_FLEET_FILE` the same way if it is a framework `.env` name rather than an agency-shell variable (Q4). What still catches the next unregistered channel: nothing new; the maintenance note in the verifier remains the only guard. Honest limit, stated.
  - O2 Extend the verifier with new collectors for `readEnvValue(`/`upsertEnvValues` literals and `deps.env.X` reads, plus coverage rows. This is a new-check-shaped change inside an existing verifier; it reads code literals, so it does read a source. Break risk: 109 `process.env` names include many test-only knobs; a broad collector will false-flag or need an allowlist, and an allowlist is a new hand copy (R3).
  - Pick: O1 now. It matches the `EMDASH_TOKEN` precedent and fixes `.env.example:1`'s claim for the two known names. O2 only if a third escape appears; two data points in one skill family (EmDash launch/fleet) look like "declare in index.ts" being unknown to those authors, not like a scanning problem. Low confidence; the chart may weigh differently.
- D5 (#666) Dead variants and when-key validation.
  - O1 Delete the 14 dead variants (3 skills) after confirming their `required` inputs are enforced where the work now runs (unit execution and batch spawn for `write-content`; phase routes for `dev-build-astro`). Add no check (lock 3a, lesson-mined).
  - O2 O1 plus one rule in the existing manifest structural validation (`validate-handoff-schema.ts:507-527`): a `when` key must be a declared input key of the same manifest or a known handoff field (`mode`, `blueprint`, `route`, `phase`, `scope`, `workspace`, `project`; the exact set comes from the handoff schema in the same file). Owner: the manifest validator that already runs on every manifest. Evidence: the manifest itself. Failure that matters: a removed or renamed field silently kills required-input enforcement, exactly #666. Recovery: fix or delete the variant, message names the key. This satisfies lock 3a's four parts and reads no copy.
  - O3 Rekey the variants from `subroutines` to route names. Route keys are per-skill names, not subroutine ids (`validate-handoff-schema.ts:1223-1226`); mapping 14 variants to routes means deciding, per skill, which routes imply which required inputs. That re-creates a second encoding of route membership (the routes map already encodes it) and invites the same drift at the next route rename.
  - Pick: O2, with O1's confirmation step first (Q2). If Q2 shows some required inputs are enforced nowhere, those inputs move to `required` on the route/manifest path that actually needs them, not back into dead variants.
- D6 (#667) Catalog `key inputs` column.
  - O1 Delete the column from the 43 catalogs and from the authoring templates (`meta-create-skill/kit/partitioned-skill-template.md:96` area, `skill-template.md:85`). Keep id, purpose, use when, multi-fit, key outputs. Selection still works from purpose/use-when; exact inputs are read from the subroutine file's frontmatter when the subroutine is opened, which dispatch does anyway. Break risk: if some selector (agent or script) routes on key inputs without opening subroutine files, it loses signal (Q5). Also decide the `key outputs` column, same mechanism, either in this leaf (one column shape change) or explicitly out.
  - O2 Add a cross-check to `scan-skill-shape` comparing the column to subroutine `inputs:`. Blocked by partial source: 207 of 569 subroutine files declare no `inputs:`, so the check either skips a third of rows (passes stale text) or forces a frontmatter-completion sweep across 207 files before it can mean anything. Also against lock 3a's lesson-mined rule.
  - O3 Generate the column from frontmatter. Same 207-file gap, plus a generator to own forever.
  - Pick: O1, outputs column included or explicitly deferred by the chart. The column's information is a copy of a file the reader must open regardless; deleting it removes the class for 43 skills at once.
- D7 (#664) Satellite test enumeration.
  - O1 Derive: names = `admin-satellite-*` skill folders (or every skill whose frontmatter marks it a satellite lifecycle command, if folder prefix is not the definition, Q6); aliases = each folder's frontmatter `aliases:`. The existing assertions then cover new skills automatically, including `admin-pbn-network-teardown`.
  - O2 Delete the registry/frontmatter assertions for the list, keeping the rest of the blueprint test: `skills:scan` and `contracts:verify` already scan every skill folder in `framework:verify:cheap` (`package.json:181`). Break risk: the header-source alias assertion (`test-satellite-network-blueprint.ts:269`) seems satellite-specific and may have no other owner. Low confidence; I did not trace `headerSource`.
  - Pick: O1. Deriving keeps every current assertion meaningful and removes the hand list. O2 only for assertions the chart proves are duplicated by `skills:scan`.
- D8 (#663) Template patterns.
  - O1 Fix both templates to the live shape (`/.spec/workspaces/[workspace]/context/[category]/[project]/unit-specs/...`, manifest and batch assignments under `unit-specs/`) and stop there (lock 3a, lesson-mined instance fix).
  - O2 O1 plus extend the input collection of the existing `unit-execution-lanes.test.ts` to also read the two template files' pattern strings and run them through the same `decideSpecPath` path. Not a new check: same test, same owner, same source function, wider inputs. Closes the exact blind spot the lesson recorded (`learnings/history/2026-09-14-template-path-convention-drift.md`: the done-criteria grep could not match the templates' placeholder spelling).
  - Pick: O2. The cost is a few lines in one test's collector; without it, the next path-convention move repeats #663 verbatim.

## 5. Pitfalls over the work's lifetime

- R1 Client installs still carry the broken fidelity copy until `framework:update` ships the fix; Korvat-style residue acceptance stays the workaround in the field. Removed by: nothing in this chart (release process owns it); the leaf's done state is framework-head behaviour, stated plainly so nobody reads it as "clients fixed".
- R2 Deleting dead variants (D5) could expose that some required inputs were only ever "enforced" by the dead text and are in fact supplied by convention. If a phase then runs without `unit_spec_path`, failure moves later. Removed by: Q2 verification before deletion, per input, naming the current enforcer or promoting the input to a live `required`.
- R3 Adding `.env.example` rows for machine-written values (D4) invites an operator to hand-fill `EMDASH_ADMIN_PASSKEY=`. Removed by: comment wording copied from the `EMDASH_TOKEN` row (`:52`, "written by the launch setup claim"), which has not caused that problem at this head as far as the seeds record.
- R4 Deleting the `key inputs` column (D6) touches 43 `SKILL.md` files; a mechanical column cut can corrupt rows whose cells contain `|` or wrapped text. Removed by: `skills:scan` (catalog parse) and `contracts:verify` passing as the leaf's proof, plus the template change landing in the same leaf so new skills stop re-adding the column.
- R5 Deriving the satellite list (D7) from folder prefix could pull in a future `admin-satellite-*` skill that is not a network lifecycle command and fail the blueprint test for a non-defect. Removed by: Q6 (name the defining property; if it is "user-invocable lifecycle command in the help skill", derive from that instead).
- R6 Fixing `.env.example` and templates in framework head does not repair client `.env` files or already-generated skills that inherited the old template shape. Removed by: nothing here; generated skills declare their own patterns and `unit-execution-lanes` already guards live ones. Client `.env` values are operator-owned and untouched.

## 6. Proposed split (one leaf per root mechanism, lock 7a)

- A1 `fidelity-role-source` (#642, M1). Outcome: `verify-mockup-fidelity.js` takes its role set from `section-contract.js`; a fixture component map with `consumes_shape: ["hero"]` passes and one with a bogus role fails (lock 4a pair). No dependency. Do first; it is the only seed blocking live client work.
- A2 `env-docs-single-source` (#636, #638, #639, M3-docs around the index). Outcome: `emdash-env.template` deleted (D1-O1), hint repointed, pinning test removed, `.env.example:24-25` note and `:63-65` Lens comment point at their sources instead of restating them; `validators:verify-secret-env-index` and the deploy test suite pass. Soft dependency on A3 only for where `EMDASH_FLEET_FILE` lands; sequence A3 first or decide both in A2's brief.
- A3 `secret-env-invisible-names` (#637 + F2, M2). Outcome: `EMDASH_ADMIN_PASSKEY` declared in `secret-env/index.ts` and listed in `.env.example`; verifier fails if the row is removed (demonstrated by deleting the row in a fixture run); `EMDASH_FLEET_FILE` decided and treated the same way or documented as shell-only in one named place.
- A4 `resolver-synopsis-one-copy` (#653, M3). Outcome: one full synopsis with `<json-file>` in `invoke-contract.md`; the other two runbooks point at it; the intake's repro command, corrected to a file path per the runbook, drafts without ENOENT. No dependency.
- A5 `dead-variant-when` (#666, M4). Outcome: zero `when: {subroutines:` in any `SKILL.md`; manifest validation rejects an unknown when-key (one good manifest passes, one with a removed-field key fails, lock 4a); formerly-dead required inputs each have a named live enforcer recorded in the leaf. Depends on Q2's answer being gathered inside the leaf before deletion.
- A6 `authoring-template-paths` (#663, M4). Outcome: both templates carry the live pattern shape; `unit-execution-lanes.test.ts` fails when a template pattern is substituted back to the old shape (test the test by the old string in the leaf's proof, then restore). No dependency on A5; same mechanism family, different validator, so separate leaves.
- A7 `satellite-test-derive` (#664, M5). Outcome: no hardcoded name/alias arrays in `test-satellite-network-blueprint.ts`; the test covers 13 `admin-satellite-*` skills including republish and network-decommission, and fails if a new satellite skill folder is added without registry/alias wiring (shown with a temp fixture folder or by reasoning from the derivation). No dependency.
- A8 `catalog-key-inputs-cut` (#667, M4). Outcome: no `key inputs` column in any `SKILL.md` catalog or authoring template; `skills:scan` and `contracts:verify` pass; the `key outputs` column is either cut in the same pass or the leaf records why it stays. Largest diff (43 files), lowest urgency; schedule last. Soft dependency: none, but it edits `write-content`/`dev-build-astro` `SKILL.md` tables while A5 edits their frontmatter, so run A5 and A8 in sequence, not parallel, to keep diffs clean.

Split rationale: A2/A3 share `.env.example` but different mechanisms (doc copy vs collector hole) and different proofs; merging them would make one leaf own both a deletion and a registry decision. A5/A6/A8 are all M4 but have three different existing owners (`validate-handoff-schema`, `unit-execution-lanes`, `scan-skill-shape` plus templates); one leaf per owner keeps each outcome checkable.

## 7. Practitioner questions and surprises

- Q1 Does anything run `scan-section-shape-alignment.ts` (or `sections:scan`) against a client project's `_component-map.json` during the component-build phase? If yes, D2-O2 (delete the fidelity membership branch) becomes safe and simpler. My grep found only framework-verify usage.
- Q2 For each formerly-dead variant in `write-content` and `dev-build-astro`, what enforces its `required` inputs today (batch lane spawn, phase route inputs, `validate-producer-consumer-bindings`)? Specifically `unit_spec_path`, `manifest_path`, `unit_id` (write-content) and `mockup_path`, `component_library_path` (dev-build-astro). A5 cannot delete until each has a named enforcer.
- Q3 Are the other when-keys (`target` in `dev-lens-connector`, `scope`, `deploy_action`, `parked_handoff_role`) declared inputs or real handoff fields in their skills today? D5-O2's new rule will surface any that are not; better to know the count before the leaf.
- Q4 Is `EMDASH_FLEET_FILE` a framework `.env` name (belongs in `.env.example`) or an agency-shell variable read from process env by design (`run-register.ts:78` reads injected `deps.env`)? Same question, smaller: is `.env.example:1`'s "names every secret the framework reads" the intended scope, or should the claim be narrowed to operator-filled secrets?
- Q5 Does any selector, human or script, choose subroutines from the catalog `key inputs` column without opening the subroutine file? `scan-skill-shape` parses only ids (`:379-432`), so no script found; the question is about agent reading habits the chart cannot grep.
- Q6 What defines membership in the satellite test's skill set: the `admin-satellite-*` folder prefix, listing in `admin-satellite-help`, or the network ledger lifecycle? `admin-satellite-network-decommission` decommissions a whole network while `admin-satellite-decommission` (already listed) works per site; the chart should confirm both belong.
- Q7 Earlier-chart overlap: `dataforseo-integration` (handed off 2026-11-14) tidied `.env.example` and explicitly left #638/#639 text as written (its `CHART.md` Destination and fork `env-example-format`), so A2 is new work, not a reopen. `shared-contracts` and `agent-latitude` moved file-shape checking to reader-side loaders (their `CHART.md` Destinations); A1's "read the contract through the existing loader" matches that direction. No open leaf under `issues/open/` touches this chart's files (grep for `verify-mockup-fidelity`, `emdash-env`, `secret-env`, `test-satellite` hits only verify logs).

Surprises, collected:

- F2: a second invisible env name, `EMDASH_FLEET_FILE`, sitting in the very template #636 is about.
- F3: the correct `COMPONENT_SHAPE_UNDECLARED` check already exists and reads the source; the blocking gate is a duplicate with a stale list.
- F4: #663's "blocked shape" is reading-dependent; under one fill only the batch-assignments pattern blocks, under the live-skill fill all three block. The seed is right that the templates are wrong, wrong about exactly how.
- F5: #666 has a third skill (`design-create-design-system/SKILL.md:97`) and the dead-variant stock is 14, not 13.
- F6: `resolveSecret` literals, the verifier's headline collector, cover 6 names; the index is held together mostly by the smaller collectors (deploy accounts, integration profiles, framework defaults). The blind spot is structural, not an oversight by one author.
