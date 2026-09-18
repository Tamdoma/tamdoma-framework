# Review A: forms-declaration-route

Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65` · Reviewed head: `233aa74ee` on `forms-declaration-route`

Debate off (`debate: "no"`); no positions/rebuttal artifacts expected. No AREA.md files in the diff — the area-path check is vacuous.

## Verified

- **D1 / AC1** — `finalize/forms-declaration.md` exists: inputs `workspace` + `form_entries_log` (type `path`, existence-validated by `validatePathInput`), `outputs_written` = `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml` (`[workspace]` substitutes via `substituteTemplateSegments`), `outputs` = `log_path` only, matching sibling `content-extraction-finalize` (N5). `deliverable_dir` is a handoff-level output per the plan's interface block, not a subroutine manifest key. Merge keyed by (`action`, `source`), no write on empty/absent entries — matches `forms-config.md` semantics.
- **D2 / AC2** — `page-assembly-finalize.md` Step 9 is collect-and-emit only: fenced `form_entries:` YAML block per N2, `forms.yaml` dropped from the return block, Output section, and checklist; `outputs` += `form_entries` (array). `outputs_written` correctly untouched — it never declared `forms.yaml`, which was the root cause.
- **D3** — `SKILL.md` gains `routes: finalize/forms-declaration → [finalize/forms-declaration]` (resolves via `resolveRouteEntries`), `context_loading` entry with `libraries: []`, and the catalog row.
- **D4 / AC3** — All five files carry `development-forms-declaration` (`checkpoint: false`, `scope: forms-declaration`, `route: finalize/forms-declaration`) between page-assembly-finalize and render-verify. Phase Index rows renumbered correctly (LBW 33, NBW 32, LAND 25, ECOM `5c-forms` sub-number style). Each blueprint's `*-page-render-handoff` `produced_by` retargeted to `development-forms-declaration`; new `*-assembly-forms-handoff` rows added with next-free PCC codes (verified sequential: LBW-030, NBW-041, ECOM-041, LAND-030). New phase is `blocking` in both rows → `checkUnclassifiedPhases` satisfied. Non-adjacent rows (`image-slot-coverage`, `consent-lifecycle-closure`, `site-annotation-proof`, etc.) keep `development-page-assembly-finalize` endpoints — correct per D4.
- **D5 / AC4** — `listDeclaredOutputWindowHandoffPaths(now?)` added to `hook-state-tracking.ts` with the same fresh-read + expired-prune discipline as `matchDeclaredOutputWindow`, sorted output (N4); re-exported through `hook-state.ts`. `formatBlockMessage` emits `declared_output_windows[]` + `owning_route: 'none'` meta and appends `windows=<list|none> owning_route=none`; it only runs after `matchDeclaredOutputWindow` returned false, so the constant is correct. Verbatim assertion updated; new test opens a window, blocks a different path, asserts the message names the handoff path and `owning_route=none`.
- **D6** — `forms-config.md` Single-Writer Rule names `finalize/forms-declaration`.
- **AC5** — Worker exercised `validateHandoffSchema` on a `finalize/forms-declaration` handoff: `valid: true`, no `output-parity-mismatch` or `phase-route-unknown`. Parity check at :292-316 requires `deliverable_dir` covering `forms.yaml`; without it the write is blocked by the declared-output-window guard — the plan's interface block carries it, consistent with sibling finalize handoffs.
- **Test repairs** — `phase-actor` (45→46 LBW, 32→33 LAND), `hook-state` (url-indexing indices +1), `user-phase-gate` (deployment-prep 27→28) all match the inserted phase position.
- **Open limitation confirmed, not a defect** — `dev-assemble-batch` SKILL.md fixed log format has no `form_entries` field; batch→finalize collection channel is pre-existing and unspecified, exactly as the plan's open limitation states. `page-assembly.md` still correctly tells batches to hand entries to `page-assembly-finalize` (the collector), which is unchanged behavior.

## Findings

### F1 — Fix: committed `checksums.json` is stale for the three repaired test files

Plan D7 / checklist item 14: "checksums regenerate last." The report claims `generate-checksums.ts` ran as the last hook-tree write, but the three test repairs (`hook-state.test.ts`, `phase-actor.test.ts`, `user-phase-gate.test.ts`) landed after that regeneration and the checksums were not regenerated again.

Reproduced: `bun .claude/hooks/scripts/generate-checksums.ts` produces a diff on exactly those three entries; `sha256sum` of each file mismatches the committed registry:

- `tests/hook-state.test.ts`: committed `58863bea…`, actual `44c4898d…`
- `tests/phase-actor.test.ts`: committed `1f2d3e97…`, actual `7b4c6229…`
- `tests/user-phase-gate.test.ts`: committed `7259a35a…`, actual `d6cd3055…`

The committed artifact falsifies the integrity claims it exists to record, and the report's "regenerated last" claim is inaccurate. Repair is one regeneration plus amend. (Reverted my verification run's write; worktree is clean.)

## Verdict

**fix** — F1 is a concrete, reproducible defect against checklist item 14 / D7. Everything else in the diff verifies clean against the plan, design exclusions, and live contracts.

---

## Re-check after check.fix (round 1)

Reviewed head: `593b01222` — repair diff from prior reviewed head `233aa74ee` is `checksums.json` only.

- **F1 confirmed resolved.** All three previously stale hashes now match `sha256sum` of the working files (`hook-state.test.ts` `44c4898d…`, `phase-actor.test.ts` `7b4c6229…`, `user-phase-gate.test.ts` `d6cd3055…`). Re-running `generate-checksums.ts` produces a diff on the `_generated` timestamp only — the registry is current. Reverted my verification write; worktree clean.
- No new defects introduced by the repair; the diff touches nothing else.

**Verdict: ready**

---

## Merge evidence (slot A)

- Rebase: `origin/main` fetched at `9c1969b87`; one conflict on `.claude/hooks/checksums.json` (`_generated` timestamp only, generated file). Resolved by taking the leaf side, completing the rebase, then regenerating checksums last per D7 and amending into the checksums commit. Resolved head: `05d63de6a` (prior reviewed head `593b01222`, old base `3f7b9b6ea`). `git range-diff` shows only checksums-registry context changes from upstream hook edits; the functional diff is unchanged.
- Checks on rebased head (`AKROGON_BASE=9c1969b8776d930c42fa7f173f1c2308e68b07a0`):
  - `bun run hooks:parity` — 13 pass, 0 fail
  - `bun run contracts:verify` — `contracts: ok` (pre-existing `test-audit-backlink-portfolio` outputs_written warnings, unrelated)
  - `bun run hooks:selftest` — 1437 pass, 0 fail
  - `test` / `test_changed` are the same parity+contracts pair; covered by the runs above.
- Note: selftest stderr shows `declared_output_windows=` in the emit meta line — that is `emit`'s key=value serialization of the meta field, distinct from the returned `windows=` message text; both correct.
