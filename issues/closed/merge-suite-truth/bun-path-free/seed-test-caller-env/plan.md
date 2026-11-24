# Plan: seed-test-caller-env

One test-file env fix; no product code, no new tests. The existing test is the #851 reproduction: it passes on the host and fails in the leaf's bwrap mask on the base.

## Decisions

- **D1**: In `.claude/hooks/tests/backlink-capture-seeds.test.ts`, the hand-built consumer's `env: {}` (line 24) becomes `env: { ...process.env } as Record<string, string>`. This is the env `createReplayConsumer` builds (`satellite-replay-consumer.ts:212-216`: copies `process.env`, skips undefined values, strips `STRIPPED_ENV_VARS`, adds `SATELLITE_REPLAY_TRAP_LOG`; `PATH` kept). Locked by design verify-load correction 2026-11-23 (Q3 replacement).
- **D2**: No spawn edits anywhere (`capture-audit.ts:196`, `:313`, `build-slice-technical-pack.ts:64`, `promote-deliverable.ts`, `replay.ts`). Locked: "No spawn in `capture-audit.ts`, `build-slice-technical-pack.ts` or `promote-deliverable.ts` changes." The single illegal state — a PATH-less `consumer.env` — is what removes the class.
- **D3**: No new test file and no new test case. Design standing-design line: "The existing test is the reproduction… No test is added." The criterion is proven by the bwrap command pair below, not by an added test.
- **D4**: Proof scratch is transient: `mktemp -d`, bun copied only into `<scratch>/bin`, scratch removed after each proof run. `bwrap` (host binary, present) is report-proof machinery only; the test itself never invokes it.
- **D5**: `node_modules` installed in the leaf worktree with `bun install` (done this pass, `check install-deps: 0`). Untracked, gitignored; the red run before install failed on `js-yaml`, a setup gap, not the defect.
- **D6**: Write one lesson for the mechanism this leaf removes: a hand-built `as ReplayConsumer` fixture carried `env: {}`, a state the builder never produces, and hid the PATH-less spawn env until it failed on a host with bun outside default folders. `learnings/LESSONS.md` line + `learnings/history/2026-11-23-cast-fixture-fabricates-env.md`, history linking `Tamdoma/tamdoma-framework#851` as its report (Seed clause satisfied by the existing report link; no fresh `/seed-issue` needed).

## Open for the plan

None. The design states no `Open for the plan:` questions.

## Read-first paths

- `.claude/hooks/tests/backlink-capture-seeds.test.ts` — owned surface, edit at line 24.
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `ReplayConsumer` interface (31), `scriptEnv` (42-44: `consumer.env` + `BUN_OPTIONS`), `createReplayConsumer` env build (212-218).
- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` — `seedTechPack` spawn of `"bun"` under `scriptEnv(consumer)` (196-205), `fail` on `build.stderr.trim` (205).
- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/build-slice-technical-pack.ts` — second `bun` spawn (64-68) with no env option, inherits parent env.
- `issues/chart/merge-suite-truth/forks/verify-load.md` — P-851/P-851-head/P-851-fix charting proofs (readiness.yaml `record`).

## Needed interfaces

No new interfaces. Uses existing `ReplayConsumer.env: Record<string, string>` (non-optional) and `scriptEnv(consumer)`.

## Checklist (waves)

Every wave below holds exactly one unit → **serial-solo**: A implements the plan itself, no workers.

### Wave 1 — U1: env fix, lesson, report

Owns:

- `.claude/hooks/tests/backlink-capture-seeds.test.ts` — `env: {}` → `env: { ...process.env } as Record<string, string>` at line 24. The spread types as `Record<string, string | undefined>` on some lib.dom surfaces; keep the `as Record<string, string>` cast on the object literal, mirroring the existing `as ReplayConsumer` on the consumer literal.
- `learnings/LESSONS.md` — one line per D6.
- `learnings/history/2026-11-23-cast-fixture-fabricates-env.md` — case, evidence (P-851-head log, #851), abstract learning, links #851.
- `implementation/report.md` — criterion proof table with both bwrap logs.

Depends on: nothing. Shared test resource: none beyond the leaf worktree itself.

Affected docs: none — no `.md` under `.claude/`, `docs/`, `README.md` or `learnings/` references `backlink-capture-seeds`, `scriptEnv` or `seedTechPack` (grep this pass, zero matches). The lesson files above are additions, not doc edits.

## Verification

### Criterion 1 (brief): test passes with bun only in a non-default folder on PATH; fails on the base

- **Mechanical behavior**: `spawnSync("bun", args, { env: scriptEnv(consumer) })` resolves `bun` via `scriptEnv(consumer).PATH` at spawn time; PATH-less env → ENOENT → `build.stderr` undefined → `TypeError`. With the caller's env, `PATH` flows to both hops.
- **Boundary**: `seedTechPack` spawn at `capture-audit.ts:196` under `scriptEnv`; real process boundary, no mock.
- **State before/after**: before — `consumer.env` has no PATH, `bun` not found, test red. After — `consumer.env` carries `PATH=<scratch>/bin:...`, `bun` found in `<scratch>/bin`, test green.
- **Product failure it catches**: replay-consumer script spawns fail on any host where `bun` sits outside `/usr/bin`-style default folders (#851).
- **Proof commands** (run from the leaf worktree; `<scratch>` fresh per run, bun copied only into `<scratch>/bin`):

  Red side (base), run at plan time:
  ```text
  bwrap --dev-bind / / --ro-bind /dev/null /usr/bin/bun env PATH=<scratch>/bin:/usr/bin:/bin <scratch>/bin/bun test ./.claude/hooks/tests/backlink-capture-seeds.test.ts
  ```
  Observed at planning on the unmodified tree (`check P-851-head-2: 1`):
  `0 pass, 1 fail — TypeError: undefined is not an object (evaluating 'build.stderr.trim')` at `capture-audit.ts:205` inside `seedTechPack` called from the test. Exact #851 reproduction.
  Earlier run `check P-851-head: 1` failed on `Cannot find package 'js-yaml'` — missing `node_modules` in the worktree, a setup gap; resolved by `bun install` (`check install-deps: 0`), rerun gave the real red.

  Green side (leaf tree), run by the implementer after the edit, same command shape:
  expected `1 pass, 0 fail`. Host sanity check already green on base: `check plain-test: 0` (`1 pass, 0 fail`), confirming the mask — not the test — is the variable.

- **Size**: seconds (test runs ~80 ms; bwrap adds nothing measurable).
- **Rerun trigger**: change to the test's consumer literal, `scriptEnv`, `createReplayConsumer`'s env build, or any `spawnSync("bun"` hop in the seed chain. Local deterministic check; no model or outside stage, no paid calls.

### Condition trace (design/brief conditions vs D1)

- **C1 — "that folder on `PATH`":** `scriptEnv` returns `consumer.env` plus `BUN_OPTIONS` only (`satellite-replay-consumer.ts:43`); PATH reaches the child iff `consumer.env` carries it. `{ ...process.env }` carries `PATH` (it is not in `STRIPPED_ENV_VARS`). Violation case = criterion's red side: base run with `env:{}` showed `build.stderr` undefined → child never spawned. Recorded beside criterion: `check P-851-head-2: 1`.
- **C2 — "fails on the base":** red-side proof runs the unmodified tree, so no edit can break it.
- **C3 — second hop resolves `bun` too:** `build-slice-technical-pack.ts:64` passes no `env` → inherits the parent's (already `scriptEnv`-augmented) env. Same criterion proof covers it: a `1 pass` requires both hops to have spawned `bun` (`mapper.status !== 0` fails the script otherwise). The green run's pass proves both resolutions.
- **C4 — test cannot be made green by finding real bun:** `bwrap` masks `/usr/bin/bun` (verified exists on host; design notes bwrap present). The only `bun` reachable inside the sandbox is `<scratch>/bin/bun` on the supplied PATH. Holds by construction of the proof command.

## Implementation notes

None — no locked means replaced.

## Record

- `check P-851-head: 1` — red but wrong cause (`js-yaml` missing); setup gap.
- `check install-deps: 0` — `bun install`, 804 packages.
- `check P-851-head-2: 1` — criterion red side on base: 0 pass / 1 fail, `TypeError build.stderr.trim`, #851 reproduction.
- `check plain-test: 0` — same test green on the host outside the mask.
- Grants: none used; no paid operations, no env vars required (`akrogon status` shows no `Missing:` lines; design names no credentials).
- Scratch `/tmp/seed-env-gv4B` — remove after green-side run.
