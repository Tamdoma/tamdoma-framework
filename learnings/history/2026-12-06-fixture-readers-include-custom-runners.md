# Fixture readers include custom runners

## Case

2026-12-06, deploy-trim-area F6, rejected head `31d7bdb83d49f26f2b843a598f39b7351de2b563`. The fixture sweep called the `integrations/tests/fixtures/seo-spider/modernmedicalfl-2026-10-18` tree self-referencing and deleted it. Its reader is a tracked custom runner without a `.test` suffix: `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`. It resolves a folder alias and explicitly reads its manifest and CSV. The package script runs it in `framework:verify:rest-b`.

## Evidence

The unchanged command `bun ./.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` produced 81 pass / 2 ENOENT failures on the rejected head. Repair `8c35ca907b53185104cbe26855a1b9851c78df6e` restores those two inputs byte-for-byte, and the same runner produces 83 pass / 0 fail. The unconsumed pull-result remains deleted. The other ten proposed cuts were checked against same-test before/after reader runs, including their custom runners.

Kept logs under `issues/open/lean-tests/test-trim/deploy-trim-area/implementation/`: `check-b-recheck-redirect-1796540038057-1905037.log`, `check-b2-redirect-after-1796540836283-2089768.log`, `check-b2-fixture-readers-source-1796540734692-2058198.log`. Full routing, reader traces and paired runs are in that leaf’s `review-B.md`.

## Learning

A no-reader judgment must include custom runners and follow directory aliases to the members actually read. A search limited to conventional test filenames or exact full paths can miss an active merge-lane consumer. Confirm the judgment with unchanged consuming commands on the actual changed input set.

This is a judgment lesson about reader discovery, distinct from expected values derived from trimmed fixture rows. It proposes no classifier, gate or permanent test, so no seed issue is required. Left uncommitted in the registered checkout for the operator.
