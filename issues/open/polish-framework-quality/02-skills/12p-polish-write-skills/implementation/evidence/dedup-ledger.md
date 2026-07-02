# Dedup Ledger — polish-write-skills

Subordinate to `implementation/plan.md`. Hashes are md5 over the exact span text as extracted below, from worktree `issues/worktrees/polish-write-skills` at branch point `c36b7720`.

## Cluster 1 — Humanizer Block A (compose-time rule pointer)

Span: single line matching `From the bound \`humanizer-contract/INDEX.md\` and \`libraries/humanizer-seo-reconciliation.md\`: compose under humanizer pass-1 rules at draft time; see the reconciliation file for SEO/humanizer conflict carve-outs.`

md5 (all 16 instances identical): `97a8a9c58e64e7d57889f59438facd52`

| File | Line |
|---|---|
| buying-guide.md | 136 |
| case-study-page.md | 138 |
| category-page.md | 130 |
| commerce-functional.md | 129 |
| comparison-page.md | 147 |
| core-about.md | 74 |
| core-contact.md | 74 |
| core-homepage.md | 77 |
| core-pricing.md | 124 |
| industry-page.md | 130 |
| legal-page.md | 70 |
| location-page.md | 105 |
| product-page.md | 144 |
| resource-page.md | 132 |
| service-page.md | 128 |
| solution-page.md | 133 |

## Cluster 2 — Humanizer Block B (pass-1 validation paragraph)

Span: single line beginning `Also apply \`humanizer-contract\` pass-1 mechanical checks to the content above. Pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) require zero matches; ...`

md5 (all 16 instances identical): `aa40902c978e3dd12e52efdfc605d1db`

| File | Line |
|---|---|
| buying-guide.md | 313 |
| case-study-page.md | 282 |
| category-page.md | 263 |
| commerce-functional.md | 295 |
| comparison-page.md | 335 |
| core-about.md | 102 |
| core-contact.md | 102 |
| core-homepage.md | 109 |
| core-pricing.md | 257 |
| industry-page.md | 292 |
| legal-page.md | 89 |
| location-page.md | 206 |
| product-page.md | 342 |
| resource-page.md | 274 |
| service-page.md | 254 |
| solution-page.md | 321 |

Cluster 1 + Cluster 2 = the 32 humanizer instances from the planning brief. Confirmed 2 per unit file × 16 files.

## Cluster 3 — Spec-First Execution Contract sections

Span: `## Spec-First Execution Contract` through the first `---` after it, per unit file.

Planning brief claimed 15 duplicate instances. **Live evidence diverges:** 16 unit files carry the section, but the sections are NOT byte-identical — Allowed/Forbidden Reads tables and Failure Mode wording vary per unit. Only one 3-file subset shares a hash:

| File | md5 |
|---|---|
| buying-guide.md | b82947911923339ddbdeb6bacf0971c4 |
| case-study-page.md | 9cf5ec411b786e03db3919ba7f500912 |
| category-page.md | bd9a838e6d0389da2fc2f1e4968421f4 |
| commerce-functional.md | a1a9803f464197c1eb5e285e9204c65c |
| comparison-page.md | 158c0cb091db0126429239804a649f45 |
| core-about.md | 992ad4775d4f8f48c1213ddd90d0ae4b |
| core-contact.md | a78e55ba7b9592d5cc81db244974aa8a |
| core-homepage.md | e5b4f50863fb340fdb0d422b01e9c105 |
| core-pricing.md | c05d97a7bb50595dc692d81a86b8219e |
| industry-page.md | c05d97a7bb50595dc692d81a86b8219e |
| legal-page.md | 7ecb2f957b2b3929404d97eb6e4c63af |
| location-page.md | 0db954fc50f8b8fc0083de87c2673bb9 |
| product-page.md | cc77b95fe345b5013a2ab317db48f9d9 |
| resource-page.md | c05d97a7bb50595dc692d81a86b8219e |
| service-page.md | b7318b96ce8bf381c92c8f1e9fa4019a |
| solution-page.md | 03a87997b2d10e96c8b0b1b3617b8394 |

Consequence: Cluster 3 fails the byte-diff proof required for any dedup deletion. The per-unit variation is content (unit-specific read allowances), not noise. Outcome for Cluster 3: **no dedup action**; sections stay in place; Stage 3 may touch only framing prose outside them under the same re-hash guard.

## Stage-1 Mechanism Verdict

**Outcome (b): no proven delivery — canonicalize byte-identically in place. No reference-replacement anywhere.**

Method: live probe (not the existing snapshot tests), executing `library-injection.ts` `rule.run()` directly with synthetic `handoff-v1` Task invocations modeled on the `test-library-injection.ts` harness shape, against the worktree registry. Probe script: session scratchpad `probe-library-injection.ts`. Results:

| Probe handoff | Result |
|---|---|
| `skill: write-content, subroutines: ["units/service-page"]` | **BLOCK** `library-mode-mismatch-plural` — spawn refused, zero libraries injected |
| `skill: write-content, subroutines: ["batch/batch-writer"]` | **BLOCK** `library-mode-mismatch-plural` — spawn refused, zero libraries injected |
| `skill: write-content`, no `subroutines` (whole-skill) | notice `library-injected`: `seo-conversion-blueprint.md`, `humanizer-contract INDEX.md`, `humanizer-seo-reconciliation.md` (3 default_load) |

Consequences:

1. On every advertised selected-subroutine dispatch route of `write-content` (SKILL.md input variants at lines 55–127, including the batch-writer route), the enforcement hook refuses the spawn under `context_loading.mode: legacy_full` (`library-injection.ts:149–157`). Library delivery on those routes is therefore not merely unproven — the route itself is blocked. This hardens deferred finding 7 (SKILL.md-vs-library-injection collision); resolving it stays out of scope.
2. The 32 inline humanizer block instances are the sole humanizer delivery text co-located with the unit instructions; they must not be replaced by references. Dedup action for Clusters 1–2: verify byte-identity (done at Stage 0 — all 16+16 hashes identical), leave the duplicated spans untouched, Stage 3 edits only framing prose around them under the re-hash guard.
3. Multi-file subroutine dispatch is NOT confirmed working for this skill → `extract-unit-specs.md` is NOT split in Stage 3; in-place structure pass only, with a deferred split note.

Drift-check note (per outcome (b)): after any Stage-3 unit-file edit, all 32 Cluster 1–2 instances re-hash to `97a8a9c58e64e7d57889f59438facd52` / `aa40902c978e3dd12e52efdfc605d1db`; any deviation is an automatic revert.

## Per-Instance Execution Outcomes

Stage 3 sub-group 5 executed under outcome (b):

- **Clusters 1–2 (32 humanizer instances):** all preserved verbatim. Post-edit re-hash after the single unit-file edit (location-page.md kit pre-load line): all 32 instances hash to `97a8a9c58e64e7d57889f59438facd52` / `aa40902c978e3dd12e52efdfc605d1db` — zero drift. No reference-replacement anywhere (Stage-1 verdict).
- **Cluster 3 (16 Spec-First sections):** no dedup action (not byte-identical; per-unit content). No section was edited; location-page.md's section re-hashed to its Stage-0 value `0db954fc50f8b8fc0083de87c2673bb9` after the adjacent edit.
- Unit-file edits in total: one (location-page.md, framing prose outside all hashed spans). A read-only defect sweep across all 16 unit files produced five further findings, all deferred as behavior-adjacent (see `parity-notes.md` Stage 3 sub-group 5).
