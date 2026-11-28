# Review A: satellite-pages-derive-currency

- Base: `32ce6d03d3e19726e3c4ad1733a4389f4db22cb8`
- Reviewed head: `2b6d9ba729211bf70df7ef449e59b9a1c4984c1d` (plus test commit `d0b2a22d32`)

## Evidence read

- `implementation/check-implement-criterion-proof-final-1795565376301-2128761.log`: 3 pass 0 fail on the reviewed head for the planned proof command `bun test ./.claude/hooks/tests/satellite-page-currency.test.ts` — matches plan.md's named command, run after the final product change.
- `implementation/check-plan-red-on-main-1795565200388-2060292.log`: red-first evidence, fails exactly on the two rewritten rows reading pending — the deliberate-break requirement for new behavior is met, with V1/V2/V3 violation runs beside it.
- `implementation/check-cheap-1795565400997-2129570.log` and the report's `verify leaf 2b6d9ba729…: green` line: configured checks green on the committed head.
- The full diff `32ce6d03d3..HEAD`, `plan.md` (decisions D1–D7), `design.md` (K1–K7, leaf architecture, exclusions), `brief.md` done-criteria, and the live surfaces `prepare-briefs.ts`, `unit-outcomes.ts`, `page-evidence.ts`, `satellite-page-unit.ts`, `batch-lane.ts` sync.
- No `Test-Change` trailer question arises for A beyond the planning-time new-file commit; no AREA.md in the diff; no lessons touched; no paid runs (none planned, none in evidence).

## Verdict: fix

### Fix 1: `satellite-update` records keep byte equality, so the leaf's fix does not reach update-cycle pages

- Realistic source: the update cycle itself. `prepare-briefs.ts:506` builds its manifest unit as `unitFor(siteId, slug, fields.page_kind, networkRel, exists)` — `review_only: true` exactly when the page already exists, so every update-cycle unit rewriting an existing page records with `kind === 'satellite-update'`. These are the most rewrite-exposed units in the lane: an update cycle rewrites a page, or a passing copy review/repair round rewrites it through `assemble-page.ts` after the update unit recorded complete.
- Consequence today: the implementation gates the derived rule on `record.kind === 'ordinary'` (unit-outcomes.ts `derivedPageCurrency`), so a `satellite-update` record falls into the byte-equality branch. Any lawful rewrite of its page or evidence flips it pending at the next `batch-lane.ts sync`, and a targeted `rewrite --units` re-dispatches the page — the exact false-pending defect (#872) this leaf exists to remove, still live for the update-cycle population.
- Design hit: K1 — "only `complete` records of satellite page units take the derived rule" — binds "satellite page unit" through K2's field predicate, which excludes nothing about `review_only`; `evaluateUnits` itself runs the same `checkPageEvidence` on `satellite-update` records, confirming they are satellite page units under the design's own definition. The leaf architecture's "No new `UnitKind`, so stored records heal" does not hold for them under the guard. Nothing in K1–K7 or the exclusions scopes the derived rule to `kind === 'ordinary'`; that guard is an implementation addition. Note for the repair: `domainCheck` additionally requires a non-null `artifactPath` for `satellite-update`, so the re-check must pass the same `artifactPath` `evaluateUnits` computes (`unitPath ?? outputs[0] ?? null` per the artifact keys) rather than `null`, or every `satellite-update` record reads permanently pending — the deliberate-break proof must cover this.
- Proof gap that blocks with it: no test exercises a `satellite-update` record under the derived rule, so criterion-2's byte-equality/derived split has no case catching this defect (the regression rows only cover non-page, non-satellite and no-manifest-unit records).

## Docs

No documented behavior changed: currency semantics are not described in `.claude/docs/`, the satellite SKILL.md files, or `batched-delivery.md` (grep confirmed at implement; re-confirmed here — no page exists claiming byte-equality or pending-after-rewrite behavior to correct).

## Nits

None recorded as reusable; the leaf is small and its proof structure is exact.
