# DC1 wording proof — repaired head

Head: `3d2d8131ca3425d2ba47cb5a87477a215315c9c4`.
Base: `57d386df7adc1dcc994a1d56724d46b30faac393`.
Phase: B check.repair, 2026-10-14.

This proof supersedes the earlier 952-file experiment, whose logs predated the test repairs and whose skip heuristic omitted affected prose containing backticked tokens.

## Edits and restoration

All 985 recorded wording edits were applied simultaneously to the final committed test set. Each file's path, line, complete original/reworded text and byte-identical restoration is recorded in `dc1-wording-probe-files.tsv`. Detailed proof results, exact commands, head, run IDs, duration and 1-minute load are in `dc1-repair-B-evidence.json`. The actual run outputs are the linked logs below.

Replayed the original 952 recorded sentence edits and added 33 previously skipped documents. The extra edits reword English surrounding backticked fields/paths rather than excluding lines containing them. Every backticked token is preserved exactly. Edits were outside frontmatter, headings, table rows and code fences. The changed sentence ends with `in practice.` instead of its original terminal period. This is the plan's bounded one-sentence wording experiment, not a test of every sentence.

Specifically covered the previously omitted regenerate-svg-only.md and competitor-benchmark.md, the three test-verify specs, rendered-satellite batch/review instructions, all page-kind documents, all named hooks sources, and the affected writer/subroutine sources. This includes markdown whose deleted tests no longer read it. For the removed whole-tree scans, the manifest includes samples from `.claude/workflow/**`, `.claude/**`, and `.claude/skills/**`, satisfying plan N3. Their full original walk scope is retained here rather than treating a sample as the entire corpus.

The extra candidate templates `test-audit-technical-seo/kit/audit-report-template.md` and `write-draft-landing-copy/kit/landing-page-copy.template.md` contain placeholders/structural examples and had no eligible prose sentence. They are not named per-file deleted prose assertion sources. Their absence does not replace a required document proof. Other historical SKIP entries are not asserted to lack prose. The authoritative manifest now records only edits actually applied in this run.

Byte-identity surfaces were not edited: `_shared/log-facts-contract.md` (renderer freshness), the recorded fidelity/pre-page gate instructions, and fixture/recording documents. Those are preserved hash/freshness contracts, not assertions deleted by this leaf. No missing-source exception is claimed for an affected direct source merely because it contains inline literals.

All 14 commands below ran with all 985 edits present. Every command exited 0. Hooks ran the current 3658 tests, including the restored client-voice, location-page and filesystem cases. Test-verify ran the current 44 tests, with the two unparsed-anchor cases absent. Satellite fixtures and satellite-content passed as well. No test, helper, fixture, config or lockfile changed between these proofs and the recorded final head.

After every command finished, restored every edited file from its original bytes and verified byte identity for all 985 files. `git status --short` is empty, HEAD unchanged. Removed the recovery snapshot directory under `$TMPDIR`. No proof script or helper was saved in the worktree, and no test was added or changed.

## Commands and logs

| Proof | Exact command | Exit | Run ID | Output |
|---|---|---|---|---|
| hooks | `akrogon run-check --name repair-B-dc1-hooks -- bun run hooks:selftest` | 0 | 6e5a643d-71ea-4b72-92e8-44e566a28b4a | [repair-B-dc1-hooks.log](repair-B-dc1-hooks.log) |
| integrations | `akrogon run-check --name repair-B-dc1-integrations -- bun test ./integrations/tests/seo-spider-subroutines.test.ts ./integrations/tests/lens.test.ts` | 0 | 665eba84-87ef-4223-9789-c72d64b5891d | [repair-B-dc1-integrations.log](repair-B-dc1-integrations.log) |
| audit-fixtures | `akrogon run-check --name repair-B-dc1-audit-fixtures -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | 0 | 47148b78-f764-409f-8bfb-161e91db9ff4 | [repair-B-dc1-audit-fixtures.log](repair-B-dc1-audit-fixtures.log) |
| audit-tests | `akrogon run-check --name repair-B-dc1-audit-tests -- bun test ./.claude/skills/test-audit-satellite-network/test/` | 0 | 6fd17084-3381-479c-bd42-a91d35589e29 | [repair-B-dc1-audit-tests.log](repair-B-dc1-audit-tests.log) |
| satellite-content | `akrogon run-check --name repair-B-dc1-satellite-content -- bun test --isolate ./.claude/skills/write-satellite-content/test/` | 0 | 3b86862c-158f-4aaf-bd55-034f685bc166 | [repair-B-dc1-satellite-content.log](repair-B-dc1-satellite-content.log) |
| deploy-core | `akrogon run-check --name repair-B-dc1-deploy-core -- bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` | 0 | a8ec9d25-bfd6-48d6-92c5-5f79c41b7ceb | [repair-B-dc1-deploy-core.log](repair-B-dc1-deploy-core.log) |
| backlink-pull | `akrogon run-check --name repair-B-dc1-backlink-pull -- python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py` | 0 | ad91fbcc-79b0-4cc4-b774-2bac4cc602cd | [repair-B-dc1-backlink-pull.log](repair-B-dc1-backlink-pull.log) |
| test-verify | `akrogon run-check --name repair-B-dc1-test-verify -- bun test ./.claude/skills/test-verify/test/` | 0 | 738b0ddb-6d7c-4ffb-a360-a3555add193d | [repair-B-dc1-test-verify.log](repair-B-dc1-test-verify.log) |
| spec-contracts | `akrogon run-check --name repair-B-dc1-spec-contracts -- bun .claude/skills/test-verify/scripts/verify-spec-contracts.ts` | 0 | 3a376bec-65c9-4c9f-a40f-4a5a95af83d7 | [repair-B-dc1-spec-contracts.log](repair-B-dc1-spec-contracts.log) |
| image-slots | `akrogon run-check --name repair-B-dc1-image-slots -- bun test ./.claude/skills/design-bootstrap-image-slots/test/` | 0 | 9a83f35e-9670-453d-b05b-0b8ca93dc9c4 | [repair-B-dc1-image-slots.log](repair-B-dc1-image-slots.log) |
| canonical-data | `akrogon run-check --name repair-B-dc1-canonical-data -- node .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` | 0 | 3d74a7ce-fb33-4764-95d3-ec230ab2f939 | [repair-B-dc1-canonical-data.log](repair-B-dc1-canonical-data.log) |
| section-coherence | `akrogon run-check --name repair-B-dc1-section-coherence -- node .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` | 0 | 573b5ea9-53a6-4028-8cad-ab2aba0cc51c | [repair-B-dc1-section-coherence.log](repair-B-dc1-section-coherence.log) |
| skills-scan | `akrogon run-check --name repair-B-dc1-skills-scan -- bun .claude/hooks/scripts/scan-skill-shape.ts` | 0 | 4a71a0ee-a391-43c0-8923-bd84adeb615b | [repair-B-dc1-skills-scan.log](repair-B-dc1-skills-scan.log) |
| cadence-shape | `akrogon run-check --name repair-B-dc1-cadence-shape -- bun .claude/skills/write-satellite-publish-cadence/scripts/verify-shape.ts` | 0 | a52ed1c2-4ca1-4344-bb79-f19c610d0121 | [repair-B-dc1-cadence-shape.log](repair-B-dc1-cadence-shape.log) |

Dependency setup before proof: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, exit 0, no package changes. Loads during proofs ranged from about 6.4 to 9.1. Existing green cheap and alias evidence remains valid for unchanged inputs after restoration. This repair ran neither `akrogon verify` nor merge checks.
