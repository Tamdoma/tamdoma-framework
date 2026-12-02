# Review A — emdash-directory-lane, check.review round 1

Base `65252910b1401ad454748848f19d08976e62110c`, reviewed head `faa0defa49` (content-identical tree to `4a5f0c4bca`, plus a trailer-only empty commit). 10 commits, 38 files, +379/−306. Paid sessions observed: none; budget n 0/m 0 respected. No covered operations launched by this seat.

## Verdict: nits

All five done-criteria carry green proof on the final tree. Every Fix-class question this seat opened resolved as correct-or-non-material. Findings below are Nits; none blocks.

## Criterion verification

- **C1 wiring** — green on the final content: `check-u4-wiring-p1` ran after the last test-input change (`68d587613d`), and the leaf-scope akrogon verify receipt `f5df6313-…` on tree `a205bf62cc…` (== HEAD tree, verified) includes a green cheap lane, which contains `test:wiring-checks`. The shape pin's `--parallel` relaxation is matched by the script-edit commit. Coverage enumeration asserts all 60 files map to exactly `['test:emdash-conversion']`; live tree count confirmed.
- **C2 deliberate break** — `check-u4-deliberate-break` log: `$ bun test --isolate ./.claude/skills/dev-build-emdash/test/` (the real final script body, no parallel flag), 738 pass / exactly 1 fail — the planted file, across 61 files. Proof holds. The planted file was uncommitted rather than committed as the plan parenthetically described; bun discovery does not care about git state, so the difference is not material.
- **C3 directory green incl. spine + rerun resolution** — `check-u4-directory-p1` (started after the final test-input commit): 738 pass / 0 fail / 60 files / 1834.8 s, spine file pass lines present (`spine runs four stages with real and recorded modes … [113–130 s]`). The deliberate-break log independently shows all 738 real tests passing inside an invocation of the **final script shape**. Rerun resolution proven against the live script (`-t ^ungrouped pages…` executed green; `u4-rerun-resolution` check exit 0).
- **C4 labels** — `check-u4-acceptance-final` exit 0 (3 pass) after final edits. Live catalogs verified this review: en `content: Content`, hr `content: Sadržaj`, options lowercase verbatim in both. The derivation no longer prefers seed copies for field/block/kind; collection labels staying seed-first matches conversion's route-family derivation (worker evidence, confirmed in the diff). Deleted synthetic `posebna` case is a shape conversion never emits (`build-seed` emits only the two catalog keys) — delete-a-false-expectation with real source cited.
- **C5 import settlement** — case + skip branch deleted citing `9f5542c5bc`; the mechanism is real (fill round-trip PUTs/PATCHes attribute a revision per routed entry to the dev user, so every export carries ≥1 principal). The unconditional mapped analyze is correct and vacuously safe even in a hypothetical zero-principal package. `check-u4-import-final` exit 0 (8 pass).

## Docs review

`kit/quickref.md` line 13 updated (the only in-repo doc naming `--self-test` for this script). Grep over `.claude`, `docs/`, `.github/` finds no remaining reference to any of the six deleted scripts. No AREA.md files are in the diff; no other documented behavior changed by this leaf. One line: no further documented behavior changed.

## Nits

- **N1 — `fill-local.ts` is a product script outside the leaf's listed owned surfaces, landed without the design's stop.** The placeholder write is minimal, absence-only and behavior-neutral at steady state (real content unconditionally overwrites it before build/production), and the invariant argument is sound (generated routes statically import the file; its content only exists after fill's round-trips). But the design's stop rule covered collisions needing a product change, this was a latent race rather than a collision, and the evidence chain tying it to the v1 failure is muddy: the vite ENOENT/ENOTEMPTY errors quoted in the commit appear in the BROKEN-SEED negative test's dev.log, and v1's actual failure surfaced as `fill-local` exit 1, consistent with the 240 s boot deadline under load. Why deferred: the change is correct and small, the lane is green, and reverting it now would cost more than the question is worth. Promoted to a Fix if: a run shows the placeholder masking a real fill failure (a crashed fill leaving a bootable but stale project), or the reviewer of record judges the scope deviation itself blocking.
- **N2 — the `/tmp` measurement and full-verify logs the report cites are garbage-collected.** Parallel-shape data (503/994/1835 s) and the v5/v6/v7 lane-green claims now rest on report text, one commit body, and `issues/verify-runs.jsonl` alone. All criterion proofs themselves live in the leaf folder, so nothing material to correctness is lost. Promoted to a Fix if: the parallel-drop decision is ever re-litigated.
- **N3 — plan.md's `## Implementation notes` was never appended for the parallel drop**, though D1's locked-decisions rule contemplates the replacement being recorded there. The information exists in full in report.md and the commit body, so the gap is cosmetic process, not missing evidence.
- **N4 — `served-page-proof` poll floor 3→2 weakens an assertion whose justification comment doesn't fully close.** The comment describes scheduling starvation generally but doesn't show the mock+proof path that yields a pass with exactly 2 polls. The assertion direction still passes green runs; nothing is mis-verified today. Promoted if a real run ever passes at 2 polls and the extra-poll behavior turns out to be the contract.
- **N5 — receipt self-test fail-cases assert `RECEIPT_*` codes via try/catch message containment** rather than a typed-error helper; already recorded as a known limitation in the worker handoff. Style only; coverage identical.
- **N6 — residual flake exposure stands**: satellite-chain `exit null` kills, selftest scratch tests, thin-build timeouts remain unowned in the flaky ledger, and the sequential lane adds ~30 min of wall to core. This leaf correctly leaves both alone (out of scope), but the merge-scope rerun machinery will be exercised by them on this leaf's land run.
- **N7 — `detachRm` can leave inert tmpdir residue** if the bun process exits before detached `rm` finishes (acknowledged in the helper contract). Scratch paths are unique `mkdtemp` dirs, so no cross-test interference is possible; the residue class is the pre-existing `/tmp/emdash-test-*` population.

## Notes for the merge seat

- The leaf-verify green receipt (`f5df6313-…`, leaf scope, tree `a205bf62cc…`) matches HEAD's tree exactly; no rerun needed for content.
- Merge-scope verify reruns up to 3 named failures per red command; the rerun-resolution proof on the live script is the leaf's direct evidence that mechanism works for this lane.
- A re-check after any repair should re-read `issues/verify-runs.jsonl` rather than `/tmp` for measurement rows (N2).
