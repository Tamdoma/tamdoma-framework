# Implementation report — verify-reviews-repairs

Base: 7addeb478897 (origin/main at the implement-end rebase; opening base was d5231e375c88)
Committed head: fe13501c0b8f3109240a8d3c1d59381525493de1
Mode: subagents, 6 units in 3 waves (U5 completed by a revised-brief worker U5b after its mismatch return).

## Changed files and reasons

Production surfaces:
- `.claude/hooks/infrastructure/phase-actor.ts` — D1: reviews_with (lowercased) and reviews_route (verbatim) parsed; admission and route resolution; refusal fragment composition.
- `.claude/schemas/blueprint.schema.yaml` — D2: both keys declared optional; version bumped to 1.0.6 under the schema-version-bumps guard (see mismatch resolutions).
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — content-verify declares reviews_with: write-review-copy, reviews_route: satellite; Close Branches sentence.
- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` — copy_findings no-restore rule.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — D4 halt VERIFY_COPY_REVIEW_DUE after networkTextFindings before loadCopyCycle; D5 copy_findings structured items in page repair briefs; loadCopyCycle no longer writes the fresh cycle eagerly (a pre-verdict halt leaves no copy state file).
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` — D5 optional copy_findings field.
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — D6 review-due step: dispatch write-review-copy scoped to the printed unit_ids inside content-verify, then rerun the gate.
- `.claude/workflow/scripts/advance-phase.ts` — D7: checkGateRule refuses while a reviews_with record opened this entry is unfinished, with the latest-record branch's hints; repairAcceptedByGateRerun filters postClose to the gate skill before the every test.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — D8: sole creator of the empty 00-network/copy-review.json.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — D9: SATELLITE_COPY_REVIEW_DUE halt beside assertBodyBindings before any write.
- `.claude/workflow/scripts/lib/skipped-review-seal.ts` — D10: the skip-seal helper through the real record/check/log/seal CLIs; forwards COPY_REVIEW_SEALED/COPY_REVIEW_NO_RECORD to caller stdout; record/check steps run only when a record exists (no-record networks keep their route, lock 8a).
- `.claude/workflow/scripts/record-fixture-weave.ts`, `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, `record-satellite-write-stage.ts` — D11 harness insertions; record-fixture-weave also seeds writer body drafts through rebuildSessionBodies so the review lane's scan sees bodies.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — D12: the repair round drives failed gate-1, repair, finalize rerun, halted gate-2 (no receipt), the write-review-copy re-review session with unit_ids parsed off the halt, accepted gate-3. No skip seal — the live replay carries the real review.
- `.claude/workflow/scripts/check-satellite-live-replay.ts` — D13: checkRepairRound pins the nine-tag sequence verbatim and requires the session between gate-2's failure and gate-3 to resolve to write-review-copy; checkGates unchanged at exactly three receipt gates.

Test and fixture surfaces: the red-first criterion tests of the planning pass plus A's corrections: the R2 fixture's unrepairable finding replaced with a repairable chrome_copy_repeat; the content-run baseline fixture gains the additive copy-review.json creation bytes; the evidence-restamp consistency fix in fixture-weave-recorder-repair's normalizeRecordedAttribution (harness-internal, no expectation touched); seal insertions in client-voice-spine, verify-network's chain test (with evidence synthesis for grafted pages), content-batch-negative's clean-lane flow, one-client-link-e2e-runner (plus its writer-stand-in draft path repair); schema-pin bumps in validate-yaml-frontmatter and phase-decomposition-rules. Every test-touching commit carries its Test-Change trailer.

## Commands run with results

Red evidence (plan pass): ten check-red-*.log captures in this folder, each red for the designed reason.

Worker proofs (all exit 0 unless noted):
- U1: check-u1-phase-actor-1795573082259-3748657.log (43/43), check-u1-yaml-1795573111742-3764202.log (22/22), check-u1-handoff-schema-1795573118925-3764978.log (307/307), check-u1-inject-1795573127511-3765359.log (48/48), check-u1-pin-1795573112626-3764283.log (frontmatter PASS lines; log truncated mid-run, re-proven green on the leaf: check-leaf-pin-1795579162615-2432218.log).
- U2: check-u2-verify-1795574130784-111950.log (196 pass / 1 fail — the R2 mismatch below, fixed by A).
- U3: check-u3-advance-1795573635619-4136185.log (139/139).
- U4: check-u4-prep-1795574524844-258720.log (62 pass / 1 fail — baseline mismatch, fixed by A), check-u4-render-1795574645120-271904.log (24/24), check-u4-typecheck-1795575105175-699464.log.
- U6: check-u6-checker-1795575748168-1104733.log (26/26).
- U5b: check-u5b-recorder-1795578952189-2377268.log (12/12, COPY_REVIEW_SEALED proven), check-u5b-spine-1795578929282-2377273.log, check-u5b-verify-1795578920827-2377276.log, check-u5b-prep-1795578989026-2394903.log, check-u5b-render-1795579026582-2394906.log, check-u5b-editorial-1795578954516-2388231.log, check-u5b-batchneg-1795578953314-2388227.log, check-u5b-onelink-1795578971117-2388234.log, check-u5b-typecheck-1795578983921-2393665.log, sweeps green.

A's leaf-tree proofs on the committed head, all exit 0: check-leaf-recorder, check-leaf-verify-network, check-leaf-advance, check-leaf-phase-actor, check-leaf-yaml, check-leaf-handoff-schema, check-leaf-inject, check-leaf-pin, check-leaf-prep, check-leaf-render, check-leaf-livechecker, check-leaf-spine, check-leaf-editorial, check-leaf-batchneg, check-leaf-onelink, check-leaf-weave-recorder, check-leaf-write-stage, check-leaf-typecheck, check-bump-yaml2, check-schema-bumps (logs in this folder). akrogon guard own-modules exit 0.

Final gate: `akrogon verify` on committed head fe13501c0b — green ("verify leaf fe13501c0b8f3109240a8d3c1d59381525493de1: green"; check-cheap log in this folder). Wall time: the verify run ~35 minutes across two runs (first red on the schema-bump lane, then green).

## Mismatch resolutions during the pass

1. U3/brief contradiction: the creation commit lacked the reviews_with parse (owned by concurrent U1). Resolved by rebasing the worker onto U1's landed commit — no interface duplicated.
2. U2 R2 test defect (mine at plan time): the corrupt page file plants page_unreadable, the declared UnrepairableCode — the exit-0 buckets-first leg is unreachable with it. A's exception-1 test correction: replaced with a repairable chrome_copy_repeat, trailer cited, leaf file green.
3. U4 baseline fixture: the settled-run tree necessarily gains the additive copy-review.json creation bytes; the fixture comment forbids re-recording, not additions. Added the one file, byte-identical, suite green.
4. U5 helper defect: HELPER_ROOT one segment short — fixed directly by A (leaf owner), then U5 relaunched under the revised brief.
5. U5 brief defects: three of the six design-named test files do not exist; the real prep-then-verify set was established empirically by sweep (editorial-identity-e2e, content-batch-negative, one-client-link-e2e-runner, client-voice-spine, verify-network chain test). Insertion rule unchanged. Recorded in plan.md implementation notes.
6. Seal evidence consistency: the harness fixture's normalizeRecordedAttribution restamped bodies/manifest but not evidence — repaired harness-internally; the seal's proof chain was never weakened. The helper's record/check steps skip when no record exists, matching the seal CLI's own no-record route.
7. Schema version: test:schema-version-bumps mechanically refuses content change without a bump; bumped 1.0.6 with the fixture pins. The design's no-bump reasoning was consumer harm; the bump creates none (rejection is version-independent, older blueprints validate in legacy mode as before). Recorded in plan.md implementation notes as a refinement, never a locked-decision change in substance.

## Done-criterion proof map

1. reviews_with/reviews_route keys + admission + route + refusal: leaf-phase-actor, leaf-yaml, leaf-handoff-schema, leaf-inject, leaf-pin — all green.
2. verify gate halts VERIFY_COPY_REVIEW_DUE exactly when due and buckets empty, verdict gate untouched otherwise: leaf-verify-network (R1/R2) — green.
3. content-verify close refused while the review is unfinished; the review never breaks the repair rerun's envelope test: leaf-advance — green. Live chain shape: leaf-livechecker — green.
4. copy_findings structured items in repair briefs: leaf-verify-network (R3) — green.
5. prepare-briefs sole creator; render halts SATELLITE_COPY_REVIEW_DUE before any write: leaf-prep, leaf-render — green.
6. Skip seals through the real CLIs: leaf-recorder (COPY_REVIEW_SEALED proven), sweeps — green. Lane rule present in lanes/satellite.md (step contract).

## Known limitations

- The lane restore rule (D16) is the reviewing model's choice, unproven until the next live-replay recording — operator debt per the design's gating proof.
- The live-replay driver's round code (U6) has no live execution proof in this leaf — proof is the diff plus the offline checker, per the design.
- The reseal in verify-network's graft covers scaffold filler pages — inherent to the whole-lane skip-seal semantics.
- editorial-identity-e2e carries no seal deliberately: its verify emits findings and never enters the judgment path, so the review-due halt is unreachable (negative-rule judgment).

## Unverified criteria

None red. Model-choice items noted above carry no deterministic proof by design.

## check.fix round 1 (2026-11-25)

Slot B's initial review returned `fix` with F1–F7; B repaired F4–F7 in `check.repair` (commits `f39238a719`–`df154f1117`, documented in review-B.md) and handed F1–F3 to A. A authored red checker tests first (commit `5e559e7c76`), then delegated two parallel units:

- **U7** (commit `4a275dc61a`, cherry-picked from worker `04b847263a`): the live-replay driver gained `runJudgedGatePhase` for gate-3 — the first spawn exits `COPY_VERDICT_MISSING`/`STALE` after the re-review reseals the record, one `write-satellite-content` judgment session (recorder-shaped handoff, verify.md step-3 objective) writes the verdict bound to the current evidence inside the gate-3 dispatch window, and the single respawn accepts; a `findings` verdict or a second verdict-condition exit fails loudly. The checker pins the ten-tag sequence, validates the re-review handoff's `inputs.unit_ids` equals exactly the faulted page (`re-review-unscoped`), pins the judgment session's skill to `write-satellite-content`, and requires a `completed` event for the accepted content-verify gate. One brief mis-statement noted by the worker (judgment sits at event index 8, not 7) — the ordering requirement the brief pinned was correct and is what the tests encode. Proof: `check leaf-livechecker: 0` (28/28).
- **U8** (commits `eada1358cb` test-first red + `d98c750a51` product, cherry-picked from worker `b16d08e1eb`/`1118722fa4`): the fixture-weave recorder reseals skipped reviews between `runRepairWave` and the verify rerun, so repair-rewritten bodies re-enter the record through the real seal proof chain (per-round label `weave-repair-<n>`; idempotent merge semantics). The new real-verify test plants a deterministic `body_h1` defect line in the named page through the batch mock, clears exactly those bytes in the repair-session mock, and proves three `COPY_RESEALED`-line shape (baseline, weave-verify, post-repair) plus acceptance after 3 gate rounds with real verify-network end to end. Red-first evidence: `check red-verify-copy-review-due: 1 /tmp/u8-red-full.log` (worker-kept) — the unmodified recorder died at `VERIFY_COPY_REVIEW_DUE: site-3/our-story` in `runVerifyRound`.

A-tree proofs on the committed head: `check leaf-livechecker: 0`, `check leaf-weave-recorder: 0` (13/13), `check leaf-neighbor-batch: 0`, `check leaf-neighbor-cases: 0`, `check leaf-write-stage: 0`, `check leaf-typecheck: 0` — logs under `implementation/`. `akrogon verify` on `4a275dc61a40d937252b5d8b57c86a5b186b422c`: **green**.

### Known-limitation updates

- The gate-3 judgment window shares the U6/driver caveat: no live execution proof until the next recording — proof is the offline checker shape plus the frozen-test sequence, per the design's driver exception.
- The recorder's post-repair reseal is harness policy identical in kind to the initial skip seal: a real operator run would re-review instead.

## check.fix round 2 (2026-11-25)

Slot B's re-check of round 1 resolved F1–F7 (with independent deliberate-break validations of the F2 recorder red and the F3 scope check — logs under `implementation/check-slot-b-recheck-*`) and found one new defect, handed to A:

- **U9 (F8)** (commits `21c8635d9b` test-first red + `4445db18b0` product, cherry-picked from worker `a5eee93bd7`/`ab425159cb`): `runJudgedGatePhase`'s respawn inherited the pre-judgment `openedAt`, so the accepted gate-3 dispatch record was older than the judgment handoff's live-table record and the real phase close refused `--gate-handoff … content-verify-gate-3.json is not the latest-opened record`. The rerun now re-stamps its opening strictly after every live dispatch record (`Math.max(Date.now(), max(opened_at)+1)`) — a timestamp repair only; handoff, events and the gate-1/gate-2/halted paths are untouched, and the frozen checker sequence stays satisfied. Red-first proof in the new `.claude/hooks/tests/satellite-live-replay-judged-gate.test.ts`: a real executable gate-script fixture mirrors the verdict-missing-then-accept sequence, the judge callback writes the judgment handoff and merges its dispatch record into the consumer's live `.hook-state.json`, and the real spawned `advance-phase.ts` CLI on a genuinely entered content-verify workspace refused byte-identically to B's diagnostic before the fix and advances to `network-photo-gate` after it.

A-tree proofs on the committed head: `check leaf-judged-gate: 0`, `check leaf-livechecker: 0` (28/28), `check leaf-batch-phase: 0` (15/15), `check leaf-typecheck: 0` — logs under `implementation/`. `akrogon verify` on `4445db18b058e044c78951f20c0b5639d356c3a1`: **green**.
