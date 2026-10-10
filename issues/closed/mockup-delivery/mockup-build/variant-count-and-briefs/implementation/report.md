# Implementation report: variant-count-and-briefs (pass 1, slot A)

Base: `0b980618412a2ebfcf487598b5076bba53050d0c` (AKROGON_BASE).
Head: `52db9f71c` (branch `variant-count-and-briefs`, worktree
`/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/variant-count-and-briefs`).
Status: implement incomplete — blocked on one-time operator trust for the
dedicated proof consumer (see Blocker). All cheap proofs green; targeted
recording banked; walks unrecorded.

## Changed files and reasons

Worker-landed (reviewed this pass, no changes needed):
- `013ee2e07` U2 planner contract: `variant-planner.md` manifest
  (`variant_count`/`supplied_briefs`), Steps 1/8/9/11, route-based handoff
  example; `verify-variant-plan.ts` count/source/supplied checks;
  5 new + 18 updated fixtures; SKILL.md catalog row.
- `ed2b4c468` U3 mini-blueprint: Design Request Walk + fixed Output Convention.
- `79b1e68ea` U4 targeted: `at_most_one` reference + Step 7 post-edit
  obligations; SKILL.md Final Verification sentence.
- `4a65e0f27` U1 validator (in-lane): `minimum`/`nonempty`/`default`/
  `max_items_from` + new schema test file.

Lane fixes this pass (slow-run findings):
- `5111a3a3b` validator compares canonical blueprint identity (bare name,
  qualified name, repo path all resolve to the blueprint file) instead of
  string equality. Without it, planner-written path-form manifests make
  batch-lane emit batch handoffs the pretool refuses (`handoff-blueprint-
  mismatch`), which killed two walk recordings at batch dispatch. Genuinely
  different or unresolvable values still refuse (5 new tests).
- `f847bf24e` runner pins worker effort from the batch-slot-pool group for
  the pinned model. The model-only pin produced `claude-sonnet-5-5/medium`,
  which matches no pool group and blocked the same batch dispatch.
- `dd2fbd786` runner waits for 60s consumer idleness before rebuilding and
  fails fast when our seeded workspace is wiped mid-run.
- `e7dbe66f6` runner + checker use dedicated
  `.temp/proof-34b/consumer-variant-count` instead of the shared consumer.
- `4f07aa019` banked targeted recording (criterion 5).
- `52db9f71c` Test-Change trailer commit for the 18 touched fixtures.

## Commands run with results

- `bun run hooks:parity` — 23 pass, 0 fail.
- `bun run contracts:verify` — ok (only pre-existing backlink-portfolio warns).
- `bun run hooks:selftest` — 2450 pass, 2 todo, 0 fail (102s). Includes 12
  variant-input schema cases, 5 canonical-identity cases, variant-plan
  self-test (23 fixtures: 8 pass, 15 fail-as-expected), selection tests.
- `bun run test:variant-plan` — self-test table green + 5 runner tests pass.
- `bun test .../selection*` — 17 pass (criterion 6 writer intact).
- Doc gate criterion 7: `variant-planner.md` mentions removed fields only in
  a prose "blocked — never write them" note; mini-blueprint has only the
  legal `deliverable_paths` input key. No `subroutines`/`deliverable_path`
  fields in examples.
- `check-variant-count-proofs.ts --recording <committed recordings>` —
  `PASS targeted`; walks correctly FAIL as not yet recorded (exit 1).

Slow runs (wall time):
- targeted record: idle-wait ~3 min (deferred through a foreign capture)
  + rebuild ~2 min + case 29s. `PASS targeted`, evidence committed.
- one-design attempts (3): 08:19 run stuck at batch dispatch (pretool block,
  then foreign wipe 08:53); 08:45 run same batch block (found cause in batch
  session transcript); 09:30 run wiped mid-batch by a foreign consumer
  rebuild 09:51. Each prep phase passed (explicit count_source, supplied
  provenance + verbatim spec verified in staged evidence before the wipe).
- No in-branch product changes remain unverified; blocked checks: full
  three-case replay + `check.review` move, both gated on the blocker.

## Known limitations

- Verbatim check is substring (`includes`) per the U2 brief, not the plan
  parenthetical's byte-prefix-after-header. Satisfies "contains verbatim".
- `consumer-variant-count` needs one-time operator trust (the blocker).
- Shared `.temp/proof-34b/consumer` is unusable for multi-session walks
  while sibling lanes rebuild it without the flock (3 wipes observed);
  the dedicated path removes the contention.

## Unverified criteria

- 1, 3 (one-design walk), 4 (mini-blueprint walk): unrecorded — blocked.
- 2 (refusals/default), 2/3 (plan shape), 5-targeted, 6, 7: verified above.

## Blocker (operator-only)

- Input: trust-store consent for path
  `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-variant-count`
  (`~/.claude.json` projects[] `hasTrustDialogAccepted`).
- Attempted operation:
  `bun .claude/workflow/scripts/check-variant-count-proofs.ts --record`
  (walks one-design, mini-blueprint) from the leaf worktree HEAD.
- Identity reference: leaf `variant-count-and-briefs` slot A; consent is
  read by `checkConsumerTrust` in
  `.claude/workflow/scripts/lib/context-acceptance-consumer.ts`, which never
  writes the store.
- Error: `consumer-trust: ... is not trusted (projects[] entry missing ...)`.
  Wiring verified: both scripts derive the dedicated path and stop exactly
  at the trust check. Self-granting the entry would forge operator consent;
  not done.
- Owner: operator. Next action: grant trust once, then re-prompt this same
  implement pass to record the two walks (~2h), replay, and move to
  check.review. Resume: `check-variant-count-proofs.ts --record` rebuilds
  the dedicated consumer, records all three cases (targeted re-records in
  ~1 min), copies evidence to recordings, replays.

Exact operator action:
1. `mkdir -p /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-variant-count`
2. `cd` there, run `claude`, accept the workspace trust dialog, exit.
3. Re-prompt: `implement-issue variant-count-and-briefs slot=A
   phase=implement
   leaf=/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-delivery/mockup-build/variant-count-and-briefs`

## Pass 2 (slot A, 2026-10-08 ~15:16 CEST)

Found: phase reset to implement; operator created
`.temp/proof-34b/consumer-variant-count/` (empty, 15:09) but the trust entry
is still absent — `hasTrustDialogAccepted` has no
`consumer-variant-count` key in `~/.claude.json`, and no live session is
accepting it. The mkdir alone does not grant trust; the builder refuses
before touching the folder, so no recording was attempted and nothing else
changed (HEAD still `52db9f71c`; pass-1 evidence stands).

Blocker persists (operator-only): same input/operation/identity/error/owner
as pass 1. Verify with:
`bun -e 'const j=JSON.parse(require("fs").readFileSync(process.env.HOME+"/.claude.json","utf8"));console.log(j.projects["/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-variant-count"]?.hasTrustDialogAccepted===true?"TRUSTED":"MISSING")'`

Exact operator action (interactive terminal, ~60s):
1. `cd /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-variant-count && claude`
2. Accept the workspace trust dialog, then exit the session.
3. Re-run the verify command above (expect `TRUSTED`), then re-prompt the
   same implement-issue pass to record the two walks.

## Pass 3 (slot A, 2026-10-08 afternoon) — complete

Trust granted for `consumer-variant-count`; recorded all three cases on
the dedicated consumer at final HEAD. Replay: PASS × 3 (exit 0).

Lane fixes this pass (each blocked a done-criterion walk, each minimal
and tested; details in plan.md Implementation notes):
- `056d05aa6` spec-path allowlist admits `unit-specs/_variant-assignments.yaml`
  and markdown unit specs (Write-tool planners were blocked; Bash-heredoc
  planners masked it). Tests in batch-assignment-staging.test.ts.
- `0d2b87d25` batch-lane emits qualified blueprint names (manifest path form
  broke phase-sequence declaration checks on every batch dispatch). Test in
  batch-scripts.test.ts.
- `887d45a20` runner advances walk state between phases (phase-sequence
  blocks multi-jump advances) and pins workers before batch-lane create.
- `a84cd6a33` dispatch sessions read prior logs first (pending-log blocks);
  fallback collector pairs strictly on posttool agentId.
- `699530fcd` session-trace skips receipt-less pretools after a 5-minute
  posttool grace (subagentstop keeps the long wait); zero collected still
  throws.
- `3808747a2` checker judges the review summary (`accepted`, no P1 fail)
  and coverage substance (`result: DONE` + `coverage: complete`).
- `3b299898b` checker parses variant rows by the assignments `id` key.
- `8073aa581` supplied specs end with a Hard requirements appendix
  (verbatim requirement texts — workers are isolated from the assignments
  file, so two reviews failed P1 on the dropped CTA); proof seeds a brand
  logo, snapshots staged assets, checker requires ≥1.
- `713afb387` committed recordings (all replay PASS).

Slow-run wall times: one-design ~8 min, mini-blueprint ~45 min, targeted
~2 min per successful record (plus ~60s idle-wait and ~2 min consumer
rebuild each). Two one-design attempts failed P1 on the missing CTA
before the appendix fix; the passing run shows the appendix working
(`accepted: true`, CTA present).

Final verification at HEAD `713afb387`:
- `bun run hooks:selftest` — 2454 pass, 0 fail (replay test runs, no skip).
- `bun run hooks:parity` — 23 pass. `bun run contracts:verify` — ok.
- `bun run test:variant-plan` — green. Test-Change citations complete.
- Worktree clean, no `issues/` files on the branch.

Known limitations: verbatim check is substring per the U2 brief (see pass
1). No unverified criteria remain.

## check.fix (slot A) — B F3 conflict proof + B F2 targeted refresh

Repaired only the two `Handed to A` items from B's check.repair entry.
Before: `9d5cffccd` (B repair head). After: `e051a5107`.

- `9f011faa8` proof code: runner `conflict` case (prep-only run with a
  brief contradicting req-1), checker conflict branch (explicit count,
  supplied provenance/sha/verbatim, `conflicts[]` row naming the variant
  and requirement with a note, prep log naming the conflict and the
  requirement id, Sonnet child), replay suite covers the 4th case plus a
  stripped-report negative.
- `e051a5107` recordings: new conflict evidence (real planner run:
  `conflicts[{variant-01, req-1, note}]` in assignments, Conflict report
  section in prep log, brief verbatim) and targeted re-recorded at
  current instructions per the design re-record rule. Walks untouched
  (no instruction change on their paths); all prior evidence replays.

Deliberate-break proof (scratch copies; committed evidence untouched):
stripped `conflicts[]` replays `FAIL conflict: no conflicts[] row
recorded in assignments` (exit 1); scrubbed prep log replays
`FAIL conflict: prep log reports no conflict` (exit 1). The stripped
negative also runs in every selftest.

Wall time: conflict record ~6 min (prep session), targeted re-record ~2
min, replay seconds.

Final verification at `e051a5107`: replay PASS × 4 (exit 0);
`hooks:selftest` 2459 pass / 0 fail (169 files, incl. new negative);
`hooks:parity` 23 pass; `contracts:verify` ok; `test:variant-plan`
green; `test_changed` green. Worktree clean, no `issues/` files on the
branch, Test-Change citations complete (added: variant-count-proofs
reporter case). No unverified criteria remain.
