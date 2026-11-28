# Plan: family-route-unit

One batch unit per template family, schema facts out of the batch lane into a build-time data file. The lane already accepts the family shape (composition-spine stage-10 proves it ran once); the fix is prep's unit emission plus deletion of the dead inline-facts transport, proved over the schema-spine fixture converted to hold a two-member family.

Test commit `1c20b9d4a9` (leaf branch) carries every criterion test, capture rewrite and fixture input named below, ahead of all product code. Every wave holds exactly one unit and the waves chain, so this is a serial-solo run: A implements the plan itself with no workers.

## Decisions

- D1 — Family unit shape: `unit_id: family:<key>`, `unit_type: page`, `path` = `src/pages/[...<param>].astro` (param per `phases/page-assembly.md` Named Template Types step 2), `spec_path` = `<composition_maps_path>/templates/<key>.json`; carries the composition-spine-proven `composition_path` (same file) and `data_files` (member data files) alongside. Members come from composition `pages[]`; the member route is the writer-manifest route the member data file carries (normalized, trailing slash stripped by derive-page-data). Custom and secondary units unchanged.
- D2 — Facts transport: prep writes the injector output verbatim to `src/data/shared/schema-facts.json` (offers: `src/offers/<slug>/data/schema-facts.json`); every page imports it at build time and emits its own route's row graph; lookup strips a trailing slash on both sides (same rule as `.page-map.json` in `test-verify/subroutines/verify/render-coverage.md`); no entry means no JSON-LD; the worker never Reads the file; prep rerun is the refresh path.
- D3 — Lane deletions: `schema_unit_ids` manifest check, `schema_facts` copy in `createBatchItems`, facts join in `repair`, both `SCHEMA_FACTS_MISSING` refusals, the two `dev-assemble-batch/SKILL.md` `## Work` line-53 sentences, the finalize repair-facts sentence.
- D4 — Family form-keys: step 4.4 stamps the family unit with every `form-keys.yaml` row whose `routes` meet any member route, `routes` stripped as today.
- D5 — Spine fixture conversion: drain-cleaning converts from custom unit to planned service-family member; pipe-repair is the unplanned member; custom set is home/contact/thank-you; the producer plan still binds `/services/drain-cleaning/` (with slash) while member data routes carry none — the inverse-shape pair criterion 4 requires.
- D6 — Proof split: lane shape + repair staging in `batch-lane-fixtures.test.ts` (free); file-transport consumer proof in `schema-spine.test.ts` over one paid worker re-record (design 4a); producer recordings untouched.
- D7 — Repair ownership: SCHEMA findings on a member stage against `family:service` at the shared rest route path, because render-coverage already derives ownership by matching the `.page-map.json` `src/pages/` source to the manifest unit path. No new mechanism.
- D8 — Status-page schema stays as-is: `--schema-facts` is the generator's CLI input, not batch-lane transport; stage 11 proofs unchanged.
- D9 — The harness is validated at plan time with a contract-conformant stand-in recording, then discarded; the implement lane re-records against real docs edits and iterates harness-vs-worker failures by reading failure causes, never by weakening assertions.

## Read-first paths

- `docs/reference-index.md` → `.claude/skills/AREA.md` (batch-lane entry), `.claude/hooks/AREA.md`.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` (steps 2.2, 4.4, 4.5).
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (CUSTOM procedure step 7, Named Template Types steps 1-8).
- `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md`.
- `.claude/skills/_shared/scripts/batch-lane.ts` (create/repair/fit emission).
- `.claude/hooks/tests/schema-spine.test.ts` + `.claude/hooks/tests/fixtures/schema-spine/` (converted fixture).
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` (lane harness).
- `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/` (proven family-unit precedent).
- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` (review-vs-blocking behavior).

## Needed interfaces

- injector stdout shape `{ "<route>": { route, template, graph, token_values, required_relationships } }` — unchanged, consumed as file content.
- batch handoff `work.items[]` — family unit fields per D1; validate-handoff schema tolerates added keys (proved green at head).
- Astro build-time JSON import of `src/data/shared/schema-facts.json` — vite native; a missing file fails the build loudly.
- worker log `## Bindings` rows `- {route: ..., unit_id: ...}` — composition-spine precedent.

## Waves

### Wave 1 — `u1`: worker contract + prep prose (docs only)

Owned paths:
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` — step 2.2 family-unit emission per D1, injector-output file write per D2, facts join and SCHEMA_FACTS_MISSING halt removed; step 4.4 family form-keys per D4.
- `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md` — `## Selection` batch-path rewrite per D2 (keys: member route from data file, custom/secondary route from file position under `src/pages/`, slash-insensitive compare, no entry no JSON-LD, never Read); drop the `schema_facts`-coupled clauses in Token Resolution; keep ID/emission-safety sections.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — one clarifying sentence in Named Template Types step 8: the binding route value the worker has is the route in the member data file.
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — delete the repair-facts sentence.
- `.claude/skills/dev-assemble-batch/SKILL.md` — delete the two line-53 sentences.

Shared test resource: none (docs). Must land before wave 3 because the paid worker capture reads these docs.

### Wave 2 — `u2`: lane deletions + test-file deletions

Owned paths:
- `.claude/skills/_shared/scripts/batch-lane.ts` — D3 deletions.
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` — already committed in `1c20b9d4a9`; this unit owns no further edit unless iteration demands.

Shared test resource: none. Depends on nothing; can run parallel to wave 1 in principle, but serial-solo ordering is fine because wave 3 needs both.

### Wave 3 — `u3`: paid worker re-record + recording replacement

Owned paths:
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/**` — wholesale replacement.
- `.claude/hooks/tests/fixtures/schema-spine/README.md` — pipeline description update.
- `.claude/hooks/tests/schema-spine.test.ts`, `.claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts` — iteration-only edits when a failure traces to harness error (never to weaken assertions).

Shared test resource: the schema-spine fixture recording (shared with no other leaf work). Depends on waves 1+2 committed.

Command:

```
akrogon run-check --name fru-worker-recapture --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/family-route/family-route-unit -- bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage worker
```

- Budget: minutes n=6, sessions m=2. Reason: nearest same-shape history `occ-rec-worker` (office-coordinates-reach-schema, implement) finished green in 2.6 minutes; n is at least twice that; m is one planned capture plus one spare retry inside the same run-check when the first session halts early. Paid? yes — one real `claude -p` worker session.
- Grant reference: leaf `readiness.yaml` grants, `by: standing` 2026-11-23 item 3b ("every money or usage limit (paid re-records, live deploys, long browser runs) is declared in design, planned inside the named leaf's plan, or proven unplanned-urgent inside fix"); the re-record is design decision 4a. Created IDs: the run-check id and the capture session_id go into implement's pass artifact.
- Run must start clean: no local `.temp/schema-spine` leftovers outside the capture's own staging; waves 1+2 committed.
- Iterate: run `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts`. Failures tracing to worker non-compliance on a contract-satisfying recording → fix wave-1 docs and re-record inside budget. Failures tracing to harness error → fix the harness free. Do not re-record for worker-aesthetic reasons.

## Verification table

Commands run from the worktree root. Sizes: batch-lane-fixtures cases run in under one second each; the spine suite ran its real builds in under ten seconds total at plan time.

| # | Criterion | Proof command | Proof test | Size |
|---|---|---|---|---|
| 1 | create+fit over custom units plus one 150-member family unit: no `output_path collision`, no `unit-over-limit`, exactly one `family:services` item beside the `services` hub | `bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts -t '150-member family unit beside a custom hub'` | batch-lane-fixtures "create and fit accept a 150-member family unit beside a custom hub of the same key" | seconds |
| 2 | every family member emits exactly one JSON-LD block byte-equal to its own facts row | `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts` | stages 8-9 "every built page graph equals its facts file row; the rowless member emits none" (+ criterion-4 tail: two distinct rows on one rest route file) | minutes |
| 3 | file transport in the rest route file; bindings cover every composition member; member binding removal fails the comparison | same as #2 | stage 7 "the recorded rest route file imports the facts file and inlines no graph" + "the recorded worker log binds every composition member" | minutes |
| 4 | one facts-file edit inside drain-cleaning's row changes only drain-cleaning's JSON-LD on rebuild; inverse trailing-slash shapes | same as #2 | stages 8-9 "one facts file edit reaches only its own member page on rebuild" | minutes |
| 5 | create over the no-facts shape passes (regression pin); repair staging a SCHEMA finding without facts passes; no item carries `schema_facts` | `bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts` | "create accepts a manifest with neither schema_unit_ids nor schema_facts" + "repair stages a SCHEMA_ finding unit that carries no schema_facts"; spine stage-10 mirrors over the family unit | seconds |
| 6 | pipe-repair (unplanned) emits no JSON-LD; schema-conformance gate still exits 0 | same as #2 | rowless-member assertions in the criterion-2 test + "the configured schema-conformance gate passes on the built output" | minutes |
| 7 | drain-cleaning's bound JSON-LD matches its own row | same as #2 | per-route comparison inside the criterion-2 test | minutes |

Suite wiring: both files run inside `bun run hooks:selftest` → `framework:verify:core` → the merge `verify` check. No merge_checks additions.

Rerun trigger (model/outside stage): the worker recording replays whenever worker-facing inputs change — prep emission shape (compute-batch-assignments step 2.2/4.4), `schema-graph-rendering.md` batch-path text, page-assembly family steps, `dev-assemble-batch/SKILL.md` Work contract, or the fixture's composition/member data. Producer-side changes (schema-plan producer, injector) never trigger it: producer recordings are pinned by design 4a and the injector output is recomputed at capture/test time. The recording's real consumer replays: spine stages 8-10 builds and gate runs.

## Evidence at plan time

Red for missing/broken behavior (run-check ids; logs under `implementation/`):

- `plan-red-c5-repair-stages` exit 1: `batch-lane: SCHEMA_FACTS_MISSING:homepage` — criterion 5 repair half red at head.
- `plan-red-c10-repair-spine` exit 1: same refusal in the spine harness — spine mirror red.
- `plan-red-c3-family-spine` exit 1: 20 of 37 fail — committed recording holds neither the family file nor file transport.
- `plan-harness-full-standin` exit 1 with exactly the four intended reds (two recording-shape, two repair) after harness validation; everything else green over a contract-conformant stand-in.

Regression pins green at head on the new shape: `plan-red-c1-create-fit` exit 0 (criterion 1), `plan-pin-c5-create-shape` exit 0 (criterion 5 create half), `plan-red-c6-lane-create` exit 0 (spine lane mirror).

Harness validation and violation reds (stand-in pages since discarded, recording tree restored byte-clean):

- `plan-harness-c2-validation` exit 0: row-comparison test green over conformant stand-in — harness correctness.
- `plan-harness-c4-validation` exit 0: mutation test green over conformant stand-in.
- `plan-harness-c6-gate` exit 0: gate green with pipe-repair rowless (review finding non-blocking confirmed end-to-end).
- `plan-red-c4-exact-lookup` exit 1: exact-match lookup violation — "drain-cleaning emits the edited row / Expected to contain MUTATED-DRAIN-ROW" fails. The condition case catches the violation.
- `plan-red-c3-inline-graph` exit 1: import-dropped/inline violation — "the recorded rest route file imports the facts file" fails on missing `schema-facts.json` import.

## Condition checks

| Decision | Condition | Case or traced reason | Red evidence |
|---|---|---|---|
| D2 lookup normalization | a page whose key differs only by trailing slash must still resolve its row | criterion-4 mutation test — inverse shapes in fixture; propagation exists only through normalization | `plan-red-c4-exact-lookup` (exact-match violation) |
| D2 file transport | the rest route file must import the file, never inline | stage-7 import assertion + absence of the organization `@id` literal | `plan-red-c3-inline-graph` (import dropped) |
| D2 no-entry no-emission | pipe-repair must emit nothing in the baseline build | rowless-member assertion in criterion-2 test | red at plan time by absent recording (`plan-red-c3-family-spine`); validated green over stand-in |
| D1 exact unit set | neither the family unit nor a same-key hub is dropped or overwritten | sorted id-set equality in the criterion-1 test | regression pin green; the collision class (two member rows on one path) cannot be produced because prep emits one row — a reverted prep would recreate per-member units and fail id-set equality |
| D3 repair staging | SCHEMA findings stage without refusal and without facts | lane + spine repair cases | `plan-red-c5-repair-stages`, `plan-red-c10-repair-spine` |
| D7 binding completeness | every composition member carries a binding row | stage-7 binding assertion | cannot run at plan time (no log.md exists in a valid new-shape recording); implement runs the member-binding-row deletion against a scratch copy of the new recording and records the output |
| D2 write-before-import | the facts file exists before any page importing it builds | capture writes pre-session; spine seeds pre-build; a missing file fails the Astro build loudly (module resolution), never silently — traced, no case needed beyond the build itself | build failure class confirmed during plan-time iteration (old recording's data-file import failure surfaced as a build error, not a pass) |

## Docs checklist

- `.claude/hooks/tests/fixtures/schema-spine/README.md` — pipeline description update (wave 3).
- `docs/reference-index.md` — no edit: names no schema-facts or unit-emission mechanism.
- `.claude/skills/AREA.md` — no edit: the batch-lane line already says only "slim work.items handoffs".
- No agent docs affected. Grep over `.claude/` (excluding tests) confirms no other consumer mentions `schema_facts`/`schema_unit_ids`: hits are exactly the owned files plus `inject-schema-facts.ts` (unchanged — its output is the file content) and `generate-status-pages.mjs` (unchanged per D8).

## Unknowns

None blocking. Cosmetic: the recorded worker's exact code shapes are unknown until capture; tests assert behavior (blocks vs rows, import presence, member data imports, binding rows), never literal code, so shape variance is absorbed. One honest limitation: the worker-never-Reads-the-file rule is enforced by docs and observable in the transcript at capture acceptance, not by a scripted assertion — the build-time import needs no Read, and a Read would be invisible to the product. Accepted: the rule is guidance, the transport is the enforcement.

## Existing-run receipt

`akrogon verify` at plan start: `reuse receipt 93b4d6eb-533c-46dd-ab5e-6d28c9ad1fd9 tree=b12a63c021d2a70855c4cdfb656e5aa61642e6a7` — merge verify green at base `044c006479ff`.

## Lessons the brief/design never said (feedback)

1. Repair ownership of a failing family member resolves to the family unit (`family:service`), because render-coverage derives ownership by matching the `.page-map.json` entry's `src/pages/` source to the manifest unit's `path` — the shared rest route file. Spine stage-10 stages findings against `family:service` at `[...service].astro` accordingly. Neither brief nor design names this interaction.
2. C's F2 answered by inspection: an unplanned member route with zero ld+json produces `SCHEMA_REVIEW:GRAPH_PACKAGING:<route>`, a review finding (exit 0) in `verify-schema-conformance.js` — the gate stays green; no code change needed.
3. The spine fixture conversion is larger than "gains a small template family": the drain-cleaning custom unit converts into a family member because keeping it custom would misshape the proof the design demands. The producer plan still binding `/services/drain-cleaning/` is what makes the inverse trailing-slash proof possible.
4. The worker-facing "writer-manifest route verbatim" binding text is provenance, not a lookup instruction: the value the worker can read lives in the member data file (normalized). One clarifying sentence in `page-assembly.md` prevents workers hunting for a manifest they never receive.
5. The recorded worker pages make excellent harness-validation stand-ins: rewriting them conformant at plan time (then discarding) validated the rewritten spine harness end-to-end for free, which derisks the paid capture loop to purely worker-behavior iteration.
