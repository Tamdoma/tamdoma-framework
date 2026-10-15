# Round 1 notes, Slot C: satellite-favicon

Independent research only. Q1 and Q2 are the operator's to answer.

## 1. Live surface (inspected 2026-10-13, origin/main)

- F1. Favicon is the logo. `render-page.ts:491` emits `<link rel="icon" type="image/svg+xml" href=ctx.assets.logo>`, the same asset used as the header logo at `:220-221`. There is no favicon field on `ctx.assets`; the final build fills `stylesheet`, `logo`, `background`, `ogCard` via `copyHashedAsset` (`site-dist.ts:824-840`) and the preview path hardcodes `../logo.svg` (`site-dist.ts:784-791`). A separate favicon needs a new asset slot in both paths.
- F2. The renderer always bootstraps with `svg_only: true` (`site-dist.ts:741`). That branch writes only `logo.svg`, `background.svg`, `og-card-template.svg` and no `image-manifest.json` (`run-bootstrap.mjs:1-4`, `:18-26`). The manifest branch (`run-bootstrap.mjs:28-32`, `emit-image-manifest.mjs:6-17`) exists for the non-renderer path. Any favicon generation or mark record that lives only in the manifest branch never runs for rendered sites. It must live in `writeSvgOutputs`, and `favicon.svg` must join the bootstrap stamp list (`site-dist.ts:466`) or existing sites will never regenerate to get one.
- F3. Logos are made distinct today by seeded picks, not by checking: `generate-logo.mjs:11-17` picks 1 of 8 families (`logo-templates/index.mjs:10-19`), 1 of 4 compositions and 1 of 2 temperaments from the site seed, rendered with the site's tokens and persona. So two sites can share family and composition (64 seed combinations before tokens) and usually still differ byte-for-byte because words and colours differ. That is exactly the recolor case in Q1, produced by our own generator.
- F4. The pick function is `values[hashInt(seed) % values.length]` (`hash.mjs:11-13`). Growing any picked list reshuffles existing sites' picks on their next regeneration. This is the hidden Q2 trap: even with no new site, adding marks to a library changes deployed sites unless the assignment is recorded. There is an existing assign-once precedent: `resolveVariantAssignment` writes `variant-assignment.json` once and re-reads it thereafter (`variant-assignment.ts:209-232`).
- F5. The audit has both shapes this chart needs. Pairwise metrics are numeric with a threshold (`audit-core.ts:236-244`, `:1542-1557`), including a 1-or-0 uniqueness metric (`design_system_uniqueness`, threshold 0). Separately, byte-hash sharing already halts the audit: payloads carry `photo_hashes` computed from file bytes (`audit-core.ts:229-230`, `:551`) and `assertUniquePhotoHashes` throws `PHOTO_HASH_SHARED` (`:960-969`). An audit-side favicon byte hash needs no writer contract at all; a mark ID does.

## 2. Reference fix: not reachable as cited

Commit `901adf18` in `Tamdoma/robert-b-payne` resolves (checked with `gh api`, 2026-10-13) but it is `fix(satellite-network): make site-8 indexable (X-Robots-Tag: all)`, touching only an anonymizer report and a deploy log. GitHub code search over that repo returns 0 results for `favicon`, `mark_hash` and `favicon_mark_distinctness`, on `main` and on the only other branch (`satellite-content-weave`), and no commit message mentions favicon. There is also no `.claude/shared/favicon-marks/` in this repo (`ls .claude/shared/` shows only `background-patterns` and `logo-templates`).

So the consumer fork's design (mark library, `favicon.mark_hash` manifest field, `favicon_mark_distinctness` metric, per INTAKE.md) cannot be inspected or ported. It must be designed here. If it were ported blindly it would break on F2: a `favicon.mark_hash` in the image manifest is never written on the renderer's `svg_only` path.

## 3. Outside sources

- S1. Censys query language docs, https://docs.censys.com/docs/censys-query-language, checked 2026-10-13: `web.endpoints.http.favicons.hash_sha256` is a searchable field. Machine clustering of related sites by favicon runs on the byte hash, so a recolor defeats that specific clustering.
- S2. Google Search Central, favicon in search results, https://developers.google.com/search/docs/appearance/favicon-in-search, checked 2026-10-13: "make sure your favicon is visually representative of your website's brand", square, at least 8x8 and preferably over 48x48. The favicon is a human-visible brand surface in search results, so a recolored identical shape is still visibly the same mark to a person comparing two sites.
- S3. Failure recorded: the Shodan favicon-hash write-ups could not be fetched (404 and 522 responses, 2026-10-13). No practitioner source was found that discusses favicon distinctness policy across a site network; the available primary material covers fingerprinting (S1) and brand display (S2) only.

## 4. Q1 options: what counts as "same favicon"

- O1a. Byte-identical shipped file (sha256 of the favicon asset, audit-side like `photo_hashes`). Breaks later: our own generator recolors per site (F3), so byte collisions almost never happen and the check passes forever while sites visibly share a mark. It certifies the S1 threat only.
- O1b. Same underlying mark (template or mark ID recorded at generation), colour and serialization ignored. Breaks later: it needs a writer-to-reader record on the `svg_only` path (F2), and any favicon that arrives without an ID (hand-made, future generator change) is invisible to the check. It also makes the mark library the thing that must stay bigger than the network.
- O1c. Both: mark ID is the fail condition, byte hash is a backstop halt for files with no recorded ID (the `PHOTO_HASH_SHARED` shape, F5). Breaks later: two verdicts to keep consistent, and a site can fail on bytes while passing on marks only when the record is missing, which needs a clear error message.

Recommendation: O1c, with O1b as the primary rule. The intake's harm is "shared branding marks can reveal that the sites have one owner" - a human-visible shape, per S2. Byte equality (O1a) would let our generator pass by construction (F3) and the audit would certify nothing. The byte backstop costs little because the audit already hashes site files (F5) and covers the no-ID hole in O1b.

## 5. Q2 options: a new site joins the network

- O2a. Existing sites keep their marks; the new site must avoid every mark already used in its network. Breaks later: generation is per-site today (bootstrap loads one site's model, `load-model.mjs` via `runBootstrap`), so somebody must supply the network's used-mark list at generation time, or the audit fails the new site after the fact and a human reseeds it. Finite library versus growing network must be faced explicitly.
- O2b. Marks are re-derived for the whole network; existing deployed sites may get new favicons. Breaks later: deployed sites change brand surface and dist hashes, forcing redeploys and re-baselines for an internal bookkeeping change. Worse, with seeded picks this already happens silently whenever the library grows (F4), whether or not Q2 is answered this way.
- O2c. Assign once and record per site (the `variant-assignment.json` pattern, F4): first render records the site's mark ID in the site's own files, later renders reuse it, and a new site is allocated against the recorded IDs. Breaks later: existing sites need a first recording pass, and the allocator still needs the network view in O2a. But library growth stops reshuffling anyone.

Recommendation: O2c (which delivers O2a's promise). Existing deployed sites keeping their marks is the only answer that does not make a network-internal change visible on live sites, and recording the assignment is the only way to keep that promise true once the library changes (F4). The audit then checks recorded IDs are unique per network.

## 6. Other questions an implementer would have to guess

- Q3. Where does the mark ID live, given the renderer path writes no manifest (F2): a new `06-images/favicon.json`, the bootstrap stamp, or appended to `variant-assignment.json`? Writer and audit reader must be paired on one schema (Carries 2a).
- Q4. Who prevents a collision, and when: does generation read sibling sites' recorded marks (needs a network-level input the per-site bootstrap does not have), or does the audit only detect and fail, leaving reseeding to a human?
- Q5. How many marks are in the library, and what happens when a network outgrows it: halt, or do recolor variants count as distinct (which would reopen Q1)?
- Q6. Format and size: SVG only, as today (`render-page.ts:491`), or also PNG/ICO and apple-touch-icon? A logo is often a wide wordmark; Google wants a square mark (S2), so the favicon cannot just reuse logo geometry.
- Q7. Scope of "separate from its logo": may a site's favicon be the icon part of its own logo (same shape, own site), and must a favicon also differ from other sites' logos, or only from other favicons?
- Q8. Verdict shape in the audit: pairwise metric failure (`audit-core.ts:1542-1557`) or hard halt (`PHOTO_HASH_SHARED`)? And pairwise metrics are skipped entirely below `minSites` (`audit-core.ts:618`), so a two-site network under that floor would get no check.
- Q9. Migration: sites already deployed with logo-as-favicon get a new favicon on next render. Is that an accepted visible change plus redeploy for every live network, or are existing sites grandfathered until their next rebuild?
- Q10. Does distinctness apply across networks for the same client (two networks, one owner), or only inside one network as the destination states?

Most important: the cited consumer fix does not exist at the given reference, so this chart is a fresh design. Q1 should be answered as same mark (with a byte backstop) and Q2 as existing sites keep their marks through a recorded assignment, because seeded picks alone guarantee neither.
