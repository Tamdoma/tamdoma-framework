# Final shape: single-source-contracts (A's picks under full autopilot)

Round: the whole map, one pick per fork, after map-merged.md and the four rebuttals. Head `d96cde15e4`. Picks are A's, not operator words. Corrections adopted from the rebuttals are marked **[from X]**.

## Charting observations A ran (2026-11-18, head d96cde15e4)

- O1 From a folder outside the repo, `bun -e "const c=require('<root>/.claude/skills/_shared/schemas/section-shape-contract.ts'); ..."` printed all 13 roles ending in `hero`; `Object.hasOwn(SECTION_SHAPE_BY_ROLE,'hero')` true, `'toString'` false. Exit 0.
- O2 `handoff-resolver.ts draft test-audit-technical-seo ... --overlay <file holding {"inputs":{"target_url":"https://example.com"}}>` exit 0, draft carries `inputs.target_url`. The same call with inline JSON gives ENOENT (B,C,E).
- O3 The skill registry entry has no user-invocable field (`name,category,outputType,argumentKind,aliases,...`); the satellite test reads front matter itself.
- O4 `bun run skills:scan` exit 0, `compliant=98`, at head, while four skills already carry catalogs without a `key inputs` column (`dev-cf-workers-setup`, `dev-create-pitch`, `dev-index-urls` (combined `key inputs/outputs`), `meta-create-blueprint`).
- O5 `validate-handoff-schema.ts` manifest validation (`:502-524`) has no closed list of top-level handoff fields.

## P1 · emdash-env.template (#636, #639)

Delete `dev-cf-workers-deploy/data/emdash-env.template` and the pin test "emdash env template carries all eight env names" in `deploy-core.test.ts`. Repoint `EMDASH_ENV_DOC_HINT` (`emdash-profile.ts`) at the root `.env.example`. The two halt tests in `emdash-profile.test.ts` keep asserting the halt code and env var and stop asserting the hint sentence **[from B]**. Replace the `.env.example` EmDash note "Names follow the accounts registry: <LABEL>_ matches the account's label." with one sentence saying each account names its env vars in its `*_env` fields in `deploy-accounts.yaml`. `EMDASH_FLEET_FILE` is a file path, not a secret; it stays documented at its reader (`admin-emdash-fleet/SKILL.md` `register`) and gets no `.env.example` row **[from B]**. What still catches a missing name: `validators:verify-secret-env-index` reads the deploy-accounts registry `*_env` fields.

## P2 · EMDASH_ADMIN_PASSKEY (#637)

Add `emdashAdminPasskey: "EMDASH_ADMIN_PASSKEY"` to `FRAMEWORK_DEFAULT_SECRET_NAMES` and an empty `.env.example` row under "Per client site", worded like the `EMDASH_TOKEN` row ("written by the launch setup claim"). The writer (`setup-claim.playwright.ts`) and the reader and refresher (`admin-session.ts`) use that constant instead of the string literal, so writer, reader and index share one name **[from B]**. Rejected: narrowing `.env.example` to operator-filled names (B), because `EMDASH_TOKEN`, written in the same call, is forced into the index by its `resolveSecret` readers (C,D); widening the collector to all env reads (109-177 names, needs an allowlist copy). Out of this chart, recorded only: `registerSecret` for the passkey value (C; no seed reports a leak and `EMDASH_TOKEN` is not registered either, D), the `admin-session.ts` default-path comment (B: not a contradiction), the ledger and pool-token names (C).

## P3 · .env.example consumer lists (#638)

Delete the "Used by ..." line under the Lens partner key and the "Used by ..." line under the Portal partner key **[from C: Portal list also misses `doctor.ts`]**; keep each section's "issued via ... README" or "issued by" how-to line (A,B,C,D,E after rebuttals).

## P4 · Fidelity role list (#642)

Delete `SECTION_SHAPE_ROLES` from `verify-mockup-fidelity.js`; `require` `section-shape-contract.ts` by a `__dirname`-relative path and test membership with `Object.hasOwn(SECTION_SHAPE_BY_ROLE, role)` (B,C,D; O1). No babel reader: `section-contract.js` needs `@babel/parser`, which client site repos lack (C,D; `LESSONS.md:123`). Delete the `SECTION_SHAPE_VOCABULARY.length === 13` assertion in `scan-section-shape-alignment.ts` **[from B; C found no test on it]**. Proof (4a): a component map with `consumes_shape: ["hero"]` passes the gate, an undeclared role fails with `COMPONENT_SHAPE_UNDECLARED`, run with cwd outside the repo. Out of this chart, recorded only: `section-shape-contract.md` field drift (C), `kit/contracts.md` role list (D); `template-composition.md:134` is a deliberate subset, not a copy (C).

## P5 · Resolver synopsis (#653)

One synopsis, in `handoff-drafting.md` `## Resolver Command`, with `<json-file>` for the four file flags (A,B,C,D). `invoke-contract.md` Step 2 and `input-resolution.md` replace their synopsis with a pointer to that section. Delete the `handoff-resolver.test.ts` test that pins `[--project <name>]` in three runbooks, with no replacement doc-literal test **[from B]**. No inline-JSON error in the reader (B,D; standing dissent C). What still catches a wrong call: the resolver's own ENOENT and its usage line.

## P6 · Authoring templates (#663)

In `_template/SKILL.md`, `meta-create-skill/kit/partitioned-skill-template.md` and `meta-create-skill/subroutines/phases/whole-skill-default.md`, replace each concrete `unit_execution` path pattern block with a pointer to a live skill whose patterns `unit-execution-lanes.test.ts` already checks (for example `arch-create-wireframe` for the workspace-context lane, `design-create-mockup` for the output-local lane) **[from B, D; C, E: third surface]**. The valid output-local pair in `whole-skill-default.md` is not "repaired" into a context path **[from B]**. In the same three files, remove teaching of handoff fields that `validate-handoff-schema.ts` rejects as removed (`outputs.deliverable_path`, `subroutines`) **[from C]**. No test extension to templates (D: needs a text scraper, 3a). The leaf owns the complete stop for `LESSONS.md:57` (template-path-convention-drift) and retires it. Recorded only: collapsing the three templates into one (A,D).

## P7 · Satellite command set (#664)

Delete `satelliteSkillNames` and `satelliteAliases`. The public set is every `admin-satellite-*` skill whose front matter says `user-invocable: true` (B,C,D; excludes the `admin-satellite-network-decommission` handoff worker). Delete the existence assertions that become tautological. Keep one check that the operator header's commands (`render-network-header.ts` `operatorCommands`) and that public set's primary `satellite-*` aliases name the same commands, in both directions, judged on the rendered header rather than source text where the test can render it **[from B]**. Proof (4a): the current tree passes; a header missing `/satellite-republish` fails. The leaf retires `LESSONS.md:58`. Recorded only: the help skill description list (C).

## P8 · Dead variant conditions (#666)

Delete the 14 `when: {subroutines: ...}` variants (`write-content` 6, `dev-build-astro` 7, `design-create-design-system` 1) and the 9 `when: {target: ...}` variants in `dev-lens-connector`, and repoint `dev-lens-connector` Startup step 4 at each selected subroutine's own front matter **[from C, E; D dissents]**. Both groups are proven unable to match by a mechanism: `subroutines` is rejected by `validate-handoff-schema.ts`; `target` is neither a declared input nor set anywhere, and every `dev-lens-connector` route starts with a subroutine whose own `inputs:` is the receiving manifest (C,E). Do not add a deleted variant's keys to a receiving subroutine **[from B: `unit_id` is a work-item field]**. The leaf records `validate-producer-consumer-bindings` output for the four skills before and after and names any static proof lost (D). The 2 `when: {mode: codebase}` variants in `test-audit-technical-seo` are not proven dead (`inputs.mode` is not rejected, D) and touch a feature question; recorded only. No manifest rule on `when` keys (E dissents): O5 shows the validator has no closed list of handoff fields, so the rule would need a new hand-kept list, the class this chart removes (2a, 3a). `LESSONS.md:82` stays: the mechanism stays reachable.

## P9 · Catalog columns (#667)

Delete the `key inputs` and `key outputs` columns (including the combined `key inputs/outputs` form) from every SKILL.md `## Subroutines` table and from their producers: `_template/SKILL.md`, `kit/skill-template.md`, `kit/partitioned-skill-template.md`, `whole-skill-default.md`, the updater `meta-update-skill-subroutines/subroutines/updater/skill-table.md`, and the optional-column lines in `skill-shape-contract.md` and `common-boilerplate.md` (A,C,D; B keeps outputs, standing dissent). `skills:scan` reads only `id` (O4). The leaf retires `LESSONS.md:96`.

## P10 · Lesson lines

Leaves P6, P7 and P9 own a complete stop (removal) and retire their lines in the same diff, as the installed lesson rule's Retire clause and the handoff audit require. Standing dissent C (leaves should leave `LESSONS.md` to the operator's sweep; the main checkout has an uncommitted `LESSONS.md` edit). The leaf branch starts from committed main, so the uncommitted edit does not enter it.

## P11 · Split

Seven independent leaves, each its own issue, no `blocked-by`: `fidelity-role-source` (#642), `env-example-sources` (#636 #637 #638 #639), `resolver-synopsis` (#653), `skill-template-patterns` (#663), `satellite-command-set` (#664), `dead-variant-conditions` (#666), `catalog-columns` (#667). File overlaps only (P6/P9 templates, P8/P9 SKILL.md, P5 `invoke-contract.md` with merge-queue leaves); `dev-build-astro/SKILL.md` is at 498 of 500 lines and P8 removes about 35, recorded as an order note, not a dependency.

## Final-shape check corrections (slots/final-shape-check-{B,C,D,E}.md), adopted by A

- K1 P1: two catchers, stated apart. The index verifier reads the shipped `deploy-accounts.example.yaml` and catches a released example name missing from `.env.example`; for a client's own accounts, `emdash-profile.ts` preflight catches a missing configured name or value (B).
- K2 P2: strike "`EMDASH_TOKEN` is not registered either"; `launch-core.ts` registers it before the email call (B). Redaction of the passkey stays out of this leaf because no seed reports a sink, not because of the comparison.
- K3 P5: delete only the three-runbook doc loop; keep the no-argument CLI spawn check (non-zero exit, empty stdout, usage on stderr) under a renamed test. The catcher for an inline-JSON call is ENOENT alone; usage prints only when `draft` or the skill is missing (B,C,D,E).
- K4 P6: removed-field teaching means `outputs.deliverable_path` only, in four files: `_template/SKILL.md`, `kit/partitioned-skill-template.md`, `whole-skill-default.md` and `kit/skill-template.md` (B,C). `context_loading.targets.subroutines` and the dispatch boilerplate `subroutines: ["partition/name"]` are live and stay (D,E). The whole `unit_execution` example block in `whole-skill-default.md` (mixed: stale spec path, output-local pair, retired `subroutine_path`) is replaced by the two pointers (C).
- K5 P4: drop the now-unused `SECTION_SHAPE_VOCABULARY` import and the "13-role" header wording in `scan-section-shape-alignment.ts` so `bun run lint` stays green (C). Do not edit `fidelity-gate.md`: its text hash is pinned by a model recording (D). Recorded-only line corrected: `template-composition.md` role list is a stale copy of `template-atoms.js` `CANONICAL_ATOM_ROLES`, missing `hero` (D).
- K6 P7: keep the front matter `name` equals folder assertion over the derived set (D).
- K7 P8: when a deletion empties `variants:` or a whole `inputs:` block, remove the empty key (C). The before/after binding record calls `scanLiveProducerConsumerBindings()` and keeps its returned classes and findings for the four skills; the module has no CLI (B). D checked all 9 `target` variants' required keys against each subroutine's own front matter: none lost.
- K8 P9: producers also include `meta-update-skill-subroutines/SKILL.md` (`skill_table_update` field list and example), `kit/subroutine-spec-template.yaml` and `libraries/subroutine-spec-schema.md` (`key_inputs`, `key_outputs`) (C). O4 correction: `dev-create-pitch` and `dev-index-urls` carry a combined `key inputs/outputs` column and `dev-cf-workers-setup` a `key outputs` column; P9 covers all three (C).
- K9 P11: P6, P7 and P9 each delete a `learnings/LESSONS.md` line, P6 and P7 on adjacent lines; file overlap only (C).

## Leaf review corrections (slots/leaf-review-{B,C,D,E}.md), adopted by A

- fidelity-role-source: exit 0 on a valid hero site and non-zero naming an undeclared role; test in `.claude/hooks/tests/`; lint judged against the scanner file's base diagnostics (B,C,D,E).
- env-example-sources: the hint is proven by a printed halt and reading, not the suite; broken-row run in a scratch tree from cwd (B,C,D,E).
- resolver-synopsis: synopsis names every file operand; one overlay run; `parallel.md` example stays (B,D).
- skill-template-patterns: pointers in three files, `deliverable_path` in four; proof grep on pattern keys only; `subroutine_path` field is live, only its stale value goes (B,C,D,E).
- satellite-command-set: rendered header via exported `renderNetworkHeader`; both directions proven by uncommitted in-worktree breaks (B,C,D).
- dead-variant-conditions: binding comparison keyed by phase skill and producer, every difference a removed dead branch, no new finding; manifests checked with `validateManifestStructure`; recordings not re-captured (B,C,D,E).
- catalog-columns: grep excludes `.jsonl` recordings; catalog id sets compared base to head; recordings not re-captured (B,C,D,E).
