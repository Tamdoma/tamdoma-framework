# Design: emdash-shared-setup

## Binding decisions, verbatim

### shared-setup (issues/chart/verify-fixture-builds/forks/shared-setup.md), Taken

A's pick under Full autopilot, 2026-12-05: one leaf, `emdash-shared-setup`, that measures first and changes only what the measurement shows.
- Measure on surviving tests after the trims. Per heavy file in the emdash lanes and emdash-kit: time per phase (copy, install, convert, fill, build, server, crawl), and which setups have identical immutable inputs across tests and files.
- Share a setup only when two or more consumers read the same immutable result. Two ways: inside a file (`beforeAll`), or across files in one lane through a per-run snapshot in `$TMPDIR`, built once under a lock and copied privately to each consumer (C). Mutable state, servers, ports, `.wrangler/state` and per-origin `dist` are never shared (B, C, D).
- Whether a measured saving is worth the change is the implementer's recorded choice. Reasons go in the report and B reads them (standing-design model-choice line). The door sets no number. If nothing qualifies, the leaf reports that and changes no product or test code.
- Code lives in test helpers and test files only, never in shipped kit code (signpost 4a).
- Rejected: a cross-lane build cache (separate processes, per-port builds, no measured saving); two leaves (C first proposed two, then agreed to one).
- Blocked by: emdash-trim-area (owns the files), site-build-trim-area (owns dev-build-astro tests incl. emdash-kit), verify-lane-split, verify-collapse (rewire the lanes), verify-lane-ledger (per-lane CPU and run frequency under signpost 5a).

Correction 2026-12-05 (A, after the focused check: slots/forks-final-check-B.md, -C.md, -D.md):
- Owner: `dev-build-astro/test/emdash-kit/` belongs to `emdash-trim-area` (its design lists the 18 files). `site-build-trim-area` is dropped (B, C, D).
- Blocked by: `emdash-trim-area` and `verify-lane-ledger` only. The ledger already waits for verify-lane-split and verify-collapse (D). File overlap with `hook-lane-trim-area` (`_shared/libraries/fixture-install`) is not a dependency.
- Data: the measure step reads ledger rows when present, otherwise the 398-land would-skip estimate (emdash 51-68%) (B, D).
- Pass line: after the phase measurement and before any code change or paired proof run, the implementer writes the minimum median CPU-seconds saving in plan.md. Without a duplicate worth it, the leaf stops with no change. The check confirms that order (B, C, D).
- Cache dir: a cross-file snapshot is written only into a per-run directory with a cleanup owner: akrogon's `$TMPDIR` when `AKROGON_RUN` is set, or a directory the proof wrapper creates and removes. Without an owner, cross-file sharing is off. `process.on('exit')` does not run under `bun test` (C). The proof wrapper gives each measured run a fresh `TMPDIR` (B).

Narrowed at leaf review (B H2, C, D F7): `_shared/libraries/fixture-install` is excluded; sharing happens at the emdash call sites. Its other importers (site-build runners, `csp-spine.test.ts`, `fixture-install.test.ts`) stay untouched.

### Signposts (issues/chart/verify-fixture-builds/forks/signposts.md), Taken, applicable picks

1a no missed break first, then CPU-seconds, then wall time. 3a pass line fixed before any run, interleaved paired runs of changed tests only, never extra full verifies. 4a framework only: test helpers, no shipped kit change. 5a V2 after the trims and V3's ledger.

### merge-run-shape (issues/chart/verify-input-cache/forks/merge-run-shape.md), Taken

The full `framework:verify` stays at every merge. This leaf changes test setup, never what verify runs.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. How it applies here:
- Whether a measured saving is worth a change, and the minimum saving, is the implementer's recorded choice in plan.md `## Implementation notes`, written before the first code commit and any paired run. B reads it. The door sets no number.
- Criteria 3 to 5 apply only when the notes record a change. Their proofs are recorded runs made in implement (a planted-defect run, a changed-input run, a concurrent-copy run), kept as the record. None gets a plan-time test (B H3). Criteria 2 and 7 are recorded runs. Criterion 6 is read from the diff.
- The paired-run command is an inline recorded run, not machinery. Scratch timing for the measurement is never committed.

## Leaf architecture

- Owned surfaces: test files and their own helpers under `.claude/skills/dev-build-emdash/test/` and `.claude/skills/dev-build-astro/test/emdash-kit/`.
- Consumers of changed state:
  - every test that calls a changed helper (`copyFixture`, `setupFilledProject`, the content-fixture and offer-hub helpers) must keep a private writable project;
  - `startProductionEmDash` (shipped kit, `kit/emdash/local-dev.ts`) runs `astro build` with a per-port origin, so its output is never shared;
  - `startLocalEmDash` runs `astro dev`, and its server and state are never shared (C);
  - `process.on('exit')` does not run under `bun test` (`_shared/libraries/fixture-install/index.mjs` comment), so cleanup cannot rely on it.
- Open for the plan: the lock and snapshot layout for cross-file sharing, and the owner variable's name.
- Exclusions:
  - no change to what `framework:verify` runs or to lane scripts (`verify-area-collapse`, `verify-lane-ledger`);
  - no shipped kit, product script or `_shared` change;
  - no path under `issues/`.
- Dependencies: blocked by `emdash-trim-area` (owns and trims these files) and `verify-lane-ledger` (run counts and CPU per member).
- No-change landing: when the notes record "no change", the branch has no commits ahead of its base, and the measurement is in `implementation/report.md` (C).
