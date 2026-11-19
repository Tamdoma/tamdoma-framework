# Rebuttal E: seo-audit-pipeline

Disagreement only. Tags below name merged-map sections.

## Reproduction
- #693 attribution overstates E: merged tags E on "release 04fea969 already held 25ea36ea5" and the stale `.spec/schema.md` copy. My R2 checked neither release ancestry nor the schema copy. I accept the merged substance from A/C/D, not the tag.
- Rest: no disagreement.

## Evidence
- `findings.json` consumers tagged (B,C,D,E) misstates my map: I claimed only the two mappers consume it in code. Merged is right on substance, and stronger than stated: `.claude/skills/test-audit-backlink-portfolio/scripts/select-technical-pack.ts:58-67,89-96` reads `provenance.target_host` and records the file sha256 (`PACK_CHANGED` on mismatch), and `service-page-coverage.ts:391` reads `page_inventory`. So envelope shape and deterministic byte output are a consumer contract, not free choices in L4. My F5 envelope freedom claim is withdrawn.
- Rest: no disagreement.

## Forks: orphan-rule
- I withdraw my one-hop pick (merged tags E there). INTAKE #687 says posts were linked "only from those archives, or from other posts in the same orphaned set", and merged Evidence shows Screaming Frog's own orphan notion is reachability (blank `Crawl Depth`). One-hop reports the archive-linked post and misses the post linked only from it, so it does not meet the reported case. New pick: followed reachability (C/D) with D's `link_export_incomplete` hold, extended so completeness is judged for every internal node, not only members: the mapper already loads all hyperlink rows and every `internal_all` `Inlinks` count (`map-sitemap-membership.ts:203-217,245-254`), so a member unreachable only because an intermediate node's rows are short is held, not orphaned. Keep the merged cause field (`nofollow_only` vs `unreachable`).

## Forks: ingest-runner
- Q2: I withdraw "recorded outputs become the spec" for the vague notes. `placeholder text` (ingest.md:109-111), `thin-content` (:122), `dead-end candidates` (:133) and `obvious AMP patterns` (:121) are judgments; encoding the recordings' choices into a script replaces model judgment with text matches, which this chart's hard limits bar. New pick: literal facts only (A,B,D). Recordings pin only literal evidence keys and shapes.
- Q4: I withdraw my C3 as merged presents it (retire ingest recordings, keep triage recordings). There are no separate triage recordings: each case is one `01-ingest` session whose output holds both `findings.json` and `remediation-plan.md` (`ls kit/fixtures/recordings/*/01-ingest/output`, 2026-11-18), and `test/ingest-recording.test.ts:5-10` requires a real `claude -p` re-record when ingest instructions change. Retiring recordings inside L4 removes triage replay proof too. New pick: keep recordings as comparison fixtures in L4, and name any re-record as a late operator need (merged Q4 third option), not silent retirement.

## Forks: wrangler-config
- Q1: merged keeps strip-and-parse as a live option for `.jsonc`. It is not. D's trailing-comma case reproduced in my scratch today: valid JSONC with a trailing comma crashes at `verify-redirect-continuity.ts:218` with no report written (`/tmp/seo-audit-e/r700/wrangler-tc.jsonc`, 2026-11-18). With parse-failure-to-FAIL added, strip-and-parse would still false-FAIL valid JSONC. New pick: `Bun.JSONC.parse` and `Bun.TOML.parse` both, with the runtime floor stated or raised as a leaf limit. Merged Evidence makes the floor symmetric anyway: JSONC shipped in Bun 1.3.6 against a `>=1.3.4` floor (`package.json:251`).
- Q2: my map missed `.claude/extensions/redirect-continuity/extension.yaml:66` hard-coding `wrangler_config_path: website/wrangler.jsonc` (C,D), and merged leaves location as an undecided extra. A parse-only leaf leaves default-path TOML sites failing as "Declared Wrangler config is missing" (`verify-redirect-continuity.ts:214-216`). L3 must settle Q2. My pick: remove the hard-coded default (C O2), not verifier-side discovery (D): merged Evidence says Wrangler docs state no precedence among the three filenames, so a verifier inventing one can judge a config Wrangler itself would not read.
- "Keep `validateWrangler` (all slots)" must not read as keep its field rules. It errors on any `main` (`:222`, merged Recorded-only D F2) and checks `run_worker_first === true` only (`:235`), while the framework's own emitted configs type it `boolean | string[]` (`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:3951`). An array routing covered paths through the Worker passes today. Recorded-only is too weak: L3 already rewrites this function.

## Forks: promotion-consumers
- No disagreement.

## Forks: split
- "Independent leaves with no `blocked-by`" is wrong for orphan-rule and ingest-runner as merged assigns prose: ingest leaf owns `spider-findings-ingest.md` (A,D,E) while orphan leaf owns stale orphan prose in that same file (D,E). The orphan leaf must also change the pin at `integrations/tests/seo-spider-subroutines.test.ts:408-412` (`expect(sitemapsRow).toContain('`Inlinks`')`). Sequence orphan-rule before ingest-runner, or split the file by named section in both leaf contracts. State one.

## Pitfalls
- Two of mine were dropped and still apply: Pages-shaped TOML (no `[assets]`) needs an error naming the required static-assets shape as its recovery, not only "not the expected shape" (`verify-redirect-continuity.ts:230-232`); the `consumers: []` cut must leave the byte-preservation paths and their tests intact (`shared-promotion.ts:475-476`, `promotion-recheck.test.ts:441-453`).
- Rest: no disagreement.

## Recorded only
- No disagreement, beyond the `validateWrangler` field-rules point above moving from recorded-only into L3 scope.
