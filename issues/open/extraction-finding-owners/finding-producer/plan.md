# Plan: finding-producer

Port Buffalo Exterminators' per-finding producer naming into
`.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`, adapted to
the brief's per-artifact `props-misfit` rule.

## Decisions

- D1. `report(unitId, consumer, kind, sourceRef, producer = producerOf(kind))`
  gains an optional producer argument, ported from Buffalo `61909e327`; every
  call site keeps its kind and the default resolves the stamp. The
  `checkSecondaryUnit` callback pins `PRODUCER` (`dev-extract-batch`) — the
  secondary data file is the extractor's own contract (B LR1), so no
  secondary finding can stamp elsewhere.
- D2. `producerOf` maps `binding-missing`, `binding-invalid`, `n1-unresolved`
  → `design-create-compositions`; `props-unavailable` → `dev-build-astro`;
  everything else → `dev-extract-batch`. `props-misfit` is deliberately absent
  from both sets: its producer is decided at the value-binding call site,
  which stamps `design-create-compositions` when `shown.includes(target) &&
  !hasProp(target)` (a shown prop the component's Props lack, D LR6) and falls
  to `dev-extract-batch` otherwise (secondary data keys and extracted values
  that do not fit readable Props). The first `checkBinding` call's misfit
  findings stay dropped, unchanged. `broken-relation`, `unresolved-ref`,
  `placeholder-target`, `contact-mismatch`, `blank-shown`, `unbound-unit`,
  `missing-unit` and `props-misfit`'s default all stamp `dev-extract-batch`:
  the synthesized ref set and the extracted data file are the extractor's
  artifacts.
- D3. No `REPAIR_OWNERS` row (brief pick 4) and no edit to
  `check-candidate-bindings.js` — it already stamps
  `design-create-compositions` (its `PRODUCER` at :510/:662/:681). No
  `sectionComponent` wiring: that belongs to `variant-component-lookup` and
  leaves the loader result unreadable either way.
- D4. Tests: new fixture
  `test/check-extracted-entries/producer-routing/` (one run, 9 findings + 1
  evidence line); `expectIncludes` producers added to `fail-n1-ambiguous`
  (n1-unresolved → design) and `fail-missing-unit` (missing-unit → extract).
  The producer column is asserted inside `expectIncludes`/`expectEvidence`
  substrings; `expectCount` stays the blocking count.
- D5. Brief/design note for review: Buffalo's lock put `props-misfit` in
  `COMPONENT_RULES` (dev-build-astro); the brief's per-artifact rule requires
  `dev-extract-batch` for extracted-value and secondary-data misfits. The
  brief (done-criterion 1) wins; the adapted map puts only `props-unavailable`
  in the component set. No other brief/design disagreement.

## Read first

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` —
  `report` (:816), `checkSecondaryUnit` (:760), `props-unavailable` report
  (:954), `binding-missing` report (:958), value-binding `props-misfit` pass
  (:1028).
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
  — `checkBinding` finding rules and the `producer` option (:541); misfit
  emit sites (:825-841); shown-membership misfit (:853).
- `.claude/skills/_shared/libraries/component-loader/index.js` —
  `componentPropsFor` unreadable states (matched entry, no root/empty
  astroComponent/missing file/directory/unparseable/zero-member `interface
  Props` present).
- Buffalo reference (read only): `git -C '/home/ivan/Work/personal/Net Reach
  Consulting/Buffalo Exterminators' show 61909e327 --
  .claude/skills/dev-build-astro/scripts/check-extracted-entries.js` —
  `producerOf` + `report` default + `checkSecondaryUnit` pin + shown-misfit
  override; its `test/check-extracted-entries/producer-routing/` fixture.
- `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts`
  — fixture runner contract (`expectIncludes`/`expectEvidence` substrings,
  `expectCount` blocking lines, `component_root` default = fixture root).
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` — the
  consumer that will read the producer column (`producer-defect-stop` leaf).

## Interfaces needed

- `report` optional 5th arg (new); `producerOf` + `COMPOSITION_RULES` +
  `COMPONENT_RULES` constants (new, beside `PRODUCER` :83).
- In-loop `shown` (filtered) and `hasProp` (already computed before the
  value-binding pass) feed the misfit override — both are in scope at :1011
  and :1000.
- No new imports, files or env.

## Checklist — one unit, serial-solo

Every wave holds one unit (single product file), so A implements the plan
itself; no workers.

### Unit U1 (wave 1): producer naming + fixtures

Owns:

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`
- `.claude/skills/dev-build-astro/test/check-extracted-entries/producer-routing/` (new)
- `.claude/skills/dev-build-astro/test/check-extracted-entries/fail-n1-ambiguous/fixture.json`
- `.claude/skills/dev-build-astro/test/check-extracted-entries/fail-missing-unit/fixture.json`

No shared test resource beyond the fixture runner; no other unit in this
leaf. Changes:

1. `producerOf` + rule sets + `report` default (D1, D2).
2. `checkSecondaryUnit` report pin `PRODUCER` (D1).
3. `props-misfit` override at the value-binding pass (D2), with the
   one-line comment from the Buffalo port.
4. Header comment: "calls checkBinding with producer dev-extract-batch" →
   each finding names the producer whose output it judges (port the Buffalo
   sentence).
5. New `producer-routing` fixture dir (below); `expectIncludes` producer
   columns in `fail-n1-ambiguous` and `fail-missing-unit`.

### Fixture producer-routing

`manifest.yaml` units: `plumbing` (composition path) and `privacy`,
`privacy-content`, `privacy-title` (all in `secondary.txt`). Composition
sections: `intro` (shown heading/badge/body), `promo`/`promo-b`/`promo-c`
(bound, components comp-unreadable/comp-variant/comp-invalid),
`orphan` (no binding → binding-missing), `ghost` (bound, entry text matches
no unit → unbound evidence). Component map: four matched entries;
`comp-variant.astro` absent (missing variant file), `comp-unreadable.astro`
unparseable. Data: `page.json` (`count: "3"` string for number prop, `badge`
absent), `privacy*.json` (healthy / no `content` / no `meta.title`).

Expected on the fixed checker (exit 1, 9 blocking + 1 evidence):

- `plumbing intro props-misfit badge design-create-compositions` (shown prop
  absent from Props)
- `plumbing intro props-misfit count dev-extract-batch` (extracted value
  misfits `count?: number`)
- `plumbing intro blank-shown badge dev-extract-batch`
- `plumbing promo props-unavailable comp-unreadable:unreadable
  dev-build-astro` (unreadable Props form)
- `plumbing promo-b props-unavailable comp-variant:unreadable
  dev-build-astro` (missing variant file)
- `plumbing promo-c binding-invalid outside={"photo":""}
  design-create-compositions` (malformed `outside` map)
- `plumbing orphan binding-missing comp-ghost design-create-compositions`
- `privacy-content  props-misfit content dev-extract-batch`
- `privacy-title  props-misfit meta.title dev-extract-batch`
- `EVIDENCE plumbing ghost unbound-unit ghost#paragraph-1
  dev-extract-batch`

`fail-n1-ambiguous`: both `plumbing faq-a n1-unresolved …
design-create-compositions`. `fail-missing-unit`: `drain-cleaning
missing-unit log:log.md dev-extract-batch` (already green on main; its
assertion is proven bound by the temp-edit red below).

## Verification — done-criterion 1

Proof command: `bun run test:check-extracted-entries` (existing runner
`verify-check-extracted-entries-fixtures.ts`, real CLI boundary, seconds;
rerun on any edit to the checker, candidate-binding, the loader or these
fixtures). The command runs every fixture including the new/changed cases;
a deliberate break (temp edit below) fails it.

| Criterion part | Observation (fixture line) | Product failure it catches |
| --- | --- | --- |
| shown prop absent from Props | `props-misfit badge design-create-compositions` | a composition phantom-prop defect routed to the extractor |
| wrong-shape extracted value | `props-misfit count dev-extract-batch` | a data shape defect routed to the component |
| secondary `content` / `meta.title` | `props-misfit content/meta.title dev-extract-batch` | a secondary data defect routed to the builder |
| unreadable Props form | `props-unavailable comp-unreadable:unreadable dev-build-astro` | loader unreadable result misrouted (final-check-B F2) |
| missing variant file | `props-unavailable comp-variant:unreadable dev-build-astro` | variant-file defect misrouted |
| binding-invalid | `binding-invalid outside={…} design-create-compositions` | malformed composition binding misrouted |
| (map completeness) binding-missing, n1-unresolved | `binding-missing … design-create-compositions`; `fail-n1-ambiguous` lines | composition defects misrouted |
| (default) blank-shown, unbound-unit, missing-unit | `blank-shown badge`, `EVIDENCE unbound-unit`, `fail-missing-unit` `dev-extract-batch` | extract findings misrouted to a producer |

### Conditions a decision can break (each got a case)

- D1: the secondary pin must not drift (every secondary finding is
  extractor-owned): `privacy-content`, `privacy-title`, plus `privacy`
  staying clean (no finding). Case: the two secondary misfit lines;
  `expectCount` also fails if `privacy` emits.
- D2: `props-misfit` has two correct stamps depending on `shown`-membership:
  `badge` (in shown, absent Props) vs `count` (in Props, wrong type) — one
  data run produces both, so neither arm can mask the other.
- D2: `props-unavailable` must stamp `dev-build-astro`, not composition or
  extract: `comp-unreadable` + `comp-variant` lines.
- D2: composition rules must stamp `design-create-compositions`:
  `binding-invalid`, `binding-missing`, `n1-unresolved` lines.
- D1/D2: the default must remain `dev-extract-batch`: `blank-shown`,
  `unbound-unit` evidence, `missing-unit` (`fail-missing-unit`).
- Red evidence on unmodified head (run-check `producer-routing-red`,
  `producer-routing-red2`): every non-extract needle missing — all 9 lines
  stamped `dev-extract-batch` (`EVIDENCE plumbing ghost unbound-unit
  ghost#paragraph-1 dev-extract-batch` is green on main, expected).
- Red evidence under a discarded temp edit making every finding stamp
  `design-create-compositions` (run-check `producer-routing-temp-edit-red2`):
  `missing finding … props-misfit count dev-extract-batch`, `missing
  evidence … unbound-unit … dev-extract-batch`, `missing finding
  drain-cleaning … dev-extract-batch` — every extract needle catches the
  violation. `fail-n1-ambiguous` went green under the same stamp, so n1
  binds only the unmodified-head run as its red — no violation direction
  distinguishes composition from extract for a single-stamp test; the
  composition arm is also bound by `binding-invalid`/`binding-missing`
  needles.
- The all-green fixture run after implementation is the criterion's proof;
  `framework:verify:cheap` at merge covers the suite through
  `merge_covers: [cheap]` → `checks.cheap` is declared for the leaf, no
  merge_checks added by this plan.

## Docs affected

One line each:

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` —
  header comment describes the per-finding producer naming (in U1).
- No agent or human doc content changes: `finalize/coverage.md` already
  reads the finding line; producer semantics land with
  `producer-defect-stop` (blocked by this leaf). `gate-repairs.ts` untouched.
- `design.md` Taken picks 2/4 already scope this leaf; no design edit.

## Implementation notes

- 2026-11-21 (check.fix F1, B): `producer-routing` gains `comp-extends`
  (matched entry whose `.astro` declares `interface Props extends Base {}`,
  the design-named readable-parse/unreadable-Props form) asserting
  `props-unavailable comp-extends:unreadable dev-build-astro`; `expectCount`
  9 → 10. The earlier `comp-unreadable` stub still covers the parse-error
  path. Suite-placement line above is inaccurate: this suite runs under
  `framework:verify:core`/`rest-b` in `merge_checks.verify`, not under
  `checks.cheap` (`package.json:184-187`).
