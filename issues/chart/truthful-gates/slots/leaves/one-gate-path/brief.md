# Brief: one-gate-path

## What

Make `run-verification-gates.ts` the only path that runs dev-build-astro's registry gates, and make it able to recheck a fix. `executeVerificationGates` skips a gate only when its current record passed, so a failed gate re-runs on the next runner call; the runner prints each failed gate's id with its full output and exits 1 when any applicable gate's current record failed. Delete hand-run commands of registry gate scripts from `post-build-gate.md` ("Gate list" steps, "Manual checklist commands", "Hook-Enforced Gates", "Subroutine checks"), `whole-skill-default.md` and `build-verify.md` (the `verify-astro-data-granularity.js` line), and the `verify-astro-architecture.js` self-test case `doc-postbuild-command-carries-dist-root` that reads the deleted command. Add `verify-metadata-boundary.js` to `dev-build-astro/verification-gates.json` with `${project_path}`, and to `gate-route-binding-replay.test.ts`'s `deferred` set. Delete `verify-content-specimen.js`, its blocks in `post-build-gate.md`, `fidelity-gate.md` and `whole-skill-default.md`, its `gate-route-binding-replay.test.ts` `subroutine` entry and the specimen lines in `run-internal-gate-function-proof.ts`. The variant parity and CSP freshness prose steps stay until their own leaves move them into the registry.

## Why

A dev-build-astro build ran all 19 registry gates by hand from the post-build-gate prose, then the runner ran them again, because only the runner records a gate run (`executeVerificationGates`), so every build pays twice, first-paint and lighthouse-floor included. Checks run only from prose are recorded by nobody and a red one is logged as a known gap: `verify-content-specimen.js` requires `id="comp-rich-text"`, which no framework producer writes, so it has never passed on a framework-made library (Tamdoma/tamdoma-framework#824). A failed gate record stays current today (`gateRunCurrent` ignores the outcome), so a builder who fixes the cause and runs the runner again gets the gate skipped; the hand-run is the only recheck.

## Done-criteria

1. A gate that failed re-runs on the next runner call in the same attempt and passes once its cause is fixed; a passed current record is still skipped. Today the failed record is skipped.
2. The runner exits 1 and prints each failed gate's id and output when any applicable gate's current record failed; it exits 0 when all passed.
3. `post-build-gate.md`, `whole-skill-default.md` and `build-verify.md` hold no command that runs a registry gate script and no manual grep block; `pre-page-gate.md` is unchanged.
4. The runner runs a blocking `metadata-boundary` gate on the routes where the prose ran it; its "Nothing to check" line is its pass with no subject.
5. `rg verify-content-specimen` finds nothing outside `.claude/hooks/tests/fixtures/` recordings, and `gate-route-binding-replay.test.ts`, `run-internal-gate-function-proof.ts` and the `verify-astro-architecture.js` self-test pass.
6. The variant parity and CSP freshness prose steps are unchanged, and `bun run hooks:verify` passes.
