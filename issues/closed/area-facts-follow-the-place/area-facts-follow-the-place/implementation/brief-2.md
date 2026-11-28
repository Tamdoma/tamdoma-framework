# Brief 2: rebuild client-voice-spine local and SAB inputs (U2)

## 1. Goal

The client-voice-spine local and SAB cases get their own inputs in the current wireframe layout: tree-form `ia.md`, stamped `page-plan.yaml`, and a wireframes folder W built by the real wireframe scripts on synthetic inputs, with page briefs carrying `page_role`, `services`, `office` and `area`. `capture-local.ts` passes `ia_path` and `page_plan_path` for both cases. Plan decisions D14 to D17 and the 2026-11-24 implementation notes.

## 2. Numbered acceptance criteria

1. Local, `.claude/hooks/tests/fixtures/client-voice-spine/local/inputs/` holds `ia.md`, `page-plan.yaml` and `wireframes/` (W). Same six routes as `../website/inputs/rewrite/ia/ia.md`. Page plan roles: `/` home; `/locations/summit/` `gbp_landing_page`, `office: summit` (and `offices` as today); `/services/sports-injury/`, `/services/pelvic-floor/`, `/services/post-surgical-rehab/` `page_role: city_service`, `office: summit`, `services: [<its key>]`, IA TYPE stays `SERVICE`; `/contact/` utility. No geo page.
2. SAB, `local/sab-inputs/` holds a tree `ia.md` with three root rows (no Home): `/services/sports-injury/` (SERVICE) and `/service-areas/union-county/`, `/service-areas/morris-county/` (SERVICE-AREA). Stamped `page-plan.yaml`: service page `page_role: service`, `services: [sports-injury]`; each county page `page_role: geo_area`, `area: Union County` / `area: Morris County` (exactly as `sab-inputs/business/business/info.md` names them), no `office`. W rebuilt the same way. `meta-mapping.md` and `business/` stay.
3. For every route of both cases, `bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <W> --route <route>` exits 0 and its `page_brief` carries the planned `page_role`, `services`, `office`, `area` (a route with no page brief is fine only where the scripts write none, for example `/` or `/contact/`; say which in the report).
4. Each W passes `bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts --wireframes <W> --evidence <E> --business <B> --json` (verdict PASS).
5. Area sections: the local service stem and the SAB service-area stem hold `local-area` (gate `AREA_SECTION_MISSING`). The local location stem keeps an area section (today `areas-served`), and the SAB service stem keeps an area section, each with a brief asking for local area content (nearby towns, neighbourhoods, landmarks, community, local history), so Step 5b point 1 counts them as area-using. Keep other section ids of today's stems where the scripts allow.
6. `bun .claude/skills/write-content/scripts/map-unit-types.ts <page-plan> LOCAL` exits 0 for both plans, and for local gives the same `unit_id`, `unit_type` and `output_relpath` as for `../website/inputs/rewrite/page-plan.yaml`.
7. `scripts/capture-local.ts`: `localPrepHandoff` sets `ia_path: abs(LOCAL_INPUTS_REL) + '/ia.md'`, `page_plan_path: abs(LOCAL_INPUTS_REL) + '/page-plan.yaml'`, keeps `wireframes_path`. `sabPrepHandoff` adds `page_plan_path: abs(SAB_INPUTS_REL) + '/page-plan.yaml'`, and `seedSab` copies `page-plan.yaml` with the other names. `localRewritePrepHandoff` inherits. Update the header comment lines 15 to 24 if they name inputs.
8. `local/README.md`: inputs bullet says local has its own IA, page plan and W (meta mapping and `writer-objective.md` still reused by path); a `## Rebuild` section lists the exact commands that rebuild both W from `local/rebuild/<case>/`; the SAB paragraph names the tree IA, page plan and rebuilt W. Keep it short.
9. `bun run hooks:typecheck` passes.
10. Nothing is a recording: no client text, all synthetic. The business data is the invented Hollow Brook fixture.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/local/README.md`, `scripts/capture-local.ts` (seed, `seedSab`, `localPrepHandoff`, `sabPrepHandoff`), `scripts/capture-website.ts` `prepHandoff` (about line 363)
- Today's inputs: `local/inputs/wireframes/**` (copy of `../website/inputs/rewrite/wireframes/` with a `local-context` section on the service stem), `local/sab-inputs/{ia.md,meta-mapping.md,wireframes/*.md,business/}`, `../website/inputs/rewrite/{ia/ia.md,page-plan.yaml,meta-mapping.md}`, `../website/business/`
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` (`ROLE_TYPES`: `city_service` takes TYPE SERVICE, `geo_area` takes SERVICE-AREA; plan shape) and `stamp-page-plan.ts` (`--ia --plan --phrases`; the CLI needs `--phrases` but `stampPlan` does not read it)
- Wireframe scripts in `.claude/skills/arch-create-wireframe/scripts/`, each with a `// Usage:` header: `build-parse-list.ts`, `build-digests.ts`, `check-evidence.ts`, `plan-units.ts`, `pool-cards.ts`, `count-topics.ts`, `borrow-candidates.ts`, `assemble-wireframes.ts`, `verify-section-traceability.ts`. Order and inputs: `.claude/skills/arch-create-wireframe/SKILL.md`, `subroutines/prep/plan-units.md`, `subroutines/finalize/pool-stems.md`.
- Pattern that runs this chain in a test fixture: `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts` and `.claude/hooks/tests/page-identity.test.ts` (plan-units call).
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` (`wireframeLayout`, layout refusals)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `.claude/hooks/tests/fixtures/client-voice-spine/local/inputs/**`, `local/sab-inputs/**`, `local/rebuild/**` (new), `local/README.md`, `scripts/capture-local.ts`. No shared test resource. No prerequisite. Worktree created at commit: `1b73df42e2`.

- Build-only synthetic sources go under `local/rebuild/local/` and `local/rebuild/sab/`: a zero-read competition run (`report.yaml` with no ok reads), marks, topic map, the evidence folder E, and the business folder B the scripts read (for SAB: `../website/business/` without `locations/` plus `sab-inputs/business/` over it, as `seedSab` does). Only what the rebuild needs.
- Sidecars (`W/_section-source-map/<stem>.yaml`) are hand-written synthetic inputs. With zero reads, every section is `default` or operator sourced as the scripts allow.
- Script outputs (stem lists, stem briefs, page briefs, route facts) come from running the scripts, never hand-edited. If a script refuses valid zero-read input, try the closest supported input (for example one synthetic read whose hosts are invented) and report which script refused, with the error text.

## 5. Do-not, reasons and exceptions

- Do not edit any `*.test.ts`, `replay.ts`, or `local/recording/`, `local/sab-recording/`, `website/**`. Tests are locked. Recordings are A's paid run. If a test or recording blocks you, return a mismatch with evidence.
- Do not run `capture-local.ts` or any `claude -p` session. Paid runs are A's, under a grant.
- Do not change any skill script or skill text. A script that refuses valid input is a finding to report, not to patch.
- Never run any `git stash` subcommand: all worktrees share one stash.
- To set work aside, make a WIP commit. Before returning, `git reset --soft 1b73df42e2` and make one commit for the unit.
- No `pkill -f`, `killall` or pattern kills.
- Never open or write `.env` files.
Reasons restated: tests and recordings are locked or paid, scripts belong to other leaves, the stash is shared. Exception: a revised brief from A.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Write local `ia.md` and the unstamped plan, stamp it (criteria 1, 6).
3. Write `local/rebuild/local/` sources and sidecars, run the chain into `local/inputs/wireframes/` (replace today's copy), check criteria 3, 4, 5.
4. Same for SAB (criterion 2 to 5).
5. Edit `capture-local.ts` and README (criteria 7, 8). Typecheck.
6. One commit, message `test(client-voice-spine): rebuild local and SAB inputs in the current wireframe layout`, no co-author line. Its final trailer block holds one `Test-Change: <exact path> rebuilt per brief criterion 2 (area-facts-follow-the-place)` line for each changed or deleted existing file under `fixtures/` (list them with `git diff --name-status --diff-filter=MD 1b73df42e2`), each trailer on its own single line.

Advisory size: about 30 small files, under 60 turns.

## 7. Commands

Name each kept run through `akrogon run-check --name u2-<label> -- <cmd>`:
- each `read-wireframes.ts` route check, each `verify-section-traceability.ts --json`, each `map-unit-types.ts` call
- `bun run hooks:typecheck`
No test suite is run by this unit.

## 8. Done-when, evidence and report

Done when criteria 1 to 10 hold and the unit is one commit. Cite each `check <label>: <exit> <path>` line, the page brief fields per route, the exact rebuild commands, and any script that refused input.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
