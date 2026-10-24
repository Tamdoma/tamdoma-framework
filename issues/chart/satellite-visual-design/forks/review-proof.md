# Review proof

## Question

Q1. How are the phone chrome review rules (clipped phone header, menu close) from [phone-chrome](phone-chrome.md) made to bite?
- 1a Rubric plus a deterministic cross-check in `verify-rendered-review.ts`: a measured phone header or menu-close failure must appear as a P1 fail entry, else verify halts. Precedent: site-nav D9 (`verify-rendered-review.ts`, menu-open P1 entry check). The model writer states the checker's rule.
- 1b Rubric only. The model applies the rule from measured JSON as for today's Step 2 rules, proven by a recorded real review of one passing and one failing case.

Q2. How is the judged pairwise look-alike rule from [review-teeth](review-teeth.md) proven to fail a look-alike pair and pass a distinct pair?
- 2a A prerequisite leaf extends `run-unit-outcome-proof.ts` (rendered-review kind seeds stub 1x1 PNGs today) to seed a rendered-review case from a committed case directory (real dist, captures, measured JSON), proven by one known-good case passing and one deliberate break failing. The review-teeth leaf commits two real-capture pair cases (distinct and look-alike) and records one real review session for each under an operator grant.
- 2b Use the whole-run `run-satellite-live-replay.ts` on its fixture network, once with distinct profiles and once forced alike.
- 2c No real-call proof of the judgment. State it unproven and keep the rule's model behaviour checked only at the operator gate.

### Carries

- Standing design (`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`): recorded-output rule, fresh call only for a changed model-facing input under a covering grant, no leaf builds or extends its own proof machinery, model-judged group checks test one acceptable and one unacceptable case at target size.
- The rendered review rubric (`rendered-satellite-review.md`) is a model-facing input of `test-rendered-satellite-batch` (claude-opus-5-5 medium). Its committed recording `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/` (replayed by `check-unit-outcome-proof.test.ts`, re-recorded by `run-unit-outcome-proof.ts --kind rendered-review`) goes stale when the rubric changes.
- Sibling grant pattern for model recaptures: `issues/chart/satellite-page-structure/forks/writer-recordings.md` Taken.
- Locks: [phone-chrome](phone-chrome.md), [review-teeth](review-teeth.md), [design-profiles](design-profiles.md) Taken.

## Findings

Merged notes [review-proof-merged](../slots/review-proof-merged.md), rebuttals [B](../slots/review-proof-rebuttal-B.md) and [C](../slots/review-proof-rebuttal-C.md).

- `verify-rendered-review.ts:186-194` D9 checks only that a menu-open P1 entry exists. Verify reads the capture manifest only as bytes to hash (`:180-184`) (C).
- `run-unit-outcome-proof.ts:657-724` seeds stub 1x1 PNGs for one reviewed site and one peer. `runKind` (`:943-981`) checks dispositions and provenance, not the expected review result (B).
- A same-profile negative case tests the spread, not judgment, and can be failed from recorded ids alone (B, rebuttal; C withdrew it).
- P2 load is peer count: a two-site case does not prove judgment over a fifteen-site manifest set (B,C, rebuttals).
- The committed rendered-review recording (`.claude/hooks/tests/fixtures/unit-outcome/rendered-review/`) has the rubric as a model-facing input, so every rubric change re-records it (A).
- Read-only proof 2026-10-21T20:06Z at 042d4644d: `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` 15 pass, 0 fail; recorder pin `claude-opus-5-5/medium` (`run-unit-outcome-proof.ts:759`) matches the skill frontmatter (A).
- Paid proof 2026-10-21T20:41Z under G1/G2: `env -u ANTHROPIC_API_KEY claude -p --output-format json --model claude-opus-5-5 --effort medium "Reply with the single word OK."` in a scratchpad dir, Claude Code 2.1.306, operator's Claude Code login on this host. Result `success`, `is_error` false, result `OK`, session `97924fd2-2f04-4b70-8f91-8371c00ee5ce`, `modelUsage` only `claude-opus-5-5`, `total_cost_usd` 0.1321918. Cleanup: scratch dir removed, absence checked. Limits: proves login and model access only, not slot dispatch, child tier or recorder behaviour (A).
- Read-only proof 2026-10-21T20:06Z: `npm view @fontsource/source-serif-4 version license dist.tarball` (npm 11.20.0, anonymous registry read) returned 5.3.1, OFL-1.1 and the tarball URL. It proves the font source and licence field are readable without a key. It does not prove which families the pool uses (A).

## Taken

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
