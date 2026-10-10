# Sub-brief 3 — dev-build-astro readers: extraction, coverage, contracts, fixtures (U3)

## 1. Goal

Every dev-build-astro reader resolves section authority through `lib/composition/content-authority.js` (plan.md D3–D5): multi-source extraction produces one ordered entry per consumer, props-only emits a normal entry, consumer IDs key all storage and joins.

## 2. Acceptance criteria

1. `scripts/extract-template-family.ts`: `content_mapping` scalar keeps current behavior; a list parses each listed source separately (existing `parseSections`/`splitUnits`/`detectShapeKind` per source) and concatenates groups in declared order into one component entry; scalar-field conflicts resolve first-source-wins with `WARN: CONTENT_GROUP_CONFLICT`. Entry `sectionId` = resolved consumer ID.
2. Conditional combined: a multi-source section with SOME sources present and some absent HALTs `UNRESOLVED_CONTENT_SOURCE` naming the absent IDs; all-absent keeps the conditional INFO skip; non-conditional missing listed source HALTs as today.
3. Props-only (`content_mapping:"props"`/`content_source:"props"`): emits an entry `{sectionId: consumerId, parseStatus:"structured", component, blocks:[], ...props}` with `blocks` possibly empty; required-field check runs on it, so an empty stats payload fails naming missing fields. It consumes no writer source.
4. `consumer` field on a section overrides the storage key for 1:1 and is REQUIRED for multi-source and props-only (else `CONSUMER_ID_REQUIRED`); two sections resolving the same ID HALT `CONSUMER_ID_COLLISION`.
5. `scripts/verify-composition-coverage.js`: imports the normalizer; writer consumer counts are per writer-source edge (a two-source consumer adds 1 to each listed source's count; props-only adds 0 — a props-only stats band beside one real consumer leaves count 1); shared-source slices still need resolved binding via existing N1 logic — ambiguity reports `N1_SOURCE_UNRESOLVED` before projection; the dataSource-vs-writer "two authorities" check now comes from `CONTENT_AUTHORITY_AMBIGUOUS`; a stale vocabulary-manifest `canonicalDataKey` still fails.
6. `kit/contracts.md` §A/§C: `sectionId` description extended — consumer ID rule, `consumer` override field, multi-source entries, props-only entries (`blocks` may be empty).
7. `subroutines/phases/content-extraction.md` (:194-217) and `subroutines/phases/page-assembly.md` (:203-248, :296-298) and `subroutines/finalize/coverage.md`: data-key language updated to consumer IDs (`data[consumerId]` / `data.sections[consumerId]`); N:1 paragraph keeps its derivation but notes it applies within a single listed source.
8. New fixtures under `test/extract-template-family-fixtures/`: `pass-two-source-order` (entries merge in listed order), `pass-two-source-reversed` (reversed list flips blocks), `pass-props-only` (props-only stats beside a writer consumer → writer source keeps 1 consumer in coverage), `fail-two-source-partial-conditional` (criterion 6: named HALT), `fail-mixed-authority`, `fail-duplicate-source`, `fail-empty-source-list`, `pass-consumer-override-two-instances` (distinct consumer IDs). Plus `test/n1-content-source-fixtures/` case(s): stale vocabulary mapping fails; shared-source combined consumer needs resolved slice binding.
9. `bun run test:extract-template-family`, `bun run test:n1-content-source`, `bun run test:canonical-data-sources`, `bun run test:composition-coverage`-equivalent (use the real script name — find the package.json entry that runs verify-composition-coverage.js fixtures; if none exists name the actual command in the report) all pass.

## 3. Read-first

- `issues/open/composition-contract/section-content-authority/{brief,design,plan}.md`
- `.claude/skills/dev-build-astro/scripts/lib/composition/content-authority.js` (landed from U1 — read first; exports and error surface are binding), `canonical-data-source.js`, `n1-source.js`
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — full file
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — consumer counting at :292-470, writer-key checks ~:544-760
- `.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts`, `verify-n1-content-source-fixtures.js` — fixture runners
- `.claude/skills/dev-build-astro/kit/contracts.md` §A/C/D
- `.claude/skills/dev-build-astro/subroutines/phases/{content-extraction.md,page-assembly.md}`, `subroutines/finalize/coverage.md`
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/` — fixture shape to copy
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list / owned paths

`scripts/extract-template-family.ts`, `scripts/verify-composition-coverage.js`, `kit/contracts.md`, `subroutines/phases/{content-extraction.md,page-assembly.md}`, `subroutines/finalize/coverage.md`, `test/extract-template-family-fixtures/**`, `test/n1-content-source-fixtures/**`. Landed prerequisite: U1 normalizer on lane HEAD.

## 5. Do-not

- No changes to `design-create-compositions/**`, `test-audit-design-impeccable/**`, `dev-assemble-batch/**`, `.claude/hooks/tests/**`, or `content-authority.js`. A normalizer defect is a mismatch return, not a local fix.
- Scope is "source parsing + entry emission + consumer counting": do NOT implement agent-side ordered-group projection semantics (agent-content-extraction owns it, per design exclusions) — the deterministic concatenation in §2.1 is the whole scope.
- Do not remove the existing N1 slice-binding (`<source>--<slug>`) machinery; it applies per listed source.
- Do not modify `mediaSource`/`propsSource` handling.
- Return a mismatch with evidence rather than widening scope; exception: a revised brief from A.

## 6. Steps

1. Read `content-authority.js` + the two fixture runners to learn fixture format.
2. Write new fixture JSON/markdown cases first (§2.8) so expected behavior is pinned before code.
3. Update `extract-template-family.ts`: replace the scalar `content_mapping` reads with the normalizer; iterate sources; props-only entry; consumer-id resolution.
4. Update `verify-composition-coverage.js` per §2.5.
5. Update `kit/contracts.md` + the three subroutine docs per §2.6-2.7.
6. Run §7 commands; paste output. A fixture runner that can't express a case (e.g. coverage needing a manifest) goes in `n1-content-source-fixtures` or a small added runner — prefer extending existing runners.
Advisory size: ~6 files + ~9 fixture dirs, ~45 turns.

## 7. Commands

```bash
export AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun run test:extract-template-family
bun run test:n1-content-source
bun run test:canonical-data-sources
bun run test:composition-rules   # sanity: shared fixtures consumers
```

## 8. Done-when, evidence, report

All §2 criteria green; commands pass; one commit in the given worktree. Changed *existing* fixture files need `Test-Change: <path> <source and reason>` trailers; brand-new fixtures need none.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
