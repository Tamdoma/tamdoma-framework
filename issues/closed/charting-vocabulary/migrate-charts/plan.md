# Plan: migrate-charts

Debate off; synthesized directly from brief and locked design.

## Decisions

- D1 — The "before" snapshot is the old command's output, captured at plan time and embedded below. The new command reads only `forks/`/`## Taken`, so the only before-capture with real counts is the installed old command. If a live chart's count differs at after-capture, the implementer checks `git log` on that chart directory on main: drift from other chart activity since the snapshot is recorded, not treated as a leaf defect.

  Before (`akrogon status --charts`, 2026-09-13, old command):

  ```text
  client-review-integrations    5/5      0   handed off
  framework-update-recovery     4/4      0   handed off
  handoff-contract-gaps         0/0      1   charting
  hooks-reports-import          8/8      0   handed off
  legacy-lifecycle-residue      1/1      0   charting
  legacy-scripts-machinery      4/4      0   handed off
  satellite-network-operations  7/7      0   handed off
  website-run-defects           7/7      0   handed off
  ```

- D2 — Dependency gate runs first in implementation: `akrogon status --charts` must print the `TAKEN`/`FOG` header before any edit. If it prints `DECIDED`/`UNSPECIFIED`, `rename-vocabulary` is not merged and installed; record the blocker in the implementation report and end the attempt without transitioning. The design orders this by dispatch; dispatch already happened, so the gate enforces it inside the leaf.
- D3 — `git mv decisions forks` in the 12 chart directories that have a `decisions/` folder, including `issues/chart/handoff-contract-gaps/` which gained one on main after the worktree was cut (worktree rebased onto `origin/main` d873a5e8b before implementation).
- D4 — In each of the 12 CHART.md files: `## Decisions So Far` → `## Forks taken`, `## Open Decisions` → `## Forks open`, `## Not Yet Specified` → `## Fog`, `## Out Of Scope` → `## Off route`, and `](decisions/` → `](forks/`. Bare `decisions/` prose references (list items like `- decisions/republish-route.md`, parenthetical mentions) stay verbatim: the design's literal interface names only `](decisions/` links and states bodies are otherwise byte-identical. Brief wording "relative links `decisions/`" is broader; design wins, noted for review.
- D5 — In each of the 66 fork files: `## Resolution` → `## Taken`. The one `## Resolution (partial)` (`issues/closed/skill-lane-rebuild/chart/decisions/route-source.md:17`) becomes `## Taken (partial)`, preserving the qualifier; it sits in a closed chart and is uncounted either way.
- D6 — Nothing else changes: INTAKE.md, `slots/`, `## Destination`, `## Territory map`, `Handed off <date>`, all bodies byte-identical. No files created or deleted.
- D7 — Verification is the four done-criteria run in the worktree, with the after-capture compared row-by-row against the D1 snapshot and both outputs pasted into the implementation report.

## Read-first

- `issues/open/charting-vocabulary/migrate-charts/brief.md`, `design.md` — scope and literal interfaces.
- `/home/ivan/Work/infra/akrogon/src/status.ts:217-258` — `chartRow`/`chartRows`: counts live `issues/chart/*` only; resolved = files whose `## Resolution` (new: `## Taken`) heading has a non-blank next line; unspecified = `Not Yet Specified` (new: `Fog`) bullets.
- `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` — plan/report artifacts live in the registered checkout, never the worktree.

## Interfaces

No code. The surfaces are the chart folder shape `{CHART.md, INTAKE.md, forks/*.md, slots/*}`, the five renamed headings, the `](forks/` link form, and `akrogon status --charts` output.

## Ordered checklist

1. Gate (D2): `akrogon status --charts | head -3` shows `TAKEN`/`FOG` header. If not, record blocker and stop.
2. `git mv decisions forks` in the 11 directories listed under D3.
3. Rewrite the 12 CHART.md files per D4.
4. Rewrite the 60 fork files per D5.
5. Run V1, V2, V4 below.
6. Capture `akrogon status --charts` after; compare to D1 snapshot per V3.
7. Write the implementation report in the registered checkout leaf dir with both status outputs and criterion results; attempt the phase transition.

## Verification

- V1: `find issues/chart issues/closed -type d -name decisions` prints nothing.
- V2: `grep -rlE "^## (Decisions So Far|Open Decisions|Not Yet Specified|Out Of Scope|Resolution)" issues/chart issues/closed/*/chart` prints nothing.
- V3: `akrogon status --charts` prints the `TAKEN`/`FOG` header and lists the same 8 charts; each TAKEN and FOG value equals the D1 snapshot's DECIDED and UNSPECIFIED values (drift rule in D1).
- V4: `git diff --stat $AKROGON_BASE..HEAD` touches only `issues/chart/` and `issues/closed/*/chart/`; `git diff $AKROGON_BASE..HEAD | grep -E "^[+-]" | grep -vE "^(\+\+\+|---)" | grep -vE "^[+-]## |^[+-].*\]\((decisions|forks)/"` prints nothing.

## Open limitation

`requireCodeOnly` (`/home/ivan/Work/infra/akrogon/src/phase.ts:157`) rejects any `issues/` diff at the `implement → check.review` transition; this leaf's diff is entirely under `issues/`. The gate needs an exemption for `issues/chart/` and `issues/closed/*/chart/` in the akrogon repo before this leaf can transition. `rename-vocabulary` hits the same wall merging its own chart migration, so its landing likely carries the fix. Recorded for review; unfixable in this leaf's scope.

## Note for review

Brief premise conflict: the brief states the command was already reinstalled and charts report 0/0; live evidence shows the old command installed and real counts. Design wins; the D1 snapshot satisfies criterion 3's intent.
