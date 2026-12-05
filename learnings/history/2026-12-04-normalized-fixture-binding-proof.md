# Normalized fixture binding proof

Date: 2026-12-04. Classification: judgment Nit from satellite-spine-trim review-A N1, retained by slot B during check.repair.

## Case

The homepage-chain H6 test copies committed content, calls `rebuildSessionBodies`, then compares each rebuilt body's derived hash with the manifest hash. The helper deliberately rebases an existing string hash to the rebuilt body. The comparison therefore proves internal agreement after staging, not preservation or validity of the original committed hash. Missing/non-string hashes still survive staging and are caught as unverifiable.

## Evidence

- `.claude/workspaces/seo/satellite-network/lib/session-bodies.ts`: updates `generation.body_sha256` when a string value differs from the computed body hash.
- `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts`: H6 invokes that helper before checking the binding.
- `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/satellite-spine-trim/implementation/check-repair-b-p4g-h6-unverifiable-1796402110310-2475745.log`: removing the bound hash yields `site-1 home unverifiable`, 7 pass / 1 fail.
- `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/satellite-spine-trim/implementation/check-repair-b-plants-restored-home-1796402175462-2524449.log`: restored inputs yield 8 pass / 0 fail.

No realistic source demonstrating harmful accepted corruption beyond the intended rebasing was established. The leaf explicitly permits reporting unavailable validators rather than building them. This is not a new product defect or a reason to add another test or issue. A real accepted-corruption path bypassing downstream checks would promote the concern.

## Learning

Trace fixture normalization before describing what an integrity assertion proves. When staging intentionally changes the expected value to match the actual value, describe the post-staging guarantee and the original-input gap separately. Whether rebasing is valid depends on the consumer contract, so a fixed source-pattern ban would be wrong.
