# Leaf review D: assembly-finalize

Slot D, 2026-11-20. Read all eleven leaf drafts as the implementer, against `forks/contracts.md` Taken, locks #769 and #775, and main 011c893c24. Tier is practitioner (code read or grep run today) unless stated. "Buffalo" is the read-only consumer copy. Its commits 61909e327 and f772a0b07 are operator tier. Paths are relative to `.claude/skills/dev-build-astro/` unless they start with `.claude/` or `issues/`.

Nine disagreements (LR1 to LR9). Four leaves have none.

## forms-declared-by-script

**LR1. One lock hunk has no home: the skill index row.**
- Evidence: `SKILL.md:342` on main reads "Single-writer merge of collected form declarations into forms.yaml. | Form entries were collected by page-assembly-finalize." Buffalo f772a0b07 rewrites that row to "Single-writer declaration of forms.yaml by `scripts/declare-forms.ts` from form-keys.yaml and the provision receipt. | Page-assembly finalize has built the site." The leaf's owned surfaces do not list `SKILL.md`.
- Consequence: after the leaf, the index every dev-build-astro session reads still describes the removed merge.
- Fix: add the `SKILL.md` row to the owned surfaces.

## form-declarations-gate

**LR2. Criterion 4 has a clause its proof does not cover.**
- Clause: "build-verify refuses a handoff without `forms_path`".
- Evidence: none of the three named files mentions `forms_path` on main (grep of `gate-input-scope.test.ts`, `gate-route-binding-live-list.test.ts`, `gate-route-binding-replay.test.ts`). Buffalo's live-list change only adds `forms_path: 'forms'` to the handoff and asserts run order. Required inputs are enforced through `resolveReceivingManifest` (`.claude/hooks/infrastructure/subroutine-registry.ts`), whose tests are `producer-consumer-bindings.test.ts` and `receiving-contract-draft.test.ts`.
- Consequence: the clause closes with no assertion behind it.
- Fix: add one refusal case in the suite that owns required-input checks and name it in the proof, or cut the clause.

## status-panel-from-design

**LR5. One lock hunk has no home: the `StatusPanel.astro` output description.**
- Evidence: main `finalize/page-assembly-finalize.md` `outputs_written` says the panel is "produced by scripts/generate-status-pages.mjs only when the project ships none". Buffalo f772a0b07 changes it to "authored in Step 8 from the design's opening hero component". This leaf excludes `outputs_written`. `status-page-obligations` only drops three paths.
- Consequence: the declared output names a producer that no longer writes it.
- Fix: this leaf owns that one description line. Note the file overlap with `status-page-obligations`.

## status-page-obligations

**LR6. A file overlap is missing from Dependencies.**
- Evidence: the leaf adds cases to `.claude/hooks/tests/deliverable-verification.test.ts`. The open leaf `issues/open/accepted-deliverable-close/deliverable-acceptance-close` owns that test and `deliverable-verification.ts`.
- Consequence: whichever lands second rebases, and the draft does not say so.
- Fix: add the overlap note. No edge is needed.

## status-page-schema-graph

**LR7. Pick 4's done-when has no test home.**
- Pick 4 says: "an offer-only map tested against planned `/thank-you` (halts) and `/<slug>/thank-you` (passes)". Criterion 1 replaces "tested" with a prose read by the reviewing seat.
- Evidence: the "planned route with no page unit" halt exists only as prose in `prep/compute-batch-assignments.md` Step 2.2. Code enforces a different case: `.claude/skills/_shared/scripts/inject-schema-facts.ts:102` fails when a planned route has no `facts.json` entry. The capture the criterion points to (the pre-page re-record) is in extraction-lane, and nothing there is required to carry an offer-only map.
- Consequence: the binding done-when closes on a read. The exempt set in the prose and the generator's `targets` list can drift with no failing test.
- Fix: A records a dated correction of pick 4's done-when to "read", or records the offer-only case as a requirement on extraction-lane's pre-page re-record. Under 4a I do not ask for a new script.

**LR8. The "Open for the plan" on the `/404` key is a decision for now.**
- Evidence: `fileUrl` in `.claude/skills/_shared/libraries/file-route/index.js:56` maps `404.html` to `/404`. `canonicalRouteKey` in `scripts/verify-schema-conformance.js:88` maps the planned `/404` to `/404/` under `trailing_slash: always`. `fileUrl` is also read by `verify-page-map.js`, `verify-sitemap.js`, `verify-href-gate.js`, `verify-nav-closure.js` and `lib/link-resolution.js`. The leaf owns only the conformance keys.
- Consequence: if the plan fixes `fileUrl`, the leaf leaves its ownership and changes the 404 URL for five other gates.
- Fix: decide now that the fix sits in `verify-schema-conformance.js` (`emittedRouteKey`, `canonicalRouteKey`).

## mockup-file-coverage

No disagreement.

## form-component-wiring

**LR9. Criterion 1 names a proof command that cannot run the case, and its "Open" decides the command.**
- Evidence: `test/forms-declaration/` holds one file, `forms-declaration.test.ts`. It imports `bun:test`, `fs`, `os`, `path` and `js-yaml`, has no Astro project and runs no build. `test:sb-forms-declaration` (`package.json:114`) is a member of `framework:verify:cheap` (`package.json:183`), which runs at every leaf check. Suites that already build Astro with no model: `test/lead-trigger/run.js` (fixture install at :8, astro build at :110) and `schema-spine.test.ts` stage 8. `test/mpa-navigation/src/components/FormsparkForm.astro` is an existing form-bearing fixture component.
- Consequence: the implementer must add an Astro project and an install to the cheap suite, or move the case, and then the named proof is wrong.
- Fix: name the suite and command now. I would use the fixture-install pattern of `test/lead-trigger/`.
- Also missing: the overlap note. `forms-declared-by-script` replaces `forms-declaration.test.ts` wholesale, and two more leaves add cases to it.

## redirect-after-finalize

No disagreement.

## composition-spine-rerecord

**LR4. The `meta.json` clause cannot pass within the leaf's ownership.**
- Clause: "`meta.json` naming that revision, the date and the capture command".
- Evidence: `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts:425-427` writes `captured_at`, `revision_hint` and `launch` for stage 10. It writes no capture command and no source. The leaf owns the recording folder only, and recordings are never hand-patched.
- Consequence: the criterion fails as written, or someone edits `meta.json` by hand.
- Fix: word the clause as "the recording's meta names the head revision and the date, as the recorder writes them". The same wording fits `gate-route-binding-rerecord`, whose `meta.json` has `leaf_revision`, `captured_at` and `argv` and no capture-command key.

## schema-spine-rerecord

No disagreement. Its recorder already writes `framework_revision`, `date` and `capture_command`.

## gate-route-binding-rerecord

**LR3. The recorder cannot produce a passing run after the gate lands, and no leaf owns the recorder.**
- Evidence 1: `.claude/hooks/tests/fixtures/gate-route-binding/scripts/record-build-verify.ts:236-250` writes the handoff itself. Its inputs are `output_path`, `project_name`, `project_path`, `composition_maps_path`, `component_library_path` and `analytics_config_path`. It has no `forms_path`.
- Evidence 2: the fixture it builds, `test/mpa-navigation`, renders a Formspark form (`src/components/FormsparkForm.astro:9`, action `https://submit-form.com/fixture-form`) and has no `forms.yaml`.
- Evidence 3: `form-declarations-gate` makes `forms_path` required on `phases/build-verify.md` and adds the gate. Buffalo's recorder is byte-equal to main's, so Buffalo never ran this.
- Consequence: the re-record run is refused for a missing required input, or the gate fails with `FORMS_PATH_MISSING` or `FORM_UNDECLARED`. The leaf owns only the recording folder and the exclusion line, so its one criterion cannot pass.
- Fix: one leaf owns the `forms_path` binding in the recorder's handoff and a synthetic `forms.yaml` for the fixture. It is a deterministic edit, so under 5a it belongs in `form-declarations-gate`. The existing blocked-by edge then carries it.

LR4 also applies to this leaf's `meta.json` clause.

## Opens that main already answers

These are not disagreements. Each is a lookup with a fixed answer today.

- `forms-declared-by-script`, who names `form_entries_log`: only `finalize/forms-declaration.md` and `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` (Off route). No blueprint or resolver names it.
- `form-declarations-gate`, blueprint bindings: `forms_path` is bound on `development-build-verify` in all five blueprints (`_template.md:130`, landing :191, local-business :234, ecommerce :223, national-brand :223).
- `status-panel-from-design`, other generator callers: two only, `test/lead-trigger/run.js:100` and `scripts/verify-astro-architecture.js:1083`. The leaf already owns both. `distinct-ga4` already has a panel.
- `gate-route-binding-rerecord`, live-build trigger: `recordings/live-build/` has no input list or revision, and no test under `.claude/hooks/tests/` reads it.

## What to change, least to most important

1. LR6: add the overlap note on `deliverable-verification.test.ts`.
2. LR1, LR5: give the two orphan lock hunks an owner (`SKILL.md:342`, the `StatusPanel.astro` output description).
3. LR4: reword the `meta.json` clause in the composition-spine and gate-route-binding re-record leaves.
4. LR2: add a refusal case to the gate leaf's proof, or cut the clause.
5. LR7: correct pick 4's done-when from "tested" to "read", or bind the case to extraction-lane's re-record.
6. LR8: decide the `/404` fix sits in `verify-schema-conformance.js`.
7. LR9: name the build suite for the #754 synthetic case.
8. LR3: put the recorder's `forms_path` binding and a fixture `forms.yaml` in `form-declarations-gate`. Without it the gate-route-binding re-record cannot pass.
