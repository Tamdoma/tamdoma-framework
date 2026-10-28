# Review B: committed-production-site

Date: 2026-10-27
Phase: check.review
Base: 022d40cf15ac530c38067dde918be9600bbf799d
Reviewed head: 0b22b21f8829ccfc1b04db943e69617c7927cc20
Verdict: ready

## Findings

No Fixes or held Nits. No operator actions.

Reviewed the whole diff against brief.md, design.md, plan.md and implementation/report.md. Followed docs/reference-index.md through .claude/skills/AREA.md, then the kit README and setup/version-migration/environment-check contracts. The docs now describe the committed production SITE source and the optional approved migration input. No AREA.md or index changed. No lesson claim requires separate history verification, and no lesson removal appears in the diff.

The SITE resolver bytes and precedence are unchanged. The architecture rule reaches Check 27's failure count, allows absence, and rejects foreign keys independently of config/helper failures. The migrator validates --site-url at the CLI boundary, refuses foreign file shapes before copying/building, writes only on the candidate copy, and applies the file through its existing reviewed-patch mechanism. Its localhost capture injection remains process-only. EmDash conversion's write/removal paths leave env files intact, and its appended ignore entries do not override the production whitelist.

Inspection receipts, read back through akrogon log:

- check review-B-diff: 0 implementation/check-review-B-diff-1793118625711-750036.log
- check review-B-final-contracts: 0 implementation/check-review-B-final-contracts-1793118723524-775222.log

## Verification

Read the following retained implementation logs through akrogon log. These are the planned tests, with no skipped or disabled planned cases or changed runner configuration in the diff.

| Criterion | Evidence |
|---|---|
| C1 | check pick1-committed-env: 0 implementation/check-pick1-committed-env-1793118435353-664031.log. Broad .env* plus kit rules leave production unignored and the three private variants ignored. Planning red: check-c1-red-confirm-1793117444315-4011013.log. |
| C2 | Same green log. A real tracked-file clone builds and sitemap locations use the canonical origin. Planning red: check-c2-red-confirm-1793117445151-4011094.log, where the file disappears from the clone without the whitelist. |
| C3 | Same green log proves SITE, CF_PAGES_URL and file precedence through installed Vite plus the real resolver. check mpa-navigation: 0 implementation/check-mpa-navigation-1793118520193-686870.log proves the actual no-source build emits SITE_URL_MISSING and verifies template mirror parity. |
| C4 | check pick2-site-url-env: 0 implementation/check-pick2-site-url-env-1793118444932-667483.log and check pick2-self-test: 0 implementation/check-pick2-self-test-1793118445121-667622.log. Planning red: check-c4-site-url-env-1793116864133-3908929.log, where foreign-key and bare-line fixtures incorrectly passed. |
| C5 | check pick3-migration: 0 implementation/check-pick3-migration-1793118467482-668670.log. All four cases pass, including the real apply transaction, exact bytes, repeated apply, shape refusal and localhost scan. The null-input step performs no write. Planning reds: check-c5-step-validation-1793116871597-3911267.log and check-c5-preflight-apply-1793116886884-3913201.log. |
| C6 | check c6-emdash-clone: 0 implementation/check-c6-emdash-clone-1793118504929-679506.log. Fresh tracked-file clone builds the EmDash template with scrubbed overrides and records canonical Astro.site. Conversion preservation is also traced in write-profile.ts and export.ts. Planning red: check-c6-emdash-clone-1793116901097-3914989.log. |
| C7 | check pick1-committed-env: 0 implementation/check-pick1-committed-env-1793118435353-664031.log plus direct review of the changed docs. Planning red: check-c7-docs-1793116881117-3912496.log. |

All planning red logs named above were also read back. Existing precedence and no-source behavior are deliberately unchanged. The added tests and their helpers/fixtures have not changed after the applicable green runs. The implementation uses the planned commands. No proof-command correction was needed.

Configured check: check cheap: 0 implementation/check-cheap-1793118542995-693492.log, read back. The report records successful akrogon verify on 99a8d09b05e4a53a00cace17c64ddb573ea36fa0. The final 0b22b21f commit adds only a missing trailer and leaves that implementation tree unchanged. B ran akrogon verify on the reviewed head, which returned:

    reuse receipt 8f50f5b2-4ab9-4f0a-82ca-676e53c6cfbd tree=25cff0012dcaf5ae2f4d36c6a270a13bc3f15cb4

No redundant suite rerun was necessary. No outside calls, grants or live mutations apply.

## Test-Change trailers

Checked the path rule in /home/ivan/Work/infra/akrogon/src/test-files.ts and all trailers in base..HEAD.

- 4b0ac2d71: Test-Change: .claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts — plan.synthesis adds 'emdash site fresh clone builds from committed .env.production with SITE and CF_PAGES_URL unset'; no existing expectation changed
  Accepted: additive C6 case required by the brief and locked design. Existing cases and assertions remain.
- c495e9f00: Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/kit-config.mjs kit template comment wording changed; mirror kept byte-equal, no expectation changed
  Accepted: D8 changes the production-source comment in both byte-matched templates. No runtime expectation changes.
- 0b22b21f8: Test-Change: package.json — adds test:committed-site-env script and registers it in framework:verify:rest-b; script is test-file wiring, no expectation changed
  Accepted: the additive script runs the three new test files and retains the existing rest-b commands. This final commit changes metadata only.

No old assertion, fixture expectation or recorded output was deleted or weakened.
