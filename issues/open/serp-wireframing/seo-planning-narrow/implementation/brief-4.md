# Brief 4 (U4): recording inputs and capture drivers for SEO planning

## 1. Goal

Make the paid recordings possible without running them. Write the ia-spine stage 7 capture driver, give the schema-spine families page plan, wireframe and business inputs, switch `schema-spine/scripts/capture.ts` to the new inputs, update both READMEs, and regenerate `context-loading-coverage.md`. A runs the paid captures later (wave 3). Plan decisions: D9 (driver and coverage parts), D11, D12, D13 (README), IN4, IN5, IN6.

Binding facts:
- The planning handoff now requires `page_plan_path`, `wireframes_path` and `business_data_path`, in that order, and has no `ia_path` (U3 landed this in the skill docs on your starting commit). Scope comes from the route: `planning-local`, `planning-national` or `planning-ecommerce`. The blueprints' `seo-planning` phase has `scope: planning` and the route.
- D11: new `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case <buffalo|national|ecommerce>`. Model it on `capture-wireframes.ts` and build on `client-voice-spine/scripts/capture-shared.ts` and `workflow/scripts/lib/phase-capture.ts` (`captureStage`, or the direct form `capture-ia.ts` uses when the resolver cannot draft). It seeds:
  - the page plan the wireframes were built from: Buffalo `wireframes/buffalo/inputs/scope.yaml`, national and e-commerce `evidence/<case>/scope.yaml`
  - the recorded wireframes `wireframes/<case>/run/deliverables/architecture/wireframes/<case>/`
  - the business folder exactly as `replaySet` in `ia-spine.test.ts:3785` builds it: Buffalo `buffalo/business` with `wireframes/buffalo/inputs/gbp-profiles.yaml` over `facts/gbp-profiles.yaml`, and `<case>/business` for the others
  It runs route `planning-<scope>` (buffalo is local) and records `fixtures/ia-spine/seo-planning/<case>/{handoff.json, session.json, meta.json, transcript-child.jsonl, output/{meta-mapping.md, schema-recommendations.md, log.md}}`. `meta.json` follows the capture-wireframes shape (case, capture command, revision, pins, cost, sessions). After the session the driver runs `check-seo-plan.ts` on the output as a recorded step and fails the capture on a nonzero exit. A later wave writes that script, so name its path and do not run it.
- D12 and IN5: committed inputs under `.claude/hooks/tests/fixtures/schema-spine/family/plan/<scope>/`:
  - `page-plan.yaml` in the `readPagePlan` shape (`.claude/skills/arch-create-ia/scripts/ia-plan.ts:95-110`). Routes, exactly:
    - local: `/`, `/services/drain-cleaning/`, `/contact/`, `/thank-you/`
    - national: `/`, `/platform/`, `/about/`, `/contact/`
    - ecommerce: `/`, `/products/trail-pack/`, `/collections/packs/`, `/cart/`
    Give each route a fitting `page_role`. The local home carries `offices: [{office: harrison, office_type: sab}]`. The template types come from `family/ia/<scope>.md`.
  - `wireframes/`: per stem, `wireframes/<stem>.md` (stem list), `wireframes/briefs/<stem>.yaml` (StemBrief) and `_section-source-map/<stem>.yaml` (Sidecar), in the strict shapes of `_shared/libraries/wireframe/wireframe.ts`. No page briefs. Stem brief `routes` equal the page-plan route strings exactly. Copy the shape from `fixtures/ia-spine/wireframes/national/run/deliverables/architecture/wireframes/national/`. For local, take section ids from `family/specs/*.yaml` and `family/compositions/*.json` where they exist. Keep resolution briefs short and factual.
  - `business/business/info.md`. local holds the exact text `seedBase` writes today (`capture.ts:135-158`). IN6: national and ecommerce hold the same keys for their own business (Spine Cloud Systems, B2B inventory software, `/platform/`; Spine Outfitters, D2C outdoor gear), taken from `family/ia/<scope>.md`.
  - Every route must resolve: `bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <dir> --route <route>` exits 0 for every plan route.
- `capture.ts` producer stage:
  - seed `family/plan/<scope>/page-plan.yaml`, `wireframes/` and `business/` into the consumer workspace, with business at `.spec/shared/business/`
  - pass `page_plan_path`, `wireframes_path` and `business_data_path` (leading `/`, repo-relative, as `ia_path` was) instead of `ia_path`, and update `verified_inputs` to match
  - drop the IA seeding for producers
  - remove the content cluster map from the objective text and the `extra` loop (keep copying `meta-mapping.md`)
  - `seedBase` writes info.md per producer from the family business folder instead of inline
  - keep the `PRODUCERS` table's `businessSchemaType`, and drop the `ia` and `businessType` fields if nothing else reads them
  - the worker stage is unchanged except where it calls `seedBase`
- READMEs:
  - `schema-spine/recordings/README.md`: producers are built over `../family/plan/<scope>/`, and the re-record trigger adds the family plan inputs.
  - `ia-spine/README.md`: a new `## Stage 7: SEO planning` section after stage 6, in the same style. Say what is recorded, the capture command `akrogon run-check --name seo-rec-<case> -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case <case>`, what stage 7 replays (the check on `replayOf(case).set`), and the re-record trigger (planning subroutines, kit templates, SKILL.md planning text, page plan, the case's recorded wireframes, business folder).
- IN4: regenerate `.claude/hooks/tests/context-loading-coverage.md` by running `bun .claude/hooks/tests/scan-context-loading.ts` from the repo root (read its flags first). Never hand-edit it. The deleted `planning/content-cluster-mapping` entry must disappear.

## 2. Numbered acceptance criteria

1. `bun run hooks:typecheck` passes with both drivers changed.
2. `bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --help` prints usage and exits 0 without launching anything.
3. For each scope, every page-plan route resolves through `read-wireframes.ts` (exit 0), and `readPagePlan` accepts each `page-plan.yaml`.
4. `grep -rIl "content-cluster-map\|content_cluster_map" .claude docs --exclude=*.jsonl --exclude-dir=node_modules --exclude-dir=recordings` prints nothing. Only the recordings may still name it until they are re-recorded.
5. `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "seo-c4"` lists no live file. It may still fail on recorded producer outputs, which wave 3 replaces.
6. These still pass: `bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts ./.claude/hooks/tests/keyword-duplicates.test.ts` (they read `family/ia/`, which stays) and `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts`.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts` (whole file)
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts` and `capture-ia.ts` (`directStage`, `captureStage` use)
- `.claude/workflow/scripts/lib/phase-capture.ts` (`captureStage`, `StageSpec`), `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts`
- `.claude/hooks/tests/ia-spine.test.ts` 3571-3830 (`replaySet`) and 4343-4530 (stage 7 consumer)
- `.claude/hooks/tests/schema-spine.test.ts` 337-375 (stages 1-3 consumer), and `UNIT_FOR_ROUTE`/`ROUTE_UNIT` (the local plan must bind exactly the four local routes)
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts`, `.claude/skills/arch-create-ia/scripts/ia-plan.ts`
- `.claude/hooks/tests/fixtures/ia-spine/README.md` (stage 6 section), `.claude/hooks/tests/fixtures/schema-spine/recordings/README.md`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (only these): `fixtures/ia-spine/scripts/capture-seo-planning.ts` (new), `fixtures/schema-spine/scripts/capture.ts`, `fixtures/schema-spine/family/plan/**` (new), `fixtures/schema-spine/recordings/README.md`, `fixtures/ia-spine/README.md`, `.claude/hooks/tests/context-loading-coverage.md` (regenerated). All are under `.claude/hooks/tests/`.

Prerequisites: U1 and U3 landed on your starting commit. Shared test resource: none for you. Do not touch the consumer at `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`.

## 5. Do-not, reasons and exceptions

- Launch no model session. Do not run either capture driver except with `--help`. Every launch counts against a paid grant that A tracks, and wave 3 owns the captures.
- Do not edit any `*.test.ts`, `stages.json`, or any recording under `recordings/`, `seo-planning/` or `wireframes/<case>/run/`. Tests are locked, and recordings are replaced only by real runs.
- Do not delete `family/ia/`. Other tests read it.
- Do not edit skill docs, `check-seo-plan.ts` or the meta-mapping parser. Other units own them.
- A resolver or validator that refuses the new handoff inputs is a mismatch you return with the error text.

Reasons restated: paid grant and wave ownership, locked tests and real recordings, other readers, unit ownership. Exception: a revised brief from A.

## 6. Ordered steps

1. `family/plan/{local,national,ecommerce}/`: page plans, wireframes and business. Criterion 3.
2. `capture.ts` edits. Criterion 1.
3. `capture-seo-planning.ts`. Criteria 1 and 2.
4. READMEs and the coverage regen. Criteria 4 and 5.
5. Criterion 6. Commit once. Every path is test-matched, so the commit message ends with one trailer block line per path, for example `Test-Change: .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts plan D12: producers read the page plan and wireframes instead of the IA`. Name each new path or directory with its plan decision (D9, D11, D12, D13, IN4). No co-author line.

Advisory size: about 20 small files and under 70 turns.

## 7. Commands

Install first: `bun install --frozen-lockfile --backend=copyfile`.

- `akrogon run-check --name u4-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u4-routes -- sh -c '<read-wireframes loop over the three family plans>'`
- `akrogon run-check --name u4-seo-c4 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "seo-c4"`
- `akrogon run-check --name u4-consumers -- bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts ./.claude/hooks/tests/keyword-duplicates.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts`

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, with each `check` line cited. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
