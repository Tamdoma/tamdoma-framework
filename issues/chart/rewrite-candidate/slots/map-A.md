# Map A: rewrite-candidate

## Mechanism (inspected 2026-10-21)

- `extract-unit-specs.md` frontmatter `outputs_written` declares `[spec_output_path]/_batch-assignments.candidate.yaml` unconditionally. Rewrite Mode item 3 skips Step 8 (candidate) and Step 6 (`internal-links.yaml`, declared only under `outputs`, not `outputs_written`).
- `deliverable-verification.ts` `collectRouteObligations` turns every `outputs_written` entry of the route's subroutines into an existence obligation, no mode condition. `obligationSatisfied` is a plain existence check.
- `init-manifest.md` fit/publish step: exit 0 publishes "by renaming the candidate to `_batch-assignments.yaml`"; a refusal removes the candidate. init-manifest declares no `outputs_written`.
- So the candidate is a transient staging file. At skill stop it is absent on every successful path: full prep (renamed), rewrite (never written). It exists only mid-route or when the agent copies instead of renames.
- Capture drivers seed a `batches: []` stub candidate before prep ("Route-required forward input", capture-website.ts, capture-local.ts, record-composition-spine.ts). Recorded full-prep return (composition-spine subagentstop) says the candidate was published by rename, so a full prep likely hits the same obligation; no recorded verification outcome found in fixtures.

## Forks

1. Where the fix lives.
   - a. Remove the candidate from `outputs_written` and declare the durable outcome instead: `[spec_output_path]/_batch-assignments.yaml` on `init-manifest` (it publishes it; in rewrite mode it already exists and is untouched). Removes the problem class: no transient file is ever an obligation. Risk: other `outputs_written` consumers (write-lane reachability probes, handoff-schema output parity vs `outputs.deliverable_dir`, shared-promotion ownership, contracts-verify) see a changed path; must check `[spec_output_path]` resolves for init-manifest handoffs.
   - b. Add a conditional key to `outputs_written` entries (e.g. skip when an input is present). New mechanism in the verifier and every consumer; does not fix the full-prep rename case.
   - c. Special-case in the verifier. Rejected: hardcodes a skill path in a hook.
2. Does the stub seeding in drivers become dead or harmful once the candidate is no longer an obligation (it is "route-required forward input": which gate requires it?). Need the gate: likely init-manifest's required `batch_assignments_path` input existence check at dispatch.
3. Proof: a deliverable-verification test at the real boundary feeding a rewrite-mode prep handoff (and a full-prep one) over a spec dir without the candidate; red-first on current head.

## Pitfalls

- Fixing only rewrite mode leaves full prep failing the same way.
- `internal-links.yaml` is skipped in rewrite mode too; it is not in `outputs_written`, so no obligation; leave it.
- A conditional mechanism invites more mode-specific contract keys later.
