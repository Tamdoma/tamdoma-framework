# Brief 1: design-prep carries redesign reasons (U1)

## 1. Goal

Make `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` carry a redesign's reasons into the spec of the unit it emits, refuse an operator request with no usable reason, name a package-replacing unit a redesign in its objective, and rewrite an outstanding redesign spec whose content changed. Plan decisions D1-D6 (plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/redesign-carries-reason/redesign-carries-reason/plan.md`).

## 2. Numbered acceptance criteria

The planned tests are already committed in `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, describe `redesign carries reason (redesign-carries-reason)`. All 11 must pass:

1. Operator-named packaged site with `operator_reasons[<site>]`: spec `redesign == {replaced_revision: <pkg revision>, operator_reason: <text>, gate_reasons: [surviving pending review reasons..., this site's blocked-row reasons at pkg revision...]}`; objective names a redesign of that revision and contains `spec.redesign`; `check-design-instructions.ts --spec` accepts it (that part also needs U2's key change; in your worktree the --spec assertion of criterion 1 will fail until U2 lands, which is expected — report it, do not work around it).
2. A blocked row for the site at an earlier revision is not carried.
3. A named site whose request is not consumed for it, with no entry / no field / blank entry / non-object `operator_reasons` / a key outside `operator_named_sites`: exit non-zero, stderr `DESIGN_REQUEST_INVALID` naming the site or the field `operator_reasons`, no handoff, no spec for any site, request file untouched. A request already consumed for a site needs no reason.
4. Moved plan inputs over a package → `{replaced_revision, gate_reasons}` (no operator_reason), objective names the revision. Operator-named site with no package → `{operator_reason, gate_reasons}` (no replaced_revision), create objective byte-identical. Unnamed create and repair/rebind units → no `redesign`.
5. Edited `operator_reasons` + rerun before the run's log is done → spec carries the new reason, handoff bytes unchanged. Byte-identical rerun writes neither file (mtime unchanged). After the handoff's log is DONE, an edited reason does not rewrite the spec.

Also all other tests in design-prep.test.ts and repair-regressions.test.ts must stay green.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- design-prep.ts: request read :515-516, `GATE_REASON`/`currentGateReasons` :572-600, site loop :602-853 (review-request branch :712-724, operator override :726-729, moved inputs :735-737, unit/handoff :768-786, spec :805-844, consume :846-850), `consume` :243-250, `logIsDone` :258-265, `blockedVarietyPath`/`writeBlockedRows` :221-225, `siteHandoff` :329-369.
- `.claude/skills/_shared/libraries/site-design.ts:1131` (`isDesignRequestConsumed`)
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:722` (`BlockedVarietyRow {site, revision, reasons, at}`)
- Existing pattern to copy for a refusal: `RENDERER_UPGRADE_INVALID` at design-prep.ts:902-918 (stderr line + `process.exit(1)`).

## 4. Change list and needed interfaces

Owned path: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` only. No prerequisite. No shared test resource. Worktree created at `f3d434c8ba63ccd2be8df442ed3b71ba50037f8e`.

- **D1** `interface Redesign { replaced_revision?: number; operator_reason?: string; gate_reasons: string[] }`. Keys absent (not undefined/null) when not applicable, so the YAML has no such key. `gate_reasons` order: surviving review reasons first, then current-revision blocked reasons; duplicates dropped keeping first.
- **D2** Replace :515-516 with one boundary parse before the site loop. Produce typed `{ named: Set<string>; reasons: Record<string,string>; record: RequestFile | null }`. Refuse (stderr `DESIGN_REQUEST_INVALID: <request path>: <field or site>: <problem>`, exit 1) when: `operator_reasons` present and not a plain object; a key not in `operator_named_sites` (name the key); a value not a string or blank after trim (name the site); a named site with no entry whose request is not consumed for it, i.e. `!isDesignRequestConsumed(request, site, readPackage(join(artifactRoot, site))?.revision ?? 0)` (name the site). Absent `operator_reasons` = `{}`. `readPackage` is declared later in the file (:541) as a function declaration, so it is hoisted; move code only if needed. The refusal must happen before any site handoff/spec/display-copy write and before any `consume`.
- **D3** Factor the review-request dead-reason filter (:713-716) into one helper (e.g. `liveReviewReasons(reviewRequest, siteId)`) used by the repair branch and the redesign object. Read `homepage-design-blocked.json` once at top (`readJsonIf<BlockedVarietyRow[]>(blockedVarietyPath) ?? []`). For a redesign: review reasons only when `reviewRequest !== null && !isDesignRequestConsumed(reviewRequest, siteId, currentRevision)`; blocked rows with `row.site === siteId && row.revision === pkg.revision` (no package → none). Do not carry binding-repair text. Existing `consume` calls stay unchanged and run after the spec is built.
- **D4** `SiteUnit` gains `redesign: Redesign | null`, set by one expression: non-null when `repair === null && (operatorRedesign || pkg !== null)`. `replaced_revision` when `pkg !== null`; `operator_reason` when `operatorRedesign`.
- **D5** `siteHandoff` objective: with `replaced_revision`: `'Redesign the homepage for site ' + s + ' of network ' + n + ', replacing saved revision ' + r + '; spec.redesign lists the reasons the new package resolves.'` Otherwise unchanged.
- **D6** Handoff write rule unchanged (new file or id differs). Spec written when the handoff was rewritten, OR when `unit.redesign !== null` and the on-disk spec text !== `yaml.dump(spec)` and `!logIsDone(handoff.outputs.log_path)`. Add `if (unit.redesign !== null) spec.redesign = unit.redesign;` beside `spec.repair`. Update the comment at :841-843 to state the rule.

## 5. Do-not, reasons and exceptions

- Do not touch `check-design-instructions.ts`, unit text, SKILL.md or runbook (U2/U3 own them).
- Do not change the repair route, `DESIGN_REPAIR_ALLOWANCE`, network-plan.ts or run-satellite-live-replay.ts (design exclusions; they read only `operator_named_sites`).
- No package deletion, no comparison of old and new package bytes, no fallback for an old-shape request (design signpost 6a).
- No broad try/catch added.

Standing exclusions: never run any `git stash` subcommand (all worktrees share one stash; a pop can lift a sibling worker's edit); to check base behaviour use a second worktree of the base. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft f3d434c8ba63ccd2be8df442ed3b71ba50037f8e` and make the unit's one returned commit. Never stop a process by command-line pattern (`pkill -f`, `killall`); use `akrogon stop-run <run-id>`. Write and edit no test file: a planned test that is wrong or stays red once your code is correct is a mismatch returned to A with evidence. Do not change scope or interfaces outside this brief; return a mismatch naming the conflicting requirement, the evidence and the smallest brief correction. No commit co-author lines.

Reasons and exceptions restated: the stash ban protects sibling workers (no exception); tests are locked after planning (exception: none for workers); scope changes need a revised brief from A.

## 6. Ordered steps

1. Read the read-first list and trace the loop for an operator-named packaged site with a pending review request.
2. D2 boundary parse (criterion 3).
3. D3 helper + blocked read, D1/D4 redesign object, D5 objective (criteria 1, 2, 4).
4. D6 spec rewrite (criterion 5).
5. Run the commands in section 7.

Advisory size: 1 file, under 20 turns.

## 7. Commands

Run `bun install --frozen-lockfile --backend=copyfile` once in the worktree first.

- `akrogon run-check --name u1-criteria -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "redesign carries reason"` (criterion 1's --spec assertion fails until U2 lands; everything else green)
- `akrogon run-check --name u1-design-prep -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts ./.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts -t '^(?!.*redesign.carries.reason).*'`
- `akrogon run-check --name u1-typecheck -- bun run skills:typecheck`

Note: `bun test` needs the `./` prefix for paths under `.claude/`.

## 8. Done-when, evidence and report

Done when the commands above pass (except the expected criterion-1 --spec assertion). Report which assertion is the only remaining red, with the log line.

Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line; read logs back with `akrogon log <path>`. Paste at most a short excerpt.

End your return with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <id>
