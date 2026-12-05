# Review B: ranked-window-cover-all

Date: 2026-12-03. Phase: check.review. Verdict: **ready**.

Base: `b4ed2738b1670cf716d98c28799923878d476b9b`.
Reviewed head: `a565da8da13ad2248cb2fedc4c9f981f94279c8b`.

## Findings

No Fixes, Nits or operator actions. Reviewed independently without reading the peer's review or contacting the peer. Worktree clean and head unchanged at completion.

## Scope and contracts

Read the brief, design, complete plan including implementation notes, implementation report, installed standing design and check-issue references before judging the four-file diff.

The product change implements D1/D2 in `ranked-window.ts`: fixed windows seed opening counts, unfixed planned pages precede non-planned pages, each selects the least-used opening in its required pool, ties keep candidate order, and an empty pool uses all candidates. `coverWindow`, `fixedCovers`, `coverTarget` and the old find chain are removed. `openingKey`, signatures, inventory builders and checking behavior are unchanged. Nonempty orders always produce at least one candidate, including one- and two-provider orders. An absent client produces an empty planned pool and valid distinct fallback assignments.

Traced both real callers: prep supplies the dossier client name and writes assignments into briefs, and verify supplies the same client name, preserves recorded windows and uses assignments for brief-less pages and repair briefs. The prep and verify integration tests exercise these boundaries without mocking assignment.

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the content skill entry point and `subroutines/targeted/page-kind-topn_list.md`. No documented behavior changed: the writer's covering/excluding-window branches still describe the brief contract, including stored excluding windows retained by design 5a. No AREA.md or index file changed. No lesson line changed.

## Verification evidence

Read the kept evidence with `akrogon log` using absolute leaf paths. Paths below are relative to this leaf. Existing evidence is sufficient, so no checks or covered operations were launched during review.

| Criterion | Evidence and result |
| --- | --- |
| C1 | `check-rwlib-base-1796298198853-1257780.log` and `check-prep-n7-1796298252390-1259837.log` reproduce the second planned page receiving start 7 instead of 3. `check-rwlib-head-1796299141749-1772009.log` passes the exact 4-8, 3-7, 2-6 assignment. `check-c1-prep-1796299110724-1770375.log` passes the three-site prep case, also present and passing in the final suite. |
| C2 | The base library log fails rank-1 cover-all and repeat spreading. The head library log passes both cases, including the independent exact sequence and use-count spread assertions. |
| C3 | The base library log fails both fixed-cover cases. The head library log passes fixed preservation and the free covering opening 3-7 after a fixed 4-8 peer. |
| C4 | Head library tests pass fixed excluding windows, non-planned distinct non-covering openings and absent-client assignments. `check-c4d-1796299110724-1770377.log` and `check-c4e-1796299116872-1770826.log` pass prep coverage and legacy-peer reservation. Read the K1, K2, K4 and K5 deliberate-break logs: each fails at its claimed boundary, including the non-planned start-1 violation at the non-planned assertion in K2. |
| C5 | `check-verify-rw5-1796298261188-1260426.log` fails the old second planned assignment. `check-c5-1796299116955-1770828.log` passes the repair-brief window and deterministic mismatch finding, also present and passing in the final suite. |

All these logs are under `implementation/`.

The final design/plan command `bun run test:satellite-content` is recorded as `check satellite-suite: 0 implementation/check-satellite-suite-1796299172392-1772179.log`: **1003 pass, 0 fail, 42 files**. Its log contains every changed library, prep and verify case. The full library command is recorded as `check rwlib-head: 0 implementation/check-rwlib-head-1796299141749-1772009.log`: **19 pass, 0 fail**. These runs include every planned filtered case rather than omitting or disabling any. The final suite uses the existing package command and its existing isolation option. No proof-command correction changes the accepted behavior, assertions or cases.

The implementation report records `akrogon verify` green on the reviewed committed head. Read its kept setup and cheap logs: `implementation/check-setup-1796299185670-1775513.log` and `implementation/check-cheap-1796299205534-1775513.log`, both recorded exit 0. No failing configured check, retry or known-red disposition remains.

Confirmed by Git that the three test files are byte-identical between planning commit `270b204cfb35310e2062f7595e7477e09d17a214` and the reviewed head. The final green suite follows their latest changes and the product commit. The final base refresh changes no file under either affected library/content directory. The report's earlier land wait did not start a check and supplies no proof. No paid sessions or external fixtures were created.

## Test-Change trailers

Checked `<base>..HEAD` against the installed `src/test-files.ts` path rule. Commit `14c747fb8f29165c5d58e6dea7bccc79481eea12` carries all three trailers below. Product commit `a565da8da13ad2248cb2fedc4c9f981f94279c8b` changes no test path.

- T1: `Test-Change: .claude/skills/_shared/libraries/ranked-window.test.ts brief criteria 1-4: single-cover expectations rewritten as false expectations, cover-all cases added red-first`
- T2: `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts brief criteria 1,3,4: single-cover and fixedCovers pins rewritten as false expectations, #1008-shape runPrep case added red-first`
- T3: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts brief criterion 5: top-b1 repair brief and finding expectations rewritten to the cover-all assignment`

Each cited brief outcome contradicts the replaced single-cover expectation. The legacy-peer fixture change is explicitly required by design Q3 and preserves its reservation and untouched-peer assertions. New cases cover the named criteria, fixed-window guards remain, and the changed assertions contain deterministic assignment values rather than model-written wording.
