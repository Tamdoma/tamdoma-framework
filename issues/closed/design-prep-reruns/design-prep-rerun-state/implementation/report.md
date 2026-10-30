# Implementation report: design-prep-rerun-state

Pass: implement, slot A, 2026-10-29. Serial-solo run (one unit), no
workers, no grants, no env.

Note on sequence: during plan.synthesis this seat wrote the planned red
tests, then implemented the plan's D1/D2 change immediately rather than
returning to a second pass. Commit order honors the tests-first rule:
tests `ba656869` before product `bdea35f0`. All evidence below is on the
committed head.

## Commits

- `ba656869` test(design-prep): rerun-state proofs — six new cases
  red on base for the recorded reasons; hoisted pretool seating helpers
  to module scope, parameterized `admitPretool` by skill, seated a
  fixture `write-satellite-content` SKILL.md.
- `bdea35f0` fix(design-prep): `emitDisplayCopyHandoff` shared emitter
  and the `renderer-upgrade.json` reconcile, plus the two one-line doc
  updates.

Base: `654f303d19` (origin/main at refresh; rebase was a no-op).
Head: `bdea35f0c69d44a120d3f9b98019ae055b9a6261`.

## Changed files

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` —
  one `emitDisplayCopyHandoff(siteId)` called from both emit branches:
  id `display-copy-<net>-<site>-<n>` counts n past every done log at
  `<logDirRel>/<id>.md`; an existing handoff whose own `log_path` is not
  done keeps its bytes, a done one is replaced. Upgrade block replaced:
  reads the prior `renderer-upgrade.json` (halt `RENDERER_UPGRADE_INVALID`
  naming the path on unparseable or wrong shape), reconciles prior
  members ∪ admitted units against `config.sites`, keeps each member
  whose build record pins below `RENDERER_VERSION`.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` —
  six new cases across the two existing named groups plus a new
  `design-prep rerun sequence` describe (Test-Change trailer on the
  commit).
- `.claude/skills/design-satellite-homepage/SKILL.md` step 5 — states
  the file keeps members pending a build at the target.
- `.claude/workspaces/seo/satellite-network/runbook.md` homepage-design
  row — same statement.

## Commands and results

| command | head | result | log |
|---|---|---|---|
| `akrogon run-check --name design-prep-base -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` | base (pre-change) | exit 0, 26 pass — green baseline | `check-design-prep-base-1793290365356-912332.log` |
| same, `design-prep-red` | tests only, pre-fix | exit 1, 26 pass / 6 fail — intended reds | `check-design-prep-red-1793290565163-956136.log` |
| same, `design-prep-tempedit` | fix + temp keep-break | exit 1, byte-diff `+ "_tempEdit": true` — keep-rule red proof | `check-design-prep-tempedit-1793290743823-966885.log` |
| same, `design-prep-final` | `bdea35f0` | exit 0, 32 pass | `check-design-prep-final-1793290817549-972698.log` |
| `akrogon run-check --name homepage-suite -- bun run test:homepage-design` | `bdea35f0` | exit 0, 100 pass | `check-homepage-suite-1793290769933-969179.log` |
| `akrogon run-check --name typecheck -- bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun <script> <test>` | `bdea35f0` | exit 0 | `check-typecheck-1793290779068-971848.log` |
| `akrogon run-check --name lint -- bunx biome lint <4 files>` | `bdea35f0` | exit 0; 92 pre-existing `useTemplate` infos on untouched lines | `check-lint-1793290781604-971984.log` |
| `git fetch origin` + `git rebase origin/main` | — | up to date; no-op refresh | — |
| `akrogon verify` | `bdea35f0` | **green** — `verify leaf bdea35f0c69d44a120d3f9b98019ae055b9a6261: green` | akrogon receipt |

All sizes seconds; no wall-clock table needed beyond this line.

## Criterion proofs

1. Display-copy handoff ids/log paths — T1 (both emit branches, real
   pretool admission status 0) + T2 (byte-identical outstanding keep,
   replace on done log), sequence leg 2 admission. Red→green evidence:
   `design-prep-red` (ids stayed `-1`, `[BLOCK][log-collision]` at
   leg2 admit) → `design-prep-final` + `homepage-suite`.
2. `renderer-upgrade.json` reconcile — T3 (keep/drop/missing-record/
   unconfigured/extra-fields + `resolveRendererVersion` →
   `RENDERER_VERSION`), T4 (admission beside kept member), T5 (five
   malformed shapes halt naming path), existing plan-only byte-identical
   test. Red→green: `design-prep-red` (`site_ids` rewritten `[]`,
   malformed exit 0) → green runs above.
3. Two-cycle sequence — `design-prep rerun sequence` leg-collector
   reports both base defects (leg2 `log-collision` BLOCK, leg5
   `site_ids []`) on the pre-fix run and all legs green post-fix.

## Refresh record

`git fetch origin` → `origin/main` still `654f303d19` = merge-base;
`git rebase origin/main` no-op. Base `654f303d19` → same; head
`bdea35f0` unchanged.

## Known limitations / unverified

- L1 (carried from design): `--root` fixture mode makes `siteIds`
  equal `config.sites`, so the production affected-subset case is held
  by instruction, unproven by test; no fixture-only branch added.
- L2 (standing dissent 2b): B holds a framework update does not prove
  pending work was admitted for the newer renderer; under 2a an
  at-target listed site resolves `to_version` = its pinned version, so
  no reader changes behavior for it.
- lint `useTemplate` infos are pre-existing style on untouched lines
  (file convention is `+` concatenation).

## Blockers

None.
