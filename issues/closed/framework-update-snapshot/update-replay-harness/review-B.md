# Review-B: update-replay-harness

Base: `205484726769ddfaa2b5fe2aff711e9ec52e502b`. Reviewed head: `cb261a41b8ec550847bffedf41755616b3040966`. Diff: 3 files, +982/-4. Blind review; peer review not read. `learnings/LESSONS.md` not used as input.

## Verdict: nits

## Coverage

- Plan D1-D16, I1-I8 checked against the diff and the acceptance artifacts. All hold.
- AC1: report contains baseline halt time plus spec writes, observed interval labeled observed, cold/warm/no-op medians with n/min/max, 0/0 with method, inventory unchanged, owned tree equal, commit count 1. Verified in `implementation/acceptance/report.md`.
- AC2: 4/4 PASS (no-op 0.147 s, warm 1.426 s, zero prompts, zero model calls). The one repair iteration (I7 `-F`) is recorded in the report.
- AC3: five owned paths verbatim in stop list and commit body; `wrangler.jsonc` excluded and sha256-identical. I8/N4 form accepted (see below).
- AC4: head `61c0b8a22…` and 694-byte status byte-identical (`cmp` clean in evidence); consumer path reaches only clone plus the two `GIT_OPTIONAL_LOCKS=0` reads (re-grepped: lines 155, 158, 205 plus call sites).
- AC5: observation outcome recorded verbatim; note file mechanism confirmed in usage line.
- V1-V5: acceptance exit 0 with printed report; checks green (see below); diff exactly the 3 files, no spec/`issues/` paths, no consumer data, only `.env` literal synthetic `REPLAY_SENTINEL=1`.
- Design exclusions hold: scratch-only runs, no `.env` copy, no snapshot-updater fixture touched (`run-fixtures.ts` glob still 12 files, all pass), nothing under `issues/`. The runner edit is inside the brief's post-snapshot-updater allowance (merged) and recorded.
- N3 (baseline halt) and N4 (five-plus-exclusion) conflicts reviewed and accepted: both premises were measured false on this history with evidence, both refinements preserve the criteria's intent, both are recorded in plan and report. No repair can conjure a completing old runner or a sixth owned path.
- No `AREA.md` in the diff. Changed behavior is test-only tooling plus an internal commit transport with identical message shape (fixtures asserting bodies pass); no documented behavior changed.
- Ponytail: inventory, owned-set, and assert helpers imported from `fixture-harness.ts`; release transform mirrors `release-publisher.ts`; serve mirrors `transition-single.fixtures.ts`; no new dependencies; smallest sufficient diff.
- Checks rerun by B at implement (same head, no code change since): `test:factory-update` 12/12, `skills:typecheck` 0, `hooks:parity` 17/0, `contracts:verify` ok, `hooks:selftest` 1540/0. Review reran only the usage probe (exit 1 with usage, both arities) plus source greps; no full rerun needed.

## Findings

- Nit-1: `run-factory-update.ts` I7 fix stages the commit body at `tmpdir()/factory-update-body-<pid>.txt`, a predictable path that `writeFileSync` follows if pre-created as a symlink. Same-size correct option is `mkdtempSync` plus join, matching the repo's own `publishRelease`/`setupPair` precedent. Local single-user tool, so a nit, not a fix.

## Notes (not findings)

- The note-file third positional extends plan D2's literal CLI but is backward compatible and is the AC5/D16 plumbing; documented in the implementation report. Accepted.
- Warm samples include `bun install` in the timed span (lock differs); recorded limitation, targets still met. Accepted.
