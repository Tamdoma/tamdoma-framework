# Plan: media-identity

Slot A synthesis. Debate off (`state.yaml debate: "no"`); planned directly from brief.md, design.md and live surfaces at `AKROGON_BASE` 916a0e59b. No positions or rebuttals exist to integrate.

## The defect

`image-slot-assignment.ts` records a reviewed CUSTOM fill as `source_identity = media_path` verbatim (repo-relative, e.g. `/.spec/...`). `site-media-publisher.ts` keys bundle files by provenance `delivered_path` (bundle-relative, e.g. `assets/photos/x.webp`). `bundleByPath.get(identity)` can never hit, so every correct reviewed assignment halts `SITE_MEDIA_DERIVATIVE_MISSING` (#286). Separately, `resolveMediaBytes` returning null is a silent `continue` — a nonempty reviewed fill with missing bytes drops its slot and nothing later catches it.

## Read-first

- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` — `collect()` lanes and reviewed-assignment lookup (~:300-390), `resolveDestinations`, `rewriteDataFiles`, `provenance`.
- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — `resolveMediaBytes` (~:218), reviewed CUSTOM fill branch (~:326-340), template inertness (~:294, :411).
- `.claude/skills/_shared/scripts/mockup-bundle.ts` — `resolveReviewedBundle` (~:428): provenance is the single bundle-membership authority.
- `.claude/hooks/tests/site-media-publisher.test.ts` — `makeSpecRoot`, `makeBundle`, `makeManifest`, `makeProject`, `writeJson` harness to extend.
- `.claude/hooks/tests/image-slot-assignment.test.ts` — `makeFixture`, `poolEntry`, `photoPath`, `assignAll` harness to extend.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — media_path prefix gate: `/.spec/` or `/public/` only.
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md` — map key-shape doc (one line goes stale, see D5).

## Interfaces

- `assignImageSlots(input)` — signature unchanged. New throw: `SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<media_path>` when a nonempty reviewed CUSTOM fill's bytes are missing.
- `computeMediaMap` / `publishMedia(input)` — signatures unchanged. Reviewed `source_identity` now resolves into the bundle by containment, not by verbatim `delivered_path`.
- `resolveReviewedBundle` — unchanged. `assets/provenance.json` stays the only membership authority (design rule 4: no registry, no second copy).

## Decisions

- **D1 — Contained identity is the provenance-bound `delivered_path`.** Each `pool_revision === 'reviewed'` `source_identity` normalizes through the first candidate that lands on a `bundleByPath` key: (a) the string itself, (b) `path.relative(bundleRootAbs, path.resolve(specRoot, identity-without-leading-slash))` when it stays under the bundle root, (c) the same against `path.resolve(projectPath)` for the `/public/…` form the validator allows. Anything else stays verbatim, so the lookup fails `SITE_MEDIA_DERIVATIVE_MISSING:<verbatim identity>` — existence on disk, basename and hash never join.
- **D2 — Contained identity at the four named points, verbatim kept for map and rewrite.** (a) Closure: `reviewedAssigned` holds contained identities, computed after `bundleByPath` fills, so an assigned file stays in the set unreferenced or not. (b) Lookup/hash: `bundleByPath.get(contained)`; the recorded-vs-provenance hash check is unchanged. (c) Dedupe and rewrite: push an alias item `{ ...planned, identity: assigned.source_identity }` — the verbatim string becomes a `map.entries` key deduped by the existing bytes+ext machinery onto the planned file's url. The `delivered_path` entry survives, `files[]` is unchanged (destination dedup already collapses it), and `rewriteDataFiles` is untouched because the verbatim key is exactly what it resolves. When `source_identity === delivered_path`, `push`'s `seen` makes the alias a no-op, so every existing test expectation stands.
- **D3 — Missing reviewed bytes throw by name at assign.** Replace `if (bytes === null) continue;` inside the CUSTOM-fill branch only (guarded by `doc.templateType === null`) with `SITE_MEDIA_DERIVATIVE_MISSING:<page>:<sectionId>:<slot>:<media_path>` — page, section, slot, source path as the criterion requires. Template placeholder fills take the pool-pick branch and unfilled slots take the gap branches; neither reaches this throw.
- **D4 — Proof surface is the two existing test files.** The real good case runs the real producer `assignImageSlots` over a staged composition (bundle rooted under the emulated repo root, `compositions/` inside `.spec/` so `resolveMediaBytes`' ancestor walk resolves `/.spec/…`) and feeds the manifest unedited to `computeMediaMap` + `publishMedia`. Synthetic variations are labelled in test names/comments.
- **D5 — One doc line.** `site-media-map.md`'s `entries` key bullet gains the verbatim reviewed `media_path` key form. No other doc names a changed surface.

## Checklist

| Unit | Owns | Shared resources | Must land first |
|------|------|------------------|-----------------|
| U1 | `.claude/skills/_shared/scripts/image-slot-assignment.ts` | test file `image-slot-assignment.test.ts` (new cases) | none |
| U2 | `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts`, `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md` | test file `site-media-publisher.test.ts` (new cases) | none |

Wave 1: U1, U2. Disjoint owned paths, tmpdir fixtures only, U2's test consumes the already-exported `assignImageSlots` signature — no dependency on U1's change.

Docs affected: `site-media-map.md` (one line, D5). No other agent or human doc touched.

## Acceptance criteria → tests

| Criterion | Test | Command | Size | Rerun trigger |
|-----------|------|---------|------|---------------|
| C1 closure+publish+rewrite | `a reviewed assignment written by image-slot-assign keeps its bundle file in closure, publishes and rewrites data` (real producer-to-reader) | `bun test --test-name-pattern 'keeps its bundle file in closure' ./.claude/hooks/tests/site-media-publisher.test.ts` | seconds | publisher collect/plan or assignment emit changes |
| C2 named failures, no basename/hash join | `repo-relative reviewed identities fail SITE_MEDIA_DERIVATIVE_MISSING by name` + `two repo-relative reviewed paths sharing a basename each publish their exact asset` (synthetic) | `bun test --test-name-pattern 'repo-relative' ./.claude/hooks/tests/site-media-publisher.test.ts` | seconds | identity normalization or hash-check changes |
| C3 missing bytes by name | `a nonempty reviewed CUSTOM fill with missing bytes fails SITE_MEDIA_DERIVATIVE_MISSING by name` (synthetic) | `bun test --test-name-pattern 'missing bytes' ./.claude/hooks/tests/image-slot-assignment.test.ts` | seconds | assign's reviewed-fill branch changes |
| C4 preserved behavior | `a template media_path and unfilled slots keep gap behavior when the reviewed bytes are missing` (synthetic guard) plus existing template/unfilled cases | `bun test ./.claude/hooks/tests/image-slot-assignment.test.ts` | seconds | assign branch ordering changes |

Whole-leaf check (already configured, not a new requirement): `checks.cheap` — `bun run framework:verify:cheap` under the install lock.

## Red-run record

Filled after each planned criterion test runs red against the pre-fix code.

- C1: red — `check c1-good-case: 1 implementation/check-c1-good-case-1792269737009-4082530.log` — real producer manifest fails `SITE_MEDIA_DERIVATIVE_MISSING:/.spec/shared/mockup/bundle/assets/photos/home/hero.webp reviewed assignment is not in the reviewed bundle` at `site-media-publisher.ts:392` (reproduces #286).
- C2: red — `check c2-named-failures: 1 implementation/check-c2-named-failures-1792269739813-4084552.log` — wrong-hash case gets the lookup-miss message instead of `recorded hash`; two-basename publish case halts on the same verbatim lookup miss.
- C3: red — `check c3-missing-bytes: 1 implementation/check-c3-missing-bytes-1792269742096-4086193.log` — assign completes silently instead of throwing the named failure.
- C4 (guard): green by design pre- and post-fix — `check c4-guard: 0 implementation/check-c4-guard-1792269742311-4086430.log` — protects the boundary the fix must not cross.

## Limitations

None open. `Open for the plan: none` in the design is honored; no `Open for the plan:` questions exist. A `media_path` that names no provenance bundle member is a `SITE_MEDIA_DERIVATIVE_MISSING`, matching the design's "identity outside the bundle fails by name".
