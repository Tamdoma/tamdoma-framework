# Implementation report: peer-capture-freshness

Serial-solo implement pass (plan wave 1, unit u1 — the only unit). No workers, no sub-briefs.

## Base and head

- Base: `b7b3010176` (origin/main after the implement-opening refresh; the plan-to-implement transition rebased `6ede1c6c88` → `2d24d7f9b9` onto it). Prior base at planning: `610c0d8574`.
- Head: `85251aa84d` (two leaf commits: tests `2d24d7f9b9`, product+docs `85251aa84d`).
- Refresh history: implement-opening refresh moved the branch from prior base `610c0d8574` / prior head `6ede1c6c88` to base `b7b3010176` / head `2d24d7f9b9`, no conflicts. Post-commit refresh: no upstream movement.
- `akrogon verify` on the committed head: **green** — `verify leaf 85251aa84dbf7cb62ae2a06123a040e18a8884d2: green` (setup exit 0 in 0.8 s, cheap exit 0 in 20.9 s; logs under `implementation/check-setup-*.log`, `implementation/check-cheap-*.log`).

## What changed

### Tests (committed first at planning, `2d24d7f9b9`)

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the measurement-drift case flipped to the new expectation and extended through verify: after a measurement-only mutation, prep recaptures the affected sites, peers stay byte-identical (manifest bytes and capture trees), verify accepts with no `PEER_REVIEW_STALE`, and an unchanged rerun resumes. Verify runs before the byte assertions so the pre-fix world fails at the verify leg (the #924 reproduction). New case: a peer whose manifest is stripped of `menu-open`/`header` entries is recaptured and verify then halts `PEER_REVIEW_STALE` naming it; the control peer, stripped of `nav-groups` only, stays byte-identical.
- `.claude/skills/_shared/libraries/satellite-site-capture.test.ts` — identity test updated to the two measurement sources, expectation hash computed independently.

### Product and docs (`85251aa84d`)

- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `peerCaptureCurrent` drops its `measurement_hash` leg and gains the `captureVarietyEvidenceComplete(manifest.pages)` conjunct; staleness comment updated. No signature changes.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `prepare-rendered-review.ts` removed from `MEASUREMENT_SOURCE_FILES` (comment updated); new `MENU_OPEN_CAPTURE` export single-sourced into the menu-open capture job; new exported `captureVarietyEvidenceComplete(pages)`: any page with default captures must hold them at both `CAPTURE_WIDTHS` widths, some page must hold `menu-open@390` and `header@1024`/`header@1440`; `scrolled`/`anchor`/`nav-groups` never required; malformed entries count as absent.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` — step 3 peer sentence now names the missing-variety-state recapture; step 4 fingerprint sentence reads two measurement sources and notes prep edits never start a fresh request.

`verify-rendered-review.ts` untouched per the locked design. No files under `issues/` on the branch. No files under `.claude/hooks/tests/fixtures/unit-outcome/` — the recordings stay byte-untouched.

## Proof results (all on the final head's content)

| Criterion | Command | Commit content | Result | Wall time |
|---|---|---|---|---|
| 1 | `akrogon run-check --name c1-measurement-drift -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only measurement` | `85251aa84d` content | exit 0, log `implementation/check-c1-measurement-drift-1795892929953-1002982.log` | 1.2 s |
| 2 | `akrogon run-check --name c2-peer-state-recapture -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only variety-read` | `85251aa84d` content | exit 0, log `implementation/check-c2-peer-state-recapture-1795892930916-1003344.log` | 0.9 s |
| 3 | `akrogon run-check --name c3-run-fixtures-full -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | `85251aa84d` (committed head) | exit 0 — every existing case green, including `variety-prep recaptures a rebuilt peer while a fresh peer keeps its capture bytes` and `peer capture drift under an open cycle halts PEER_REVIEW_STALE`; log `implementation/check-c3-run-fixtures-full-1795893046561-1018658.log` | 50.7 s |
| 4 | `akrogon run-check --name c4-identity -- bun test ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` | `85251aa84d` content | exit 0, 8 pass 0 fail, log `implementation/check-c4-identity-1795892950875-1004179.log` | 14.5 s |
| 4 (replay) | `akrogon run-check --name c4-outcome-proof -- bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` | `85251aa84d` content | exit 0, 41 pass 0 fail, log `implementation/check-c4-outcome-proof-1795892951834-1007420.log` | 0.9 s |

The c1/c2/c4 runs executed after the rebase but before the product commit, on tree content byte-identical to the committed head (the commit added no further edits); c3 ran on the committed head itself. Nothing changed those inputs since, so no proof reruns were due.

## Red-first evidence

Recorded in `plan.md` § "Recording of red outputs at planning" with kept logs: c1 natural red `HALT: PEER_REVIEW_STALE: site=site-3: peer review stale` (the #924 reproduction), c2 natural red "verify passed silently on incomplete variety evidence", c4 natural red on the two-source hash mismatch, and the K2c temporary-edit red (`control peer recaptured over a non-variety state` under a deliberate nav-groups over-requirement, reverted before the test commit).

## Notes

- The implementation diff applied at implement is the same diff validated at planning (parked at `/tmp/peer-capture-freshness-product-diff.patch`, re-applied with `git apply` after the rebase); the revert was forced by `requireClean` at the plan-to-implement transition, as noted in plan.md. `/tmp` usage predates this pass's temp-file rule reading; the patch is a convenience copy only.
- No grants, no paid operations, no credentials — `akrogon status` shows no `Missing:` lines and the design names none.
- No new tests written at implement beyond the planning test commit; no existing expectations changed beyond the flipped case the locked design mandates.
- No lessons applied or added.
- Known limitation (carried from the design, stated cost): a capture-library change that adds a state the variety unit reads leaves live peers without it, so each network's next scoped round halts naming its peers until they enter a cycle.
- Unverified criteria: none.

## Adversarial self-check before review

- The completeness check reads only the manifest, never re-stats capture files — matches `reviewFreshness`'s trust boundary; documented in the library comment.
- Extras-only pages (longest-page scrolled/anchor additions) carry no default captures, so the default-width rule keys on pages that have any default capture; verified against the stub capture shape test (`b` page carries scrolled/anchor only) which passes in c4.
- The control peer's nav-groups strip proves the check does not over-require; scrolled/anchor over-requirement is pinned by existing fixture manifests lacking them (no h2 ids in fixture pages) inside the full-file green run.

## 2026-11-28 check.fix round 1 — review-B F1

Review-B handed one item: F1 — the completeness guard passed a peer whose manifest held shell states but no default captures at all for a judged kind (reproduced in `check-review-b-default-variety-state-1795893259305-1101827.log`); F2 was repaired by B in `2fa62fca30` and needed no work.

First attempt taught a harness fact: the fixture `CaptureManifest` pages carry `url_path`/`page_kind`, not `path`/`kind` — the first reproduction edit stripped nothing and its "red" was vacuous. Corrected before the amended test commit; the real strip was then re-proven red against the reverted product:

| Step | Result |
| --- | --- |
| Red: `akrogon run-check --name checkfix-c2-red-corrected -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only variety-read` | exit 1, `recaptured manifest missing default@360` — the peer stripped of only its home default captures is not recaptured; log `implementation/check-checkfix-c2-red-corrected-1795894433911-1416349.log` |
| Test commit `69f30d0be0` (red-first, amended with corrected keys) | extended the missing-variety-state case with the default-stripped peer; no existing expectation changed |
| Product commit `66318e70cb` | the guard takes the judged kinds (prep derives them from the live sitemap and passes them through `peerCaptureCurrent`); a kind with no default capture at either capture width across its pages is incomplete; committed product reads `page_kind`/`url_path` matching the manifest shape |
| Green: same scoped command after the fix | exit 0, log `implementation/check-checkfix-c2-green-1795894445599-1418729.log` |

Proof reruns on the committed head `66318e70cb` (the product edit changed every proof's inputs):

| Criterion | Command | Result | Wall |
| --- | --- | --- | --- |
| 1 | `akrogon run-check --name checkfix-c1-measurement -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only measurement` | exit 0, log `implementation/check-checkfix-c1-measurement-1795894471100-1422494.log` | 0.9 s |
| 3 | `akrogon run-check --name checkfix-c3-run-fixtures-full -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | exit 0, all cases including B's `variety-prep recaptures peers with independent build-record and package drift`; log `implementation/check-checkfix-c3-run-fixtures-full-1795894535757-1428418.log` | 61 s |
| 4 identity | `akrogon run-check --name checkfix-c4-identity -- bun test ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` | exit 0, 8 pass; log `implementation/check-checkfix-c4-identity-1795894485609-1422857.log` | 14 s |
| 4 replay | `akrogon run-check --name checkfix-c4-outcome-proof -- bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` | exit 0, 41 pass; log `implementation/check-checkfix-c4-outcome-proof-1795894486589-1426747.log` | 0.9 s |

`akrogon verify` on `66318e70cb`: green (`implementation/check-cheap-1795894566340-1460317.log`). Spine-fixture safety for the new per-kind read: every committed rendered-review case manifest carries default captures at 360/1440 for each of its page kinds (enumerated: 0 missing). Reviewed base `b7b3010176`, prior reviewed head `85251aa84d`; handed-off base `b7b3010176`, head `66318e70cb`. No upstream movement this pass. Doc surfaces unchanged: `rendered-review-prep.md` step 3 already reads "the default captures per judged kind".

Known limitations and adversarial self-check from the initial report stand, with one narrowing: the earlier nit about presence-only checking is now weaker — a judged kind with no page at all or no defaults recaptures; what remains unchecked is only a page whose defaults vanish while its kind stays covered by another page (no realistic producer).

## 2026-11-28 check.fix round 2 — review-B F3

Review-B round 1 handed one item: F3 — the guard pooled default widths per kind across pages, but the variety unit judges a default at both widths on the same captured page, and the real capture layout produces two pages of one kind (per-kind sample plus depth-two sample; `distinct-15` site-1's two service pages).

Harness lesson applied from round 1: the first red attempt accidentally put the peer into the open update cycle, so verify halted `SITE_REVIEW_STALE` for a fixture-design reason; a too-broad sed then flipped five unrelated cases' cycles, all restored and verified by count parity (two-site cycles 26=HEAD, single-site 7=6+1 new) before re-proving red. Peers in these scenarios stay outside the cycle: only affected sites are in-cycle.

| Step | Result |
| --- | --- |
| Red: `akrogon run-check --name checkfix-f3-red3 -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "split across"` | exit 1, `verify passed silently on split-width variety evidence` — exactly B's diagnosed scenario; log `implementation/check-checkfix-f3-red3-1795895065464-1551162.log` |
| Test commit `914c0afb52` (red-first) | new case: peer with `article` pages `/guides` (keeps only 1440) and depth-two `/guides/drains` (keeps only 360), shell states intact; verify must halt `PEER_REVIEW_STALE` naming it after recapture, and the recaptured manifest must hold the pair on one page |
| Product commit `9aedc6ffeb` | each judged kind now needs one page whose own default captures cover both capture widths; widths split across pages no longer count |
| Green: same scoped command after the fix | exit 0, log `implementation/check-checkfix-f3-green-1795895088481-1552639.log` |

Proof reruns on the committed head `9aedc6ffeb`:

| Criterion | Command | Result |
| --- | --- | --- |
| 1 | `--only measurement` | exit 0, `implementation/check-checkfix-r2-c1-measurement-1795895096965-1553548.log` |
| 2 | `--only variety-read` | exit 0 (the F1 case unaffected by the stricter rule), `implementation/check-checkfix-r2-c2-variety-read-1795895097948-1553951.log` |
| 3 | full run-fixtures | exit 0, all 291 cases, `implementation/check-checkfix-r2-c3-full-1795895161080-1560883.log` |
| 4 identity | capture-library test | exit 0, 8 pass, `implementation/check-checkfix-r2-c4-identity-1795895112581-1554270.log` |
| 4 replay | outcome-proof test | exit 0, 41 pass, `implementation/check-checkfix-r2-c4-outcome-proof-1795895113556-1560340.log` |

`akrogon verify` on `9aedc6ffeb`: green (`implementation/check-cheap-1795895195352-1592037.log`). Spine-fixture safety re-verified for the stricter rule: every seeded rendered-review case manifest holds the width pair on one page per kind (enumerated: 0 missing — real captures write both widths on every page). Prior reviewed head `66318e70cb`; handed-off head `9aedc6ffeb`. No upstream movement this pass. Doc surfaces unchanged: prep step 3's "default captures per judged kind" and the variety subroutine's same-page rule both match the implementation.
