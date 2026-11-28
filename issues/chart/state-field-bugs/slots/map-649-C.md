# Map: #649 family-route-unit at head f68f938659

## 1. Reproduction at head

Yes, both halves. Scratch run (since deleted): consumer shape seeded under `/tmp/claude-1000/map-649-C/`, `CLAUDE_PROJECT_DIR` at it, `.claude` symlinked.

- Member units sharing the family route file: `bun .claude/skills/_shared/scripts/batch-lane.ts fit manifest.yaml _batch-assignments.yaml dev-assemble-batch` → `output_path collision: /site/src/pages/[...service].astro: service-a service-b service-c` (`validatePartition`).
- One family unit with 150 inlined facts (~3.3 KB each, the seed's product shape): `reason=unit-over-limit ... unit=service-template size=617281` (`batch-size-fit.ts`).

Changed since 2026-11-18 without removing the mechanism: page data is script-derived per member (`acb645012a`, `754625f4cb`: `prep/derive-page-data.md` runs `scripts/derive-page-data.ts` → `extract-template-family.ts`, one `src/data/<family>/<unit_id>.json` per member, rerun before every build by `build-entry.ts`), so the 182-member extraction blow-up is gone; repair-loop-closure replaced stem matching with `.page-map.json` derivation in `verify/render-coverage.md`. Neither touched Step 4.5's one-unit-per-page manifest nor the inline facts transport — the collision pair stands as seeded.

## 2. Mechanism and smallest fix

Step 4.5 emits one manifest unit per page, but `page-assembly.md` (`Named Template Types` step 2) prescribes one root rest route file per family. Member units sharing that file collide in `validatePartition`; one family unit with inlined facts bursts the handoff size. The composition-spine fixture (`recordings/stage-10/inputs/manifest.yaml`, `service-template` → `src/pages/[...service].astro`, captured 2026-11-24) proves the lane and `dev-assemble-batch` already execute the family-unit shape; the wrong shape is produced by the prep prose alone.

Smallest fix under the locks (final-shape r3, pick 3a): prep emits one unit per family whose `path` is the route file, writes facts to `src/data/shared/schema-facts.json` (`src/offers/<slug>/data/` for offers) and emits only `schema_facts_path`; `batch-lane.ts` `loadDeclaredBatches`/`repair` accept either form; pages import facts at build time; the worker never reads the facts file. `validatePartition` unchanged; fit decides. What it could break later: `repair` joins inline facts from manifest rows and refuses `SCHEMA_FACTS_MISSING` on SCHEMA findings — path-form rows carry none, so the guard must learn the path form or family schema repairs are refused; old in-flight manifests with inline facts must keep loading (draft criterion 4); emission moves from worker composition to build-time import, so consumers reading facts from the worker log lose that evidence.

## 3. Off-route review points at head

- **Family `unit_id` collision and `unit_type` (C): still real, worse than reported.** `validatePartition`'s `byId` map silently overwrites duplicate manifest ids; a custom hub `services` and a family `services` would not even error — one row vanishes. `context-build.ts` fails any `unit_type` absent from `batch.units` (only `page` mapped). Answers in F1/F2.
- **Custom-page facts transport (D R2): the lock answers it.** "Emits only `schema_facts_path`" is unqualified: all pages move to build-time import; bullet 1's "unchanged" covers unit shape, not transport. Priced in F3.
- **Owned consumers (C, D R3, B F5): partially landed.** `finished-site-review.md` now delegates to `render-coverage.md`'s page-unit derivation, as do `image/nav/text-contrast/meta-content-coverage.md` — C's ask is satisfied. That derivation (`.page-map.json` → the entry's one `src/pages/` source equals the manifest unit's `path`) resolves any member to the family unit unchanged, since every member binding's `sources` leads with the same route file. Still owned: `page-assembly.md` (facts import, form selection) and `page-assembly-finalize.md` (its repair text still says the repair unit "carries the route's `schema_facts` back" — stale under path transport).
- **Form-key transport (B F4): still open.** Step 4.4 stamps rows by exact route match with `routes` stripped; a family unit has no single route. `context-build.ts` injection keyed on nonempty `form_keys` already works. The `satellite-spread-copy` caveat is stale — not in `issues/open/`. Answer in F4.
- **Model-written vs fixture route (D R4):** answered in F5.
- **Prep is prose (E P3): still true.** Nothing executes `compute-batch-assignments.md`; criterion 1 splits into create/fit behavior over a hand-written new-shape manifest plus subroutine-text assertion, instruction-following proven by the re-recorded session.

## 4. Recordings

Stale: `fixtures/schema-spine/recordings/worker/` only. The leaf changes `dev-assemble-batch/SKILL.md` `## Work`, `schema-graph-rendering.md`'s batch branch, and the capture inputs — that one session's model-facing inputs. Producers stay valid: the `schema_facts` shape is unchanged (only transport moves), no producer-facing input changes, and national/ecommerce replay only through `parseSchemaPlan` regardless. Capture command (`recordings/worker/meta.json` `capture_command`): `bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage worker` — it requires producer-local output already present, so no producer re-record; one `claude -p` session. Budget: no schema-spine capture rows in `issues/timings.jsonl`; nearest analogs (`b-capture-*`) ran 2–5 minutes per session — a generous first guess per lifecycle-rules: `env AKROGON_SESSIONS=2 AKROGON_SESSION_MINUTES=30` through `akrogon run-check` under the standing 3b grant. Cheapest proof per standing design: fixture tests at script boundaries for lane mechanics, the re-recorded worker session as the model-written route proof — a fixture-only substitute leaves the instruction change unproven, which the leaf would have to state.

## 5. Material forks

- **F1, family `unit_id` form.** (a) bare key — collides silently with a custom hub of the same slug; the lane never errors. (b) `family:<key>` prefix — disjoint by construction. Pick (b): the collision is undetectable, so prevention must be structural.
- **F2, `unit_type`.** (a) keep `page` — no `batch.units` change; `phases/page-assembly` is the right subroutine either way. (b) new `family` type mapped to the same subroutine — a second name for one behavior. Pick (a): membership class is already resolved inside page-assembly; the type carries no behavior.
- **F3, custom-page facts transport.** (a) uniform path form — one transport; costs migrating the schema-spine fixture, mandatory anyway. (b) custom keeps inline — two transports forever. Pick (a): the lane accepts inline purely for already-published manifests, and the legacy branch needs one kept sentence in `schema-graph-rendering.md`, not deletion.
- **F4, form-key transport.** (a) family rows in `form_keys` keep their `routes` arrays; the member page selects rows whose routes contain its own route — the existing transport minus one strip. (b) forms resolved at build from a derivation-written file — a second home for form wiring duplicating `forms-provision`. Pick (a): `context-build.ts` needs no change. Two members with different forms must appear in the proof (B F4).
- **F5, family proof strategy.** (a) extend the schema-spine capture inputs with one small template family; the re-recorded worker session is the family proof — one paid launch covers both the staleness re-record and D R4. (b) separate hand-written fixture route — cheaper in dollars but leaves instruction-following unproven and duplicates what the capture already stages. Pick (a); fixtures still prove create/fit/repair mechanics.
- **F6, `SCHEMA_FACTS_MISSING` depth under path form.** (a) lane checks file existence per unit — stays data-only. (b) lane validates route coverage — a second membership home beside `family-membership.ts`. Pick (a): coverage already halts at prep (Step 2.2's `SCHEMA_FACTS_MISSING:<route>`); duplicating it invites drift.

## 6. Pitfalls

- P1: The collision is silent — tests must assert manifest ids, not only fit exit codes.
- P2: Step 3/4.5 examples still show one unit per page; editing bullets without rewriting them leaves the root-cause prose in place.
- P3: Facts files under `src/data/shared/` are sweep-exempt (`derive-page-data.md`); removed members' facts linger harmlessly since `getStaticPaths` enumerates composition `pages[]`, but the leaf must not rely on the sweep.
- P4: Facts files are a prep-time snapshot. A re-planned schema mid-run has no refresh lane; the conformance gate catches the mismatch but repair cannot fix facts. Name the refresh path (prep re-run) in the subroutine rather than building repair-lane re-injection.
- P5: The offer lane skips derive-page-data (`offer_slug` bound); the `src/offers/<slug>/data/` facts placement is a separate branch to check, not assume.
- P6: With facts externalized the fit driver becomes spec/composition reads; the proof fixture must run a 150-member family or the `unit-over-limit` half of the seed is unproven.
- P7: `.page-map.json` member bindings carry the member id in `unit_id` and `render-coverage.md` never matches it — do not "fix" that join.

## 7. External operations and pre-existing parts

- `validatePartition`/`fit` refusals — proven red at head by the §1 scratch run (free).
- `inject-schema-facts.ts` emits the full route-keyed facts map — schema-spine.test.ts stage 5 runs it real; free replay.
- `schema-spine.test.ts` baseline — 33 pass recorded at f6d78babaa in the parked readiness; needs one free rebaseline at head.
- Capture driver, trusted consumer `.temp/proof-34b/consumer` and its flock serialization — free observation: the `--stage` usage in the driver header, `capture_command` in each recording's meta.json.
- `.page-map.json` chain — free observation: the finalize bindings text and render-coverage's derivation paragraph naming it.
- `family-membership.ts check` exit-0 resolution — exercised real by `family-membership-spine.test.ts`.
- The paid worker re-record through `akrogon run-check` under the standing grant — the leaf's only non-free operation.

## 8. Overlaps

- `specs-hold-no-copies` (implement, busy): shares `batch-lane.ts` only — it edits `reconcile`/`source_paths`, this leaf edits schema joins and validation. Merge-order, no dependency; its client-voice-spine re-records are disjoint from schema-spine.
- `composition-contract-by-prop` (plan.synthesis): derive-page-data docs and design contracts, composition-spine re-records; disjoint files, and capture drivers serialize on the shared consumer flock by design. No dependency — composition-spine stage-10 already proves assembly accepts the family shape independent of it.
- `thin-states-declared` (check.fix) and failed `read-pages-from-plan`: disjoint files.
- Handed-off repair-loop-closure: the render-coverage derivation this leaf relies on is already on main.

## 9. Proposed leaf split

One leaf, `family-route-unit`, for #649 alone, no blocked-by. The re-record lives inside the leaf's proof under the standing grant; splitting it out would manufacture a dependency where none exists. The `batch-lane.ts` overlap with specs-hold-no-copies is merge-order only.
