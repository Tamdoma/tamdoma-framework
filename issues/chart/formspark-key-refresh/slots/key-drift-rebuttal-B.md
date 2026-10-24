# Key drift: Slot B rebuttal

## O2: demotion and re-paste action

I reject O2. A key change does not establish that the dashboard paste is missing. In the intake's reported sequence, the operator already pasted the matching new secret before rerunning provision. O2 would still require another intervention, and the following rerun cannot establish that the action was performed.

Evidence: `INTAKE.md`, Observation and Reproduction; `provision-run.ts`, `enableProtection` sends only `{ spamProtection: 'BOTPOISON' }`, while `runProvision` accepts an existing ready entry whose GET reports BOTPOISON. The recorded 2026-10-10 proof says dashboard paste already set BOTPOISON. Demotion plus a rerun adds no evidence about which secret is installed. Its cost includes checking or repeating a dashboard paste for every changed form, not merely one extra command invocation.

## Evidence: API-wide claim attributed to B

The merged claim “API shows no key field” exceeds B's inspection. My evidence establishes that the inspected provision path neither sends the public key to Formspark nor checks the dashboard key identity. I did not establish that every API response or available operation lacks such a field. Likewise, “only a real Botpoison submission exercises the pair” should describe the recorded proof surface rather than assert that no other verification mechanism exists.

Evidence: B inspected `provision-run.ts`, `receipt.ts`, the provision tests, the named consumer sections and the closed readiness record's `proofs` section. B did not inspect an API specification or `issues/chart/formspark-api/proofs.md`. Attribute the broader finding to A if A established it, or narrow the merged wording to the inspected path and recorded operations.
