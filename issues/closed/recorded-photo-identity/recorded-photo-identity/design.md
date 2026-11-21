# Design: recorded-photo-identity

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
2. Operator decisions (12 locks proven on Buffalo Exterminators). 2a land as decided; the consumer diff is evidence ported per mechanism after inspection on main, adapting mechanics to main's newer contracts; stale hunks dropped; a mistake found is fixed by A as a dated correction under the operator's 2026-11-20 words. 2b port consumer diffs whole. Steers every lock leaf.
3. "Decisions (lead agent, delegated)" headings (#748 to #754, #757, #760, #764). 3a ordinary forks with the lead agent's pick as the starting recommendation, kept unless main, a lock or question 4 contradicts it. 3b treat them as locks. Steers extraction, composition, assembly and browser-gate charts.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 3a, bounded by 4a: a lead-agent pick that adds a check is kept only when nothing else catches that failure (D Q3 O2). Reason: removing over adding. Rejected 3b.
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Chart fork: forks/contracts.md (A's picks under full autopilot, not operator words)

Question:

#### 2 · Where should a page image chosen from the approved mockup be resolved?

A page plan names an image by path. Buffalo's plan named the managed photo copy, which is byte-identical to the copy inside the approved mockup bundle, and the media publisher (the build step that copies images into the site) refused it two phases later. Three writers produce such paths: mockup enrichment, the direct-mode media input, and the missing-slots repair.

Research: better-than-training · `site-media-publisher.ts` reviewed branch, `image-slot-assignment.ts` assign and check (`reviewed` exempt from `shared_identity`), `mockup-bundle.ts` `stageMockupBundle`, `targeted/missing-slots.md`, read 2026-11-21 · the photo record names each managed copy with its hash · it ruled out relabeling in the assigner.

- **2a (recommended)** The publisher accepts a path the photo record names exactly, with the hash that record holds for it, and publishes that recorded photo; anything else still stops by name. Fixes all three writers, no instruction change, no stale recording.
- **2b** Tell the page composer to write the bundle copy's path. Fixes one writer of three and changes the composer's instructions, so four recordings go stale.

How to choose: 2a fixes the whole class. Pick 2b only when the published bytes must be the bundle's copy even after the photo record changes.

Pitfalls avoided: hash meaning differs for source and derivative paths (one done-criterion each); unrecorded paths and hash drift still fail (done-criterion); a photo re-encoded after mockup approval publishes the current recorded copy, a stated limit of 2a (B's case).

#### 6 · How do the leaves split and which recordings go stale?

Research: better-than-training · `.claude/hooks/tests/fixtures/composition-spine/recordings/{stage-2,finalize,landing/finalize}` contain the Gate 13 text; held drafts in `issues/chart/assembly-finalize/slots/leaf-drafts/assembly-recordings/`, read 2026-11-21 · three held re-record drafts cover the stale families · no new re-record leaf.

- **6a (recommended)** Five leaves under four owners, no order between them. The held composition-spine re-record grows to stage-2, finalize and landing finalize, blocked by the phone leaf and the family leaf; the held schema-spine re-record waits on the family leaf; the held gate-route-binding re-record waits on the fragment leaf. All stay held on needs row N1.
- **6b** One leaf per report: #748's two outcomes share one leaf and cannot be checked apart.

Pitfalls avoided: re-records run only under an approved grant, each stage at most 2 attempts; stage-2 records before stage-6 because stage-6 reads its output.

Taken (A's picks, 2026-11-21, with focused-check corrections):

2. Media identity, 2a (removing over adding: no prose, three writers fixed). The publisher's reviewed branch, after bundle and brand, accepts an identity equal, after stripping leading slashes as the brand lane does, to a photo-map entry's `output_path` (assignment hash equals `output_hash`) or `source_path` (assignment hash equals `source_hash`), and for both the bytes at `output_path` must hash to `output_hash` (B F2, D C5, D C6); it publishes that derivative under the verbatim identity. When the approved bundle copy and a re-encoded pool copy reach one destination with different bytes, the existing `SITE_MEDIA_NAME_COLLISION` stops the build, which replaces the earlier stated limit (B F1). `dev-build-astro/subroutines/phases/site-media-map.md` `entries` output contract names the photo-record case (B F3); no recording holds that sentence (B search), so no re-record. Rejected 2b (one writer of three, four stale recordings) and assigner relabel (`reviewed` exempt from `shared_identity`, D). Standing dissent: B prefers 2b.

6. Split and recordings, 6a (signposts 5a). Owners `office-phone-set/office-phone-set` (#742), `recorded-photo-identity/recorded-photo-identity` (#743), `template-family-key/template-family-key` (#744), `form-link-truth/{binding-form-rule, built-fragment-targets}` (#748); no blocked-by among them. Held assembly-finalize drafts: `composition-spine-rerecord` grows to stage-2, website finalize, the whole landing walk (prep, compose, finalize, since `capture-landing-composition.ts` always runs all three and rewrites `recordings/landing/`, B F7), then stage-6 and stage-10; a verified stage-2 is committed before website finalize, stage-6 and stage-10, which consume it (B F7); blocked-by adds `office-phone-set` and `template-family-key`. `schema-spine-rerecord` adds `template-family-key`. `gate-route-binding-rerecord` adds `built-fragment-targets`. Each stage at most 2 attempts; all stay held on needs row N1. Rejected 6b.

Excluded binding decisions: the other picks in forks/contracts.md belong to their own leaves; signposts 1 and 7 do not apply to this leaf.


/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: deterministic checks only (path equality after slash stripping, hash equality); proof is the publisher's own tests over synthetic media trees with real bytes, assign then map run real. No model-facing text a recording holds changes (site-media-map.md's `entries` sentence appears in no recording, B search 2026-11-21), so no re-record.

## Held disagreements

- not a decision, the decision stands: against pick 2a. B: the approved bytes are the bundle copy; the composer already selects the visible occurrence and should write its delivered path (slots/map-rebuttal-B.md). Consequence if built as written: a managed identity publishes the current recorded derivative; a re-encode with the bundle in closure stops at `SITE_MEDIA_NAME_COLLISION` (criterion 3). Raised by B; unanswered by the operator.

## Leaf architecture

Owned surfaces: `site-media-publisher.ts` reviewed-assignment resolution in `collect` and the reviewed-bundle closure filter; `site-media-map.md` `entries` contract sentence; tests.

Literal interfaces: photo-map entries carry `source_path`, `source_hash`, `output_path`, `output_hash` without a leading slash; composition identities carry `/.spec/...`; the brand lane strips with `identity.replace(/^\/+/, '')`. The pool lane's existing check compares live derivative bytes and `output_hash` with the assignment hash and is not reused verbatim, since a `source_path` assignment pins `source_hash`.

State the change alters and its consumers: which reviewed assignments publish. Consumers: `site-media-publisher.ts` `map` and `publish` (the same `--bundle-root`), the data rewrite keyed by the verbatim identity, `extract-template-family.ts` member assignment reads (unchanged input). `image-slot-assignment.ts` check keeps `reviewed` exempt from `shared_identity`; no label changes. `collect` `push` drops a repeated identity before `resolveDestinations` runs, and `planMedia` emits one `entries[identity]`, so a key shared by a repair fill and a pool pick needs one canonical entry (A,B; leaf-review-B LR5). `resolveDestinations` throws `SITE_MEDIA_NAME_COLLISION` only for `.webp` destinations; pool derivatives are always WebP (A,D; leaf-review-D P5).

Exclusions: composer prose (rejected, pick 2a); a producer name on `SITE_MEDIA_DERIVATIVE_MISSING` (recorded only); missing-slots' no-slash `source_identity` against the `/.spec/` prefix rule (recorded only); Buffalo data (signpost 6a).
