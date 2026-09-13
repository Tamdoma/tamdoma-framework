# Brief: resume-state-retention

## What
The live `resume-state.md` stays bounded. Schema 1.3.0 gains an optional `archive` object with `path` (pattern `.spec/workspaces/<ws>/orchestrator/resume-state-archive.md`) and `digest` (`sha256:` pattern). `admin-create-resume-state` Step 3 moves register entries that are superseded or closed into the archive with their fields unchanged, pins the archive digest in the live artifact, and keeps live only open items, verdicts and authorizations not superseded by a later one, and decisions with `touches_boundary` true or absent. `freshness-predicates.ts` verifies the archive digest when the pointer is present and never parses the archive body. A 1.2.0 artifact reparks into 1.3.0 on its next park, creating the archive.

## Why
Every park rewrites all history, so park cost grows with session length: 6.4 to 11.5 minutes per park across 19 parks in one measured session. The read side is already bounded; the write side is not.

## Done-criteria
1. On a fixture where park N holds R register entries of which S are superseded or closed, park N+1 through the skill contract leaves a live artifact with R minus S entries plus the archive pointer, and an archive holding exactly the S entries with byte-identical `decision`, `authority` and `evidence` fields.
2. A test asserts the live artifact size after two further parks with no new entries is unchanged.
3. Tampering one byte of the archive makes `evaluateResumeReadiness` fail with a predicate named `archive_digest`; an artifact with no `archive` pointer passes unchanged.
4. A 1.2.0 fixture parked once through the skill contract yields a 1.3.0 live artifact and an archive, and the runbook's re-grounding rule applied to the live artifact finds every `touches_boundary` judgment decision that the 1.2.0 fixture held.
5. No entry is ever archived by age or park count: a test with an open item that survives ten parks asserts it remains live.
6. The predicate implementation contains no read of the archive body beyond hashing it, asserted by a test that places an unparsable archive and expects only the digest verdict.
7. `bun run hooks:selftest`, `bun run hooks:parity` and `bun run contracts:verify` exit 0.
