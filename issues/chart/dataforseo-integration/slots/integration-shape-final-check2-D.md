# Second final-shape check: integration-shape, slot D

2026-11-14. No paid call. No DataForSEO call at all this round.

Result: one defect (K3). The other lines have no defect. Three wording fixes are offered (K1, K4, K5).

## Item 5 [CHECK-2] · resolve, per-run subfolder, native `--out`

No defect.

- The cited function is right for both allowed forms of `deliverable_dir`. It sends `/.spec/...` to the spec root and `/<artifact root>/...` to the repository root (.claude/skills/_shared/libraries/repo-paths/index.ts:178-193).
- A per-run subfolder inside `deliverable_dir` has a precedent: `<deliverable_dir>/_lens-publish/round-NNN/` (.claude/skills/dev-lens-connector/subroutines/connectors/publish.md:63).
- K1, wording. The parenthesis calls both precedents "lens". `--deliverable-dir` is the lens integration. `--out` inside `deliverable_dir` is a `dev-lens-connector` skill script. The point stands.

## Item 6 [CHECK-2] · reuse covers one run only

No defect.

- K2, wording. This is a duty of the consumer, not something the integration enforces. The integration reuses any matching file it finds in `--out`. Item 5 already says the integration adds no path rule, so the two lines agree once that is clear.

## Item 6 [CHECK-2] · one manifest per invocation

One defect.

- K3. "Nothing is overwritten" fails when one input list holds the same task twice. Both copies get the same fingerprint. With parallel requests (item 3) both are sent, both are paid, and the second answer overwrites the first file.
  - Fix: refuse a list with duplicate tasks in the input check, before any call (item 4). The fingerprint is already computed there.
- K4, wording. A name built from command and start time is unique only if two invocations never start in the same instant. State that the manifest is created only if the name is free, and the run stops otherwise. Then "nothing is overwritten" holds without relying on the clock.
- "Folder spend is the sum of its manifests" agrees with item 8. The sum is a lower bound when any attempt has `cost: null`.

## Item 9 [CHECK-2] · best-effort stop

No defect. The statement is accurate and on the safe side.

- K5, wording, two parts.
  - "Retries can pass it" is true only if the check is skipped before a retry. The item says "before each request". Say "before each attempt, retries included". Then the overshoot is limited to requests already in flight.
  - Item 10 still calls the code cap one of "the per-run bounds". Item 9 now says it is not a guaranteed bound. Use one word for it in both items. The bounds the code cannot pass are the account balance and the daily limit in item 10.

## [OPEN, operator] · client project `.env`

No defect. The two line references are correct.

- One addition. `doctor` cannot show this today. The client project has no `integrations/dataforseo/` until the leaf is built and the project takes a framework update. Until then only the operator can confirm the two names are in that file.
- Names exported in the shell also work, because the ambient environment sits on top of the file (integrations/_internal/profiles.ts:56-59).
