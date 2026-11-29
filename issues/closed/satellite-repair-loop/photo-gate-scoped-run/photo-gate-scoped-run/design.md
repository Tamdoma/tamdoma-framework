# Design: photo-gate-scoped-run

## Binding decisions, verbatim

### Photo gate scoped run (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/photo-gate-scope.md, `## Taken` and chosen options)

- 1a (recommended) Stop writing the file. The request stays printed on stdout, which photo-gate.md step 3 already relays to the operator.
- 2c (recommended) Delete the package-site prepare branch from the gate.

A's picks under full autopilot, not operator words: 1a, 2c. 1a: signposts 1a and the operator's words; removes the whole class: no network-wide file exists to truncate. Rejected 1b: merge code for a file with no reader. 2c: signposts 1a; the branch runs only on repairs and every output it writes has another home (build tokens, build favicon commit) or another input path (markdown and catalog for placement). Rejected 2a: still writes on a two-step repair's ask. Rejected 2b: is the report. Standing dissent: B preferred 2a (map-B.md K1) for keeping a preview on designed-site repairs; A accepts the lost preview as the cost. Binding: pooled sites (below the package floor) keep their prepare; existing consumer photo-request.md files and previews stay on disk (signposts 4a).

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/signposts.md, `## Taken`, items that apply)

- 1a: delete the cause and what it makes redundant; add only what removal cannot prevent. 4a: no repair of consumer state. 6a: check main first.
- Exclusion: 5a and 7a (outside calls, recorded model text) do not apply; photo-gate.md is not a recorded model input (no recording pins it).

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: both fixes are removals, so each takes one red-first reproduction in the existing photo-gate.test.ts and deletes the tests whose expectations the removal makes false, each with its reason. No new file, no recording, no live run.

## Leaf architecture

- Owned: `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (the request-file write after `requestMessage`, the package branch of the per-plan prepare loop and any helper or import only it used), `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` (steps 2-3, `## Placement agent instructions`, `## Output`), `.claude/skills/dev-render-satellite/kit/quickref.md`, `.claude/skills/dev-render-satellite/test/photo-gate.test.ts`.
- Interface: stdout keeps `requestMessage(plans)` as the relay source. `PhotoGateResult.requestPath` is removed and its one caller, `.claude/skills/dev-render-satellite/test/render-fixture-run.ts`, is updated (owned) (C). The pooled prepare path is unchanged.
- Consumers of the removed outputs: the build writes `tokens.yaml` (`site-dist.ts`, full build) and commits the package favicon (`render-sites.ts`, `commitPackageFavicon`); placement on package sites reads page markdown and `listPhotoTargets`. Open for the plan: confirm no other reader of a gate-written `06-images/preview/` or `06-images/favicon.png` on a package site (grep the network workspace, render and review scripts), and that `commitPackageFavicon` stays exported for `render-sites.ts`.
- Overlap: photo-anatomy-crop edits the rule sentence inside `## Placement agent instructions` of the same photo-gate.md; file overlap only, no dependency (B).
- Exclusions: existing consumer `photo-request.md` files and previews (signposts 4a); the binding-repair completion record stays.
