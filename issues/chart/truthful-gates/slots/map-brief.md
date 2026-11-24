# Chart map brief, truthful-gates, slots A, B and C

Same brief for every seat. Work blind: do not read map-A.md, map-B.md or map-C.md in this folder until yours is written. You may read the shared opening map /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/map-merged.md (sections "Systemic problems" P4, P5, P8, "Forks per chart" the K5 and K1 lines, "Removals" R5) as a carry.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Goal (operator's words, verbatim)

"find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible."

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/truthful-gates/INTAKE.md: seeds #812, #813, #814, #824, #809, #810, #825, #811 copied verbatim. Working outcome (to be settled by this map): every reported gate is deleted with its layer or reports the truth: no success with nothing checked, no false failure, CSP finds its own inputs and output paths, parity checks only what the mockup owns, the Tailwind guide compiles on v4.

## Locks

1. Each seed's `## Operator decision` section in INTAKE.md, verbatim. All eight: "Fix this in the framework, not only on this site." #809, #810, #811 add that the walk's local fix "becomes canonical in the framework after the operator verifies the walk's results" (#809: items 1 to 7 fixed, item 8 not; #810: embed part fixed, "The font part is not fixed"; #811: fixed on the site).
2. Session signposts, A's picks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/truthful-gates/forks/signposts.md `## Taken` and `## Needs`. 3a: a producer/consumer/checker contract lives in one executable definition every side imports (a schema or a script entry point that finds its own inputs); prose points to it. 4a: workflow checks sit at the script boundary of the step that owns them. 5a: proof by committed fixtures and Buffalo replay; any paid re-record cut into its own leaf. 6a: new walks only, no migration, no change to the Buffalo site; the walk's local fixes are ported from its diff as reference, and N3 (operator verification, pending) holds only the leaf porting them. N2 (paid budgets) is supplied: A sets bounds. Reading of "simplify": a check that runs at the boundary of the step owning the rule and lets a later step, stored copy or rerun be deleted counts; a check added on top of an unchanged pipeline does not.
3. Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md, "Standing design lines", especially what a script may decide (one right answer only) and the machinery line.

## Live surfaces

- Framework repo (destination), main at HEAD: /home/ivan/Work/infra/tamdoma/framework. Entry: docs/reference-index.md. Cited in the seeds: `.claude/hooks/scripts/run-verification-gates.ts`, `.claude/hooks/infrastructure/verification-gates.ts` (`gateBindingMatches`, `resolveGateApplicability`, `executeVerificationGates`), `.claude/skills/dev-build-astro/verification-gates.json`, `dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` and `composition-checks.js` (Check 16), `_shared/libraries/markdown-leak-walker/index.js` (`LEAK_PATTERNS`) and `verify-markdown-leak.js`, `dev-build-astro/scripts/verify-content-specimen.js` and the subroutines that run it (`phases/post-build-gate.md`, `fidelity-gate.md`, `whole-skill-default.md`), `design-create-components/`, `dev-build-astro/scripts/verify-variant-parity.ts`, `design-create-components/kit/contracts.md` (`_variant-code`, `_motion-record.json`), `_shared/libraries/csp/scripts/write-policy.ts` (`collectContributions`, `resolveOutput`), `dev-build-astro/scripts/verify-csp-freshness.ts`, `phases/setup.md`, `phases/build-verify.md`, `admin-design-mini-blueprint/SKILL.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `dev-build-astro/libraries/tailwind-integration.md`, `phases/tailwind-setup.md`.
- Buffalo Exterminators repo (read only, never change it): "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators". The walk's uncommitted framework diff is its working tree under `.claude/` (`git -C <repo> --no-pager diff -- .claude` plus the untracked `variant-parity-fixtures/*`). The site's own fix for #811 is under `website/src/styles/` (`app.css`, `variant.css`). Logs cited in the seeds under `.spec/workspaces/website/logs/development/dev-build-astro/`.
- Handed-off framework charts touching this area (read briefs, check what main does now, do not re-chart landed work): issues/chart/csp-authority, dist-checker-truth, built-output-gates, astro-output-gates, website-checkers, checker-false-reports, framework-proxy-gates, split-phase-gates, verify-gate, parity-settle-wait, variant-geometry. Open charts of this session: issues/chart/page-data-by-script (its F1.3 decides whether custom pages leave agent extraction, which may make some extraction-side gates moot), issues/chart/mini-blueprint-path (#816, #820: the mini-blueprint path and its planner inputs, related to #810's font path), issues/chart/browser-gate-cost. Open leaves: /home/ivan/Work/infra/tamdoma/framework/issues/open/ (check for collisions).

## Task

Write a proportional territory map for this chart only:

1. Per seed, what main does now for the cited mechanism (path and symbol), whether a landed leaf already changed it (unchanged, partly fixed, fixed), and for #809, #810, #811 what the Buffalo walk diff changes per file against main.
2. The gate inventory this chart touches: which checks are in the `verification-gates.json` registry, which run outside it from subroutine prose (`verify-content-specimen.js` and others you find), which pass with nothing checked, which can fail valid work. For each: keep, move into the registry, or delete with its layer, and why.
3. The material forks still open after the locks and signposts, each as one question with two or three options, what each option removes, and what it could break or invite later. At least cover: #812 (runner reports "no gate applies to route X" vs `apply-change` binds gates vs zero-applicable is a non-zero exit); #824 (delete `verify-content-specimen.js` and its prose vs the producer writes the wrapper); #810 font part and #825 (the compiler finds `_font-delivery.json` itself like the walk's `findEmbedNotes`, vs a missing input fails, and output paths resolved against cwd vs against `--project` vs refuse an output outside the project); #813 (a real import parser vs a wider regex vs Check 16 deleted if page-data-by-script moves pages to script); #814 (where the blockquote rule lives so it catches `> "..." >` mid-line and passes "Home > Services", and whether text is decoded before matching); #809 (port items 1 to 7 as-is vs re-derive, and item 8: who catches a stale `_variant-code/` after a client-review component change, or whether `code-selectors` should exist at all); #811 (guide uses `@utility` for variant classes, and the `prose` clash: carried CSS layer vs plugin registration).
4. Removals: gates, scripts, flags, prose or registry entries this chart can delete, with evidence nothing else needs them.
5. Proof: which done-criteria are pure script (fixtures, committed Buffalo copies), which need a browser run, and whether any needs a paid model re-record (name the recording and the model-facing input that changes).
6. Pitfalls over the work's lifetime (a new "no gate" message that agents read as success, a font auto-discovery that picks up a stale file, a leak pattern that fails breadcrumbs, a ported diff that drifts from main) and what removes each.
7. A proposed leaf split by outcome with actual dependencies only, naming which leaves wait on N3 and which on other charts' leaves.
8. Foreseeable operator-only needs not already in signposts `## Needs`.

Cite path and symbol for every code claim. Mark low-confidence items. Keep it under 200 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/truthful-gates/slots/map-<your slot letter>.md, then run:

hc send t1xr "done <your slot letter>: <return path>"
