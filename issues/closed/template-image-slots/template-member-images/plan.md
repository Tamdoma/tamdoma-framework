# Plan: template-member-images

Synthesis for plan.synthesis, slot A. Source: `brief.md`, `design.md` (Q2→2a, Q3→3a, corrections F1/F2), live surfaces.

## Read-first

- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — `compositionDecls`, `assignImageSlots`, `checkComposition`, `checkWired`, `sharedIdentityGaps`, `loadManifest`.
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — `applyCompositionExtras`, `loadAssignments`.
- `.claude/hooks/tests/image-slot-assignment.test.ts` — `makeFixture`, `serviceTemplate`, `gapOf`, `run` CLI helper.
- `.claude/hooks/tests/media-intake-spine.test.ts` — stage-3 describe, `runExtract`, `wireExtractedImages`, `runSlotCheck`.
- `.claude/hooks/tests/extract-template-family-spine.test.ts`.
- `.claude/skills/design-create-compositions/kit/contracts.md` — `images` field text, rule 9, rule 4.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gate 3 scan list, Gate 4 rules 8–9.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — path-safety and shape-findings bullets.
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md` — Step 3 "For each section" bullets.

## Interfaces

- `SlotDecl` gains `byPage: Record<string, { media_path: string }> | null` (member `unit_id` → reviewed fill path). No other decl field changes.
- `assignment-manifest.json` shape unchanged (`{page, section, slot, assigned}`); `site-media-publisher.ts` and `extract-template-family.ts loadAssignments` need no shape change.
- Gap codes unchanged; no new `SlotGapCode`.

## Decisions

- **D1 — decl shape.** A template `images[]` entry `{slot, by_page: {<unit_id>: {media_path, alt}}}` declares one per-member image slot. `compositionDecls` keeps only member values that are records with a non-empty string `media_path`; malformed member values never enter `byPage`. A scalar `media_path` on a `by_page` entry stays inert. `by_page` on a custom composition is ignored by assign/check (the validator owns the shape finding).
- **D2 — assign.** For template docs, a `byPage` decl resolves the member's own `media_path` bytes via `resolveMediaBytes`; missing bytes throw `SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<media_path>` (exit 1 at the CLI). The member gets `{source_identity: media_path, derivative_hash: sha256(bytes), pool_revision: 'reviewed'}`. Members absent from `by_page` get no manifest entry. A `by_page` slot never takes a pool pick and claims no pool identity (its slot has no pick).
- **D3 — check/composition.** A member present in `pages[]` but absent from `by_page` (or present with no manifest entry) reports `missing` naming that member — never `suggestion_only`, `empty_pool`, or a fabricated pool fill. `by_page` keys not in `pages[]` declare no member and produce no gap.
- **D4 — shared_identity scope.** `checkComposition` pushes a fill only when `manifestEntry.assigned.pool_revision !== 'reviewed'` (reviewed entries exempt, both custom and template). `checkWired`'s exemption set is the union of today's custom composition fills and manifest slots with `pool_revision === 'reviewed'`, keyed `route|section|slot` through the existing page→route mapping. Pool picks keep today's rule.
- **D5 — extraction.** `applyCompositionExtras` strips `by_page` from declared image entries and injects the member's own `by_page[<slug>].alt` (string only) into that member's image entry, overriding any shared `alt` on the entry. `media_path` continues to come from the manifest binding only; `loadAssignments` unchanged.
- **D6 — contract/validator/audit docs.** `kit/contracts.md` `images` field and rule 9 accept the template `{slot, by_page}` form (member value `{media_path, alt}`, both required). Rule 4 path safety, Gate 3's scan list, and the audit's path-safety bullet cover `images[].by_page.*.media_path`. Gate 4 rule 8 accepts `{slot, by_page}` on template entries and treats a `by_page` key outside `pages[]` (plus a malformed member value) as a shape finding; the audit's shape-findings bullet names the same.
- **D7 — composer instruction.** `build/template-composition.md` Step 3 gains the `by_page` fill rule: when writer pages name per-member images, the composer emits `{slot, by_page: {<unit_id>: {media_path, alt}}}`; members without a named image are omitted; the shared scalar `media_path` stays a placeholder.
- **D8 — tests.** New tests below, one per uncovered criterion, committed on this branch before product code. Red-first output recorded per criterion.

## Open-for-plan answers

- Member `alt` is read directly from the composition `by_page` entry at extraction. The manifest keeps `{page, section, slot, assigned}`; no added field, so `site-media-publisher.ts` and `loadAssignments` stay working.
- The composer surface is `subroutines/build/template-composition.md` Step 3 (the only place template image slots are authored; `build/page-composition.md` is CUSTOM-only and `targeted/missing-slots.md` is the repair lane).
- A non-member `by_page` key is detected against the template's `pages[]` in Gate 4 rule 8 and the audit's shape list. `assign`/`check` only ever walk members, so a stray key produces no assignment and no gap.

## Condition trace (decisions vs done-criteria conditions)

| Condition | Decision | Case or reason |
|---|---|---|
| `by_page` fills are reviewed with real-byte SHA-256, before pool picks | D1, D2 | T1 asserts `pool_revision: 'reviewed'` + `sha256(file bytes)` per member; violation state (by_page ignored → pool pick) is the baseline, shown red. |
| `by_page` slot never takes a pool pick; uncovered member is `missing` | D2, D3 | T2 asserts no manifest entry for gamma + `missing` gap with a non-empty pool; baseline (pool pick for gamma) shown red. |
| Missing `by_page` bytes exit 1 with the named code | D2 | T3 asserts CLI exit 1 + stderr code; baseline (exit 0) shown red. |
| Reviewed fills (custom or template) exempt from `shared_identity` in both domains | D4 | T4 half 1: shared reviewed identity on alpha+beta, composition and wired, asserts no gap; baseline (wired src shared → gap) shown red. |
| Pool picks still judged by `shared_identity`; stay unique per slot | D4 | Existing 'check reports shared_identity…' + 'check runs the same predicate on wired…' + T4 half 2 (seeded pool-same manifest → gaps in both domains). Temp edits V1 (`sharedIdentityGaps` → `[]`) and V2 (pick → first eligible) show these red; recorded below. |
| Member's `media_path` via manifest; member's `alt` via `by_page`; `by_page` stripped; shared `alt` never wins | D5 | T6 asserts exact `images` entry `{slot, alt: <member>, media_path: <member path>}` with a bogus shared `alt` present; baseline (by_page copied, shared alt kept) shown red. |
| Extraction, assign, check agree end to end on one reused image | D1–D5 | T8 spine test runs the real CLIs over a two-member `by_page` family; baseline shown red. |

## Waves

One wave, three units — disjoint owned paths, no shared test resource, no inter-unit dependency.

- **U1** `.claude/skills/_shared/scripts/image-slot-assignment.ts` — D1–D4.
- **U2** `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — D5.
- **U3** `kit/contracts.md`, `composition-validator.md`, `composition-slot-audit.md`, `template-composition.md` — D6–D7.

## Checklist (file → criterion)

- [ ] `image-slot-assignment.ts`: `compositionDecls` reads `by_page`; `assignImageSlots` reviewed member branch + no pool pick; `checkComposition` `missing` rule + reviewed exemption; `checkWired` manifest-reviewed exemption — criteria 1–5.
- [ ] `extract-template-family.ts`: `by_page` strip + member `alt` — criterion 6.
- [ ] `kit/contracts.md`: `images` field + rules 4, 9 — criterion 7.
- [ ] `composition-validator.md`: Gate 3 list, Gate 4 rules 8–9 — criterion 7.
- [ ] `composition-slot-audit.md`: path-safety + shape bullets — criterion 7.
- [ ] `template-composition.md`: Step 3 `by_page` bullet — criterion 7 (composer instruction).
- [ ] Tests in `image-slot-assignment.test.ts`, `extract-template-family-spine.test.ts`, `media-intake-spine.test.ts` — criteria 1–6, 8.

## Doc impact

- `.claude/skills/design-create-compositions/kit/contracts.md` — one line each on `images` field, rule 4, rule 9.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gate 3 scan list, Gate 4 rules 8–9.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — path-safety and shape-findings bullets.
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md` — Step 3 bullet.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` line 208 — unchanged: the manifest-binding text stays true; `alt` was never described there.
- No other agent or human doc affected.

## Planned tests

- **T1** `image-slot-assignment.test.ts` 'by_page members get reviewed assignments and never pool picks' — criteria 1, 2 (filled half).
- **T2** `image-slot-assignment.test.ts` 'a member without a by_page entry reports missing and takes no pool image' — criterion 2.
- **T3** `image-slot-assignment.test.ts` 'a by_page entry with missing bytes fails SITE_MEDIA_DERIVATIVE_MISSING by name' — criterion 3 (CLI exit 1 + stderr).
- **T4** `image-slot-assignment.test.ts` 'reviewed template members may reuse an image while pool picks keep shared_identity' — criteria 4 (pool-rule half) and 5 (wired-exemption half); custom-reuse half of criterion 4 already proven by 'reviewed custom pages may reuse a photo in compositions and wired data'.
- **T6** `extract-template-family-spine.test.ts` 'by_page members extract their own alt and manifest image' — criterion 6.
- **T8** `media-intake-spine.test.ts` 'by_page family: real assign, extraction and check bind member images with reuse and no shared_identity' — criterion 8 (stage-3 extension; real CLIs, real bytes, no recordings or paid stages).

## Criterion → proof

| # | Criterion | Proof (observation) | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `by_page` on alpha(a),beta(a),gamma(b) → three reviewed assignments with byte SHA-256, no pool pick for the slot, no gap incl. `shared_identity` | T1 in `image-slot-assignment.test.ts`: `assignImageSlots` manifest slots + `checkImageSlots` member-filtered gaps | seconds | any edit to `image-slot-assignment.ts` |
| 2 | gamma absent → `missing` for gamma, no pool image for gamma | T2: manifest lookup + gap record | seconds | same |
| 3 | missing `by_page` file → `assign` exit 1 with `SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<path>` | T3: CLI `run()` exit code + stderr | seconds | same |
| 4 | same pool image on two pages still `shared_identity` (composition + wired); custom reuse w/o manifest still none | Existing tests + T4 half 2 (seeded pool-same manifest, both domains) + 'reviewed custom pages may reuse…' | seconds | same |
| 5 | alpha+beta wired same reviewed template image → no `shared_identity` | T4 half 1: `checkImageSlots` with `data_dir`, member pages filtered | seconds | same |
| 6 | extraction writes member's own `media_path` + `alt`, never shared entry's | T6 in `extract-template-family-spine.test.ts`: real CLI over temp fixture, exact `images` entry equality | seconds | any edit to `extract-template-family.ts` |
| 7 | contract, Gate 3/4, audit accept `{slot, by_page}` + path safety + non-member key is shape finding | Doc diff review at check; no command observes prose — the consumer is model-facing | minutes | edits to the four docs |
| 8 | spine assignment stage runs real assign/check/extract over a `by_page` family with reuse; member data holds own image+alt; no `shared_identity` | T8 in `media-intake-spine.test.ts`: real CLIs on temp fixture | seconds | edits to either script |

## Red-first records

All planned tests run red at baseline through `akrogon run-check`.

- T1–T4 (`image-slot-assignment.test.ts`, `--test-name-pattern 'by_page|reviewed template members'`): `check isa-bypage: 1 implementation/check-isa-bypage-1793156093120-2307604.log` — 4 fail: T1 `Expected length: 3 / Received length: 2` (pool picks, no reviewed); T2 `Expected length: 2 / Received length: 3` (gamma pool-picked); T3 `Expected exit 1 / Received: 0` (missing bytes ignored); T4 `shared_identity` on `/alpha/`+`/beta/` (wired shared src gapped).
- T6 (`extract-template-family-spine.test.ts`, `--test-name-pattern 'by_page'`): `check extract-bypage: 1 implementation/check-extract-bypage-1793156098455-2307838.log` — `by_page` copied verbatim into member data with shared `alt`, no per-member `alt`/`media_path` projection.
- T8 (`media-intake-spine.test.ts`, `--test-name-pattern 'by_page family'`): `check spine-bypage: 1 implementation/check-spine-bypage-1793156100301-2308125.log` — `Expected length: 2 / Received length: 1` (one pool pick for the two-member by_page slot).

Violation probes (temporary edits, reverted before commit):

- V1 — `sharedIdentityGaps` returns `[]` (reviewed exempted for all fills): `check isa-v1: 1 implementation/check-isa-v1-1793156105339-2308365.log` — 'check reports shared_identity…', 'check runs the same predicate…' and T4's reseeded pool half all red `Expected: "shared_identity" / Received: undefined`. Proves the criterion-4 tests catch the violation where all identities stop being judged.
- V2 — pool pick `eligible[0]` ignoring claims (uniqueness broken): `check isa-v2: 1 implementation/check-isa-v2-1793156110007-2308725.log` — 'pool picks … never reuse a source_identity' (`Expected: 4 / Received: 2`) and 'uncovered slot is a gap, never a shared pick' (`Expected length: 2 / Received length: 3`) both red. Proves the uniqueness tests catch a broken claim check.

Both edits reverted; `git diff` on `image-slot-assignment.ts` is empty.

## Open limitation

`targeted/missing-slots.md` repairs cannot fill an uncovered `by_page` member: the template rule writes nothing into the shared section and verifies a manifest entry that `assign` never produces for absent members. A `missing` gap on a `by_page` slot is mappable but has no repair write path. Out of this leaf's owned files; flagged for review.
