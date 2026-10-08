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
