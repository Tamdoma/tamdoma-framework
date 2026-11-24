# Implementation report: geo-pages-own-stem

Base: `f0c8cf52def548f077d07e3b7b742e551b37d362` (AKROGON_BASE, refreshed at check.fix). Originally `01569d27e7c221be005f4dea80df7bfb3678646c`; the branch was already on current main at implement start. Refreshes: one, at check.fix — prior base `01569d27e7`, new base `f0c8cf52de`, prior head `8e7978e4ac` (pre-rebase; `a66d806b4` was the reviewed head at check.review, `a9f0e5d4e`/`48e3f12ae` A's F5/F6 commits before the rebase), handed-off head `2b545dc655` on the new base. Serial-solo implement (every wave held one unit), no workers.

## check.fix round (review-B F5/F6 handed to A; F3 operator action)

- F5 `b435359986` (pre-rebase `a9f0e5d4e`) — `[wf-c5a]` stem assertion now allows a split `service-area` stem (`/^service-area(-(?!combo\b)[a-z0-9-]+)?$/`); sidecar base stem remains pinned by `[gso-c5]`. Green: `check impl-wfc5a: 0`.
- F6 `2b545dc655` (pre-rebase `48e3f12ae`) — `[gso-c1]` now proves all 25 `geo_area` entries of the committed `ia/buffalo/run/page-plan.yaml` (16 buffalo-ny + 5 sanborn-ny + 4 niagara-falls-ny); the extra nine join the scope as facts-only pages needing no reads.yaml row. Deliberate-break proof: `SERVICE-AREA -> location` in `BASE_STEMS.local` turned the new assertions red (`check impl-gso-c1-red: 1`, kept log under `implementation/`); green on the restored head `check impl-gso-c1-full: 0`.
- Proof on the rebased committed head `2b545dc655`: `bun run hooks:typecheck` clean; `check impl-gso2: 0` (all `[gso]` + `[wf-c5a]`, 8 cases); `check impl-ia-spine4: 0` (179/179, ~31s); `akrogon verify` green — `verify leaf 2b545dc655fd7453c1252ceb0ff5996cbd316efa: green`, cheap log `implementation/check-cheap-1795386252977-2000000.log`.
- F3 (paid-run `--sessions` reservations absent for the N2 captures, and the free-reproduction step between the failed and green stage-6 invocations) is an operator action recorded in `review-B.md`; this pass ends `failed` naming it, per the operator-only rule.

## Commits

- `63c21a9ae2` — `[gso]` criterion tests, red-first at planning.
- `7da5d64e2d` — borrows deletion end to end (code, prose, regenerated plans/scopes, plan-units-before deletions, README).
- `8e77e7bf9b` — stage 6 Buffalo re-record (N2).
- `bf9cd2b448` — stage 7 Buffalo re-record (N2).
- `4f81d8b31e` — two wrong-expectation corrections in `[psb-c1]` and `[e2e-c2]` (Test-Change).

## Changed files and reasons

- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` — `resolveStem` loses the borrows branch and callback; `borrowed_from` out of `RouteEvidence`/`Evidence` and their shapes.
- `.claude/skills/arch-create-wireframe/scripts/plan-units.ts` — `evidenceOf` returns `facts_only`/`no_read` for `geo_area`/`geo_service` by role; borrow branch and `borrowed_from` out of `ownRead`; header comment.
- `.claude/skills/arch-create-wireframe/scripts/wireframe-scripts.ts`, `assemble-wireframes.ts` — `borrowed_from` handling out; `ownRead` filter simplified (borrow-candidates mechanism untouched).
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` — `BORROWING_ROLES`, `borrowOf`, `BorrowEntry`, `Borrow`, `PLAN_ENTRY_SHAPE.borrows`, the stamped-plan geo `borrows` requirement, `StampedEntry.borrows`, `BORROW_UNKNOWN`, `BORROWS_MISMATCH` out; geo `services`/`reads` recompute from the `city/<office city>[/<service>]` key holder and the office's `city_service` pages; `SERVICES_MISMATCH` detail names the refused service.
- `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts` — `stampPlan(iaText, plan)`: no `borrows` write; `STAMPED_KEYS` keeps `borrows` so a stale key is dropped; `--phrases` kept as a required CLI arg (stable contract); docstring updated.
- `.claude/skills/arch-create-ia/scripts/check-page-plan.ts` — `BORROWS_MISMATCH` out of the code list comment.
- `.claude/hooks/tests/harness/stamped-plan.ts`, `recording-driver-inputs.test.ts`, `.claude/workflow/scripts/run-batch-lane-trace.ts` — `stampPlan` signature callers.
- Prose: `arch-create-wireframe/kit/contracts.md` (Stems, Geo Pages, Evidence), `kit/quickref.md`, `subroutines/prep/plan-units.md`, `definition/section-skeleton.md` (`geo-areas.md` input), `arch-create-ia/SKILL.md`, `arch-create-ia/kit/contracts.md`, `subroutines/mapping/local-pages.md`, `subroutines/output/site-tree-diagram.md`.
- Regenerated (stamp route + `cut-scope.ts`, never hand-patched): `ia/buffalo/run/page-plan.yaml` (25 `borrows` dropped), `evidence/buffalo/scope.yaml` (16), `wireframes/buffalo/inputs/scope.yaml` and `scope-first.yaml` (re-derived). National/ecommerce plans byte-identical after the stamp.
- Deleted: `plan-units-before/buffalo/`, `plan-units-before/buffalo-first/`. README `plan-units-before` paragraph updated.
- `ia-spine.test.ts`: `[gsp-c1]` rewritten (borrows assertions out; borrow-only tests deleted — reader coverage moved to `[gso-c3]`); `[gsp-c2]` keeps only national/ecommerce byte-equal rows; `[wf-c5a]` asserts facts-only service-area; `[wf-a1]` geo stem split from landing; `[ia-c5]` retitled; `PlanEntry`/`WfEvidence`/`stampPlanIn` updated; `[psb-c1]`/`[e2e-c2]` expectation corrections (`4f81d8b31e`).
- `page-identity.test.ts`: `[gsp-c3]` borrow-pinning describe deleted citing #797; overwrite test retitled (still proves a stale `borrows` is dropped).
- Recordings: `wireframes/buffalo/` and `seo-planning/buffalo/` re-recorded.

## Grant accounting (N2)

Grant bounds: capture-wireframes buffalo <=2 invocations reaching a paid session, <=8 `claude -p` sessions inside each; capture-seo-planning buffalo <=2, <=1 session inside each.

- wf-rec-buffalo invocation 1 — DONE, exit 1: `finalize-rerun` refused (`WIREFRAME_INVALID`: model wrote `required_topics[2]` as a one-key map). Failure evidence was kept under the scratch evidence root and removed with it. Paid sessions reached: prep, card slots, finalize, added-card slot, finalize-rerun.
- (free) wf-rec-buffalo retry — refused at `createReplayConsumer` (scratch dir inside the worktree, dirty tree). No paid session; does not count against the session bound.
- wf-rec-buffalo invocation 2 — `check wf-rec-buffalo: 0`. Recorded `wireframes/buffalo/` at `8e77e7bf9b`. Sessions inside: prep, card slots, finalize, added-card slot, finalize-rerun (<=8 bound met). Wall ~16 min per pass.
- seo-rec-buffalo invocation 1 — `check seo-rec-buffalo: 0`. Recorded `seo-planning/buffalo/` at `bf9cd2b448`; `SEO_PLAN_OK pages=42`; one session inside (<=1 bound met). Wall ~7 min.
- Scratch evidence roots under $TMPDIR removed by the leaf after the runs.

## Commands and results (kept logs in this folder)

- `bun run hooks:typecheck` — clean after every change.
- `check impl-gso` — 5 pass, 1 fail (`[gso-c5]` red on the stale stage-6 recording before the re-record; green after).
- `check impl-gsp` — 9 pass (both byte-equal national/ecommerce rows green).
- `check impl-ia5` — 3 pass.
- `check impl-pci` (page-identity.test.ts) — 37 pass.
- `check impl-rdi` (recording-driver-inputs.test.ts) — 8 pass.
- `check impl-gso-c5` — 10 pass, 1 fail: `[wf-c14]` spawn `null` under host contention, green on isolated retry (`check impl-wf-c14`: 0).
- `check impl-psb`, `check impl-e2e-psb` — corrections green.
- `check impl-ia-spine` — 176 pass / 2 fail before corrections; `check impl-ia-spine2` — one unnamed hook timeout (contention, no diff cause); `check impl-ia-spine3` — 178 pass / 0 fail on `4f81d8b31e` (~44 s).
- `check impl-seo` — 8 pass (all three cases replayed stage 7).
- `akrogon verify` — `verify leaf 4f81d8b31ea1950327f375e73c17bec66122834b: green` (cheap checks kept log in this folder).

## Done-criteria

1. `stem: service-area` + `facts_only`/`no_read`, no `borrowed_from` — `[gso-c1]` green (16 pages, FACTS_ONLY lines).
2. `geo_service` → `service-area-combo` on a hand-built entry — `[gso-c2]` green.
3. `borrows` key refused by the reader; stamp writes none; refused service named — `[gso-c3]` green (`SERVICES_MISMATCH ... services [unicorns] must be one service ...`).
4. national/ecommerce byte-equal + buffalo folders gone — `[gsp-c2]` kept rows and `[gso-c4]` green.
5. Stage 6/7 replays — `[gso-c5]`, `[wf-c1]`, `[seo-c1]` green on the re-recordings.
6. Model choice: the `service-area` sidecar's section list + `resolution_brief` in `_section-source-map/service-area.yaml` left for the reviewing seat (implementation note in plan.md records the reading; unproven by script).

## Known limitations

- Criterion 6 is unverified by script by design.
- `geo_area`/`geo_service` `reads` remain on the plan and checked (geo-reads-leave-ia-plan rides the next stage-4 re-record); the stamp's required `--phrases` arg is retained as part of its stable CLI contract.
- Buffalo-era `city_service` town pages keep `service-location` (design's stated limit).
- Flakes seen under host contention (spawn `null`, hook timeout) retried green; no cause in the diff.

## Grant accounting (N2 extension, 2026-11-23)

The operator extended N2 to authorize one more Buffalo stage 6 capture at the existing pins, with up to eight sessions per invocation. The grant also covered the remaining Buffalo stage 7 capture with one session. Two prior wireframe invocations and one prior SEO invocation had reached a paid session. Those runs are historical and lacked reservations. The earlier green wireframe capture was paid. The operator's 2026-11-23 extension and restart authorized the reserved replacement recordings used for criterion 5.

| Run ID from `budget.jsonl` | Reserved | Parent sessions launched | Reason and result |
|---|---:|---:|---|
| `ba0c332c-b52b-4372-ae4a-b99123812073` | 8 | 0 | Reserved `--sessions 8` for the extended stage 6 capture's maximum. The command wrapper timed out before admission or recorder launch. There is no `check_start` or capture pair for this run. The reservation counts toward the rolling budget. |
| `ea83b46f-9179-4333-ac4b-d69e4b2c0e16` | 8 | 6 | Reserved the same stage 6 maximum on restart after the pre-admission timeout. The wireframe recorder passed section traceability and recorded at `f3a73d7d9b`. The metadata records $7.0652202 and six sessions. See `check-wf-rec-buffalo-1795420849353-3722472.log`. |
| `9402c180-21ab-4fa2-b77b-9ba1a25832bb` | 1 | 1 | Reserved the stage 7 recorder's single session to refresh SEO from the new wireframes. It returned `SEO_PLAN_OK pages=42` and recorded at `6f54d55a5a`. The metadata records $2.4270524. See `check-seo-rec-buffalo-1795421288164-3743976.log`. |
| **Extension total** | **17** | **7** | **$9.4922726 recorded model cost.** |

Both completed drivers reported the consumer and scratch paths absent and zero trust entries. The shared scratch path prepared before the first attempt is also absent. No consultant replacements are recorded. The missing reservations on the historical runs remain documented in `review-B.md`.

- Replay refresh after the runs: `check impl-ia-spine5: 0` (179/179 on the new recordings). `akrogon verify` was green on `6f54d55a5a92036735a26577e1eef60c8a819bb6`, with cheap log `implementation/check-cheap-1795421710815-1799360.log`.
- Criterion 6 note for the reviewers: this stage-6 run is a fresh recording, so its `service-area` sidecar's section list and `resolution_brief` are the recorded model choice to read (paths as in the verification table).

## check.fix round 2 (review-B round-2 F5 handed to A)

- F5 `4c939bad32` (pre-rebase `1c740b44c`) — `[wf-c5a]` drops the stem-name assertion and comment entirely; a name regex cannot express a split stem (B's kept probe `check-recheck-b-split-stem-1795421929994-2616617.log` passes on `service-area-combo-local`, which name-matching rejects). The facts-only evidence check stays; `[gso-c5]` keeps the base-stem and membership proof on the real sidecar.
- Refresh: branch rebased onto `origin/main` `4736ba2d38` (from `f0c8cf52de`), clean, no conflicts. Prior head `6dbb69b75` + A's F5 commit.
- Proof on the repaired, rebased head `4c939bad32`: `check impl-ia-spine6: 0` (179/179, unfiltered — the named proof); `akrogon verify` green — `verify leaf 4c939bad32ddd4b31778f5b92ab96b5a3bef2a14: green`, cheap log `implementation/check-cheap-1795422208619-3159392.log`.
- No open items handed back: B's F8 accounting repair landed in this report earlier this round; the operator action is closed.
