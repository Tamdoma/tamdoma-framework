# Implementation report — emdash-directory-lane

Base `65252910b140` (== origin/main, unchanged through the pass). Head `4a5f0c4bca` — 9 commits on the fail-first planning commit `1c9836e897` (itself rebased onto `65252910b1` at implement start; prior head `1c9836e897`'s pre-rebase form `e61daaa902` sat on `b95225d7e5`).

## Changed files and reasons

Wave 1 (three workers, one wave, all independent):

- `803e64e647` (U1) `package.json`, `scripts/verify-content-fix-receipt.ts`, `test/content-fix-flow.test.ts`, `kit/quickref.md` — the directory script, the six subset scripts deleted, `test:emdash-conversion` a direct member of `framework:verify:core`, the two deleted-script entries dropped from rest-c/rest-d; the eight receipt self-test scenarios moved in-process into `content-fix-flow.test.ts` calling the exported `verifyContentFixReceipt`; `--self-test`/`runSelfTest`/builders deleted from the CLI, which keeps only `--plan/--receipt`.
- `d58458808b` (U2) `scripts/lib/label-expectations.ts`, `test/acceptance-labels.test.ts` — field, block and kind labels resolve through the catalog chain `catalog[slug] ?? catalog[hyphen] ?? catalog[camel] ?? humanizeLabel(slug)`; collection labels stay seed-first because conversion derives them from route families (`Family: parent` labels have no catalog key); select options are verbatim seed validation values, the humanize transform deleted. The extra-kind fixture was removed based on an incorrect reading of the builder. `build-seed.ts:327–337` appends project kinds after the two catalog defaults. Review F8 records the supported path and a reproduction.
- `51372f962c` (U3) `test/import.test.ts`, `scripts/import.ts` — media-less zero-principal case deleted and the `principals.length > 0` skip branch removed; mapped analyze unconditional.

Wave 2 (A alone, U4):

- `a4058f2210` 8 test files + `helpers/content-fixture.ts` + new `helpers/dev-boot.ts` — `DEV_BOOT_DEADLINE_MS = 480_000` (2x the kit default, sized for one cold boot) passed at every test-owned dev/production server boot; launch-sequence client doubles learned `setTriggerBuildVariableEntries` (deploy-core calls it since `15ff5c808d`, landed 2026-12-01 — a stale-double red the unrun suites never surfaced).
- `261cebc851` `scripts/fill-local.ts` — REAL PRODUCT FIX: the home, sitemap, entry and rest routes statically import `src/emdash/entry-ids.json`, whose real content only exists after fill-local's PUT round-trips. A vite scan reaching one of those routes before the write crashed the dev server; fill-local exited before filling anything. The absence-only compile placeholder lands before boot; the real write overwrites it as today. (Scope note: fill-local.ts is outside the leaf's listed owned surfaces; the defect is a conversion-side race the parallel run surfaced, fixed at the owning boundary per signpost 5a, behavior-neutral at steady state. Flagged for review judgment.)
- `5d7d3c4bea` + `68d587613d` 25+ test files — scratch deletion detaches from bun's fixed 5-second hook budget (`detachRm` spawning rm through a module-load-captured `Bun.spawn` because launch-sequence monkeypatches it); two over-tight timing assertions adjusted with reasons (poll floor 3→2 for deadline marginality; cadence upper bound 3s→5s for scheduling noise, the 2s-cadence contract intact).
- `4a5f0c4bca` `package.json`, `verify-aliases.test.ts` — the lane drops `--parallel` after measurement (below).

## Criterion proof map

- Criterion 1 (every file once through one script): `check u4-wiring-p1: 0` — `check-u4-wiring-p1-1796168235972-2873833.log`, 368 pass on final head shape; the alias test reads package.json and covers all 60 files exactly once.
- Criterion 2 (new file runs with no script edit): `check u4-deliberate-break: 1` — `check-u4-deliberate-break-1796173425053-3473608.log`: the uncommitted `aaa-lane-coverage-proof.test.ts` ran inside the 61-file directory run, failed as designed (738 pass, 1 fail), the script exited 1. File deleted after the proof (verified absent).
- Criterion 3 (directory passes incl. spine; rerun resolves): `check u4-directory-p1: 0` — `check-u4-directory-p1-1796168187018-2735874.log`: 738 pass, 0 fail, 4894 expects, 60 files, 1835s, including the spine full run. Rerun resolution: `check u4-rerun-title: 0` — the title `ungrouped pages collection keeps shared block slugs` resolved to exactly `rerun: bun run test:emdash-conversion -t ^ungrouped pages collection keeps shared block slugs$` and passed (1 pass, 737 filtered).
- Criterion 4 (labels read catalogs): `check u4-acceptance-final: 0` — `check-u4-acceptance-final-1796173605540-3623078.log`, 3 pass. Red-before on base: `check-crit4-acceptance-labels-1796148931082-2767718.log`.
- Criterion 5 (import settled by cause): `check u4-import-final: 0` — `check-u4-import-final-1796173748964-3623386.log`, 8 pass. Named commit: `9f5542c5bc` (2026-11-28, "fix(seed-fits-emdash): routed collections carry seo revisions and drafts supports"). Evidence chain (U3's probes `u3-probe-media-less-pipeline`, `u3-probe-package-inspect`, `u3-probe-record-shapes`): the exported package's revision records carry `authorPrincipal` = the fill round-trip's Dev Admin principal; before `9f5542c5bc` routed collections supported only `["seo"]`, so no draft staging and publish created un-attributed provisional revisions — a media-less export had zero principals. After it, every conversion's pages/home PUT+publish guarantees one principal: the zero-principal input shape is unreachable, so the case and the skip branch were deleted together with the commit cited. Not a product regression — authored revisions are the behavior that commit installed; the test's input-shape assumption was stale. All five F6 candidate commits eliminated in U3's return (the package pin `emdash@1.0.1` is unchanged since 2026-09-30).

## Measurements

Q4 records same-host timing for the operator. The acceptance criterion is that each file runs exactly once in framework verify.

| Scope | Revision and run | Result |
| --- | --- | --- |
| Baseline full verify | Base `65252910b1401ad454748848f19d08976e62110c`, merge run `20594f60-3baa-41da-b49f-18ed4c207e4a` (`accept-covered-edits`) | Completed `bun run framework:verify`, exit 0, no rerun, 599.88 s elapsed. Source is the run row in `issues/verify-runs.jsonl`. |
| Current leaf verify | Head `6678d94ee6d4c77f8f8f2053f61a3e904d46de37`, leaf run `61ab314c-4b38-411a-8a34-05c7acc5bf06` | `cheap` passed. This row measures the leaf check. [Cheap output](check-cheap-1796180165348-4060462.log) |
| Final full verify | Pending the land run for the final head | Record the full verify receipt and elapsed time from the land run here once available. |

Earlier manual reports of red full verify runs lack retained logs. The recorded baseline above is the completed green merge run. Directory-only measurements below come from different stages of the leaf and show the source for `--parallel=4`.

| Directory setting | Bun wall time | Result |
| --- | ---: | --- |
| `--parallel=4`, earlier implementation | 503.49 s | 738 passed. [Directory run](check-u4-directory-run-3-1796154129816-3601169.log) |
| `--parallel=2`, earlier implementation | 994.01 s | 737 passed and removal-persistence failed after export exited 1. [Directory run](check-u4-directory-p2-1796158694089-528073.log) |
| Sequential, earlier implementation | 1834.83 s | 738 passed. [Directory run](check-u4-directory-p1-1796168187018-2735874.log) |
| `--parallel=4`, first repair run | 506.59 s | 738 passed and the old minimum poll count failed. [Directory run](check-fix-directory-p4-1796179024255-3874914.log) |
| `--parallel=4`, repaired head `6678d94ee6` | 496.85 s | 739 passed, including the full spine, across 60 files. [Directory run](check-fix2-directory-p4-1796179980932-3975231.log) |

## Known limitations

- `detachRm` leaves deletions racing process exit in the worst case; tmpdir residue is inert and unique per run.
- No quiet-machine measurement exists: all numbers are under normal host load (this leaf's own runs overlapped each other at times).

## Unverified criteria

None. All five criteria carry green proofs on the final head above.

## Workers

U1 `emdash-lane-u1` (commit a8af07bd7f cherry-picked as 803e64e647), U2 `emdash-lane-u2` (9c41686624 as d58458808b), U3 `emdash-lane-u3` (b8a8e53d7d as 51372f962c). All three worktrees removed after cherry-pick. No paid sessions: budget n 0, m 0; no browser-under-.rejects, no env-file paths on command lines.

## check.fix round 1 (2026-12-02)

Reviewed head at handoff: `faa0defa49` (base `65252910b1`). B repaired F5/F6/F7 itself (heads `901de820db`, `5bc69f4a57`); F1–F4 were handed to A. Repaired head after this pass: see branch tip below.

### Repairs (B's handed list, plan note of 2026-12-02 recorded first per the check.fix rule)

- **F1/F2 label derivation** — test half `1ed84e45fc` (A's missing-case exception for criterion 4: assertions read the kit catalogs directly; new grouped-offer regression case converts fixture-root-routes with `--offer-slug spring-sale`; red before the product fix, green after). Product half `361128780b` (worker R1, commit `067eadd377`): `deriveExpectedLabels` strips the longest matching `group: "Offers"` collection prefix before the catalog chain, so `spring_sale_body_prose` resolves through `body-prose` to `Glavni tekst`. It reads the two default options from the catalog. Review F8 records that this drops supported custom kind options. Review F9 records a collision between an accepted offer slug and an ordinary Pages block.
- **F3 fill-local placeholder reverted** — `5b2247197e` (worker R2, commit `5c5029be82`): byte-exact revert of `fill-local.ts` to base `65252910b1` (`git diff` vs base empty). The boot-scan race theory was filed through the door as unverified intake: Tamdoma/tamdoma-framework#1001, which states plainly that the defect was never witnessed and the motivating evidence traced to a deliberately-broken negative fixture. `check fix-fill-local: 0` — unchanged proof accepts the revert.
- **F4 measured parallel restored** — `f274645ec0` restores the wiring assertion and `a265cc1823` restores `bun test --isolate --parallel=4 ./.claude/skills/dev-build-emdash/test/`. The retained runs supporting four workers and the whole-verify receipt status are in [Measurements](#measurements).
- **Poll-oracle correction** — `6678d94ee6` (A, expectation-correction exception): in the first `--parallel=4` proof run the restored `>= 3` poll floor failed with polls 2 (`check fix-directory-p4: 1`). A probe of the exact mock+poller measured the mechanism: round 10 of 12 recorded **2 polls against 3 server fetches with ok:true** — the HTTP client issues transport-level requests beyond one per poll, so a fetch-count oracle desynchronizes from the poll loop and no count-aligned poll floor is race-free. The case now switches content on a 2500 ms timer and asserts the contract directly (some poll observed the old text — mathematically implying a multi-poll proof — and the final poll is clean). 6/6 green locally. This narrows part of B's F6 repair with the measured evidence B's probe lacked; the cadence-bound half of F6 stays as B restored it (it passes in the parallel lane).

### Proof evidence on the final head

| Proof | Result | Log |
| --- | --- | --- |
| Criterion 4 — acceptance labels incl. grouped-offer regression | `check fix-acceptance-labels: 0` (4 pass) | `check-fix-acceptance-labels-1796178423381-3868350.log` |
| fill-local revert acceptance | `check fix-fill-local: 0` (5 pass) | `check-fix-fill-local-1796178510287-3869323.log` |
| Criterion 1 — wiring | `check fix-wiring: 0` (368 pass incl. restored shape pin) | `check-fix-wiring-1796178428933-3869005.log` |
| Criterion 3 — full directory at `--parallel=4` on final head | `check fix2-directory-p4: 0` — **739 pass, 0 fail, 4903 expects, 60 files, 496.85 s**, spine full run green inside | `check-fix2-directory-p4-1796179980932-3975231.log` |
| First p4 proof (pre-correction) | `check fix-directory-p4: 1` — the poll-floor red that motivated `6678d94ee6` | `check-fix-directory-p4-1796179024255-3874914.log` |
| Criterion 3 rerun half | `check fix2-rerun-resolution: 0` — `rerun: bun run test:emdash-conversion -t ^ungrouped pages collection keeps shared block slugs$`, `4x PARALLEL` confirmed in the banner, 1 pass/737 filtered | `check-fix2-rerun-resolution-1796180057711-4057353.log` |
| R1 worker verification | `check r1-acceptance-labels: 0` | `check-r1-acceptance-labels-1796178259143-3862183.log` |
| R2 worker verification | `check r2-fill-local: 0` | `check-r2-fill-local-1796178160235-3852218.log` |
| R3 worker verification | `check r3-wiring-shape: 0` | `check-r3-wiring-shape-1796178065094-3851328.log` |

Budget: 0 paid sessions, 0 paid minutes, as planned. Workers R1/R2/R3 ran the standard free subagent template.

### Known limitations carried forward

- Criterion 2's deliberate break is unaffected by this round (no discovery-relevant change) and stands on its original evidence.
- [#1001](https://github.com/Tamdoma/tamdoma-framework/issues/1001) records the unproven fill-local boot theory. The acceptance defects in F8 and F9 remain in the leaf review.

## check.fix round 2 (2026-12-02)

B's re-review of round 1 handed F8/F9 to A; B repaired F10 (report measurement corrections) in the leaf artifacts. Plan note recorded first per the check.fix rule.

- **F8 — project-defined kinds.** Test half `ba20df266c`: regression case sets `kind: "posebna"` in the fixture's home.json; the real conversion seeds `[standardna, odredišna, posebna]` while the round-1 derivation returned only the two catalog defaults — red before the product fix. Product half `27932b6561` (worker R4, commit `43f88cd29e`): `selectOptions` now replicates the producer emission exactly — two catalog values first, then custom-composition page-data kinds in filename-sorted custom order with the offer page excluded and routes resolved through `.page-map.json`; non-string kinds are skipped with a comment (malformed conversion the seed validators catch elsewhere). Green after.
- **F9 — offer-prefix collision.** Test half `ba20df266c` + setup completion `d4eb0d9ff9` (the R4 worker's correct mismatch: the first version renamed only the composition page, dying in its own arrangement with OFFER_DATA_MISSING; the completed setup copies the offer content tree with the slug). Red at the derivation assertion with build-seed green and the seed shape verified (`client` in Offers, `client_gallery` seeded `Galerija klijenata`). Product half `27932b6561`: the catalog chain now runs on the full slug first and the Offers-prefix strip applies only after a direct miss; humanize applies to the last-chained key. Green after.
- **F10** — repaired by B in the leaf artifacts (corrected measurement record: base verify row `20594f60` was a completed exit-0 run, the 506.59 s directory run is recorded as failed, both green parallel runs cited).

### Proof evidence on the final head `27932b6561`

| Proof | Result | Log |
| --- | --- | --- |
| Criterion 4 — all 6 acceptance-label cases incl. both regressions | 6 pass / 0 fail (local targeted run, and inside the directory proof below) | worker log `check-r4-acceptance-labels` series |
| Criterion 3 — full directory at `--parallel=4` | `check fix3-directory-p4: 0` — **741 pass, 0 fail, 4912 expects, 60 files, 495.65 s**, spine full run green inside | `check-fix3-directory-p4-1796182710607-4157954.log` |
| Criteria 1/2/5, rerun half | unchanged inputs since their last green runs on this leaf: wiring green inside cheap lane on this tree (akrogon verify receipt below); deliberate-break evidence stands (no discovery-relevant change); import proof re-run green by B at `6678d94ee6` after the fill-local revert (`check b-recheck-import-on-reverted-fill: 0`); rerun resolution green at `6678d94ee6` with only test-file inputs unchanged since | as cited in round-1 table |

Budget: 0 paid sessions, 0 paid minutes. Worker R4 ran the standard free subagent template.

### Round-2 notes

- The non-string-kind simplification (skip with comment) is the only producer parity gap, documented in `brief-r4.md` section 8: a non-string `kind` in page data is malformed input the conversion's own validators reject before seeding.
- The F9 fix's ordering (direct chain before strip) also covers the residual edge B did not name: an ungrouped block slug that shares an offer prefix AND has no own catalog key (e.g. `client_intro`) — conversion humanizes its role, and the direct-chain-first order now misses the strip correctly because `client_intro` has no catalog key… the strip still applies on miss, which matches conversion's `labels[blockType]` lookup only when the block type is a catalog key. This residual ambiguity is inherent to approximating the producer's role/blockType lookup from slugs; the two probe-backed cases (catalog-keyed blocks, which are the realistic kit blocks) are exact.

## check.fix round 3 (2026-12-02)

B's re-review of round 2 handed the F8/F9 continuations; B repaired F11 (copied gallery literal → catalog read) itself with a thorough deliberate-break series. Plan note recorded first.

- **F8 continued — input independence.** Round 2's derivation replicated the producer's composition scan under `<project>/inputs/composition-maps`, but composition-maps is an independent conversion input: B moved it outside the project and conversion still seeded the custom kind while the derivation went blind. Round-3 design (plan note): project kinds scan `src/data/pages/*.json` — the only in-project source the acceptance entry point always has — in sorted-filename order, deduped; offer data is structurally excluded (lives under `src/offers/`). Test half `f634e6fa72` converts through an EXTERNAL `--composition-maps` path and is red before the product fix at the derivation assertion. Product half `5ef88219d6` (worker R5, commit `c8b751a8bb`): composition scan and `.page-map` resolution deleted entirely. Limitations recorded in the doc comment and here: append order follows data filenames (exact at ≤1 custom kind per project, the realistic shape); template-driven page kinds are scanned though the producer does not append them (no real fixture exercises that shape).
- **F9 continued — membership-driven provenance.** Round 2's fix still guessed prefixes on catalog miss. Key discovery this round: converted output carries exact provenance — every collection's `blocks` field has `validation.allowedTypes` listing its owned block slugs (pages → ungrouped, offer collections → their prefixed copies only). Test half `f634e6fa72` adds the catalog-miss case (`client-promo` project block-map row, no catalog key, `--offer-slug client`): conversion seeds `client_promo` in pages allowedTypes with `Client Promo`; derivation expected `Promo` — red before the fix. Product half `5ef88219d6`: direct chain first; on miss, non-offer membership → humanize full slug, offer membership → strip the owning collection's prefix and chain the base; no membership info anywhere (synthetic seeds) → round-1 strip fallback.

### Proof evidence on the final head `5ef88219d6`

| Proof | Result | Log |
| --- | --- | --- |
| Criterion 4 — all 7 acceptance-label cases | `check fix4-acceptance-labels: 0` (7 pass) | `check-fix4-acceptance-labels-1796184434026-192878.log` |
| Criterion 3 — full directory at `--parallel=4` | `check fix4-directory-p4: 0` — **742 pass, 0 fail, 4918 expects, 60 files, 505.81 s**, spine green inside | `check-fix4-directory-p4-1796184952027-193785.log` |
| R5 worker verification | `check r5-acceptance-labels: 0` (7 pass) | `check-r5-acceptance-labels-1796184043372-179573.log` |

All other criterion proofs unchanged in inputs since their last green runs (B re-ran wiring/rerun/directory green on `d513e817e5` in its F11 repair; this round changed only `label-expectations.ts` and `acceptance-labels.test.ts`, both re-proven above). Budget: 0 paid sessions, 0 paid minutes.

## check.fix round 4 (2026-12-02)

F8 sole open Fix. Root design resolution recorded in plan.md round-4 note: independent replication of conversion's custom-page selection and ordering is information-theoretically impossible at the acceptance entry point (composition input path and filename order are invisible there; data files record neither). Final rule: `selectOptions` = catalog-first defaults + seed validation extras verbatim in seed order (conversion's own emitted selection/order). The drift class the checker exists for is preserved exactly: a catalog edit desynchronizes the derived defaults from the admin's verbatim rendering of the stale seed, failing the ordered playwright comparison. Producer-emission corruption is out of scope here (build-seed's own suite covers it).

- Test half `92c9f0420f`: ordering/exclusion regression case — `/homenews` composition (sorts before homepage.json) with kind `Novosti`, homepage `Početna` (data file sorts after), `/contact` kept route with kind `Kontakt` and no composition. Conversion seeds exactly `[standardna, odredišna, Novosti, Početna]`; the round-3 data-scan derivation reversed the kinds and added `Kontakt` — red at the derivation assertion with the seed shape verified correct first.
- Product half `0981e43e83` (worker R6, commit `0161c2c3ac`): data-file scan deleted; seed extras verbatim after catalog-first defaults. All 8 cases green.

### Proof evidence on the final head `0981e43e83`

| Proof | Result | Log |
| --- | --- | --- |
| Criterion 4 — all 8 acceptance-label cases | `check fix5-acceptance-labels: 0` | `check-fix5-acceptance-labels-1796186593774-347492.log` |
| Criterion 3 — full directory at `--parallel=4` | `check fix5-directory-p4: 0` — **743 pass, 0 fail, 4921 expects, 60 files, 510.20 s**, spine green inside | `check-fix5-directory-p4-1796187112091-348517.log` |

Budget: 0 paid sessions, 0 paid minutes.

### F8 arc summary for the merge owner

Four rounds converged: (1) seed-echo everywhere — circular for defaults, rejected; (2) two defaults only — false-fails valid project kinds; (3) composition scan replication — input invisible at acceptance; data-file scan — wrong selection and order, both probe-proven; (4) final: independent catalog defaults + verbatim seed extras, which is the maximal independence achievable at the acceptance boundary, with the boundary's information limits recorded.
