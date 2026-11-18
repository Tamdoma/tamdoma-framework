# Map A: single-source-contracts

Head `d96cde15e4` (main, 2026-11-18). Read-only. Written before reading any other map.

## 1. Reproduction at head

- #636 reproduces. `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template:3-6` still says "Append this section to the root .env.example ... then fill in the values", example block `:20-26` holds `<placeholder>` values. `verify-secret-env-index-shared.ts:80` rejects non-empty values. The template is a second copy of the root `.env.example` EmDash section (`.env.example:20-53`), which already lists every agency and per-site name with comments. Only readers: `emdash-profile.ts:139` `EMDASH_ENV_DOC_HINT` and the literal pin test `deploy-core.test.ts:6432` "emdash env template carries all eight env names".
- #637 reproduces. `admin-session.ts:345` reads `EMDASH_ADMIN_PASSKEY` through its own `readEnvValue(envPath, ...)` (`:59`); `setup-claim.playwright.ts:288` writes it; no row in `.env.example`. The index verifier's name sources (`verify-secret-env-index-shared.ts:101-203`: `resolveSecret` literals, `secret_env` values, deploy-account `*_env`, integration profiles, `FRAMEWORK_DEFAULT_SECRET_NAMES` in `secret-env/index.ts:30-33`) never see a `readEnvValue` or `deps.env.X` read. Same escape found for `EMDASH_FLEET_FILE` (`admin-emdash-fleet/scripts/run-register.ts:78` reads `deps.env.EMDASH_FLEET_FILE`; no `.env.example` row; the template lists it at `:36`).
- #638 reproduces. `.env.example:63-66` "Used by mint-key, rotate-key, and the ensure-* provisioning commands" restates consumers; the README pointer is on the line above (`:64`). Sibling copy: `.env.example:73-74` Portal "Used by create-info-request and list-modules" (not checked against the portal code; low confidence it drifted).
- #639 reproduces. `.env.example:25` "Names follow the accounts registry: <LABEL>_ matches the account's label." Names are explicit per field: `deploy-accounts.example.yaml:3-16` (`label: tamdoma-primary`, `cf_account_id_env: TAMDOMA_CF_ACCOUNT_ID`, ...), read as-is by `emdash-profile.ts:147` (`entry.emdash?.email_sender_domain_env`) and collected by `collectDeployAccountEnvNamesFromRegistry` (`verify-secret-env-index-shared.ts:132-147`). The template repeats the wrong rule at `:3-5`.
- #642 reproduces. `verify-mockup-fidelity.js:67-71` `SECTION_SHAPE_ROLES` lists 12 roles; membership test at `:467`; `section-shape-contract.ts:196` declares `hero` as the 13th. An existing reader already parses the contract: `dev-build-astro/scripts/lib/composition/section-contract.js` `loadSectionShapeContract` (babel over `SECTION_SHAPE_VOCABULARY`), exported at `:379`. A typed subset in `scan-section-shape-alignment.ts:106-113` (`Set<SectionRole>`) is checked by the compiler, so it cannot name a missing role.
- #653 reproduces. Three copies of the same resolver synopsis say `<json>`: `orchestrator/invoke-contract.md:44`, `input-resolution.md:52`, `handoff-drafting.md:11`. The resolver says `<json-file>` (`handoff-resolver.ts:1244`). `parallel.md:108` already says "Write an overlay JSON file".
- #663 reproduces. `_template/SKILL.md:131-132` and `meta-create-skill/kit/partitioned-skill-template.md:38-39` teach `/.spec/[workspace]/context/[project]/manifest.yaml`. Live skills use `[output_path]/manifest.yaml` (`design-create-mockup/SKILL.md:118`, `design-create-compositions/SKILL.md:37`, `meta-create-skill/subroutines/phases/whole-skill-default.md:379`) or `/.spec/workspaces/[workspace]/context/<area>/[project]/unit-specs/manifest.yaml` (`arch-create-wireframe/SKILL.md:137`). Four skill-shape templates exist: `_template/SKILL.md` (396 lines, named canonical by `whole-skill-default.md:115` and `skills/AREA.md:12`), `kit/skill-template.md` (252), `kit/partitioned-skill-template.md` (325), and the example inside `whole-skill-default.md`. decideSpecPath block not executed here (inspection only; low confidence on the exact message).
- #664 reproduces. `test-satellite-network-blueprint.ts:119-145` lists 11 names and 11 aliases; `.claude/skills/admin-satellite-*` holds 13 folders (`admin-satellite-republish`, `admin-satellite-network-decommission` missing). Used at `:269` (help header lists every alias), `:439-441` (registry and frontmatter), `:703` (aliases resolve).
- #666 reproduces and is wider than the seed: 14 `when: {subroutines: [...]}` variants in three skills — `dev-build-astro/SKILL.md` (7), `write-content/SKILL.md` (6), `design-create-design-system/SKILL.md` (1, not in the seed). The resolver (`handoff-resolver.ts:155-163` `activeRequiredEntries`) reads `inputs[key] ?? draft[key]`; `validate-handoff-schema.ts:1069-1076` rejects both `handoff.subroutines` and `inputs.subroutines`, so `expected.includes(undefined)` never matches. The per-subroutine requireds the dead variants carry are already declared in each subroutine's own manifest (`dev-build-astro/subroutines/phases/mockup-analysis.md:8-12` requires `mockup_path`). Three copies of the variant matcher exist: `handoff-resolver.ts` `activeRequiredEntries`, `validate-handoff-schema.ts:714` `variantConditionMatches`, `validate-producer-consumer-bindings.ts:487` `variantConditionMatches`.
- #667 reproduces. `arch-create-analytics-config/SKILL.md:212` (`api/fetch-docs` row) lists `container_type, tracking_spa_mode, consent_mode` as key inputs. 43 SKILL.md files carry a `| key inputs |` column. The columns are optional by the updater's own rule (`meta-update-skill-subroutines/subroutines/updater/skill-table.md:120`: "Include `key inputs` and `key outputs` when those columns already exist"). The source is each subroutine's `inputs:` front matter.

None is fixed at head. Lesson lines: #663 `LESSONS.md:57`, #664 `:58`, #666 `:82`, #667 `:96`.

## 2. Root mechanisms

- M1 Prose copy of a machine contract. A doc, table or template restates what a file or code already declares: emdash-env.template vs `.env.example` and the registry (#636, #639), `.env.example` consumer lists vs the README (#638), runbook synopses vs the resolver's usage (#653), Key Inputs columns vs subroutine manifests (#667), skill templates vs live skills and decideSpecPath (#663). Best fix for each is deleting the copy and pointing at the source; syncing keeps the copy and its next drift.
- M2 Code copy of a contract list. A checker or test keeps its own list: `SECTION_SHAPE_ROLES` (#642), `satelliteSkillNames`/`satelliteAliases` (#664). Fix: read the source (the existing `loadSectionShapeContract`, the skills folder or registry).
- M3 Name index fed by partial collectors. `.env.example` is checked both ways against names collected from five sources, and any read that bypasses them escapes (#637, plus `EMDASH_FLEET_FILE`). Different from M1: here the index is the right single place and the collector is incomplete.
- M4 Dead condition after a field was removed (#666). The `when` copies per-subroutine requireds that the subroutine manifests own; the field removal killed the copy silently. Deleting the variants removes the copy; the subroutine manifest stays the source.

#637 and #666 do not share a mechanism with the doc copies; #664 and #642 share M2.

## 3. Systems view (operator message 4)

- Stocks: four skill templates (~1,200 lines); 43 Key Inputs tables; 3 runbook copies of one CLI synopsis; 1 env template duplicating 1 `.env.example` section; 2 consumer lists in `.env.example`; 2 hand-kept code lists (#642, #664); 14 dead variants; 3 copies of the variant matcher; 4 lesson lines about drift, each describing one instance.
- Flow in: every contract change (field removal, new role, new skill, CLI flag change) creates N stale copies, N being the copy stock. Flow out: only a seed or a lesson, one instance at a time, after harm. No copy is ever deleted; lessons ask the next author to "grep the parent catalog row" (`LESSONS.md:96`), which adds a manual step per copy.
- Reinforcing loop R1 (copy accretion): an agent writing a doc or template restates the contract to be helpful; the next author copies the template; copies grow with skills. R2 (lesson-to-check): each drift becomes a lesson, the lesson proposes a sync check (`LESSONS.md:96` "contracts:verify does not cross-check"), a sync check is one more copy of the rule that itself drifts (#642 is a checker copy).
- Balancing loop B1 (verify catches drift) is weak: only the env index has a two-way check, and it has blind collectors (M3). Nothing else balances.
- Leverage: cut the copy stock. Every deleted copy removes its whole future drift flow and costs no upkeep. Sync checks (3b-style) grow the stock of rules; under locks 2a and 3a they are refused unless they read the one source and own a real failure.

## 4. Material forks

F1 · emdash-env.template: delete or fix?
- a (pick) Delete the template, point `EMDASH_ENV_DOC_HINT` at `.env.example` (EmDash section), delete the literal pin test `deploy-core.test.ts:6432`, and correct `.env.example:25` to say each account names its env vars in its registry `*_env` fields. Removes #636 and #639 together. Cost: none known; the `.env.example` section already carries every name with comments (`EMDASH_FLEET_FILE` excepted, see F2).
- b Rewrite the template with empty values and the registry rule. Keeps two copies.

F2 · How does the env index see names read outside `resolveSecret` (#637, `EMDASH_FLEET_FILE`)?
- a (pick) Declare the names in the one name source the collector already reads (`FRAMEWORK_DEFAULT_SECRET_NAMES`) and add `.env.example` rows; the existing two-way index check then holds them. Cost: the next bypassing read can escape again.
- b Route the reads through `readSecret`/`resolveSecret` so the existing collector sees the literal. Removes the bypass for these two. `admin-session.ts` reads a client env file by path, not `process.env`, so this may not fit (needs check).
- c Teach the collector to scan `readEnvValue`/`deps.env` literals. A new collector, more code to drift.

F3 · `.env.example` consumer lists (#638, Portal sibling): delete or complete?
- a (pick) Delete the "Used by ..." lists; keep the pointer to the integration README. 2a.
- b Complete the list. Next command added drifts it again.

F4 · `SECTION_SHAPE_ROLES` (#642): how does the checker get roles?
- a (pick) Read them through the existing `loadSectionShapeContract` (or `require` the `.ts` under Bun). Good case: a `hero` component passes; broken case: an undeclared role fails (4a).
- b Add `hero` to the copy. Next role drifts.

F5 · Satellite skill lists (#664): what does the test keep?
- a (pick) Derive names from the `admin-satellite-*` folders, aliases from each skill's front matter; keep only the properties that are not tautological once derived (help header lists every alias; each alias resolves). Delete the "exists in registry" check if it becomes `folder exists ⇒ folder exists`.
- b Add the two names. Next skill drifts.

F6 · Runbook synopses (#653): one copy or none?
- a (pick) Keep one synopsis in `handoff-drafting.md` corrected to `<json-file>`, replace the other two with a pointer to it.
- b Delete all three and point at `handoff-resolver.ts` usage (agents then run it bare to read usage; one extra call).
- c Fix all three in place.

F7 · Key Inputs/Key Outputs catalog columns (#667):
- a (pick) Delete both columns from all 43 tables and from the templates and the updater (`skill-table.md`), keeping `id | purpose | use when | multi-fit`. The subroutine manifest is the source. Removes the mechanism, so the leaf retires `LESSONS.md:96`. Cost: a 43-file mechanical diff; an agent choosing a subroutine opens its file for inputs.
- b Generate the column from manifests. A generator is new machinery and a new stage.
- c Fix the one row. Keeps 42 other drift sites.

F8 · Skill templates (#663): fix two patterns, or cut the template stock?
- a (pick, low confidence) Fix the two patterns to the live `[output_path]/manifest.yaml` shape in both files, no new check (3a, lesson-mined). Cheap and in scope.
- b Cut to one template: delete `kit/skill-template.md` and `kit/partitioned-skill-template.md` or `_template`, point every reader at the survivor. Removes the duplicate stock, but widens scope into meta-create-skill's flow; needs its own fork if taken.

F9 · Dead variants (#666):
- a (pick) Delete the 14 `subroutines`-keyed variants; per-subroutine requireds stay in each subroutine's manifest. Needs a check that those manifests are enforced at dispatch, else the resolver loses a precondition (it never had it, since the variants were dead).
- b Re-key on `route`. `LESSONS.md:82` says `route` is a scalar name and cannot restore per-subroutine matching.
- c Plus a loud refusal in the matcher for a `when` key that is neither a declared input nor a draft field. A stop at the point of use (would retire `LESSONS.md:82`), but it is a new check; 3a allows it only with owner, evidence, failure and recovery. Three matcher copies would each need it, which argues for collapsing them first (scope question).

F10 · Three variant matchers: in scope?
- Pick: out of route for this chart unless F9c is taken; record under Off route with the three paths.

## 5. Pitfalls

- Deleting the template while a test pins its text: delete `deploy-core.test.ts:6432` in the same leaf (literal pin, 4a).
- Pointing `EMDASH_ENV_DOC_HINT` at `.env.example` while two halt tests pin the old string (`emdash-profile.test.ts:460,557`): update them to the new hint, they assert a user-facing message.
- `.env.example` is release-owned and replaced in client repos on update (`admin-factory-update/SKILL.md:14,31`): every edit lands through framework release, no client-side step.
- Deleting Key Inputs columns: a contracts check or scan may require the column. Check `contracts:verify` and `skills:scan` before handoff (charting observation).
- Reading the `.ts` contract from a `.js` CJS checker: use the existing `loadSectionShapeContract` to avoid module-format surprises.
- Deleting dead variants: confirm no test fixture asserts their presence (`grep subroutines: .claude/hooks/tests`).

## 6. Proposed split (one leaf per mechanism, 7a)

1. `env-doc-sources` (#636 #637 #638 #639): delete the template, fix the label note, delete consumer lists, declare the two bypassing names. One leaf: all edits share `.env.example` and one verifier.
2. `contract-list-reads` (#642 #664): checkers read the source list. Could be two leaves (different files, independent outcomes); one leaf is fine under 7a since both are M2.
3. `doc-contract-copies` (#653 #663 #667): delete or collapse prose copies. #667 is large and mechanical; #653 and #663 are small. Could split #667 alone.
4. `dead-variant-conditions` (#666): delete the 14 variants.

No dependencies between them. Lesson retirement: #667 (removal of the column) retires `LESSONS.md:96`; #664 retires `:58` only if the pattern is removed from that file and not reachable elsewhere (one file; likely yes for that test); #663 and #666 instance fixes keep their lines under 3a unless F8b or F9c is taken.

## 7. Practitioner questions and surprises

- Do agents actually use the Key Inputs column when choosing a subroutine? If yes, deleting it moves a read into each subroutine file. A model-knowledge view: tables of contents that duplicate source drift in every large docs set; the usual practice (e.g. generated API references) is to generate or omit, never hand-sync.
- Surprise: `design-create-design-system` carries a dead variant the seed missed.
- Surprise: three copies of the variant matcher; a fix to one does not reach the others.
- Surprise: `EMDASH_FLEET_FILE` escapes the env index the same way as #637.
