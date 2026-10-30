# Plan: design-prep-rerun-state

Pass: plan.synthesis, slot A, 2026-10-29.

## Status at end of this pass

The leaf's tests and product change are already committed on
`design-prep-rerun-state` in the worktree, verified below:

- `ba656869` test(design-prep): rerun-state proofs — all six new cases red
  on base for the reasons recorded per criterion.
- `bdea35f0` fix(design-prep): the emitter and reconcile below — all 32
  tests in the file green; `bun run test:homepage-design` 100 pass.

The implement pass therefore reduces to confirming the recorded proof
commands still pass and writing `implementation/report.md` with the
red-to-green evidence cited here.

## Read-first

- `issues/open/design-prep-reruns/design-prep-rerun-state/brief.md` — done-criteria 1–3.
- `issues/open/design-prep-reruns/design-prep-rerun-state/design.md` — bound decisions 1a/2a/3a + corrections.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — the two emit branches, the upgrade block, `logIsDone`, `planGeneration` (the same done-log counting rule this leaf reuses).
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — fixtureNetwork, `run`, pretool seating helpers (now module scope).
- `.claude/hooks/pretool/pretool-skill.ts` — log-collision guard (~L389–L440); the consumer of `outputs.log_path`.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION`, `versionLt`, `resolveRendererVersion` (consumes `renderer-upgrade.json`).
- `.claude/skills/_shared/libraries/build-record.ts` — `parseBuildRecord` (the completion signal).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField`, `TAMDOMA_TEST_SPEC_ROOT`.
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding read; no lesson overrides apply.

## Decisions

- **D1** — One emitter `emitDisplayCopyHandoff(siteId)` serves both emit
  branches (binding-repair `missing === 'copy'` and the missing-copy
  fallthrough). The id is `display-copy-<network>-<site>-<n>` with n
  counted from 1 past every log at `<logDirRel>/<id>.md` that `logIsDone`
  reports done (DONE and PARTIAL counted), counted from the logs even
  when no handoff file exists. An existing handoff whose own
  `outputs.log_path` is not done (absent, non-string, or not-done file)
  keeps its bytes; one whose log is done is replaced at the next free id.
- **D2** — After design-unit selection in a full prep, read
  `00-network/renderer-upgrade.json`: absent = no members; unparseable,
  non-object, or wrong shape (`to_version` not string, `site_ids` not a
  string array) halts prep with `RENDERER_UPGRADE_INVALID:` + path on
  stderr, exit 1; extra fields tolerated on read, not carried forward.
  Candidate set = prior `site_ids` (in file order) ∪ this run's admitted
  design units (in admission order). Keep each candidate that is a
  configured site (`config.sites`) with a build record pinning below
  `RENDERER_VERSION`; write `{to_version: RENDERER_VERSION, site_ids}`.
  Plan-only runs never reach this code (emitPlanOnly exits first).
- **D3** — Proofs live in the two existing named groups plus one new
  `design-prep rerun sequence` describe: pretool seating helpers hoisted
  to module scope, `admitPretool` parameterized by invoked skill, and a
  fixture `write-satellite-content` SKILL.md seated so the real
  pretool-skill admission covers the direct-mode display-copy handoffs.
- **D4** — Docs: one-line updates at SKILL.md step 5 and the runbook
  homepage-design row stating prep keeps pending members until built at
  the target.

Carried limitations from the design (kept open, not resolved here):

- **L1** — In `--root` fixture mode `siteIds` equals `config.sites`, so
  the production affected-subset case (a listed member outside
  `affectedSites`) is held by instruction and unproven by test; no
  fixture-only branch is added for it.
- **L2** — Standing dissent 2b (B): a framework update does not prove
  pending work was admitted for the newer renderer; under 2a an
  at-target listed site resolves `to_version`, which equals its pinned
  version, so no reader changes behavior for it.

## Interfaces

No new interfaces. Used as-is: `logIsDone`, `resolveRepoPathField`
(`logDirRel` paths resolve under `TAMDOMA_TEST_SPEC_ROOT` in tests),
`parseBuildRecord`, `versionLt`, `RENDERER_VERSION`,
`resolveRendererVersion`, `writeJson`. Kept literal:
`{to_version: string, site_ids: string[]}`, handoff id prefix
`display-copy-<network>-<site>-`, log dir `design-logs/`.

## Waves

Every affected path is owned by one unit; the run is serial-solo (one
unit, no workers) and A implements per the plan above — already landed.

- **W1.U1** — owns `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`,
  `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`,
  `.claude/skills/design-satellite-homepage/SKILL.md`,
  `.claude/workspaces/seo/satellite-network/runbook.md`.
  Shared test resource: none (all fixtures are per-test `mkdtempSync`
  roots under `os.tmpdir()`). Prerequisites: none.

Docs: SKILL.md step 5 — state that the file keeps members pending a
build at the target; runbook.md homepage-design row — same statement. No
other agent or human doc affected.

## Verification

| check | command | result |
|---|---|---|
| file suite (red on base) | `akrogon run-check --name design-prep-red -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` | exit 1, 26 pass / 6 fail — `implementation/check-design-prep-red-1793290565163-956136.log` |
| temp-edit keep proof | `akrogon run-check --name design-prep-tempedit -- <same>` | exit 1, byte-diff — `implementation/check-design-prep-tempedit-1793290743823-966885.log` |
| file suite (green) | `akrogon run-check --name design-prep-final -- <same>` | exit 0, 32 pass — `implementation/check-design-prep-final-1793290817549-972698.log` |
| criterion suite | `akrogon run-check --name homepage-suite -- bun run test:homepage-design` | exit 0, 100 pass — `implementation/check-homepage-suite-1793290769933-969179.log` |
| typecheck | `akrogon run-check --name typecheck -- bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun <script> <test>` | exit 0 — `implementation/check-typecheck-1793290779068-971848.log` |
| lint | `akrogon run-check --name lint -- bunx biome lint <4 files>` | exit 0; 92 pre-existing `useTemplate` infos on untouched lines — `implementation/check-lint-1793290781604-971984.log` |

Size: every proof command runs in seconds; no paid or outside calls;
nothing to record or replay. Rerun trigger for all proofs: a change to
`design-prep.ts`, `design-prep.test.ts`, `render-sites.ts` version
surfaces, `pretool-skill.ts` admission rules, or the handoff schema.

## Criterion 1 — display-copy handoffs

Proof tests (new, in `design-prep attempt identities`):

- T1 `a DONE display-copy log raises the id on both emit branches and
  pretool accepts the re-emitted dispatch` — site-1 on the missing-copy
  branch (DONE log), site-2 on the binding-repair branch (PARTIAL log);
  asserts id `-2`, `log_path` under `design-logs/`, and real
  `pretool-skill` admission (`write-satellite-content`, status 0).
  Red on base: emitted id stayed `-1`
  (`Expected "display-copy-attempt-network-site-1-2" / Received
  "display-copy-attempt-network-site-1-1"`).
- T2 `an outstanding display-copy handoff is byte-identical on rerun and
  a completed one is replaced counting past its log` — planted files: a
  no-log handoff and a failed-log handoff stay byte-identical; a
  done-log handoff is replaced at `-2`.
  Red on base: replaced-leg emitted `-1` (`Received
  "display-copy-attempt-network-site-1-1"`).

Boundary: `design-prep.ts` writes under the fixture `--root`; pretool
admission runs the real hook with `CLAUDE_PROJECT_DIR` at the fixture.
Before: handoff file absent or seeded, DONE/PARTIAL logs under the spec
root. After: `display-copy-handoffs/<site>.json` id and bytes;
admission exit status. Product failure caught: #496 — a second design
cycle's dispatch is refused by the log-collision guard because id `-1`
re-declares a DONE path.
Command: `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`
(suite proof: `bun run test:homepage-design`). Size: seconds.
Rerun trigger: changes to the emitter, `logIsDone`, pretool's
log-collision rule, or the handoff envelope.

Decision-vs-condition check (D1):

- id/log path held by no done log → T1 red on base (`-1` re-emitted).
- outstanding handoff byte-identical → T2 leg 1; green on base, shown
  red by temporary edit (overwriting with a `_tempEdit` marker): diff
  `+ "_tempEdit": true`, `Expected - 1 + Received + 36` in
  `check-design-prep-tempedit-*.log`; edit discarded.
- done-log handoff replaced at next free id → T2 leg 2 red on base.
- pretool admits the dispatch → T1 admission asserts; sequence leg 2
  shows the base BLOCK (`[BLOCK][log-collision] Declared log path
  already holds a DONE log`).
- both branches emit → T1 sites exercise each branch; the keep rule is
  one shared `return` inside the emitter, so either branch can violate
  only through that one site — one keep case suffices per branch class
  (T2 sites: binding-repair + planted, missing-copy + planted).

## Criterion 2 — renderer-upgrade.json reconcile

Proof tests (new, in `design-prep renderer upgrade intent`):

- T3 `a zero-admission rerun keeps pending members and resolves them to
  the upgrade target` — seeded file with members covering keep
  (below target), at-target drop, missing-record drop, unconfigured
  drop, extra-field tolerance; asserts `site_ids == ["site-1"]` and
  `resolveRendererVersion(...upgrade) == RENDERER_VERSION` for site-1.
  Red on base: `site_ids` rewritten to `[]` (zero admissions).
- T4 `a rerun adds this run's admitted sites beside kept members` —
  seeded member site-1 kept while operator admission adds site-2:
  `["site-1","site-2"]`. Red on base: only `["site-2"]` written.
- T5 `a malformed renderer-upgrade.json halts prep naming its path` —
  five wrong-shape bytes (unparseable, array root, numeric to_version,
  string site_ids, non-string element); each run exits non-zero, stderr
  contains the absolute path, file stays byte-identical. Red on base:
  exit 0.
- Already-proven pieces: `a plan-only run leaves an existing
  renderer-upgrade.json byte-identical` (existing test) covers the
  plan-only condition; `an admitted site pinned below RENDERER_VERSION
  is listed` covers the admitted-site rule from base behavior.

Boundary: same `run()` + file assertions; `resolveRendererVersion`
called in-process on the written file. Before: seeded
`renderer-upgrade.json` + per-site `07-build/build-record.json` pins.
After: file content and resolution result. Product failure caught:
#499 — a zero-unit rerun after repairs empties the file, so
network-build renders nav_routes chrome on the old pinned renderer.
Command and size as criterion 1. Rerun trigger: changes to the
reconcile block, `parseBuildRecord`, `RENDERER_VERSION`, or
`resolveRendererVersion`.

Decision-vs-condition check (D2):

- members kept across zero-unit reruns → T3 red on base (`[]`).
- members dropped at/above target, unconfigured, or missing record → T3
  red on base (same run output; each drop row shares the keep filter).
- this run's admitted sites added under the same rule → T4 red on base.
- a listed member this run did not admit kept → T3 site-1.
- unlisted unadmitted below-target site never added → T3 site-4 (traced:
  candidates are only prior members ∪ admissions).
- malformed file halts naming path → T5 red on base (exit 0).
- plan-only leaves file untouched → cannot break: `emitPlanOnly` exits
  before the block; existing byte-identical test stays green.
- extra fields accepted → T3 seeded `note` field (parse tolerates).
- byte-identical rewrite of kept members — not a criterion condition;
  the file is canonical output, rewritten deterministically each run.

## Criterion 3 — two-cycle sequence

Proof test (new): `design-prep rerun sequence > one two-cycle sequence`.

Legs through the real script and real pretool admission:

1. Cycle 1 missing-copy emit (`-1`) → pretool admit → DONE log +
   `home-display.json` → create emit → package lands (rev 1).
2. Copy removed; binding-repair `missing: 'copy'` planted; rerun emits
   `-2`; pretool admits it. Base failure: `[BLOCK][log-collision]`.
3. Outstanding `-2` handoff byte-identical on rerun; repair record
   marked consumed → quiescent run.
4. site-2 binding-repair recorded → repair unit admitted, upgrade list
   `[site-2]`; manifest bumped (rev 2, repairs_used 1).
5. Zero-unit rerun: `site_ids == ["site-2"]`, resolve returns
   `RENDERER_VERSION`. Base failure: `Expected ["site-2"], Received []`.
6. site-3 operator admission beside the pending member:
   `["site-2","site-3"]`.
7. site-2 build record at target → rerun drops it: `["site-3"]`.

Legs collect failures and report all at once so both base defects show.
Boundary and command as criterion 1. Product failures caught: #496 at
legs 2–3 (completed-log collision), #499 at legs 5–6 (lost pending
member). Size: seconds (1.4s measured). Rerun trigger: any change to
the emit, keep, or reconcile decisions.

Decision-vs-condition check: every sequence leg duplicates a D1/D2
condition already cased above; leg 2/3 and leg 5/6 are the end-to-end
occurrences of the same violations and recorded red on base.

## Blockers

None. `akrogon status` reports no `Missing:` env names; the leaf needs
no credentials, grants, or operator action.
