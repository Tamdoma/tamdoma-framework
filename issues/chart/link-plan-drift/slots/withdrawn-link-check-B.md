# withdrawn-link-check: blind notes B

## Pick, reason, cost

D1. Measure current parsed page bodies against the ledger's permanent `withdrawn_dilutors` URL set. Use `bodyLinks` and exact URL membership, regardless of a link's manifest classification. A withdrawn link does not become acceptable because the manifest calls it something other than a dilutor. Saved `dilutors.json` and manifest `placed_dilutor_urls` are useful allocation/placement evidence, but neither proves what the body currently links. Neither can excuse an actual body hit.

Run this assessment after `applyDilutorResolutions` and the ordinary update findings have seen the current state. That apply pass does not rewrite prose. It recognizes completed body swaps, synchronizes saved dilutors and manifest links/placements, and resolves null choices to rejection. Checking before it would mistake successful repairs for unresolved plan state.

Read the current written pages of all configured sites during an acceptance run, including peers, using the recorded sitemap/manifest page inventory and actual body files. Reuse affected-site bodies already loaded. Read peers without adding them to the writable affected set or requiring a full `loadSite` context. Missing/unreadable required content must use the existing artifact/read failure behavior, not count as a clean body. Planned pages that do not yet have written content are not evidence of a live withdrawn link. Keep the current no-affected-site/no-acceptance behavior.

D2. Separate an actionable existing repair from missing repair prerequisites, per page and withdrawn URL.

For an affected page covered by the existing refresh machinery, keep the current findings: `dilutor_choice_stale` when a pending group's choice needs judgment, or `dilutor_swap_pending` when an authorized healthy replacement still needs application to that page. These already fail verification and enter the repair cycle. Do not add a second generic withdrawn-link writer finding for the same work, and do not halt ahead of these repairs.

Coverage requires the matching `replace_url` and this page's group membership. A same-site pending idea for another group does not cover the page. Candidate offers must be nonempty and usable after withdrawal subtraction. A tainted list requiring the existing opener's drain is not a reason to accept its old choice. A selected replacement that is itself withdrawn is not an actionable remedy. Applied outcomes can still provide the existing swap repair when their recorded replacement is healthy and the named page has regressed.

A page may therefore legitimately still contain the old URL while verification emits the existing choice/swap repair. It may not pass merely because an idea is pending. The repair must actually be available in this run. A pending idea on a read-only peer cannot excuse that peer's hit when no repair unit will be emitted for it.

D3. For remaining uncovered hits, halt at network level with a named error, for example `VERIFY_WITHDRAWN_DILUTOR_LINK`, listing URL, site, page and remedy. Follow `DILUTOR_SITE_OVERLAP`'s ordering: let actionable content findings run first, then halt when those have settled and uncovered withdrawal hits remain. Keep the uncovered hit details/remedy visible in the existing verify output while other repairs run. Never return pass while such hits remain.

For a never-deployed site, the remedy is the existing `predeploy-dilutor-swap.ts <network_id> <withdrawn_url>`, then content-review's choice/swap repair lane. That command already accepts an already-withdrawn URL and discovers citing pages from bodies. Its exhaustion diagnostics determine whether capacity, reservations or page-level eligibility need work. Do not prescribe a paid fit refresh for every withdrawal failure.

A null choice becomes `NO_REPLACEMENT_CHOSEN` in the apply pass and provides no exemption. Its page remains uncovered. The operator reruns the existing opener after fixing the cause; `REBALANCE_SAME_CANDIDATES` still blocks blindly repeating an identical rejected list. Verification must not revive the rejected idea or ask a generic writer to invent another target.

D4. Deployed sites receive no keeper exemption for permanent withdrawals. Read their saved bodies without editing them, and name the existing publish-cadence swap path as the remedy. Predeploy only plans never-deployed repairs. Do not claim that scanning local artifacts checks the currently served website, or automatically open/update deployed work here.

Cost: local URL-set comparisons and read-only peer body reads. No new judgment call or repair type. Existing choice/paragraph work runs only for real covered repairs. Uncovered cases stop before an unqualified writer spends attempts on a replacement it has no authority to select.

## Rejected options

O1. A generic per-page `withdrawn_dilutor` link repair for every hit. Without a chosen replacement, the current writer must preserve the brief's dilutor requirements and cannot select a new authorized target or alter eligibility/reservations. Deleting the link or guessing a replacement does not fix that contract. Covered cases already have purpose-built repair findings.

O2. Immediate halt on every withdrawn hit, before apply/update repairs. Blocks the existing choice/swap lane that can remove the link, including partially repaired groups, and can misread stale metadata before synchronization.

O3. Exempt an entire site/URL whenever any pending idea exists. Grouped ideas cover specific pages. Rejected/null choices, empty or tainted candidate lists, unhealthy selected replacements and inactive peer ideas cannot establish that this page will be repaired.

O4. Check only saved dilutors or manifest placements. Misses an actual extra body link absent from those records, and can confuse a stale placement record with published body content. Use actual targets for this invariant; metadata-only drift is not proof that a page still links the URL.

O5. Warn, accept a refusal, allow deployed keepers, or waive the withdrawal. The ledger records a permanent network withdrawal. These choices permit the exact client-facing output the record forbids.

## Evidence

Read on 2026-11-08. Tests were inspected, not executed.

F1. Tier `operator`: intake #573 reports the withdrawn Kybella URL remaining on nine pages without verification flagging it. Signposts 1a/4a/6a require enforcement by the owner, existing recovery tools and a named stop when silent wrong output would ship.

F2. Tier `better-than-training`: `verify-network.ts`, `main` and `applyDilutorResolutions`. Apply runs before `checkPage` and `updateFindings`. It synchronizes `dilutors.json`, manifest `links` and `placed_dilutor_urls` only after source bodies resolve as applied; null choices are written rejected. The verifier currently has no withdrawn-URL comparison.

F3. Tier `better-than-training`: `checkPage` parses body links and checks manifest targets; its detailed link-shape checks can be gated by generation-hash freshness. A withdrawal invariant must inspect body targets even when generation metadata is stale. `siteBody` supplies parsed current bodies; `loadSite` requires a whole affected-site manifest/context, so peer-only scanning should not turn peers into repair sites.

F4. Tier `better-than-training`: `updateFindings` emits choice-level `dilutor_choice_stale`, then page-level `dilutor_swap_pending` for pending healthy choices and applied outcomes whose sources still carry the old URL. `repairBrief` projects a resolved pending swap as applied for assembly, retaining its group sources. This is an existing actionable repair path, not a new writer task.

F5. Tier `better-than-training`: `repair-links.md`, Draft conversion and swap repairs / Evidence, judgments, assembly. A swap writer uses the recorded applied replacement, rewrites old links, records the applied idea and regenerates link judgments. General repairs retain required dilutor links. There is no general instruction authorizing an uncovered writer to choose another candidate and rewrite the plan.

F6. Tier `better-than-training`: `main`'s overlap assessment scans all configured saved dilutor files after apply. Its `DILUTOR_SITE_OVERLAP` halt waits until no ordinary repair buckets remain and names the existing opener remedy. The inspected overlap test covers an uncovered peer and a rejected choice. Withdrawals can reuse this ordering, but not overlap's deployed-keeper exception or site-level pending test.

F7. Tier `better-than-training`: `predeploy-dilutor-swap.ts`, `loadSwapContext`, `update-units.ts` and runbook Commands. Withdrawal is recorded before selection and survives exhaustion; existing withdrawn URLs can be rerun; body citing groups get repair ideas; effective eligibility subtracts withdrawals; exact-list/body/group binding decides choice validity. The runbook directs deployed swaps to publish cadence.

F8. Tier `better-than-training`: ledger schema `withdrawn_dilutors`, and dead-url-withdrawals (#551) design Binding decisions / Standing design. Withdrawals are permanent per network, not temporary cycle markers. The earlier design explicitly left verify/finalize synchronization unchanged and relied on predeploy reruns to cover actual bodies still linking a withdrawn previous choice. This fork must enforce that remaining output obligation.

## Pitfalls and removers

R1. A pending group masks an uncovered sibling page. Test coverage per `(site, slug, withdrawn_url)`, preserve legacy site-wide source semantics, and require an emitted actionable repair rather than merely a pending status somewhere in history.

R2. A rejected/null choice makes the run look resolved. Assess after apply has persisted rejection. No healthy replacement means no writer swap authority, so the residual body hit reaches the named opener halt.

R3. Plans or placement indexes say clean while prose still links the URL. Compare actual `bodyLinks` targets outside the generation-hash gate. Conversely, do not label a metadata-only leftover as an actual body link.

R4. A network halt suppresses repair brief emission. Use the late overlap-style ordering. Covered choice/swap repairs fail the gate and run normally; uncovered prerequisites produce the named halt after those repairs settle. Include unresolved rows/remedies in existing output so the condition is not hidden during that interval.

R5. A peer's pending idea suppresses the halt although this run cannot repair it. Only exempt actionable affected coverage. Read-only peers and deployed sites need the named existing workflow, with no peer artifact writes.

R6. A choice points to a second withdrawn URL, or its candidate list still requires a drain. Such work cannot exempt the page. Route through the existing opener/drain remedy, preserving the locked reservation rule that valid untainted choices stay fixed.

## Questions missing from the fork

Q1. Is there also a requirement to forbid withdrawn references in saved plans/placement indexes when every current body is clean? That is distinct from proving a page still links a withdrawn URL. Do not silently turn this body invariant into metadata cleanup or accept metadata as proof of body content.

Q2. Should a separate live-site audit inspect served deployed pages? This verifier reads local recorded content. The deployed remedy here follows the existing cadence workflow and does not introduce a crawler.
