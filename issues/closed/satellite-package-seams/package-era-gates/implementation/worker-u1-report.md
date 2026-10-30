# Worker report — package-era-gates U1

Commit: 00822ac17c (detached HEAD, worktree package-era-gates-u1)

## Changed files and reasons

- .claude/skills/dev-render-satellite/scripts/photo-gate.ts — added `PACKAGE_MIN_RENDERER` to the existing `./render-sites` import; added the version-gated `continue` between the `hasSitePackage` branch and the `FAVICON_MIN_VERSION` pooled lane so package-less package-era sites get folders/request/photos.json only; docstring gained one sentence covering the no-prepare lane.
- .claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md — Procedure step 2 bullet is now lane-aware (pooled frozen-bundle prepare + catalog favicon at 1.7.0+, package source-pipeline prepare + package favicon, package-less package-era sites get folders/request/photos.json only); variant pre-pass sentence scoped to sub-floor sites; placement agent told to read `06-images/preview/<slug>.html` where rendered else the page markdown and target catalog; Output bullets split per lane.
- .claude/skills/dev-render-satellite/SKILL.md — `SITE_PACKAGE_MISSING` sentence scoped to `network-build`; photo gate completes package-less package-era sites without rendering.
- .claude/skills/dev-render-satellite/kit/quickref.md — "runs bundle prepare per site" replaced with per-lane wording.

## Tests run

- `akrogon run-check --name u1-peg12 -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "criterion 1"` — 2 pass, 0 fail (the -t filter also matched "network pre-pass through the photo gate > criterion 1"); check log: check-u1-peg12-1793270777566-1879510.log, exit 0.
- `akrogon run-check --name u1-peg2 -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "per-lane outputs"` — 1 pass, 0 fail.
  Printed check line: `check u1-peg2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-u1-peg2-1793270791915-1898002.log`
  First check's printed line was truncated from my captured output; its log at `check-u1-peg12-1793270777566-1879510.log` records the pass (2 pass, 0 fail).

## Known limitations

- `planFavicons` still counts package-less package-era targets in the catalog plan (it filters on `hasSitePackage`, not the floor), so the gate may allocate a network mark it then never commits. criterion 3 (mark-exhaustion exclusion) is U2/U3's planned work and was not touched. No user-visible artifact results; allocation is the mark map only.
- criteria 3 and 4 were not run — U2/U3 own them and they were red at HEAD before this change.

## Unverified criteria

- criterion 3 (package-era sites never consume catalog marks) — blocked on sibling (expected red: FAVICON_MARKS_EXHAUSTED); not run.
- criterion 4 (package site's ignored legacy design; pooled DESIGN_BINDING_UNRESOLVED) — sibling work in render-sites/site-dist; not run.
