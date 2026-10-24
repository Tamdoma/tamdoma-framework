---
leaf: design-profiles
phase: check.review
slot: A
base: 777f225521e46fbbfa8cc7a72bde416a68502beb
head: 620b311f3305a78c05d23e03927f51a907277e59
verdict: fix
---

# Review A — design-profiles @ 620b311f3

Reviewed the full diff `777f22552..620b311f3` in the leaf worktree: pool data + font
closure, `profiles.ts` loaders, `variant-assignment.ts` schema 1.1.0 + spread,
`styles.ts`/`context.ts`/`render-page.ts`/`site-dist.ts` profiled render path,
`apply-review-repair.ts`, freeze + expectations, and all test diffs. Doc surfaces
read: `SKILL.md`, `kit/quickref.md` (updated), `subroutines/phases/photo-gate.md`
and `run.md` (unchanged — see N5). No AREA.md files touched by the diff.

## Evidence

- `check review-old-repair-probe: 0` (implementation/check-review-old-repair-probe-1792627266221-1465782.log): a 1.10.1-pinned site repaired by `apply-review-repair.ts` gets `{"_schema_version": "1.1.0", ..., "profile": null}` written; re-parsing that record halts `_schema_version 1.1.0 requires a non-empty profile`. Backs F1.
- `check review-browser-probe: 0` (implementation/check-review-browser-probe-1792627208180-1463327.log): fixture preview pages under `06-images/preview/` load with every profile font `status:"error"/"unloaded"` — preview pages render fallback stacks. Backs F3.
- Implement seat's receipts confirmed on disk: `check design-profiles-render: 0`, `check phone-chrome-profiles: 0` (803), `check profile-assignment: 0`, `check pool-size: 0`, `check renderer-expectations: 0`, `check profile-evidence: 0`, `check skills-typecheck: 0`, `check cheap: 0`, `akrogon verify` green on `74ffba9ff` (head since extended by two citation-only commits `bb5e16184`, `620b311f3`).
- `Test-Change:` trailers on `bb5e16184` + `620b311f3` name each changed/added test file with its source; the phase gate accepted them.

## Fixes

### F1 — `apply-review-repair.ts` writes an unparseable record on unpooled renderers

`applyReviewRepair` emits `_schema_version: "1.1.0"` unconditionally. On a site
pinned to a pre-pool renderer (1.10.1 or earlier — the common repair target until
an upgrade) `loadProfilePool(version)` is empty, so `profile` is `null`; the
parser halts `VARIANT_ASSIGNMENT_INVALID` ("1.1.0 requires a non-empty profile")
on that record forever after.

- Realistic source: an assignment repair on any site whose build record pins a
  renderer older than 1.10.2. Reproduced live — see the
  `review-old-repair-probe` log above.
- Consequence today: the repair's own write bricks the record. Every later
  `renderSites` (target parse in `ensureNetworkAssignments` step 1) and every
  later `applyReviewRepair` (its `parseVariantAssignment` call) halt on
  `site-1`'s file until hand-edited.
- Contract hit: plan D12 ("repair writes repaired records… emitting
  `_schema_version` 1.1.0") assumed the pooled case; the sibling invariant the
  plan also states (1.0.0 records carry no profile) is implemented everywhere
  else as `_schema_version: profile === null ? LEGACY : SCHEMA` — this write site
  skipped the ternary. Brief criterion 2 (recorded profile enables deterministic
  rebuild) is broken for unpooled pins.
- Repair: emit `profile === null ? '1.0.0' : '1.1.0'` here, matching
  `seededAssignment`/`ensureNetworkAssignments` step 5.

### F2 — Profile draws made with `occupied: new Set()` ignore recorded holders

Three call sites pass an empty occupancy set into `pickProfileForSite`:

- `resolveVariantAssignment` new-file path (`seededAssignment` draw) and
  1.0.0-in-place-upgrade path, and
- `applyReviewRepair`'s draw for a 1.0.0 record on a pooled renderer.

If the seeded pick lands on a profile a peer already records, both sites hold
the same profile; `ensureNetworkAssignments` step 4 then halts
`VARIANT_ASSIGNMENT_INVALID` on the duplicate protected pair.

- Realistic source: (a) a network render where the pre-pass aborts early — its
  `RENDERER_VERSION_UNAVAILABLE` catch in `render-sites.ts` deliberately falls
  through so every site renders through its bundle, and each bundle's
  `resolveVariantAssignment` then draws blind for missing/1.0.0 files;
  (b) an operator repair (`apply-review-repair`) on a site whose record is
  still 1.0.0 under a pooled renderer, e.g. a hand-edited or legacy fixture
  record.
- Consequence today: a rendered/repaired record can record a profile a peer
  already holds; the next `renderSites` on that network halts
  `VARIANT_ASSIGNMENT_INVALID` and stays halted until the file is hand-edited —
  the halt the spread exists to prevent fires on data this code wrote.
- Contract hit: plan D6 makes `pickProfileForSite` "the exported
  occupancy-aware singleton"; `occupied` is its load-bearing input, and the
  step-5 invariant is that recorded profiles never collide for protected
  sites.
- Repair: feed recorded occupancy. `applyReviewRepair` already knows
  `networkId` — enumerate config-site records (the same files
  `ensureNetworkAssignments` step 2 reads) and pass their profiles. For
  `resolveVariantAssignment` (no network view), prefer deferring: write
  `profile: null` / schema 1.0.0 and let the next pre-pass draw with real
  occupancy, while still rendering this run's seeded pick — the draw is
  deterministic, so the record fills in identically later.

## Nits

- N1 — `parseProfile` checks key presence, not nested types: a malformed axis
  object in a future profile record (e.g. `spacingRem: "1"`) would emit
  `undefinedrem` CSS or a `NaN` measurement rather than halt. Deferred:
  `profiles.json` is repo-authored, every current record passes
  `design-profiles-render` + `phone-chrome-profiles` green, and the pool is
  append-only data reviewed like code. Promotes to Fix if a malformed record
  ever lands (evidence: a profile json edit that ships `undefined` into
  emitted CSS while tests stay green).
- N2 — `.hero-band-card` keeps literal `border-radius: 0.5rem` and fixed
  padding while `.body-card`/`footer-cta` take `var(--profile-radius)`:
  profiles whose `radiusRem` is `0` render square body cards beside a rounded
  hero-band card. Deferred: hero treatment axes asserted by criterion 1 are
  `padY`/`align`, and no done-criterion names card radius on the band card;
  it is a visual-consistency concern, not a broken contract. Promotes if a
  reviewer-style check or the network audit flags mixed radii.
- N3 — `--profile-card-pad` / `--profile-hero-pad` are emitted but no rule
  consumes them (`.body-card` uses `--profile-spacing`, `.hero` consumes
  `--profile-hero-pad`… correction: `.hero` does consume `--profile-hero-pad`;
  only `--profile-card-pad` and the declarative `--profile-surface-rhythm`
  are write-only). Deferred: dead declarations are harmless today; a future
  axis consumer can read them. Promotes if audit tooling flags unused
  declarations as drift.
- N4 — The profileless stylesheet fallbacks drift from the old fixed values
  (`.body-card` default padding `1rem 1.25rem` → `1.25rem ~1.375rem`, gains
  `margin-bottom`; `.hero` padding `2rem` → `var(--profile-hero-pad, 2rem)`).
  Frozen renderers carry their own inlined styles so no shipped output
  changes; only profileless dev-source renders and test contexts shift.
  Deferred: no profileless production render exists post-pool.
- N5 — `subroutines/phases/photo-gate.md:38` and `run.md:33` enumerate the
  pre-pass steps (pair duplicates, release, spread) without the profile
  release/draw/halts now in step 2–4. Doc drift, no behavior consequence;
  belongs to whichever pass next touches those pages.
- N6 — `assignProfiles`: `if (covered.length === 0) return draws;` is
  unreachable (`covered` ⊇ `uncovered`, and the `uncovered.length === 0` case
  already returned). Dead code only.

## Notes for check.repair

- The freeze (`renderers/1.10.2`) reproduces byte-identically and carries the
  full profile closure; renderer-expectations green including the old-pin and
  removed-module scenarios.
- Sibling-leaf surface is intact: `pickProfileForSite` is exported exactly as
  plan D6 specifies for `review-profile-teeth`.
- F1's fix is a one-line ternary; F2 needs the occupancy plumbing described
  above. Neither touches the frozen bundle contents (F2's deferral writes
  1.0.0 records only on paths that previously wrote blind 1.1.0 records).

## Verdict: fix

F1 corrupts a record the skill itself writes; F2 can write a colliding record
the next render halts on. Both are A-scope repairs (implementation defects, not
test expectations or locked design).
