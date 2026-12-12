# Implementation report: drafts-not-refused (slot A, phase=implement, inline)

Base: `833d2601beb00e6300dc78424845ac9603e28348` (= origin/main at refresh; fetch showed no move, prior base = new base, no rebase).
Head: `6cb68672d05453104555dbbef45a53431bef98ff`.
Commits: `16cf11249b` plan red steps (planner), `bcfd66b473` test correction, `4924f7c5db` product, `6cb68672d0` test correction.

## Changed files and reasons

Product (`4924f7c5db`):

- `.claude/hooks/infrastructure/handoff-route.ts`: `WalkRepairsPhaseMatch` loses `current-or-later`; a match at the current slot or later returns `none`. `walkSlotRefusal` deleted.
- `.claude/hooks/infrastructure/handoff-resolver.ts`: `deriveWalkRepairsIdentity` loses its refusal branch (current-or-later drafts stay direct, earlier carry unchanged). `resolveImmediateEntry` gains the 2a fallback: after the filled-source checks, a given empty list (`[]` from existing, overlay, blueprint binding, or phase/draft value, in that order) resolves to `[]` written into the draft; `hasValue` unchanged.
- `.claude/skills/_shared/scripts/gate-repairs.ts`: `runDir` loses its refusal branch; current-or-later or none prints `NOT_REPAIRS_GATE`, exit 0.
- `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`: `deployment-prep` gains `inputs: { zone_id: null }`.
- `.claude/extensions/emdash-add-offer/extension.yaml`: `emdash-add-offer-prep` gains the same `zone_id: null` input.
- `open-site-round.md` step 5: existing session for the same host keeps its rounds, active round, and round files (both writes overwrite whole files).
- `local-business-website.md` Phase 6r: link may open while an earlier phase waits via a direct Lens `site-review` draft; client fixes start when the phase is current; review deploy stays the `deployment-bringup` dispatch (on its own line, not paired with `deploy_action: review_deploy`).

Test corrections by A (own commits, `Test-Change:` trailers, assertions not weakened):

- `bcfd66b473`: planned criterion 1 overlay omitted required `outputs.deliverable_dir`; real draft output was `MISSING outputs.deliverable_dir` (resolver message: supply via `--overlay`). Overlay gains it; RESOLVED/direct/no-blueprint/no-phase asserts unchanged.
- `6cb68672d0`: the completed-marker case in `walk-gates-carry-phase.test.ts` still expected the removed refusal (`draftExit: 1`). Under 1a the current-slot match drafts direct; case now asserts exit 0, direct, no phase, and keeps the phase-sequence reconciliation asserts.

## Proof results

Criterion proofs (command: `bun test` on `walk-gates-carry-phase.test.ts`, `handoff-resolver.test.ts`, `extension-selection-flow.test.ts` with `-t 'criterion 5: draft stays direct|criterion 6: run-dir|drafts-not-refused|emdash-add-offer splices'`):

- On `4924f7c5db`: 5 pass, 0 fail (`check-criteria-final-1796934330484-2959736.log`). Covers criteria 1–4: current-or-later direct drafts, Lens `site-review` RESOLVED direct at `analytics-apply-preflight`, `run-dir` sentinel, given-empty `affected_files`/`custom_domains`, filled-wins both ways, ungiven still missing, `zone_id: null` in four blueprints plus given-zone wins, spliced extension prep `zone_id: null`.
- Criterion 5: no test (plan D2). Observed texts: `open-site-round.md:41` (existing-session sentence), `local-business-website.md:1356` (early direct link, fixes when current). Reviewing seat reads both at review.

Neighbor runs (whole files):

- First whole-file run on `4924f7c5db`: 157 pass, 1 fail — the completed-marker refusal expectation above (`check-neighbors-1796934353525-2962015.log`); corrected by `6cb68672d0`.
- Whole `walk-gates-carry-phase.test.ts` + `gate-repairs-adapter.test.ts` after correction: 61 pass, 0 fail (`check-neighbors3-1796934384145-2966942.log`).
- Targeted Phase 6r dispatch-count test (`site-client-review blueprint dispatches state the review-deploy route contract`) passes; still exactly two paired dispatch lines.

Checks:

- `akrogon verify` on `4924f7c5db`: green (`verify leaf 4924f7c5db...: green`).
- `akrogon verify` on committed head `6cb68672d0`: green — setup exit 0 (`check-setup-1796934391539-2971692.log`), cheap exit 0 (`check-cheap-1796934400375-2971692.log`), `verify leaf 6cb68672d05453104555dbbef45a53431bef98ff: green`.

No slow or live runs; all commands above finished in seconds. No paid sessions, no grants used.

## Known limitations / unverified

- Criterion 5 is instruction text with no test (plan D2); proof is the reviewing seat reading the two texts.
- A prep drafted outside a blueprint or the extension phase still must name `zone_id` (design 3c cost, accepted).
