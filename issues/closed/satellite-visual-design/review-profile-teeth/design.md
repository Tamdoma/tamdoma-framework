# Design: review-profile-teeth

## Binding decisions, verbatim

### Review teeth ([fork](../../../chart/satellite-visual-design/forks/review-teeth.md))

A's pick (autopilot, 2026-10-21): `1b` in C's shape. A changed from its map pick 1a after C's rebuttal.

- Layer 1, pool time (design-profiles leaf): pairwise checks over the profile pool and the contact sheet. No unique-heading-family invariant.
- Layer 2, network review, measured: new computed-style fields (heading and body family, spacing and radius) compared by exact value with the site's recorded profile. A mismatch is a renderer defect and halts like `module_defect`.
- Layer 3, network review, judged: the reviewer may fail a pair of sites it names, with page, region and both capture paths. The finding is an `assignment` finding carrying `profile`. The occupancy-aware spreader picks the replacement profile. The reviewer only fails. `apply-review-repair.ts` and the review records gain `profile`.
- Bound: one judgment repair round per site per review cycle, then the operator decides at the human gate.
- No standalone per-site plainness verdict. Single-site finish fails only on concrete named defects through existing routes. Plainness is handled at pool acceptance.
- Rejected 1a: pool checks cannot see per-site rendering. Rejected 1c: simplify Q11 unmet, no labelled pairs, `network-near-similarity.ts` scores DOM structure, not look.
- Standing dissent: B wants a per-site quality verdict for an unfinished site with no similar peer.

### Review proof ([fork](../../../chart/satellite-visual-design/forks/review-proof.md))

A's pick (autopilot, 2026-10-21): `1a 2a`.

- Q1 1a: rubric plus a deterministic cross-check in `verify-rendered-review.ts`. A measured phone header or menu-close failure must appear as a P1 fail on the exact (url_path, width, state), else verify halts naming the tuple. Missing new fields halt naming recapture, never skip. One direction only: a model fail where measured passes does not halt. The rubric states the checker's rule, with an agreement test over shared cases and a test that a false-pass review over failing measured evidence is refused. The capture fields land before the cross-check, in the same leaf. Rejected 1b: one recorded response proves one response.
- Q2 2a: a prerequisite leaf extends `run-unit-outcome-proof.ts` so the rendered-review kind seeds from a committed case directory (one reviewed site plus up to fourteen peer manifests), computes hashes from the case files at seed time, and asserts each case's expected result down to the named P2 pair, page kind and region. The existing stub seed becomes the first committed case. Proof: the existing recording replays against its case and passes, and a changed expectation fails.
- The review-teeth leaf commits two real-capture cases at fifteen-site scale: a distinct network that passes, and a network with one pair of distinct recorded profile and module ids whose pages look alike, which fails on that named pair. P1 stays healthy in both. Peers beyond the judged pair carry only the compared kinds (home plus one shared kind) at the widths P2 reads. Borderline pairs stay unproven and the report says so.
- Every leaf that changes a model-facing input of the rendered review (rubric, pin, case bytes, output contract) re-records the affected recordings under its own covering grant, including at rebase. Historical recordings are never hand-patched.
- Grant numbers: at most two attempts per case recording, stop on exhausted attempts, pin mismatch or residue, and never repeat a launch only to replace an unwanted verdict (B).
- Rejected 2b: whole-run blast radius, and forcing alike fights the spreader. Rejected 2c: ships a blocking judgment untested.
- Standing dissent: C would put the phone cross-check in a separate audit-skill leaf.

### Grants (approved by the operator 2026-10-21T20:41:06Z, verbatim "1 granted, 2 granted, you should be able to access those variables through bun, not directly, 3 granted | go", item 3; no dollar ceiling)

- Shared proof before handoff: one one-line `claude -p --output-format json --model claude-opus-5-5 --effort medium` call in a scratch dir with `ANTHROPIC_API_KEY` unset, recording CLI version, session id, `total_cost_usd` and scratch absence. It proves login and model access only. The recorder's own pin and tier checks prove slot dispatch. One call serves both leaves' `proofs`.
- G1 `phone-chrome-fit`: the operator's Claude Code login on this host, no API key; model `claude-opus-5-5/medium` only; operations the proof call plus `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review` over the committed stub case with its child launches and cleanup; at most 2 attempts per recording, a rebase re-record counts as a new recording under the same bound; ceiling 5 top-level sessions; stop on attempts used up, pin or tier mismatch, any wish to hand-patch a recording or weaken an assertion, or cleanup residue; lifetime ends when the leaf merges. No deploys, DNS, purchases or public effects.
- G2 `review-profile-teeth`: same identity, model, stop lines and lifetime; operations the proof call plus `run-unit-outcome-proof.ts` over three cases (the stub case re-record, the distinct fifteen-site case, the look-alike fifteen-site case) with child launches and cleanup; at most 2 attempts per case recording, rebase re-records under the same bound; ceiling 9 top-level sessions. The operator may add a dollar ceiling to either grant at approval.
- `review-case-recorder`, `design-profiles` and `header-mark` launch no paid model call and need no grant.

This leaf owns review-teeth layers 2 and 3, the bound and the repair route, review-proof Q2's two fifteen-site cases and their recordings, the stub case re-record for its rubric change, grant G2 and the chart spine.

Exclusions: layer 1 (pool checks, contact sheet) and the spreader belong to `design-profiles` (prerequisite); case seeding belongs to `review-case-recorder` (prerequisite); the phone cross-check and G1 belong to `phone-chrome-fit` (prerequisite, so this leaf records on its final rubric and measured shape) (C).

Correction appended 2026-10-21 (A's, under autopilot, after leaf review slots/leaf-review-B.md): the review-teeth bound "then the operator decides at the human gate" becomes a named halt at `network-review-verify` that keeps the failed review; no new gate disposition (B).

### Off route (chart)

- Restyling sites on older pinned renderers: simplify Q16 keeps recorded versions; the held sbb-scarsdale network gets the change only through an operator renderer upgrade.
- Calibrating or blocking on near-similarity: simplify Q11 needs operator-labelled pairs first.
- Wiring design-create-mockup or design-create-components into the blueprint.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: the judged P2 rule is a model-judged group check, so criterion 5 tests one known-acceptable and one known-unacceptable case at target size (one reviewed site plus fourteen peers) through real recordings under G2; borderline pairs stay unproven and the report says so. The look-alike case uses distinct recorded profile and module ids, so only the judged layer can fail it. Case captures come from the real renderer at this leaf's head through the existing capture path and are committed as test input; peers beyond the judged pair carry only the compared kinds (home plus one shared kind) at the widths P2 reads. The measured layer, parser refusal, repair and bound are proven at the script boundary with hand-written inputs. Never hand-patch a recording; a rebase onto a changed rubric re-records under the same bound.

## Grant G2 (approved)

Operator's Claude Code login on this host, no API key; model `claude-opus-5-5/medium` only; operations: `run-unit-outcome-proof.ts` over three cases (the stub case re-record, the distinct fifteen-site case, the look-alike fifteen-site case) with child launches and cleanup; at most 2 attempts per case recording, rebase re-records under the same bound; ceiling 9 top-level sessions; stop on attempts used up, pin or tier mismatch, any wish to hand-patch a recording or weaken an assertion, or cleanup residue; never repeat a launch only to replace an unwanted verdict; lifetime ends when the leaf merges. No deploys, DNS, purchases or public effects.

## Spine

Spine command: `bun run hooks:selftest`. This leaf adds the spine test under `.claude/hooks/tests/`.

| Stage | Owner leaf | Runs as |
|---|---|---|
| 1. Profile assignment and render of the case sites | review-profile-teeth (calls the design-profiles exports) | real (prerequisite code on main at this leaf's base) (A) |
| 2. Case captures and measured profile fields | review-profile-teeth | replay of the committed case files captured from the real renderer |
| 3. Rendered review | review-profile-teeth (recordings), review-case-recorder (seeding) | replay of the recorded real sessions |
| 4. Verify, measured-profile halt and profile repair through the spreader | review-profile-teeth, design-profiles (spreader) | real |

No stand-in is needed: both prerequisites land before this leaf. Rule owner: this leaf owns the judged P2 rule in both the rubric and the record parser.

## Leaf architecture

Owned surfaces:

- `.claude/skills/_shared/libraries/page-measure.mjs`: computed heading and body family, spacing and radius in default measured JSON.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`: the measured-profile comparison halts like `module_defect`; the bound (second judged fail per site per cycle stops for the operator).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` Step 3 P2: the judged named-pair rule.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` `ReviewFinding` `assignment` gains `profile`; the parser requires peer, page kind, region and both capture paths for a judged fail.
- `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts` `mergeRepairSlots` and `applyReviewRepair`: pass `profile` to the `design-profiles` spreader.
- Two fifteen-site case directories in the `review-case-recorder` layout and their recordings.

Changed state and its consumers:

- Default measured JSON gains fields: consumers are the review prep, the rubric and verify. Open for the plan: where the expected profile values are read (the site's assignment record and the frozen pool of its renderer version).
- `assignment` findings gain `profile`: consumers are `verify-rendered-review.ts` repair creation, `apply-review-repair.ts` and any reader of review records. A profile change makes peer reviews citing the old capture hash stale; open for the plan: confirm `reviewFreshness` marks them stale and the cycle re-reviews them.
- Bound state: the count of judged repair rounds per site per cycle must survive between review rounds. Open for the plan: where it is recorded (review envelope or ledger).
- Pinned renderers: the spreader reads the profile pool of the site's recorded renderer version (`resolveRendererVersion`); a site pinned to a version without profiles has no profile repair. Open for the plan: the named halt that directs the operator's renderer upgrade instead of a repair (A; related seed Tamdoma/tamdoma-framework#360, not in scope).
- Exhausted bound: verify halts with a named code and keeps the failed review; the blueprint repair gate (`satellite-network-v2.md` Close Branches: advance only on acceptance with an empty repairs list) must not read the halt as acceptance. Open for the plan: confirm the halt path through `advance-phase.ts` and the status report (B).

Exclusions: no standalone per-site plainness verdict; no near-similarity blocking (Q11); no pool checks.
