# Plan: headed-launch-first

Slot A plan.synthesis, 2026-11-18. Source of truth: brief.md + design.md in this
folder; binding decisions copied from
`issues/chart/satellite-build-blockers/forks/headed-launch-order.md` (Taken 2a,
correction of 2026-11-18). Live evidence: readiness.yaml proof P689-1 (blepsis
324776f, isolated runtime/profile) and blepsis source read at HEAD =
`324776fa2b83126fc6c755368b78539172a3fd96`.

## Read-first paths

- `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`
  — the only owned Maps-sequence doc; step 4 WebSearch precedes the step-6
  Maps read today, and the `launch --headed` paragraph sits inside step 6.
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — the
  only owned connector doc; launch row `:39`, Typical flow `:90-95`,
  `chrome_not_found` `:147`, `invalid_port_file` `:162`, Drive-a-live-tab
  `:187-191`, false claim `:223`.
- `.claude/hooks/infrastructure/pack-manifest-shared.ts` —
  `CANONICAL_BROWSER_OPS` (32 ops; `quit` is not one).
- `.claude/hooks/infrastructure/pack-registry.ts:311-372` —
  `parseConnectorDocOps` reads the doc's `## Canonical Operations` section;
  `checkConnectorDocMatchesAdapter` fails on any published op outside
  `CANONICAL_BROWSER_OPS` (so `quit` must not be added to the ops table).
- `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs` at 324776f —
  `getWsUrl` `464-528` (pin check then `launchImpl()` headless),
  `launchBrowser` `734-826` (`browser_already_running` refusal `760-764`),
  `findRunningBrowser` `628-667`, dispatch `3243-3252`
  (list/ls → `getWsUrl`), `3266-3277` (quit → `quitBrowser`, never launches),
  `3287` (launch → `launchBrowser`), `3313-3322` (open → `getWsUrl`),
  `3422` (`stop` → `stopDaemons`, never launches), NEEDS_TARGET `3167-3174`
  (target ops → `getOrStartTabDaemon` → daemon → `getWsUrl`).
- `/home/ivan/Work/infra/blepsis/scripts/blepsis.mjs` — `COMMAND_MAP`
  (`launch` signature `[--headed]`, `quit` present), serve/self-check never
  launch.
- `/home/ivan/Work/infra/blepsis/tests/integration/launch.test.mjs:133-160`
  — `list` with no prior launch auto-starts the dedicated browser headless;
  `launch and --headed refuse while a dedicated browser runs`.
- `.claude/hooks/tests/pack-registry.test.ts:543` — the existing connector
  agreement check named by criterion 3.
- `issues/chart/satellite-build-blockers/forks/signposts.md` — 2a, 3a, 5a.
- `learnings/LESSONS.md` — checked; no active lesson governs this leaf.
- `.claude/docs/browser-default.md` and
  `.claude/skills/arch-discover-providers/kit/quickref.md` — checked
  (design's open question): neither states the false auto-spawn claim;
  `browser-default.md` only allows `blepsis <op>` through the connector and
  quickref only restates the headed read contract, so no edit to either.

## Decisions

- **D1 — `search-providers.md`: `blepsis launch --headed` is the first blepsis
  command of the Maps read sequence.** The step-6 paragraph moves to the head
  of the Maps-read block so it reads: before any `list_tabs`, `open_tab` or
  Maps read, run `blepsis launch --headed` exactly once. Its
  `browser_already_running` refusal is the status check: on refusal halt
  `PROVIDER_MAPS_READ_FAILED` with the occupied-profile repair (identify the
  step using the default profile and wait, or the operator closes the idle
  browser; mode alone does not establish ownership) and run no list, no Maps
  read and no quit. The never-quit rule and the per-provider `stop` /
  end-of-batch `quit` rules stay unchanged. Steps 1–5 (config read, city
  collection, empty-set early exit, WebSearch, client observation) are
  untouched; the launch is the first blepsis command, not the first action of
  the subroutine.
- **D2 — `browser-automation.md`: every statement about when blepsis starts a
  browser matches blepsis 324776f.** Any control command that connects to the
  dedicated browser (`list_tabs`, `open_tab`, every target command) starts it
  headless when none is running (`getWsUrl` → `launchBrowser(headless)`);
  `quit`, `stop`, `version`, `--self-check` and the render commands start
  none, so a caller that needs headed runs `blepsis launch --headed` first.
  Concrete edits: launch row `:39` Arguments shows `[--headed]`; Typical flow
  `:90-95` starts with `blepsis launch --headed` before `list_tabs` with a
  note that the first control op would otherwise start a headless browser;
  Drive-a-live-tab `:187-191` names `launch --headed` as the first operation;
  the false `:223` claim is replaced by the implicit-launch rule; the
  `chrome_not_found` row (`:147`) is corrected to errors blepsis throws
  (`port_unreachable`, `invalid_version_response`, `incompatible_override`
  and `browser_already_running` for `launch`), and the `invalid_port_file`
  row (`:162`) is removed — blepsis 324776f defines no `invalid_port_file`
  code and never throws `chrome_not_found` on the auto-launch path
  (`ChromeNotFoundError` exists at `cdp-core.mjs:237-245` but no throw site
  calls it; the only `dead_candidates` field is its JSDoc type). `quit` stays
  out of `## Canonical Operations` (it is in `COMMAND_MAP`, not
  `CANONICAL_BROWSER_OPS`, and `checkConnectorDocMatchesAdapter` would flag
  it as an unknown op).
- **D3 — No blepsis change, no new command, no hook or lint on order.**
  Design lock; the fix is instruction text only. No literal-string test pins
  the prose (signpost 4a, design interpretation line).
- **D4 — Neither `.claude/docs/browser-default.md` nor
  `kit/quickref.md` is edited.** Design's open question resolved: both were
  read; neither claims blepsis does not auto-spawn (browser-default.md only
  scopes allowed commands to `blepsis <op>` through the connector; quickref
  restates the headed read contract without naming launch order). Affected-
  doc checklist: these two files plus the two owned docs are the only docs
  this leaf touches or checks.

## Needed interfaces

- `blepsis` CLI at `/home/ivan/Work/infra/blepsis` — read-only evidence;
  `launch --headed`, `list_tabs`, `open_tab`, target ops, `quit`, `stop`.
- `CANONICAL_BROWSER_OPS` — unchanged; the connector doc's ops table must
  still equal it after edits (no `quit`, no new rows).
- `PROVIDER_MAPS_READ_FAILED` — existing halt code, unchanged; only its
  trigger position in the doc moves.

## Waves

Both owned files teach one rule (implicit launch is headless; headed needs
`launch --headed` first) and the connector edit is checked by the same
`## Canonical Operations` gate the ops table must satisfy, while the Maps
edit is checked by the reviewer-read criterion. One worker owning both files
keeps the wording consistent; two workers would only duplicate the blepsis
source read. **serial-solo** — implement-issue's rule has A implement the
plan itself, no workers.

### U1 — launch-first instruction text

- Owns: `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`
  (Maps-read block: launch-first paragraph and refusal text),
  `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
  (launch row args, Typical flow, Drive-a-live-tab step, error-code table
  `chrome_not_found`/`invalid_port_file` rows, Notes `:223`).
- Shared test resources: none.
- Lands after: nothing.

## Criterion proofs

### C1 — Maps startup sequence (brief criterion 1)

- Behavior: the doc runs no blepsis command before `launch --headed`,
  launches once, and on `browser_already_running` halts with the
  occupied-profile repair and no list, Maps read or quit, on both a cold and
  an occupied profile.
- Observation: this is a prose criterion; the reviewer's reading of the
  changed step-6 block against blepsis 324776f is the observation (standing
  design: "the reviewing seat reads the Maps startup sequence on a cold and
  an occupied profile and records its reading"). The state before = launch
  text sits after WebSearch steps and inside the per-provider paragraph; the
  state after = launch is the first blepsis command with the refusal path
  naming the same repair.
- Proof command: none mechanical — reading criterion. The reviewer's check
  is `search-providers.md` step 6 read against `cdp-core.mjs` `getWsUrl` /
  `launchBrowser` behavior; evidence for the blepsis side is readiness
  P689-1 and `launch.test.mjs:133-160`.
- Size: seconds to read. Rerun trigger: any edit to the Maps-read block.
- Condition trace (checked against every stated condition): "runs no blepsis
  command before launch" — D1 places launch at the head of the block and no
  other blepsis call precedes it; "launches once" — the text keeps one
  `blepsis launch --headed` for the whole batch (second launch would refuse,
  so the doc forbids a retry); "on refusal no list, read or quit" — the
  refusal sentence names all three prohibitions and the never-quit rule
  covers quit; "cold and occupied profiles" — the same refusal path serves
  both (cold → launch succeeds, occupied → `browser_already_running`).
  No value is retried, refused or mutated between steps; conditions hold by
  placement, not by a count.

### C2 — connector doc launch claims (brief criterion 2)

- Behavior: every statement about when blepsis starts a browser matches
  324776f — connecting control commands auto-launch headless, explicit
  `launch --headed` starts headed, and no line claims blepsis never
  auto-spawns.
- Observation: prose criterion; the reviewer's per-line read of
  `browser-automation.md` against `getWsUrl` (`464-528`) and `launchBrowser`
  (`734-826`) is the observation (standing design). Before = `:223` claims no
  auto-spawn and the ops table/flows teach `list_tabs`-first; after = the
  implicit-launch rule, `--headed` usage and corrected error rows.
- Proof command: none mechanical — reading criterion. `chrome_not_found` /
  `invalid_port_file` corrections cite `cdp-core.mjs` throw sites (no throw
  site for either code) and `blepsis.mjs` `COMMAND_MAP`.
- Size: seconds to read. Rerun trigger: any edit to launch/error text or a
  blepsis release that changes `getWsUrl`.
- Condition trace: "every statement about when blepsis starts a browser" —
  the edited surface is the three doc sites that state start behavior
  (`:223`, Typical flow intro, Drive-a-live-tab step) plus the error table
  rows; no other line in the doc names auto-spawn (grep: only `:223` matches
  `auto-spawn`). "headless on implicit launch" and "headed on
  `launch --headed`" hold by `launchBrowser` `headless` flag (`738`) and the
  `--headed` arg (`3287`). Conditions hold by the corrected statements
  themselves.

### C3 — connector agreement check (brief criterion 3)

- Mechanical behavior: the ops table in `## Canonical Operations` still
  equals `CANONICAL_BROWSER_OPS` after the edits.
- Observation: existing test — `.claude/hooks/tests/pack-registry.test.ts`
  test `connector doc canonical operations match CANONICAL_BROWSER_OPS`
  (`543-545`) calls `checkConnectorDocMatchesAdapter(process.cwd())` and
  expects zero errors; `parseConnectorDocOps` (`pack-registry.ts:311-325`)
  reads the section between `## Canonical Operations` and the next `## `
  heading. A `quit` row or a malformed row produces
  `connector doc publishes unknown op` / `missing canonical op` errors.
- Proof command: `bun test --isolate ./.claude/hooks/tests/pack-registry.test.ts`
  (file exists at AKROGON_BASE `38d6fe11`; the test is pre-existing, not new).
- Size: seconds. Rerun trigger: any edit to the ops table or
  `CANONICAL_BROWSER_OPS`.
- Condition trace: "still agrees" — the only failure the edits could
  introduce is an added or renamed op row; D2 names `quit` as the trap and
  keeps it out, and the test is the standing gate. Holds by the gate.

## Run log

No criterion tests were added at plan.synthesis: criteria 1 and 2 are
reviewer-read prose (signpost 4a / standing design) and criterion 3's proof
already exists.

- `bun install --frozen-lockfile --backend=copyfile` — worktree deps (first
  `c3-connector-agreement` attempt hit missing `js-yaml`; not counted as a
  proof run).
- `check c3-connector-agreement: 0` — 56 pass at base
  (`implementation/check-c3-connector-agreement-1795032783458-2137534.log`);
  proves C3's gate is green before the edits and reruns after them.
- `check browser-default-chain: 0` — 4 pass at base
  (`implementation/check-browser-default-chain-1795032785040-2138796.log`);
  guards the connector doc's `blepsis` entrypoint line.
- At implement end: both commands rerun plus the configured `cheap` check.

## Environment / blockers

None. `akrogon status headed-launch-first` shows `env_names: []` and no
`Missing:` lines; the design names no credential. All proof is local file
reading and existing tests; no paid or live operation is needed. Proof
P689-1 already exists for blepsis behavior; no new live browser run is
required by the brief or design.

## Notes for review

- Design line ":147" is the `chrome_not_found` row and ":162" is the
  `invalid_port_file` row in the current file; the plan corrects both per
  design line 2 ("corrected to what blepsis throws, citing the throw site or
  its absence"). The replacement rows name real throw sites
  (`port_unreachable`, `invalid_version_response`, `incompatible_override`,
  `browser_already_running`); `invalid_port_file` has no throw site in
  blepsis 324776f, so its row is removed rather than reworded.
- Held dissent (design): slot E holds 2c (new blepsis command) and says op
  order stays the failure mode; slot C preferred 2b. This plan follows Taken
  2a as locked.
- `quit` remains absent from `## Canonical Operations` by design lock and by
  the `checkConnectorDocMatchesAdapter` gate, which flags any published op
  outside `CANONICAL_BROWSER_OPS`; it stays callable via `blepsis quit`.
