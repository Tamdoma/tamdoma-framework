# Review A: anchor-peer-charge

Base: `f6d78babaae90643224328b13a5a95ee9bab769d` · Reviewed head: `74100030397016249d5cb937e8e6c0f1c4bf9e5e` (plus test commit `b847331801`).

## Scope checked

Full diff: `network-plan.ts` (`assignSiteAnchors` + comments), `anchor-allocation.md` step 2, `network-plan.test.ts` (4 new cases, 1 rewritten, 1 e2e). Judged against brief criteria 1-4, the design's verbatim final shape, plan.md D1-D7, and report.md's recorded proof.

## Findings

### Fix

None.

### Nits

- N1: `peerCapacity` still counts `rank` and `footer` keys on every call although only `.home` is read after the fix. The two-line object literal is cheaper than a renamed `{home: 0}` counter and keeps the loop symmetric with `affectedCapacity` (which feeds the halt payload). No behavioral consequence today; a future reader may wonder. Deferred: no defect, the design kept the clause verbatim and narrowing the counter is unrequested cleanup.
- N2: criterion-2's recovery assertion checks the literals `anchor_distribution` and `affected`; it does not pin the exact recovery sentence ("change anchor_distribution or the affected set"), so a garbled wording containing both tokens would still pass. Deferred: the design locks only that the message names the recovery, not its wording; pinning exact halt prose is wording coupling the check rules treat as a Nit anyway.
- N3: `partialLeft` tokens beyond `homes.length` are silently discarded (pre-existing slice behavior, unchanged by this diff — the old code discarded via subtraction instead). Deferred: discarding already happened under the old charge; criterion 3's "plans without halting" outcome is what the brief names and it holds.
- N4: the e2e `publishAll` + snapshot rewrite test mutates the snapshot's link-plan to `exact_match`, so it proves the drift-compare trips for any anchor divergence rather than specifically the double-charged anchor. Deferred: deriving the pre-change allocator's actual emitted anchor inside the fixed suite is not expressible without re-implementing the bug; the fixture documents the drift mechanism the design question asked about, on the real `checkDrift` path.

## Verified evidence

- Design verbatim shape satisfied: peerCapacity subtractions deleted in `poolLeft`/`partialLeft`/`brandedLeft`; `peerCapacity.home === 0` clause kept; rank/footer halts gained the `change anchor_distribution or the affected set` recovery; `partial_match needs a home site` and `exact_match has no placement` unchanged; fallback test rewritten to assert counts and valid placement; comment + `anchor-allocation.md` edited in the same diff.
- Red-before/green-after recorded: `anchor-criteria-red` / `t1-red-reverified` (exit 1 on base) vs `anchor-criteria-green2` / `anchor-criteria-head` (exit 0); deliberate breaks `partial-home-clause-break` and `plan-drift-q1-break` each exit 1; all kept via run-check logs.
- Suite: 290 pass / 0 fail across 13 files on head (`skill-suite-head`); `akrogon verify` green on `74100030` (receipt `verify leaf 74100030...: green`).
- Docs: `anchor-allocation.md` is the only doc describing the peer charge; updated in the same commit. No `AREA.md` files affected; no stale pointers. Function comment rewritten to match the new charge rule.
- Test-Change trailer present on `b84733180` naming the added cases and the rewrite; product commit carries no test-file change needing one.
- `plan.md` serial-solo wave matches the actual run; report.md links every criterion to its log names; known PLAN_DRIFT limitation preserved honestly.
- Grants: none required; no paid or live operations; no env.
- Lesson check: LESSONS.md 245 (drift-locked plan values) — the leaf relies on that lock rather than weakening it; consistent, no conflict.

## Verdict

ready — all four done-criteria proven red-before/green-after on the committed head, design's locked shape implemented verbatim, docs updated, verify green, PLAN_DRIFT open question answered and recorded as a limitation.
