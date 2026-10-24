# homepage-chain seed provenance

Generated 2026-10-23 from source revision 77c567b4f7c65ed1aff4c6d2f30dda3fe0a26856
(worktree `homepage-chain-recording`, detached HEAD).

## Derivation

1. One throwaway fixture-runner run: the exported `seedRun` + `executeSteps` of
   `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
   (child-run mechanism), executing steps `network-init` through
   `per-site-image-bootstrap` against the unmodified fixture-network control
   config (`network_id` `fixture-network-2026-q1`, 4 sites) inside a tmp run
   root. All 9 steps passed.
2. `00-network/` copied from the run's `00-network/`, excluding the input
   artifacts the design lane does not read: `provider-observations.json`,
   `pool-observations.json`, `operator-ranking.json`,
   `topic-facts-judgments.json`, `captures/`.
3. Per-site `01-persona/`, `02-schema/`, `03-ia/`, `05-design-system/`
   (tokens only), `06-images/` copied from the run for site-1 and site-2.
4. `04-content/` copied verbatim from the committed fixture recording
   (`test/fixture-network/sites/site-{1,2}/04-content`); the source tree
   carries no `home-display.json`, and the seed carries none (asserted).
   Exception (2026-10-24): the leading `# ` line was stripped from 19 page
   bodies — renderer 1.11.0 prints the planned title as the hero h1 and
   halts `BODY_H1_PRESENT` on a body h1, and the recorded bodies predate
   that contract (paid run sLbZxh under G3 failed on it). The leading h1
   duplicated the frontmatter `title`; its removal changes no visible
   output. Guarded by the `homepage-chain seed pages` test in
   `test/homepage-chain-spine.test.ts`.
   `04-content/bodies/` is absent by design: `lib/session-bodies.ts`
   rebuilds the bound session bodies at placement (client links re-entered
   as `[[BODY_LINK_HOST]]`) and rebases each `generation.body_sha256`
   through the real `finalBodyFor`, so `assertBodyBindings` accepts the
   recorded network (paid run jbvtg1 under G4 halted
   `SATELLITE_BODY_BINDING_STALE` when an edit skipped that staging).
5. `06-images/photos.json` written as an empty stub
   `{"_schema_version":"1.0.0","entries":[],"_content_hashes":{}}`.
6. `control/satellite-network-config.json`: fixture config trimmed to
   `[site-2, site-1]` (verify picks the first `findings.sites` member holding
   the repair allowance; the order is load-bearing), `network_id` and the
   three ledger/pool paths rebased to `homepage-chain-2026-q4`,
   `site_type_distribution` set to
   `{partner_business:1, review_or_comparison:1, info_or_blog:0, local_qa:0}`.
7. `control/ledger.json`: the run's real init ledger trimmed to
   `[site-2, site-1]`; `network_id`, `hosting_network_key` and
   `artifact_root` rebased; `config_hash` recomputed as
   `sha256(stableJsonForHash(config))` over the seed config
   (`2859de7b8cc40235ec8f040d6b960034916f9622967b372070373285e1478d6d`);
   the network-init phase-log `input_hash` matches it.
8. Path normalization for criterion 3: every embedded run-root path
   (`<tmpdir>/...`) was rewritten to the consumer-relative form
   (`seo/satellite-network/homepage-chain-2026-q4/...`,
   `.spec/workspaces/seo/satellite-network/homepage-chain-2026-q4/...`) and the
   old network id rebased in `persona-log.json`, `providers.json`,
   `dilutor-eligibility.json`, `topic-facts.json` and `ledger.json`.
   No committed seed file contains an absolute path.

## Boundaries a consumer must know

- The source run is a 4-site run: a 2-site config cannot drive init (the
  recorded `topic-facts-judgments.json` only covers the 4-site draw, and the
  anchor mix is tuned for 4 sites). Site-scoped lists are therefore trimmed,
  and the binding hashes inside `dilutor-eligibility.json`,
  `topic-facts.json` (`config_sha256`, `pages_sha256`,
  `citations_sha256`, `captures_sha256`), `persona-seeds.json`'s `seed`
  and the ledger's network-plan `input_hash`/`output_hash` still describe the
  4-site source run, not this trimmed config. Do not run `assertFitCurrent`
  or a binding check against these bytes; treat them as recorded content.
- `dilutor-eligibility.json` and `topic-facts.json` `pages` are filtered to
  site-1/site-2; `persona-seeds.json` `sites` is trimmed to the two sites.
- `package.size` stays `5` (schema enum allows only 5/10/15; a 2-site size
  is unrepresentable) and `picker_seed` stays `fixture-network-2026-q1`
  (non-path fixture value left verbatim).
- `network_comparison_min_sites: 4` exceeds this tree's 2 sites; it is kept
  verbatim from the source config.

Amendment (2026-10-23, slot A): `network_comparison_min_sites` corrected to 2 — at 4 the network comparison reports INSUFFICIENT_SITES ("skipped"), and `verifyRenderedReview` halts on any overall_status other than "pass".
