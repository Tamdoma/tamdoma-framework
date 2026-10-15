# Design: favicon-audit

## Binding decisions, verbatim
### Favicon identity (`issues/chart/satellite-favicon/forks/favicon-identity.md`)
Operator 2026-10-13: "1a | 2a".
- Q1 1a: a recoloured copy of the same mark is reuse. Each site records its mark identity. The network audit fails when two sites in one network share a mark, when a site's record is missing, or when the record does not match the favicon its HTML links. A byte-hash halt on the shipped favicon stays as a backstop. Reason: a person comparing sites sees the shape, not the colours, and per-site colours make a byte-only check pass forever.
- Q2 2a: live sites keep their recorded mark. A new site is allocated a mark unused in its network, which needs the network's used marks as an input at generation. Reason: a live favicon changes only by operator decision, and a recorded assignment stops library growth from reshuffling sites. What happens when no unused mark is left is Q4.

### Catalog (`issues/chart/satellite-favicon/forks/catalog.md`)
Operator 2026-10-13: "5a | 4a | 8a".
- Q5 5a: favicon container category and accent are allocated independently of the logo family. Identity is container category + accent (ring, dot, bar, tick) + first letter. Colours and font come from the site. Radius and chamfer variants and no-accent are not distinct marks. The first letter keeps today's rule (`persona.business_name`, `logo-model.mjs:15`) and is frozen once recorded. 24 marks per letter. Reason: only untied allocation lets Q2 2a always assign an unused mark.
- Q4 4a: a live site's mark changes only when the operator names it in a repair. The run lists duplicate groups and may suggest the later-deployed site. Every other assignment stays. With no unused mark left, the run halts before writing and reports blocked sites and remaining capacity. New artwork is a separate decision. No recolour, reseed or logo change to dodge Q1. Recorded 0.3.0 networks are out of scope for detection and repair (`runbook.md:91`). Reason: matches Q2 2a, live marks change only by operator decision.
- Q8 8a: every site that is online or coming online holds its mark: live, handed off, building, halted, tearing down. Only `archived` sites release theirs. Reason: a shared mark only matters while both sites are online.

### Migration (`issues/chart/satellite-favicon/forks/migration.md`)
Operator 2026-10-13: "3c".
- Q3 3c: only fresh sites render with the favicon renderer. Existing v2 sites keep their frozen renderer, and this chart migrates none of them and adds no inventory pass. 0.3.0 networks stay excluded. Consequence shown to the operator before answering: an existing network that later adds a site or content fails the Q1 1a check, because its old sites have no record. The existing explicit `renderer_upgrade` mechanism (`render-sites.ts:141-157`) stays the operator's route for such a network, outside this chart. Reason: operator choice, existing live sites are not touched by this work.

### Format (`issues/chart/satellite-favicon/forks/format.md`)
Operator 2026-10-13: "6b".
- Q6 6b: the SVG mark stays the canonical source. A PNG of the same mark is made with the locked `sharp` and is the only `rel="icon"` link, with `type="image/png"` and its real size. Font inputs and the sharp version are pinned and recorded. A missing PNG, failed conversion or source/output mismatch fails, with no fallback to the logo or SVG. The PNG's shipped bytes feed the Q1 byte backstop. Reason: Google Search lists PNG and not SVG, and one declared file is one file to verify.
- Left to the leaf design: where sharp runs (inside the frozen bundle or host-side after it), and whether the favicon has a fixed URL outside the hashed assets.

### Carried locks
- shared-contracts systemic-structure Taken 2a: writer outputs are paired with readers on one shared schema, checked before merge. Taken 3a: fakes of pinned outside tools replay recorded real answers. Taken 4a: check what exists outside the route before any real change. (`issues/chart/shared-contracts/forks/systemic-structure.md`)

### Exclusions from the binding decisions
- Generation, allocation, reassign, exhaustion and the PNG recipe (Q2 2a, Q4 4a, Q5 5a, Q6 6b generation parts) belong to favicon-render. This leaf only reads their outputs.

## Standing design
Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
Interpretation for this leaf:
- The renderer is this repo's own code, so tests run favicon-render's real frozen 1.7.0 renderer through `render-fixture-run.ts`. No recording.
- Halts are tested at the public entry `runNetworkComparison`, at the boundary the existing `PHOTO_HASH_SHARED` tests use (`.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts:312-322`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:2154-2169`). Hand-made site roots and payloads are allowed for negative cases.
- Existing tests that expect a passing comparison on pre-1.7.0 sites now meet `FAVICON_RECORD_MISSING`, which is the true behaviour under Q3 3c. Re-record those fixtures with the 1.7.0 renderer, or change the expectation to the halt, stating the reason. Keep every test that guards a past regression and keep one old-pin case expecting the halt.
- New behaviour shows one deliberate break turning its test red. No live run, no outside call, no secrets.

## Leaf architecture

### Owned surfaces
All in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` unless named.
- (A,B) Site check `verifyFavicon(siteRoot)`: returns `null` when `07-build/favicon-assignment.json` is absent. Otherwise it parses the record with favicon-render's schema, checks `mark_id` against `markId(shape, accent, letter)`, redraws the PNG with `drawFaviconPng({shape, accent, letter, recipe})` from that record and compares it with `png_sha256`, checks that every dist HTML page has exactly one `rel="icon"` link with the record's `png_href`, and checks that the linked dist file exists with the redrawn bytes. It returns `{mark_id, linked_href, linked_sha256}`. Any failure throws `AuditHalt('FAVICON_RECORD_MISMATCH')` naming site, page and values. Sites pinned before 1.7.0 have no record and get `null`, so per-site audits of old sites are unchanged. (A) The letter is not re-derived from the persona: under Q5 5a it is frozen in the record, which is the identity source. A record edited consistently in letter, mark id, recipe and PNG is outside this check, and uniqueness still catches a collision. Held: C Z1 asked to compare the letter with `persona.business_name`, which would halt on a persona rename that Q5 5a allows.
- (A,B) Per-site run: after `buildPayload`, `runPerSite` calls `verifyFavicon` for the audited site and stores its result as the payload's `favicon: {mark_id, linked_href, linked_sha256} | null`. `buildPayload` (`:540-575`) itself only adds `favicon_assignment_hash` to `source_artifact_hashes` (hash of the record file, or the empty-file hash when absent) and never redraws. Bump the payload `_schema_version` to 3.2.0, keep 3.0.0 and 3.1.0 in `payloadSchemaVersions`, and update `data/per-site-comparison-payload.schema.json` in the same change (Carries 2a). The build record's input hashes stay unchanged because the record is a host output written after the bundle, not a bundle input.
- (A,B) Freshness (`verifyPayloadFreshness`, `:1463-1468`): because `buildPayload` never redraws, an assignment-only edit reaches the hash comparison and halts `STALE_PAYLOAD_DETECTED` (B F15). A fresh payload proves its `favicon` field still matches the current record and dist bytes, so the network step needs no redraw.
- (A,B,C) Network comparison order in `runNetworkComparisonStrict` (`:601-613`):
  1. `preflight`, then `auditContract(handoff)` for network-comparison mode as well (today only per-site calls it, `:341-344`). A 0.3.0 ledger is refused here.
  2. (A,B) `network_root` becomes required in network-comparison mode (`MISSING_INPUTS network_root` otherwise, `audit-core.ts:74` makes it optional today) and is resolved once with `resolveRepoPathField`. Callers that omit it are updated, including `test/run-fixtures.ts:1044-1052`.
  3. Held set from the network config sites and the ledger at `ledger_path`, using `sites[].current_state` (`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:55`): every configured site that is not `archived`, plus configured sites not yet in the ledger.
  4. Each held site's root is `join(resolved network_root, site_id)`, the rule of `siteArtifactRoot` (`.claude/workspaces/seo/satellite-network/lib/network-paths.ts:24-26`). Its payload is the `payload_paths` entry whose resolved `inferSiteRootFromPayloadPath` (`:1459-1461`) equals that root. A held site with no such entry, or whose file does not exist, halts `FAVICON_PAYLOAD_MISSING`. A held site without `07-build/favicon-assignment.json` halts `FAVICON_RECORD_MISSING`. Both run before any payload read (`:604-608`), so `preflight`'s generic `MISSING_INPUTS` for empty `payload_paths` (`:350-351`) moves after this check. (A,B) Payload paths of archived sites are dropped here, so no later step reads, refreshes or compares them.
  5. Existing payload reads, freshness and QA checks over the held payloads.
  6. Network favicon checks with `assertUniquePhotoHashes` (`:612`, `:960-969`), before the `minSites` skip (`:614-620`): `FAVICON_MARK_SHARED` and `FAVICON_HASH_SHARED` over the held payloads' `favicon` fields. A held payload with `favicon` null or a pre-3.2.0 schema halts `FAVICON_RECORD_MISSING`.
- `render-sites.ts:606-617` passes `network_root` and every held site's payload path without the existence filter, so a missing one reaches `FAVICON_PAYLOAD_MISSING`. Archived sites are not passed.
- Mark identity, drawing and the record schema come from favicon-render's exports. No second copy.
- Any schema or registry that enumerates halt codes gains `FAVICON_PAYLOAD_MISSING`, `FAVICON_RECORD_MISSING`, `FAVICON_RECORD_MISMATCH`, `FAVICON_MARK_SHARED`, `FAVICON_HASH_SHARED`.

### Exclusions
- No generation, allocation or reassign. Redrawing is only for verification, in memory.
- No pairwise metric and no change to `network-comparison.schema.json`'s metric enum: the checks halt network-wide.
- No detection or inventory pass on 0.3.0 networks. They are refused first.

### Dependencies
- blocked-by favicon-render: consumes `07-build/favicon-assignment.json`, the exported `markId`, `drawFaviconPng` and record schema, the 1.7.0 renderer and the re-recorded spine fixture.
