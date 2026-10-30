# Review B

Date: 2026-10-29
Phase: check.review, initial blind review
Base: `bacdbf1eb5f85955dfe70cc0c971b2fab101701a`
Reviewed head: `e84d4f3c7b817383bd27bd8f9f41be0ac31e12aa`
Verdict: **fix**

## F1 — Criterion 3 does not prove catalog exhaustion at either required boundary

Location: `.claude/skills/dev-render-satellite/test/photo-gate.test.ts:1662`.

Criterion 3 requires package-less package-era sites to outnumber the free catalog marks without halting favicon planning in photo-gate or network-build. The test creates 24 Z-mark holder directories with favicon records but no `07-build/build-record.json`. The new held scan in `favicon-assign.ts:251` resolves each holder to `RENDERER_VERSION` and skips it. All 24 Z marks therefore remain free on the reviewed head, contrary to the test's premise and plan D2's claim that these are pooled holders. Two package-era targets do not outnumber those free marks.

The consequence is a false green for a named acceptance outcome. I deliberately removed only the target package-floor predicate in memory, leaving the held-scan predicate and the source tree unchanged. The existing criterion-3 test still passed (1 pass, 0 fail). In this broken configuration catalog planning can select marks for package-era targets, while the photo-gate's later skip branch prevents the test's output-file assertions from noticing. This is a criterion-backed verification defect, not a claim of a product failure on a handcrafted production input.

The test also never calls `renderSites`. Its only exercised boundary is `runPhotoGate`. The criterion-4 build case carries a package and does not establish the missing package-less/exhausted-catalog outcome.

Required correction: give the holders valid pooled build records so their marks actually remain held, establish that free capacity is below the number of package-era targets, and exercise both `runPhotoGate` and `renderSites` on that state. The package-less build may still halt `SITE_PACKAGE_MISSING`, as required by its existing contract, but must get past favicon planning without assigning catalog marks. Show a deliberate removal of package-era target eligibility turning the proof red, then run the complete planned test-file command after the final test/helper changes. Update the report's criterion-3 mapping accordingly. Existing fixture helpers and runners are sufficient.

Evidence, read back with `akrogon log`:

```text
check b-peg3-deliberate-break: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-b-peg3-deliberate-break-1793271768787-2630900.log
DELIBERATE BREAK: removed target package-floor filter; held-scan filter unchanged
(pass) package-era gates > criterion 3: package-era sites outnumbering free catalog marks never consume one
```

The probe used a temporary Bun preload plugin to replace `!hasSitePackage(siteRoot(siteId)) && versionLt(version, PACKAGE_MIN_RENDERER)` with `!hasSitePackage(siteRoot(siteId))` when loading `favicon-assign.ts`, then ran `bun test --preload <temporary-file> ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "outnumbering free catalog"`. The plugin asserted exactly one matching predicate, printed the break, and was deleted on exit. Setup ran first under the configured install lock. No tracked code changed.

## Verification and scope

| Evidence | Result and judgment |
| --- | --- |
| `check photo-gate-full2: 0 .../implementation/check-photo-gate-full2-1793271553447-2370148.log` | Read back: full planned command, 27 pass, 0 fail, 384 assertions. This run follows the latest test/helper change at the reviewed head. It establishes criteria 1, 2 and 4, but has F1's criterion-3 gap. |
| `check cheap: 0 .../implementation/check-cheap-1793271616462-2401517.log` | Read back the configured verification's cheap log. Completed scans, typechecks and test runners are green. No known-red disposition is needed. The implementation report records bare `akrogon verify` green on this head. No check or runner configuration changed in the diff. |
| `check photo-gate-peg1: 1 .../implementation/check-photo-gate-peg1-1793270486655-1596688.log` | Read back: criterion 1 originally fails `SITE_PACKAGE_MISSING` in `prepareSite`. |
| `check photo-gate-peg4: 1 .../implementation/check-photo-gate-peg4-1793270508708-1622251.log` | Read back: criterion 4 originally fails `DESIGN_BINDING_UNRESOLVED` on the package site. |
| `check photo-gate-peg3: 1 .../implementation/check-photo-gate-peg3-1793270505742-1620384.log` | Read back: original code fails `FAVICON_MARKS_EXHAUSTED`; that red does not prove the current test still has exhausted capacity after the held-scan change. |
| `check b-trailer-sources: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-b-trailer-sources-1793271805516-2650606.log` | Confirms the two fixture-correction sources and clean `git diff --check`. |

The shortened evidence paths above share `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates`.

Reviewed the entire seven-file diff against the brief, design, plan and report. Package prepare/favicon work remains in the first photo-gate branch, the package-less skip follows it, and pooled work remains below both. The homepage-design gate uses each resolved target version before opening the legacy folder, preserving pooled binding and version halts. The favicon version filter is shared by both callers. No independent product defect was established.

Grounding: opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the changed phase page, parent skill and quickref, and the unchanged run-phase and runbook descriptions. The procedure, placement guidance and output now describe the three photo-gate lanes. No `AREA.md` is changed or deleted, so no changed-area path listing is required. No lesson line is removed. No reusable Nit is held.

The complete planned test-file command remains unchanged. The two implementation corrections alter fixture setup only, not expected outcomes or runner scope. The filtered worker runs do not replace the final full-file run. No proof-command correction requiring an equivalence record was made.

## Test-Change trailers

All three trailers in `bacdbf1eb5f85955dfe70cc0c971b2fab101701a..HEAD` name `.claude/skills/dev-render-satellite/test/photo-gate.test.ts`, which matches `src/test-files.ts` through both its `test` segment and `.test.ts` basename.

| Commit | Trailer source and judgment |
| --- | --- |
| `4801b1faa8426bf710c80f4ef12fc0b8744a1545` | `Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts adds the package-era gates describe block covering all four brief criteria — package-less package-era sites completing the gate without renders, per-lane outputs in a mixed network, package-era exclusion from catalog favicon planning under mark exhaustion, and the homepage-design pre-pass gated to sub-floor renderers; existing cases untouched.` Additions are authorized by brief criteria 1–4. No existing assertions were changed or deleted. Criterion-3 adequacy has F1. |
| `bc3d94798344987a0cfea1f3545d5ae3e9a4f627` | `Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts PEG-4 setup restores operator_intents=[] after resetGateArtifacts — the ledger schema requires the key and renderSites's appendPhaseLog post-validates on the audited success path; no expectation changed.` Accepted: `ledger.schema.json` requires this field, and the kept `u3-peg4` red names its absence. |
| `e84d4f3c7b817383bd27bd8f9f41be0ac31e12aa` | `Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts archivePeers now archives configured sites with no ledger row (row-less sites are live per heldSiteIds), cloning the archived row from an existing row's schema shape; no expectation changed.` Accepted: `audit-core.ts` `heldSiteIds` includes row-less configured sites, and the kept first full-file red names site-5's missing comparison payload. |

## Operator actions

None.

## check.repair — 2026-10-29

Starting head: `e84d4f3c7b817383bd27bd8f9f41be0ac31e12aa`.
Repaired head: `d1c21c409747e85beee4dc33c05498125309b7d5`.
Read both initial reviews for the starting head. References below use A-F1 and B-F1 to distinguish their original F1 findings.

A-F1 repaired in commit `d1c21c409747e85beee4dc33c05498125309b7d5` (`docs(render-sites): scope legacy build inputs to pooled sites`). `subroutines/phases/run.md` now restricts legacy homepage-design rendering, variant assignments and frozen token regeneration to pooled sites, states that package-era sites ignore the legacy folder, and scopes the output list's variant-assignment claim to pooled sites too.

Before: “A site carrying `05-design-system/homepage-design/` renders its homepage from the saved design” and “`07-build/variant-assignment.json` exists for every affected site.” After: both claims explicitly name pooled sites, and the package-era lane requires its site-design package. Checked these statements against `render-sites.ts`'s resolved-version gate and `variant-assignment.ts`'s package-floor filter. No prose assertion test was added.

Before/after and commit evidence, read back with `akrogon log`:

```text
check b-repair-doc-before: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-b-repair-doc-before-1793271895845-2677478.log
check b-repair-doc-after: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-b-repair-doc-after-1793271913495-2679568.log
check b-repair-doc-commit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-b-repair-doc-commit-1793271918015-2680143.log
```

The repair changes only the phase documentation. No done-criterion test, proof command, product input, helper, fixture, config or lockfile changed, so prior green criterion-1/2/4 proof remains applicable. B-F1's missing criterion-3 evidence remains open for A. `akrogon verify` completed with exit 0 and `verify leaf d1c21c409747e85beee4dc33c05498125309b7d5: green`; its cheap log is `implementation/check-cheap-1793271937306-2680402.log`, read back with `akrogon log`. Final committed diff passes `git diff --check`, and the worktree is clean (`check b-repair-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-b-repair-final-1793271961677-2697971.log`).

### Handed to A

- B-F1: criterion 3 lacks a valid exhausted-catalog case through both `runPhotoGate` and `renderSites`; existing `photo-gate.test.ts`, `pinSite`/build-record helpers and the planned `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` runner suffice. The check.repair exception sends a missing case runnable by existing machinery to A. Correct the holders' pooled pins, prove insufficient free capacity, cover the build pre-pass, show the target-filter deliberate break red, rerun the full planned file and update the report.

No operator action is open. No reusable Nit is held by B. A's Nits were not promoted or changed in this repair.

## check.review re-check — 2026-10-29

Verdict: **ready**.
Prior reviewed base/head: `bacdbf1eb5f85955dfe70cc0c971b2fab101701a` / `e84d4f3c7b817383bd27bd8f9f41be0ac31e12aa`.
Handed-off base/head: `0d3236aebd5dafbff4207fab69ed8dc8fc863b91` / `5c901f5e9d4cd14aecccc754290a31df798b2d01`.

Computed `git range-diff bacdbf1eb5f85955dfe70cc0c971b2fab101701a..e84d4f3c7b817383bd27bd8f9f41be0ac31e12aa 0d3236aebd5dafbff4207fab69ed8dc8fc863b91..5c901f5e9d4cd14aecccc754290a31df798b2d01`. All six original commits are patch-equivalent (`=`). The only added commits are B's docs repair, rebased as `ba780aadf9d88dfbadf6e8369c5ecab91418ca23`, and A's proof repair `5c901f5e9d4cd14aecccc754290a31df798b2d01`. Reviewed those two additions only, without treating main's commits as repair. The rebased docs file is identical to B's `d1c21c409747e85beee4dc33c05498125309b7d5` version. The report reverses the pre/post-rebase labels on these doc hashes, but the computed mapping is unambiguous and does not affect verification.

### Findings resolved

- A-F1 closed: the run-phase procedure and output list now scope legacy homepage-design and variant assignments to pooled sites. Reopened the live page and checked the resolved-version gates. No further documented behavior changes in the proof repair. No AREA file or lesson line changed.
- B-F1 closed: every Z holder now has a valid `FROZEN_PIN` build record from the existing `buildRecordFor` helper. All 24 Z candidates therefore remain held, with two package-less Z targets and zero free marks. The real `runPhotoGate` completes without catalog outputs. The added audited `renderSites` call reaches `SITE_PACKAGE_MISSING`, which is after shared favicon planning and before site rendering/commit. This proves the build gets past exhaustion without weakening its package requirement. The deliberate target-filter break now produces `FAVICON_MARKS_EXHAUSTED` with Z=0.

`restoreLedgerForRender` repairs fixture prerequisites for the real ledger writer: `operator_intents` is required and the schema's 0.3.0 branch forbids `update_cycles`. Its reuse in criterion 4 changes no assertion or acceptance outcome. The final full-file run includes both callers after this helper's latest change. No new product defect, blocking evidence gap, operator action or reusable Nit is held.

### Evidence

Read the retained proof logs with `akrogon log`:

```text
check peg3-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-peg3-break-1793272106035-2857994.log
check peg3-fixed2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-peg3-fixed2-1793272133485-2872260.log
check photo-gate-full3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-photo-gate-full3-1793272147761-2876292.log
```

The full planned command, `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts`, ran after the committed proof/helper changes: 27 pass, 0 fail, 387 assertions. No cases were removed, skipped or disabled, and no runner configuration changed. This is a case/fixture correction using the same planned command, not a proof-command substitution. The intentional break's red is expected evidence, not an unresolved failed check.

The implementation report records `akrogon verify` green on `5c901f5e9d4cd14aecccc754290a31df798b2d01`. Read back its configured cheap log, `implementation/check-cheap-1793272186978-2898089.log`, including completed test runners. No known-red exception is used. Existing current-head evidence is sufficient, so no redundant suite rerun was made.

Review commands:

```text
check b-recheck-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-b-recheck-range-1793272230383-2940867.log
check b-recheck-proof-logs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-b-recheck-proof-logs-1793272230418-2940868.log
check b-recheck-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-b-recheck-repair-diff-1793272238411-2944177.log
check b-recheck-check-log: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-b-recheck-check-log-1793272238608-2944260.log
check b-recheck-boundaries: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-b-recheck-boundaries-1793272259381-2946871.log
```

The final diff passes `git diff --check`, the worktree is clean, and HEAD matches the reviewed repair head.

### Test-Change trailers after refresh

The trailers previously listed and accepted remain unchanged in patch-equivalent commits `5b6a377b06` (was `4801b1faa8`), `502dfec8c7` (was `bc3d947983`) and `bdf9a9f12f` (was `e84d4f3c7b`). Their source judgments remain applicable, with the original criterion-3 adequacy finding now resolved.

The fourth trailer, in `5c901f5e9d`, is:

```text
Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts per review-B B-F1: PEG-3's Z-mark holders get pooled build records so the held scan counts them (recordless sites resolve package-era and were skipped, leaving all marks free), the test now also drives renderSites to the SITE_PACKAGE_MISSING contract halt proving favicon planning passed on the build path, and restoreLedgerForRender clears restrictAffected's update_cycles the 0.3.0 schema forbids; deliberate break of the target package-floor filter shown red (FAVICON_MARKS_EXHAUSTED Z=0).
```

Accepted against B-F1, brief criterion 3, the real `renderSites` pre-pass ordering and the ledger schema. The file matches `src/test-files.ts` through both its `test` segment and `.test.ts` basename. No prior expectation was weakened or removed.
