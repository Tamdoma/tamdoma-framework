# Design: review-case-recorder

## Binding decisions, verbatim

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

This leaf owns Q2's prerequisite: case-directory seeding, seed-time hashes and expected-result assertions in `run-unit-outcome-proof.ts`, with today's stub seed as the first committed case. It launches no model call and carries no grant.

Exclusions: Q1 (phone cross-check) and G1 belong to `phone-chrome-fit`. The two fifteen-site cases, their recordings and G2 belong to `review-profile-teeth`. The phone-chrome, design-profiles, review-teeth and logo-favicon decisions do not apply here.

### Off route (chart)

- Restyling sites on older pinned renderers: simplify Q16 keeps recorded versions; the held sbb-scarsdale network gets the change only through an operator renderer upgrade.
- Calibrating or blocking on near-similarity: simplify Q11 needs operator-labelled pairs first.
- Wiring design-create-mockup or design-create-components into the blueprint.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: its product is proof machinery, so it is proven by one known-good case passing (criterion 2: the existing recording replays against the converted stub case) and one deliberate break failing (criterion 3: a changed expectation turns the replay red). Committed case directories are test input; the seeding, hashing and expected-result check are machinery and live only here. The existing recording is not re-recorded: criterion 2 proves its model-facing inputs are byte-identical, so the recorded-output rule keeps it valid. No paid call, no browser run.

## Leaf architecture

Owned surfaces:

- `.claude/workflow/scripts/run-unit-outcome-proof.ts`: the rendered-review kind (`seedRendered`, `seedDistAndBuild`, `seedCaptureTree`, `seedPriorReview`, `runKind`) reads a case directory; a `--case <dir>` argument selects it, `--dry-run` keeps working. The case directory's layout and the expected-result file shape are chosen by the plan, holding: reviewed site id, peer site ids (one to fourteen), per site dist pages, capture PNGs and measured JSON per (url_path, width, state), optional prior review, and the expected result (site `result`, and for a fail the P2 peer, page kind and region).
- Recording layout under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/`: one recording per case. Open for the plan: keep the existing recording at its path as the stub case, or move it under a case subdirectory and update every reader.
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` and stage 1 of `.claude/hooks/tests/unit-outcome-spine.test.ts`: replay each case's recording and check the recorded review result against the case's expected result.

Changed state and its consumers:

- Seeded files: `check-unit-outcome-proof.test.ts` verifies sha256 and byte length per seeded-file entry before materializing. That manifest is a post-run snapshot (`runKind` snapshots worker outputs too; the recorded `site-review.json` carries the review session id, not the seed's `unit-outcome-seed/<site>`). Criterion 2 compares the converted seeding with the original seeder's pre-launch inputs and keeps the post-run snapshot as recorded output (B).
- `unit-outcome-spine.test.ts` copies materialization from `check-unit-outcome-proof.test.ts`; both readers must follow any layout change.
- `evaluateAttempt` in `.claude/skills/_shared/scripts/unit-outcomes.ts` is unchanged and still decides unit dispositions; the expected-result check is added beside it, not inside it.
- Peer count: the rendered-review batch cap is ten units; a case reviews one unit and passes peers as comparison manifests, so fourteen peers do not exceed the cap. Open for the plan: confirm `prepare-rendered-review.ts` and the review handoff accept fourteen peer manifests for one unit.

Exclusions: no rubric, capture, renderer or verify change. No new recording.
