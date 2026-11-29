# Review A: production-compare (initial, blind)

Base reviewed: `70c01326cbb16d13cc188727123c3522e10bd737` (origin/main at the leaf's rebase).
Head reviewed: `7b657d85a5`. Tree-identical to `480ace974f`, the head every green proof receipt names (the delta is one empty citation-only commit, zero files touched), so the receipts cover this head.

Note on range hygiene: origin/main advanced to `3674ca9aca` during the pass (another leaf merged), so `origin/main..HEAD` diffs now include the inverse of main's own new commits. The true leaf delta is the 16 leaf commits over `70c01326c`; this review judges that delta only.

## Verification evidence read

- `check c1-rebased: 0` — crawl-compare.test.ts 8 pass 0 fail, 691 expects, 246s. Criterion 1 green.
- `check c2-rebased: 0` — compare/capture/normalize 45 pass 0 fail. Criterion 2 green.
- `check c3-rebased: 0` — write-profile.test.ts 62 pass 0 fail. Criterion 3 green.
- `check c4-rebased: 0`, `check c5-rebased: 0` (build-seed 19/19), `check c6-rebased: 0` (simple-banner full chain).
- `verify leaf 480ace974f...: green` (setup 0, cheap 0).
- Red-first evidence committed and logged in the plan's Planned-reds section and the retry pass's `50a8a93dea` repro commit; fail-before/pass-after holds for the bug-fix half. The one write-profile 120s timeout flake is disclosed in the report with its isolated green rerun — the retry rule was followed.
- Test-Change trailers exist across the range; judgment of each against its source is B's lane.

## Diff judgment against plan, design and brief

Decisions D1-D11 verified in the code: production serve in `local-dev.ts` (port-first, build with SITE/EMDASH_LOCAL_WRANGLER_CONFIG, detached process group, `NODE_ENV=production` forced with the reason documented); crawl-compare serve switch and `.css` content type; banner strip in compare.ts per design-over-brief; stripDevNodes deleted whole; kit tailwind parity; write-profile skip rules for Astro-emitted scripts; uid stripping narrow (opening tags only, props untouched); css aspect one-directional static-to-EmDash exactly as D4 locks it.

The retry pass's deviation from D11-as-written (graph fingerprints instead of chunk-body hashing) is the correct reading of D11's locked intent: the pass proved byte equality impossible across bundle shapes (importer-count-dependent externalization plus constant folding), so exact content comparison has no realization; fingerprints are the mechanism that makes the intent real. `plan.md` implementation notes record the reading as required.

The cta dual-field vocabulary (`headline` + `heading`) is justified by two real consumer shapes (fixture conversion data vs composition-authored cta-banner sections, the latter pinned by buffalo-snapshot) and carries no collision: `component_props` values are prop-type specs, not prop names. The regenerated block-map.json is byte-identical to the validated hand version, so the generator and the artifact cannot drift apart.

No AREA.md files in the diff. Doc surfaces: `dev-build-emdash/SKILL.md` and `subroutines/convert.md` name crawl-compare only as a pipeline step and describe no serve internals — no documented behavior changed, no doc edit owed.

Scope observation, no verdict effect: the retry pass repaired `_shared/schemas/section-shape-contract.ts`, the block-map generator and kit labels — outside the design's owned-surfaces list — under a self-invoked reading of risk R2, whose text names only media-image production causes. The repair was the only path to the brief's done-criteria (the first pass's failed report asked for exactly this disposition, and the re-dispatch re-ran the leaf with that blocker on record), blast radius is verified green (buffalo-snapshot 20/20, design-create-compositions 29/29, adapters), and the report discloses the reasoning transparently. Recorded here so the merge seat sees the judgment was made; the peer review judges independently.

## Findings

No Fixes.

### Nits

N1. Module-fingerprint scanner blind spot: `scanModuleBody` does not understand regex literals. A regex containing a quote (`/["']+/`) or a double slash makes the scanner treat following source as a string literal or comment, swallowing the tail of a minified one-line chunk into one blob. Because the blob captures minified bytes verbatim, the shape-invariance the fingerprint exists for is voided after any such regex: the same script can fingerprint differently across emission shapes, producing a false `COMPARE_MISMATCH` on the scripts aspect that blocks conversion of a correct site. Related, same machinery: numeric literals never enter fingerprints, so a difference confined to numbers (e.g. a timing constant) passes undetected — a deliberate trade, since arithmetic folding differs across shapes and numbers cannot be included naively. Realistic source class exists (user-authored inline scripts reach conversion verbatim), but no fixture or real conversion today carries such input, so neither concern has a consequence today; a Nit per the review rule. Promotion evidence: one real conversion whose hoisted script carries a quote- or slash-bearing regex failing compare, or a real numeric-only drift case. The scanner ceiling also carries no `ponytail:` comment; worth adding when the Nit is ever repaired.

## Verdict

nits — all four done-criteria proven green on the reviewed head, no wrong behavior, broken contract or maintainability defect with a consequence today found.
