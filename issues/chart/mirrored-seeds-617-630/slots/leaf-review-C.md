# Leaf review C: mirrored-seeds-617-630

Disagreements only. Code inspected at HEAD 9a03e89f3a, 2026-11-13.

## D1 test-path-fixes criterion 3 cannot go red or green as written on this host

Criterion 3 requires a PATH holding no bun, stated as "`/usr/bin` without bun". On this host bun is `/usr/bin/bun`, and `pathWithoutWrangler` in `deploy-core.test.ts` always puts `/usr/bin` first, so the existing test passes before the fix (I ran it at bd0c54cfd7) and the design's named proof (run the suite from a scratch bun copy) does not change that, since the wrapper's bare `bun` still resolves to `/usr/bin/bun`. No red-first reproduction is possible, which standing-design requires for a bug fix.

Exact change: replace criterion 3's host premise and the design's proof paragraph with a decoy-bun proof inside the owned `deploy-core.test.ts`. The test plants an executable named `bun` that writes a marker and exits non-zero, puts its directory first on PATH ahead of `/usr/bin`, and asserts the marker is absent while the stub's calls run. Pre-fix wrappers hit the decoy (red), post-fix wrappers invoke quoted `process.execPath` (green), on this host as it is.

## D2 rubric-content-pin criterion 4 has no settled proof seam

The design makes criterion 4's proof conditional: "proven by the driver's own tests without launching a session, if `runKind`'s launch can be injected". It cannot today. `runKind` in `run-unit-outcome-proof.ts` is not exported (no exports in the file), calls the imported `launchSkillSession` directly, and no test imports the driver. The implementer must invent the test architecture, or launch a real session with no grant in readiness.

Exact change: settle the seam in the design before handoff, one of these two, named: (a) `runKind` gains an optional launch parameter defaulting to `launchSkillSession` and is exported, with the criterion 4 case in the owned `check-unit-outcome-proof.test.ts` driving it over a scratch consumer with a fake session record; or (b) prove it through the existing failed-launch path, where `record === null` still reaches the `evidence.json` write, with the named way the launch is made to fail before any session starts. Delete the "if" from the design either way.

## D3 print-plan criterion 1 claims plan identity that its named proof does not show

Criterion 1 ends "prints the same phase plan as on a clean tree". The design's proof is the existing case in `satellite-live-replay-cases.test.ts`, which asserts exit 0 and that the temporary consumer is released. It compares no plan output, and that file is not in the leaf's owned surfaces. `printPlan` in `run-satellite-live-replay.ts` prints an `evidence-dir:` line plus a deterministic fault and phase table (fixed timestamps), so a comparison is feasible, but it has no home in this leaf as drafted.

Exact change: either drop "and prints the same phase plan as on a clean tree" from criterion 1, or add `.claude/hooks/tests/satellite-live-replay-cases.test.ts` to owned surfaces with one case that captures print-plan stdout on clean and dirty trees and compares it with the `evidence-dir:` line excluded.

## D4 print-plan design's Open about evidenceDir writes is settleable now

The Open asks the plan to confirm `printPlan` writes nothing under `evidenceDir` that later steps read as evidence, with a vague remedy if it does. It writes nothing there: `printPlan` builds inside the scratch consumer (`buildResearchOutputs`, `runInit`, `runPlan` on scratch paths) and its only output is `process.stdout.write`; `evidenceDir` appears once, as a printed line.

Exact change: replace the Open with that statement in States, so the plan does not re-derive it or invent a remedy for a write that does not exist.

## D5 update-fixture-portability skip check does not name every pinned object

The design replaces bun-pin-drop's `PUBLISHED_RELEASE` check and adds an `OLD_BASE` check to the other three. Two gaps. bun-pin-drop also requires `RELEASE_GENESIS` `b8026b2b444f` (`runRunnerWithGenesis`); it is an ancestor of `PUBLISHED_RELEASE` (verified with `git merge-base --is-ancestor`), but a shallow consumer can hold the release object without its ancestors, and then the fixture FAILs instead of reporting SKIP, breaking criterion 1. And the parenthetical "transition-five also pins `fe45d4f079`" misstates the code: `fe45d4f079` is transition-five's `OLD_BASE` itself, not a second pin beside `5234db4668`.

Exact change: the helper's pinned-commit check takes the list of commits a fixture requires. Bun-pin-drop passes `PUBLISHED_RELEASE` and `RELEASE_GENESIS`; each other fixture passes its own `OLD_BASE` constant. Fix the transition-five sentence to match.
