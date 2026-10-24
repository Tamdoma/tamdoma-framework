# Implementation report: rework-entry-phases

Base `042d4644d` (= `origin/main` at implement; refresh was a no-op). Committed head `2df68d689`. Mode: `subagents`, one wave of 3 workers, serial cherry-pick U1→U2→U3.

## Changed files and reasons

| Commit | Files | Why |
|---|---|---|
| `85daff729` (tests, plan-time) | `test/v2-entry-phases.test.ts` (new), `test/rework-content-review.test.ts` (new), `dev-render-satellite/test/photo-gate.test.ts` (+keep describe, `pickTargetSlug` hoisted), `workflow/scripts/test-satellite-network-blueprint.ts` (entry equality → behavioral CLI resolve) | Planned criterion tests, committed red-first |
| `533320309` (U1) | `blueprints/satellite-network-v2.md` | `entry_phases: [content-review, network-photo-gate, network-build, review-prep]` + `## Entry` prose naming the four entries, `--at` flag, `network_id` binding |
| `6c4e0f691` (U2) | `dev-render-satellite/scripts/photo-gate.ts`, `subroutines/phases/photo-gate.md`, `kit/quickref.md` | `keep` reply: `replyEntries()` feeds `buildPhotosDoc` the site's existing `photos.json` entries; same validation + `_content_hashes` re-record as `done`; `reply` unions/`parseArgs`/`usage`/header/`requestMessage` widened; `--placements` with `keep` exits 2 |
| `2df68d689` (U3) | `satellite-network/runbook.md` | `## Rework` between `## Resume` and `## Cooldown Recovery`: entry commands, defect→entry table, `keep`, `renderer_upgrade_path`/`--upgrade`, `previous_phase_handoff_path` convention, RESUME-then-entry order |

No framework entry code touched: `resolveBlueprintEntryIndex`/`enterBlueprintChecked` already did criteria 1-2 (plan D5); criterion 3 needed no product code (characterization test pins it).

## Worker returns

- U1 `263f5727` → picked `533320309`: blueprint only, 4/4 entry tests + blueprint script PASS.
- U2 `47efd99` → picked `6c4e0f691`: keep tests 4/4, replies tests 2/2, typecheck 0; noted `--reply keep --placements` exit-2 implemented but unexercised end-to-end (committed tests cover in-process path; parseArgs line is trivial).
- U3 `81a8580` → picked `2df68d689`: doc-only, grep checks pass.

## Proof results (all on head `2df68d689` unless noted)

- C1 entry behavior — `check v2-entry-phases-final: 0` `implementation/check-v2-entry-phases-final-1792613417243-1089969.log` (4/4); `check blueprint-script-final: 0` `implementation/check-blueprint-script-final-1792613418561-1090338.log` (all PASS, `entries=content-review,network-photo-gate,network-build,review-prep`).
- C2 gate clear — same `v2-entry-phases-final` log, gate-clear case passes.
- C3 content-review rerun — `check rework-content-review-final: 0` `implementation/check-rework-content-review-final-1792613418028-1090146.log` (3/3: schema-valid predecessor handoff, assemble blocks→converges, finalize + verify exit 0).
- C4 keep — `check photo-gate-full: 0` `implementation/check-photo-gate-full-1792613426521-1090576.log` (17/17 incl. stale→render boundary through `renderSites` dev_source).
- C5 runbook — `check runbook-rework: 0` `implementation/check-runbook-rework-1792613437174-1091709.log` (`## Rework` at line 55; RESUME/`--upgrade`/`previous_phase_handoff_path`/`keep` and all four phase names inside).
- `check typecheck-final: 0` `implementation/check-typecheck-final-1792613439888-1091776.log`.
- `akrogon verify` → `verify leaf 2df68d689: green` (`implementation/check-cheap-1792613471635-1092452.log`).

## Red-to-green

- v2-entry-phases: 2/4 → 4/4 after `533320309`.
- photo-gate keep: 3/4 fail → 4/4 pass after `6c4e0f691` (was silently erasing placements).
- rework-content-review: green throughout (characterization, no product change needed).

## Known limitations

- `--reply keep --placements` usage refusal has no committed test (in-process path is covered; the `parseArgs` guard is one line).
- U3's runbook defect→entry table is advisory doc text; the authoritative list lives in blueprint frontmatter.

## Unverified criteria

None.

## check.fix (review B hand-offs)

B/F1 — `rework-content-review.test.ts` case 1 extended (`6189a4dfa`): the
planted network enters the real `enter-blueprint.ts --bind network_id=<id>
--at content-review` CLI, the operator-written review handoff is validated
through `validateHandoffSchema` with `handoffPath` + `deliverySkill` (the
context `handoff-schema.ts` supplies, with `CLAUDE_PROJECT_DIR=REPO` so the
fit branch builds), the new walk is asserted to carry no completed
content-finalize dispatch (entry deleted the previous blueprint records),
and the retained predecessor handoff is read back to assert its
`manifest_path`, `batch_assignments_path`, `output_path` resolve under the
bound network's artifact root. Amber: blueprint `entry_phases` temporarily
reverted to `[network-photo-gate, network-build, review-prep]` (uncommitted)
turned the case red at the enter CLI with exit 1 `ENTRY_PHASE_NOT_DECLARED`
(`check rework-content-review-deliberate-break: 1 implementation/check-rework-content-review-deliberate-break-1792614000277-1186876.log`);
restored blueprint runs green (`check rework-content-review-extended: 0
implementation/check-rework-content-review-extended-1792613996496-1186475.log`,
3/3).

B/F2 — deliberate stale-hash break of keep on head `6189a4dfa`. The first
attempt was invalid: it iterated a nonexistent `doc.pages` property, so
both red cases stopped at a TypeError before any hash comparison
(`check keep-deliberate-stale-hash-break: 1 implementation/check-keep-deliberate-stale-hash-break-1792614025165-1188355.log`);
review B's re-check caught this and rejected the recording. Redone
correctly: in `photo-gate.ts`, after `buildPhotosDoc` for
`reply === "keep"`, the built doc's top-level `_content_hashes` map was
overwritten with the previously recorded map (entries preserved, hashes
stale). The keep suite went red in exactly the two hash-sensitive cases
with real hash mismatches — `keep re-validates existing entries and
re-records _content_hashes from edited bodies` (expected
c58c72d2…/b586bd27… body hashes, received the stale recorded
d5a8ef57…/b586bd27…) and `the build halts PHOTO_PLACEMENT_STALE after the
body edit and renders after keep` — while the file-presence and
no-photos cases stayed green (`check keep-stale-hash-break-v2: 1
implementation/check-keep-stale-hash-break-v2-1792614227547-1221755.log`,
15 pass / 2 fail). `git checkout` restored `photo-gate.ts`; rerun green
(`check keep-restored-v2: 0 implementation/check-keep-restored-v2-1792614236052-1222730.log`,
17/17).
