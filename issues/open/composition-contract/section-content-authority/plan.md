# Plan: section-content-authority

## Decisions

- **D1 — One shared normalizer, CJS, one file.** New module `.claude/skills/dev-build-astro/scripts/lib/composition/content-authority.js` (CommonJS, matching `canonical-data-source.js` and `n1-source.js` in the same folder). It exports `normalizeContentAuthority(section)` returning `{ kind: 'writer', sources: string[] } | { kind: 'props-only' } | { kind: 'canonical', dataset: object }`, plus `consumerId(section, normalized)` returning the stable consumer ID, and named error codes: `CONTENT_AUTHORITY_MISSING`, `CONTENT_AUTHORITY_AMBIGUOUS` (two branches declared, incl. writer+`dataSource` mixes), `CONTENT_SOURCE_EMPTY_LIST`, `CONTENT_SOURCE_DUPLICATE`. Every reader imports this module; readers that are prose checklists (validator subroutine, slot-audit) state the identical decision table.
- **D2 — Props-only marker is `content_source: "props"` / `content_mapping: "props"`** — the literal `"props"` is a reserved token, a third exclusive branch beside `dataSource`. No new field, no schema churn, forbidden as a writer section ID (`^[a-z0-9-]+$` IDs exclude nothing, so the validator must reject a writer marker literally named `props`). Empty list is invalid; writer and canonical never mix — both enforced by `CONTENT_AUTHORITY_AMBIGUOUS`/`CONTENT_SOURCE_*`.
- **D3 — Consumer ID = the data key, already the contract.** `dev-build-astro/kit/contracts.md` A/C make `entry.sectionId === storage key`: bare section ID for 1:1, `<source>--<slug>` for shared sources. This leaf extends that rule, not replaces it: scalar/list `content_source` keeps existing IDs (criterion 7), multi-source consumers and props-only consumers take an explicit `consumer` field on the composition section (kebab-case, unique per page, HALT `CONSUMER_ID_COLLISION` on dup). Media/image assignment joins (page-assembly `data.sections[key]` reads, image-prop-wiring) key on the resolved consumer ID.
- **D4 — Multi-source extraction = ordered source groups, no new projection.** `extract-template-family.ts` parses each listed source separately (existing `parseSections`/`splitUnits`/`detectShapeKind` pipeline per source), concatenates groups in declared order into one component entry, `sectionId` = consumer ID. Scalar conflict policy (which group's heading lands in top-level scalar fields): first listed source wins; every conflict emits `WARN: CONTENT_GROUP_CONFLICT` (the agent projection rules are agent-content-extraction's, per design exclusions).
- **D5 — Conditional combined sections:** missing listed source in a multi-source or props-adjacent declaration is a named HALT `UNRESOLVED_CONTENT_SOURCE` naming the absent source ID — the "all sources absent" conditional-skip stays, "partially present" never silently skips.
- **D6 — Gate 8 extension.** `composition-validator.md` Gate 8 gains a props-only branch: a `props`-authority section must still emit a normal component entry (consumer key, component, resolved props, `blocks` may be empty), and its resolved props must satisfy the component's required item fields and count (stats: non-empty `stats[]` with `value`/`label`). The related-links and service-area framing ownership rules stay untouched (Gate 8 item 6, Gate 9 item 4). NB: the design's "(:215-221)" citation currently lands on Gate 8 Canonical Source Coherence — that is where the extension goes.
- **D7 — Spine test created here.** No spine test exists under `.claude/hooks/tests/` today. New file `.claude/hooks/tests/composition-spine.test.ts` runs stages 3 (real normalizer over the fixture family) and 10 (replay of a recorded dev-assemble-batch run), replays the recorded composer output for stage 2, and labels committed stand-ins for unowned stages per the design's spine table. Fixtures and recordings live under `.claude/hooks/tests/fixtures/composition-spine/` with a README carrying source, revision, date and capture command per recording.
- **D8 — Recordings via launchSkillSession.** Both model stages (2: composer; 10: dev-assemble-batch worker) recorded once through `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`), `skipPermissions: false`, consumer `.temp/proof-34b/consumer`, model `claude-sonnet-5-5` (writing-tier proven; Haiku fails the tier check per the verifier-boundaries record).

## Read-first paths

- `issues/open/composition-contract/section-content-authority/design.md` — locked decisions.
- `.claude/skills/design-create-compositions/kit/contracts.md` — declaration schemas, validation rules 13–20.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gates 7, 8, 9, 11.
- `.claude/skills/dev-build-astro/kit/contracts.md` — section A (`sectionId` = storage key), C (key derivation), D.
- `.claude/skills/dev-build-astro/scripts/lib/composition/canonical-data-source.js`, `n1-source.js` — module style and shared helpers.
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — extraction pipeline.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — consumer counting, orphan-key detection.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (:194-217), `page-assembly.md` (:203-248, 296-298), `finalize/coverage.md`.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` (:64-75).
- `.claude/skills/dev-assemble-batch/SKILL.md` (:57-61 worker reads/write turn, join line).
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession` signature.
- `.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts`, `.claude/skills/dev-build-emdash/test/spine.test.ts` + `test/recordings/emdash-launch/README.md` — replay/recording conventions.
- `learnings/LESSONS.md` — reviewed; no reusable lesson applies directly.
- `docs/reference-index.md` — grounding index.

## Interfaces

```text
normalizeContentAuthority(section) ->
  { kind: 'writer', sources: string[] }          // scalar or ordered list
  | { kind: 'props-only' }
  | { kind: 'canonical', dataset: dataSource }   // existing canonical-data-source.js validation reused
throws CONTENT_AUTHORITY_MISSING | CONTENT_AUTHORITY_AMBIGUOUS
       | CONTENT_SOURCE_EMPTY_LIST | CONTENT_SOURCE_DUPLICATE

consumerId(section, normalized) -> string
  // explicit `consumer` field when present; else bare source ID (1:1);
  // else existing <source>--<slug> slice binding (shared source)

Declaration (composition section, exactly one branch):
  content_source:  "<id>" | ["<id>", ...] | "props"   // composition-v1
  content_mapping: "<id>" | ["<id>", ...] | "props"   // template-composition-v1
  dataSource: { kind: "canonical", ... }
  consumer: "<id>"  // optional; required when >1 source or ambiguity needs it
```

## Waves

### Wave 1

- **U1 — Normalizer + unit tests.** Owns `.claude/skills/dev-build-astro/scripts/lib/composition/content-authority.js` and `.claude/hooks/tests/content-authority-normalizer.test.ts` (auto-discovered by `bun run hooks:selftest`). Covers: scalar→`{writer,[id]}`, list→ordered sources, `"props"` marker, empty list, duplicate ID, mixed writer+`dataSource`, absent authority, consumer-id precedence (`consumer` field > derived slice > bare ID). Depends: none.

### Wave 2

- **U2 — Declaration surface + validator/audit docs + composition fixtures.** Owns `design-create-compositions/kit/contracts.md` (rule 13 rewrite for list/props branches, consumer field), `kit/quickref.md`, `subroutines/build/page-composition.md` (:176,203), `subroutines/build/template-composition.md` (:100-154), `subroutines/finalize/composition-validator.md` (Gate 4 exactly-one check, Gate 8 props-only branch per D6, Gate 11 list-aware reference check), `test-audit-design-impeccable/.../composition-slot-audit.md` (:64-65 checklist + missing-vs-conflicting distinction), `scripts/verify-composition-rules-fixtures.js` (import normalizer, list-aware orphan check) and `kit/fixtures/composition-rules/` + `canonical-section-coherence/` (new positives/negatives; delete any fixture encoding single-source-only, with reason). Depends: U1.
- **U3 — dev-build-astro readers + extraction.** Owns `scripts/extract-template-family.ts` (per-source parse + ordered-group merge per D4, conditional-partial HALT per D5, props-only entry emission, `sectionId` = consumer ID), `scripts/verify-composition-coverage.js` (normalizer import; per-writer-source-edge consumer counts; props-only counts zero; ambiguous shared-source slice reported before projection), `kit/contracts.md` (A/C: consumer-ID rule, multi-source entries, `consumer` field), `subroutines/phases/content-extraction.md` (:194-217), `subroutines/phases/page-assembly.md` (:203,246,296: `data[consumerId]` join), `subroutines/finalize/coverage.md`, and fixtures `test/extract-template-family-fixtures/`, `test/n1-content-source-fixtures/` (new multi-source, props-only, shared-source, stale-vocabulary cases). Depends: U1.

### Wave 3

- **U4 — Spine test, recordings, assembly worker contract.** Owns `.claude/hooks/tests/composition-spine.test.ts`, `.claude/hooks/tests/fixtures/composition-spine/**` (fixture family: writer markdown sections, template composition exercising two-source + props-only + conditional-combined sections; recordings + README with source/revision/date/capture command), `.claude/skills/dev-assemble-batch/SKILL.md` (:57-61 + join line: entries keyed by consumer ID). Work: create spine per D7; record stage 2 composer run and stage 10 dev-assemble-batch run per D8 (real `launchSkillSession`, `skipPermissions: false`, `.temp/proof-34b/consumer`, `claude-sonnet-5-5`); spine replay asserts each recorded entry lands in its declared section. Depends: U1, U2, U3.

## Done-criteria → verification

| # | Proof | Catches | Size | Rerun when |
|---|-------|---------|------|-----------|
| 1 | `bun run test:extract-template-family` new two-source fixture asserts ordered blocks; reversed-list variant flips order; spine stage 10 replay (`bun run hooks:selftest`) asserts page placement | group merge order regression | seconds / minutes | extractor, normalizer, or fixtures change |
| 2 | `bun run hooks:selftest` (normalizer unit tests) + `bun run test:composition-rules` new negatives | named-error drift in validator path | seconds | declaration contract changes |
| 3 | `bun run test:composition-rules` orphan fixture variant with assignment removed | Gate 11 list-unaware reads | seconds | validator/orphan logic changes |
| 4 | `test:n1-content-source` + coverage fixtures: props-only stats beside real consumer = 1 consumer; empty-payload props-only fails Gate 8 extension | consumer counting, props validation | seconds | counting/Gate 8 changes |
| 5 | `test:n1-content-source` fixtures: writer+override stays consumer; shared-source without resolved slice = `N1_SOURCE_UNRESOLVED` before projection; two-instance `consumer` fields yield distinct IDs; stale manifest `canonicalDataKey` fails | slice binding, key derivation | seconds | N1/derivation changes |
| 6 | `test:extract-template-family` negative fixture: conditional section, one source absent → named HALT not skip | silent-skip regression | seconds | conditional logic changes |
| 7 | Existing `test:extract-template-family` + `test:n1-content-source` + `test:composition-rules` pass unchanged | migration breakage | seconds | always (in `checks.test`/`framework:verify:core`) |
| 8 | Static assertion in `content-authority-normalizer.test.ts`: grep-verified that every listed reader imports/uses the normalizer decision table; slot-audit fixture shows missing vs conflicting as distinct findings | reader drift | seconds | new reader added |
| 9 | `bun run hooks:selftest` runs `composition-spine.test.ts` stage 3 real | spine absence | minutes | spine/stage changes |
| 10 | Spine stage 10 replay asserts recorded worker output places each entry in declared section; README carries capture metadata | input-join drift | minutes (record once: hours, model run) | assembly contract or worker instructions change (re-record) |

Blocking checks used: `checks.test` (`bun run hooks:parity && bun run contracts:verify`) plus `hooks:selftest` per criterion 9; per-suite `test:*` commands above already run inside `framework:verify:core`. No `merge_checks` additions beyond the brief.

Restart boundary: recordings (model calls) are one-shot artifacts committed to `fixtures/composition-spine/`; test replays them, so a red spine never needs a fresh model run unless the changed surface is the recorded instructions themselves.

## Docs affected

- `.claude/skills/design-create-compositions/kit/contracts.md` — rule 13 + declaration forms + `consumer` field.
- `.claude/skills/design-create-compositions/kit/quickref.md` — declaration forms summary.
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md` — composer step for lists/props-only/consumer.
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md` — same for `content_mapping`.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gates 4, 8, 11.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — checklist + finding kinds.
- `.claude/skills/dev-build-astro/kit/contracts.md` — consumer-ID storage rule.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, `page-assembly.md`, `subroutines/finalize/coverage.md` — reader semantics.
- `.claude/skills/dev-assemble-batch/SKILL.md` — consumer-ID join.
- `.claude/hooks/tests/fixtures/composition-spine/README.md` — new, recording provenance.

No `Missing:` env vars reported by `akrogon status`; recordings use the local `claude` binary only. No operator blockers.
