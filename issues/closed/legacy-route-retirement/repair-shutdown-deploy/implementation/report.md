# Implementation report: repair-shutdown-deploy

Base: `58f3701efdbd29ea2381cf6e6d6c6d02b16350a9`
Head: `d6d4bcce7` (lane `repair-shutdown-deploy`, 9 commits, worktree clean, all worker worktrees removed)

## Changed files and reasons

U1 `839a9598f` deploy contract foundation. `halt-codes.ts` adds `SHUTDOWN_UNKNOWN_MODE` and `SHUTDOWN_BASELINE_MISMATCH`. `deploy-error.schema.json` regenerated enum. `deploy-log.schema.json` gains optional `link_removed` and `link_removed_at`, required list untouched. `contracts.ts` adds `ShutdownRouteLink`, `ShutdownRoute`, `ShutdownHandoffInputs`, `ShutdownHandoff`, `ShutdownSiteReport`, plus optional receipt fields. Existing types untouched.

U2 `35aefadd6` teardown link resolution. `contracts.ts` adds `LINK_TARGET_UNRESOLVED`. New `link-resolution.ts` exports `resolveShutdownRoutes` returning the `ShutdownResolution` union. Finding: only link plan 0.1.0 exists on disk; 0.3.0 is the ledger version, so only 0.1.0 is accepted. Evidence: link-plan schema and examples, link-allocator producer, write-satellite-content consumers, anonymize legacy test, ledger schema.

U3 `70f333599` proof fixtures. `teardown-fixture` migrated to 0.4.0 proof shape with sites `site-1` to `site-3`, sitemaps, 0.1.0 link plans, matching pages markdown, 3-route dist with body plus footer client links and one dilutor per page, full 1.1.0 receipts with real tree hashes, all Workers-hosted. `public/` and 0.2.0 plans deleted. New `shutdown-proof/network-0-3-0` with ledger 0.3.0, 2 sites, same per-site shape plus anonymizer summary and report.

U4 `a81e06629` deploy shutdown operation. New `shutdown-core.ts` with parse and discriminator halts, receipt validation, baseline check, mkdtemp work copy, surgical anchor edit, restore seeding, Workers config plus single deploy, receipt rewrite, and `deploy_error.json` on halt. Preflight gains `runShutdownPreflight`; `assertWhoami` now takes `(wrangler, account)` with its single caller updated. `run-per-site.ts` dispatches on `inputs.mode`. `deploy-core.ts` gains only the re-export line.

U5 `26cc28278` teardown wiring. `teardown-core.ts` drops 0.2.0 handling and `public_path`, builds D1 removal and restore handoffs from the resolver, maps resolution failures to `TeardownHalt`, rewrites live verify to per-route anchor absence, and forwards `dry_run`. `contracts.ts` gains optional `TeardownInputs.dry_run`. Stage 2, cancel, ledger, and snapshot paths byte-identical.

U7 `6d79e4a81` offline proof. New `test/shutdown-proof.ts` driving both fixtures through real entries with per-route, hash, preservation, cooldown, archive, abort, and 4 negative checks. `shutdown-core.ts` follow-up: work copy named `shutdown-<site_id>-` and kept when dry run. `package.json` gains `test:satellite-shutdown-proof` with a `framework:verify:core` entry appended at the chain end (`test:satellite-network-decommission` itself is not in that chain, so literal after-placement was impossible).

U8 `81b9861b9` docs. Deploy SKILL.md row plus section, deploy quickref fields and codes, new `subroutines/phases/shutdown.md`, deploy preflight.md branch note, decommission deploy-link-removed, live-verify, post-deploy, and quickref updates. No human doc affected.

U6 `44af5a246` fixture suite on the real entry. `run-fixtures.ts` rewritten for CF_TEST placeholders, `dry_run`, `site-1` ids, work copy assertions, and new-contract cases. `deployer-mock.ts` deleted; repo grep clean except closed-issue history docs.

B `d6d4bcce7` direct repairs. `shutdown.md` guards line notes dry run keeps the work copy (U7 landed after U8). `validate-handoff-schema.test.ts` allowlist gains the 4 script-entry reads (teardown `dry_run`, run-per-site `mode`, shutdown `deploy_log_path` and `restore_source_dist`), matching the run-delete-worker and teardown-core precedent.

## Mismatches and authorizations (for review)

M1 (U6): live dist assertions unsatisfiable because removal edits only the work copy. Resolved by landing U7 first and asserting on the retained work copy (revised brief-6r).
M2 (U6r F1): manifest byte identity excludes the `README.md` line because it embeds wall-clock `link_removed_at`. All other snapshot files stay byte-identical. Authorized as test-only.
M3 (U6r F2): the two `STAGE_2_FAILED` cases mutate `site-3` to Pages before stage 2 because only the Pages archive mock consumes the simulate flags. Authorized as test-only.

## Commands run with results and artifact paths

Worker changed tests (each unit): `export AKROGON_BASE=58f3701ef...; bun run hooks:parity && bun run contracts:verify` passed everywhere (17 pass, contracts ok; only pre-existing backlink-portfolio warnings).

B lane verification after every pick plus final full pass:

- `bun run test:satellite-network-decommission`: 26 PASS, 0 FAIL, including `default stage 1 deployer entrypoint succeeds`.
- `bun run test:satellite-shutdown-proof`: `SHUTDOWN_PROOF PASS root=/tmp/shutdown-proof-hn5kwt` (both fixtures stage1 plus cooldown plus stage2 plus abort restore, 4 negatives). Proof output saved under that OS temp path.
- `bun test ./.claude/skills/dev-cf-pages-deploy/test/`: 98 pass, 1 skip (real-Cloudflare smoke needs operator credentials), 0 fail.
- `bun run hooks:parity`: 17 pass. `bun run contracts:verify`: ok. `bun run skills:scan`: 87 compliant, 0 failures.
- `bun run hooks:selftest`: 1895 pass, 0 fail after the allowlist repair (1 pre-repair failure, vocabulary lint only).
- `grep -rn "public_path|client_payload_signature|link_bearing_urls"` over shutdown-core, link-resolution, teardown-core: clean.

## Known limitations

- The proof is dry-run offline. It does not prove production Cloudflare upload, DNS propagation, or live browser absence. First live shutdown stays operator-supervised per the decommission quickref.
- The non-dry-run shutdown branch (version check, whoami, live deploy) is covered by typecheck and review only; no live credentials exist here.
- Upload uses the Workers pipeline for both ledger contracts. A still Pages-hosted frozen network would need a separate Pages upload decision.
- Manifest identity now excludes the README line (M2). `STAGE_2_FAILED` proofs need a Pages site (M3).

## Unverified criteria

None. C1 through C7 all hold with the evidence above.

## Repair round 1 (check.fix)

Before: `d6d4bcce7` (reviewed head). After: `a920e2f17` (one pick, `fix1: review wording plus guard hardening`).

Scope: review-A F1 (stage-1.md step 11 anchor wording) plus same-class siblings (decommission SKILL.md live-verify row, quickref LIVE_VERIFY_FAILED line), review-A N1 (`assertRoute` requires non-empty `anchor_text` and footer/body `position`), review-B N1 (shutdown row use-when). No test file changed. Deferred with no action: A-N2 (restore trust, later leaf), A-N3 (informational), B-N2 (operator sacrificial run).

Lane verification after pick: fixtures 26/26, proof `SHUTDOWN_PROOF PASS root=/tmp/shutdown-proof-TXD3PS`, parity 17/17, contracts ok, selftest 1895/0. Worktree removed, lane clean.
