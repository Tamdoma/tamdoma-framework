# Plan: repair-brief-projection

Brief: `brief.md`. Design: `design.md` (repair-projection fork pick 1a, signposts 1a-7a).
Source issue: Tamdoma/tamdoma-framework#572.

Defect confirmed live: `verify-network.ts` `repairBrief` copies `planRow.client_link` verbatim into `base.client_link` (`scripts/verify-network.ts:2562`), and `loadLinkPlan` returns `LinkPlanFile` whose `client_link` carries planner-only `body_link_planning` (`arch-plan-satellite-network/scripts/link-allocator.ts:74-86`). `page-brief.schema.json` `client_link` has `additionalProperties: false`, so `assemble-page.ts` rejects the emitted repair brief with `BRIEF_SCHEMA_INVALID`. The overlay also only runs for `topn_list` buckets, so a stale copied `client_link` survives on every other page-kind repair, and a synthesized base never gets the projected link.

## Decisions

D1. One shared projection helper `projectWriterClientLink` in `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`, beside the `ClientLink` type. Signature: `(link: ClientLink | undefined) => { url: string; anchor_type: string; anchor_text: string; position: 'body' } | null`. Returns a fresh four-field object when `link.position === 'body'`, else null. Structural input accepts `body_link_planning` and any other planner fields; the output never carries them.

D2. `prepare-briefs.ts` `clientLinkFor` delegates to the helper; the local `BriefClientLink` interface stays as the return annotation. Byte-identical output for every current input.

D3. `verify-network.ts` `repairBrief`: for every shared-path bucket (the path after the display and chrome early returns — page units and dilutor_choice), delete `base.client_link` then apply the helper to `site.linkPlan.pages.find(slug).client_link`. This replaces today's `topn_list`-only verbatim copy (current lines 2554-2567). The `ranked_window` and the `prep === undefined` client-url/name/planned-topn overlay stay inside the `topn_list` branch. Display and chrome buckets return before this code and carry no link.

D4. Synthesized page base projects `editorial_identity` to the five schema fields (identity_id, site_reason, topic_focus, research_method, voice), the same projection `briefJson` applies in prepare-briefs. Design's "Open for the plan" answer: field-by-field comparison of the synthesized base against `page-brief.schema.json` shows `about_title` on a real 1.1.0 persona is the only composed-invalid field. `provider_context` is `["object","null"]` (any geography passes), `direction` is `additionalProperties:false` with the three emitted keys, `voice_seed` emits exactly min/max/target_mean/target_variance/formality/clause_depth_target, `supplied_facts` is `normalizeSuppliedFacts` output with only schema properties, `topic_facts` re-uses the topic-facts file shape the fact `$def` describes, `update` fields match `update`/`judged_source`/`cycle_idea` defs. No other projection is added (design: minimal projection fixes, never a weaker schema).

D5. `verify-network.ts` compiles `validatePageBrief` from `data/page-brief.schema.json` next to `validateManifest` (the Ajv2020 instance already exists at line 142). Composition moves inside `main`'s existing `try`: after the site loop, iterate `buckets.values()`, skip buckets whose items map to no repair kind (the `unmapped` guard the write loop already uses), call `repairBrief`, and for every `bucket.page_unit === true` brief run `validatePageBrief`; on failure throw `haltErr('REPAIR_BRIEF_SCHEMA_INVALID: ' + site_id + '/' + slug + ': ' + <repo-relative repair spec path> + ': ' + JSON.stringify(validatePageBrief.errors))`. `haltErr` prepends `VERIFY_`, so the code reads `VERIFY_REPAIR_BRIEF_SCHEMA_INVALID`. Compose is placed before the write loop so an invalid payload stops every write. Display, chrome and dilutor_choice envelopes are not page-brief schema targets (design exclusion; dilutor_choice lacks direction by contract and its update rows are not page-brief evidence).

D6. The existing `catch` turns that throw into `verdict = 'halt'` + `haltDetail` + stderr; the tail then writes the FAILED log facts, removes `findings.json`/`repairs.json` under the control dir, and exits 1 without calling `gateRepairsMain emit`, so no repair unit is dispatched. Design's second "Open for the plan" answer: the halt reaches the existing path by moving brief composition inside the `try` while `atomicWrite` of each brief stays in the `verdict !== 'halt'` block after it.

D7. No env vars needed: `akrogon status` shows no `Missing:` lines and `env_names: []`. No paid or live operations: every proof is an in-process `runMain` fixture run.

D8. Deliberate-break witness: restoring the verbatim copy `base.client_link = planRow.client_link` (pre-fix line 2563) turns criterion 1's test red with `BRIEF_SCHEMA_INVALID` on assembly — recorded beside the criterion. The red for criterion 2/3 comes from the current code itself (stale copied link on non-topn; missing projection on a synthesized base; `about_title` schema failure), and criterion 4's red is the absent halt.

## Read-first paths

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `repairBrief` (2448-2640), main loop + write loop (2904-2915), `validateManifest`/`haltErr`/`atomicWrite`, `updateFindings` (1121), `LinkPlanDoc` (229), `briefsOf` (498).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `clientLinkFor` (307), `briefJson` identity projection + `validateBriefSchema` (1026-1098).
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `ClientLink`, `LinkPlanPage`, `normalizeSuppliedFacts`.
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` — emitted-brief contract.
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` — `ClientLink.body_link_planning` (74-86), produced at 348-365.
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` — `EditorialIdentity` with optional `about_title` (34-41).
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — fixture spine (makeRepo, writeLinkPlan, writeBriefWith, writePersona, writeWeaveManifest, writeLedger/cycleSite/pendingIdea, runVerify/runScript/repairSpecAbs).
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — B1.1 projection test (1738), new_article fixture (1058), runPrep/expectOk.
- `learnings/LESSONS.md` — reviewed; no lesson changes this plan (the copy-instead-of-derive mechanism is this leaf's subject, not a new rule).

## Interfaces

- New export `projectWriterClientLink(link)` on `content-weaver-contract.ts` (D1). Callers: `prepare-briefs.ts` `clientLinkFor`, `verify-network.ts` `repairBrief`.
- `verify-network.ts` local `LinkPlanDoc.pages[].client_link` keeps its four-field shape (TS narrowing hides `body_link_planning`; runtime carries it — that is exactly why the helper owns the projection).
- Repair brief JSON at `<site>/04-content/briefs/repairs/<slug>.json` gains `VERIFY_REPAIR_BRIEF_SCHEMA_INVALID` as a new verifier halt code; consumers unchanged (assemble-page keeps `BRIEF_SCHEMA_INVALID`).

## Waves

Serial-solo is not triggered: wave 1 holds two units with disjoint owned paths and no shared fixture file.

### Wave 1

**U1 — shared helper + prep delegation**
Owns: `scripts/content-weaver-contract.ts` (helper), `scripts/prepare-briefs.ts` (`clientLinkFor`), `test/prepare-briefs.test.ts` (criterion 5 case).
Shared test resource: none (tmp repos only).
Depends on: nothing.

**U2 — verify repairBrief projection + halt validation**
Owns: `scripts/verify-network.ts` (overlay all shared-path bases, identity projection, `validatePageBrief`, compose-inside-try), `test/verify-network.test.ts` (criteria 1-4 cases).
Shared test resource: none (tmp repos only).
Depends on: nothing — U2 calls the helper signature U1 defines; the interface is fixed by this plan so the units do not need each other's diff first. If merged order matters, U2 lands after U1 so `verify-network.ts` always compiles; same-wave is safe because the leaf lands as one commit set on one branch.

### Files

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`

### Docs

`write-satellite-content` SKILL.md and subroutines describe `client_link` as the four-field writer link already; verify.md describes the halt path generically. No agent or human doc is affected.

## Criteria -> observations

Each criterion's proof command runs through `akrogon run-check`. `--test-name-pattern` narrows to the named cases; the same tests and cases still run. Sizes are minutes. Rerun trigger for all: any edit to the three scripts or the schema.

### Criterion 1 — top-N repair brief assembles at spec_path (copied prep base + synthesized base)

Test (new, verify-network.test.ts): `a topn repair brief projects the plan client link and the emitted spec assembles, for copied and synthesized bases` — one repo, rank placement, dossier geography with google_rating ranking, two topn_list pages both planned and repaired by pending `refresh` ideas in open `cycle-1`: `best-tucson-hvac` with a copied prep brief, `synth-topn` with no prep brief (synthesized base; persona carries `about_title`). The link plan page rows carry `client_link` with `body_link_planning`. Assertions: both repair briefs exist at `spec_path`, `client_link` equals exactly `{url, anchor_type, anchor_text, position:'body'}`, `update.cycle_id === 'cycle-1'` with the page's idea, `validatePageBrief` passes both in-test; then real `assemble-page` on the emitted spec path + a draft body carrying `[[BODY_LINK_HOST]]` returns 0 and the written page body contains `[Client Home](https://client.example/)`. Evidence drafts bind the assembled final body.

- Boundary: emitted `spec_path` file -> real `assemble-page.ts`.
- Failure caught: planner fields reaching the writer brief (today's verbatim copy).
- Observation: exit code 0 + `ASSEMBLY_OK` + client link in the written page.
- Command: `akrogon run-check --name c1-topn-repair-assembles -- bun test --isolate --timeout=60000 --test-name-pattern "topn repair brief projects" ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- Deliberate break: today's verbatim copy is the violation — pre-fix run showed red: `expect(copiedBrief.client_link).toEqual(projected(CLIENT))` received `{...CLIENT, body_link_planning: {...}}`. Check: `check c1-topn-repair-assembles: 1 implementation/check-c1-topn-repair-assembles-1794148416128-2015130.log`
- Size: minutes. Rerun trigger: scripts/schema edit; inputs are the in-test fixture, no model, no recording.

### Criterion 2 — non-top-N projection and stale-copy removal

Test (new, verify-network.test.ts): `non-topn page repairs project a planned body link and drop stale copies for absent or footer placements` — home placement: `home` carries the body link (plan row with `body_link_planning`), repaired with a synthesized base (no prep brief); `page-02` has no plan link but its prep brief carries a stale `client_link`; `page-03` has a footer-position plan link and a stale prep `client_link`. Assertions: `home` repair brief `client_link` is the four-field body projection; `page-02` and `page-03` repair briefs have no `client_link` key at all.

- Boundary: emitted repair brief JSON.
- Failure caught: verbatim copy for non-topn pages and stale prep fields leaking (both live today — projection only runs under `unit_type === 'topn_list'`).
- Observation: the three emitted briefs' `client_link` presence/shape.
- Command: `akrogon run-check --name c2-non-topn-projection -- bun test --isolate --timeout=60000 --test-name-pattern "non-topn page repairs" ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- Checked condition per D3: "a non-planned or footer page never emits client_link" is violated by the stale-copy path today — the test is the case that fails on the violation. Recorded red: `expect(homeBrief.client_link).toEqual(projected(CLIENT))` received `undefined` (projection never runs outside `topn_list` today). Check: `check c2-non-topn-projection: 1 implementation/check-c2-non-topn-projection-1794148416697-2015586.log`
- Size: minutes.

### Criterion 3 — every emitted page-style base passes page-brief.schema.json

Same two tests validate every emitted page-unit repair brief with `validatePageBrief` in-test; the synthesized `synth-topn` case carries a persona with a full editorial identity including `about_title` (real 1.1.0 persona shape) — red pre-fix on `additionalProperties`.

- Command: same as C1 (`c1-topn-repair-assembles` covers the full-identity synthesized base); `akrogon run-check --name c3-bases-schema -- bun test --isolate --timeout=60000 --test-name-pattern "topn|non-topn" ./.claude/skills/write-satellite-content/test/verify-network.test.ts` runs both cases.
- D4's answer (only `about_title` fails) is re-checked by the in-test `validatePageBrief` pass over every emitted brief.
- Size: minutes.

### Criterion 4 — invalid composed brief halts before write/dispatch

Test (new, verify-network.test.ts): `a schema-invalid composed repair brief halts verify before writing or dispatching any unit` — copied prep brief carrying a schema-illegal extra key (`bogus_planner_field`) plus a second clean repairable page on the same site; run verify. Assertions: exit 1, stderr contains `VERIFY_REPAIR_BRIEF_SCHEMA_INVALID`, the site id, the slug, the repair path `briefs/repairs/page-01.json`, and a schema error (`bogus_planner_field`); `findings.json` and `repairs.json` absent; the invalid payload file absent at its spec path; the log written by the tail has `result: FAILED`.

- Boundary: the verifier halt path (stderr + control outputs + log facts).
- Failure caught: producer emitting an invalid deliverable and dispatching repairs for it.
- Command: `akrogon run-check --name c4-invalid-brief-halts -- bun test --isolate --timeout=60000 --test-name-pattern "schema-invalid composed repair brief" ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- Checked condition per D5/D6: "invalid payload is not written, no unit dispatched" — the case fails pre-fix. Recorded red: `expect(r.code).toBe(1)` received `0` (`WRITTEN .../repairs.json 2`: both briefs written and dispatched, the invalid one included). Check: `check c4-invalid-brief-halts: 1 implementation/check-c4-invalid-brief-halts-1794148417225-2015970.log`. The bogus key survives composition permanently since nothing projects top-level unknown keys, so the halt stays reachable after the fix.
- Size: minutes.

### Criterion 5 — prep retains projection and rejects invalid composed briefs

Tests: existing `B1.1 prep maps only planned body links and drops body_link_planning` (prepare-briefs.test.ts:1738, unchanged — proves the helper preserves prep output); new case `prep rejects a composed brief the page schema refuses` — open cycle with a pending `new_article` idea whose `slug` carries a space (ledger schema accepts it; page-brief `slug` pattern refuses). Assertions: `runPrep` exit 1, stderr `PREP_BRIEF_SCHEMA_INVALID`, no `briefs/<slug>.json` written.

- Boundary: prepare-briefs halt on its composed payload.
- Failure caught: a regression that removes prep's own validation while extracting the helper.
- Commands: `akrogon run-check --name c5-prep-projection -- bun test --isolate --timeout=30000 --test-name-pattern "B1.1" ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (check c5-prep-projection: 0, implementation/check-c5-prep-projection-1794148420118-2018409.log — green pre/post, proves retained projection) and `akrogon run-check --name c5-prep-invalid-halt -- bun test --isolate --timeout=30000 --test-name-pattern "schema refuses" ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (check c5-prep-invalid-halt: 0, implementation/check-c5-prep-invalid-halt-1794148419558-2017696.log — green pre/post; the guard already exists, this case is its first coverage and the regression evidence for D2, so green at planning is correct).
- Size: minutes each.

### Regression guard (not a new criterion)

`akrogon run-check --name suites -- bun test --isolate --timeout=240000 ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — the two touched suites stay green at head (base: 53 + 144 pass per readiness proof). Minutes.

## Notes for review

- Brief/design wording check: design names "every page-style repair (every page kind)"; plan reads "page-style" as `bucket.page_unit` — dilutor_choice, display and chrome stay outside `page-brief.schema.json` per the design's own exclusion of dilutor-choice envelopes and display/chrome contexts.
- `client_url`/`client_name`/`planned_topn_slug` synthesized-base overlay stays `topn_list`-only (existing behavior, D9 comment); `assemble-page` accepts a brief carrying `client_link.url` without `client_url`, so the `home`-kind synthesized base needs no dossier fields to assemble.
- Open limitation: a stale prep brief carrying schema-invalid fields unrelated to `client_link`/`proper_noun_allowlist`/`topic_bindings`/`children`/`ranked_window`/`supplied_facts`/`provider_context`/`update` now halts the run (that is the intended producer-refusal behavior, criterion 4); the repair loop cannot re-dispatch until the stale field is removed.
