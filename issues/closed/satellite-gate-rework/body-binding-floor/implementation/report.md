# Implementation report: body-binding-floor

Base `042d4644d` (unchanged through the pass; refresh no-op). Head `72fb8e31a`. Delegated run: U1, U2, then U3+U4 in parallel; U5 was a guard test with no product code, run by A directly.

## Changed files and reasons

- `5eb51a3ae` (U1) `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `finalBodyFor`, `UpdateBlock`, `swapContexts` exported; `assemble` calls the transform. Byte-identical behavior (320/320 tests).
- `5ca0de5fb` (U2) `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` — `staleBodyBindings`, `BodyBindingHalt`, `assertBodyBindings` per plan D3/D5.
- `f46c2ab68` (U3) `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `assertBodyBindings(networkId, targets)` after `targets`, before `versionBySiteId`; `BodyBindingHalt` → `RenderNetworkHalt(code, null, message)`. `dev-render-satellite/SKILL.md` + `kit/quickref.md` halt lines.
- `72fb8e31a` (U4) `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — `assertBodyBindings(networkId, checkedSites.map(s => s.site_id))` after `checkedSites`, before the per-site loop; covers plain approve, intent approve, reject kept-set. Both SKILL.md files name the refusal.

Tests committed at planning (`c13538d8c`): `body-binding.test.ts`, `body-binding-gate.test.ts`, `v2-blocked-entry.test.ts`, fixture synthesis (`fixture.ts`, `fixture-ctx.ts`), `--stale-body` flag, render case.

## Proof results (all on head 72fb8e31a unless noted)

| Criterion | Command | Result |
| --- | --- | --- |
| 1 | `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` | `check c1-c3-render: 0` — stale-body case halts `SATELLITE_BODY_BINDING_STALE` naming site-1/home/content-review, `treeAfterHalt === treeBeforeHalt`. 16/16 pass. |
| 2 | `bun test ./.claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts` | `check c2-gate: 0` — approve, intent approve, reject kept-set all refuse; gate pending, ledger identical. |
| 3 | full render file + full discard suite | `check c1-c3-render: 0`, `check c2-c3-discard: 0` (48/48). Unedited network incl. sentinel page proceeds. |
| 4 | `bun test ./.claude/workspaces/seo/satellite-network/test/body-binding.test.ts` + write-satellite-content suite | `check c4-parity: 0` (7/7 incl. real-`assemble` parity); `check u1-pick: 0` (320/320). |
| 5 | `bun test ./.claude/workspaces/seo/satellite-network/test/v2-blocked-entry.test.ts` | `check v2-blocked-entry: 0` — blocked-finalized record re-enters at review-prep; unfinished record refuses. |

Checks: `cheap` green — `check-cheap-1792613766129-1144541.log`. `akrogon verify`: `verify leaf 72fb8e31a97f60db900ceee4827663fce48b177c: green`.

## Notes

- U2 corrected a stale detail in my brief: `siteArtifactRoot(networkId, siteId)` takes two args (repoRoot internal) — implementation follows the real API.
- `HALT SATELLITE_BODY_BINDING_STALE` prints without colon per existing `RenderNetworkHalt` shape; plan noted this does not match skill-completion's `HALT:` evidence regex — same posture as `NETWORK_BUILD_FAILED`, no hook change (criterion 5 proves blocked outcome via `finalizeDispatch` directly).
- Workspaces lib is outside `skills:typecheck` scope (worker noted; matches sibling libs).
- No known-red, retries, or conflicts. All worker worktrees removed.

## check.fix — 2026-10-21

Review B repaired review-A F1 (`a42a3ece6`: contact-page fixture bodies now at `04-content/bodies/`) and handed two missing-proof items to A. Both repaired at `02188530b` by extending the planned tests (Test-Change trailers citing review-B F1/F2):

- Criterion 4 now has the required before/after byte comparison: `body-binding.test.ts` runs two pages (sentinel + swap-mode) through `assemble-page.ts` at pre-extraction `c13538d8c` (detached worktree) and at the current head and requires identical `pages/` and `evidence/` bytes. Red shown by perturbing `finalBodyFor` (`check h2-break: 1`, `.../check-h2-break-1792614611117-1462605.log`); green after revert (`check h2-all: 0`, `.../check-h2-all-1792614653042-1511816.log`).
- Criterion 5 now exercises the real boundary: `v2-blocked-entry.test.ts` spawns the real `run-sites.ts` on a minimal stale-body fixture (halts `HALT SATELLITE_BODY_BINDING_STALE`), feeds that stderr to `completeDispatchResult`, asserts persisted `completion_outcome === 'blocked'` plus `completed_at`, then re-enters at `review-prep` (exit 0). Red shown by renaming `BodyBindingHalt.code` (`check h1-break: 1`, `.../check-h1-break-1792614505668-1401498.log`); green after revert (`check h1-restore: 0`, `.../check-h1-restore-1792614508007-1401672.log`).
- `plan.md` verification rows for criteria 4 and 5 corrected to name these proofs (plan-correction under check.fix; criteria unchanged).
- Reruns on the repaired head `02188530b`: `check h2-all: 0` (10/10), `check h1-restore: 0`. Criteria 1–3 proofs unchanged by the repair inputs and retained.

## check.fix 3 — 2026-10-21 (red-merge repair)

Rejected merge run: `akrogon verify --attempt 4cae6be4-57b8-4104-a879-81135448acde`, rebase target `6189a4dfa`, rejected top `f69f0b05d458e59462ea7f392a384f8a104a982f`. Failing output (kept log `implementation/check-verify-1792615481846-1767352.log`): `test:render-satellite` red — `chrome-copy-e2e` and `site-nav-e2e` child runners halted `SATELLITE_BODY_BINDING_STALE ... body_missing`, plus two hooks:selftest hook-timeout cases with no established leaf cause.

Repair at `0a85dcc77` (fixtures only): both runners' `writePage` now writes `04-content/bodies/<slug>.body.md` (chrome-copy restores the emitted client link to the sentinel on CTA pages; site-nav also stamps `generation.body_sha256`, which its entries lacked — `{slug}`-only entries are `unverifiable`). Reproducing command rerun on the repaired head:

- `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` — `check render-suite: 0` (`.../check-render-suite-1792615769459-2154189.log`), 246/246 pass, on base `6189a4dfa`, head `0a85dcc772ccaef6f955913a8037be97c4fa4561`.
- `akrogon verify` on the same head: `verify leaf 0a85dcc772ccaef6f955913a8037be97c4fa4561: green` (`check-cheap-1792615713109-2125060.log`).

M3 (hooks:selftest hook timeouts) was recorded by B without established leaf cause; the repaired head carries no hook changes. The full `framework:verify` merge command runs again at merge.

## check.fix 4 — 2026-10-21 (F3: rejected-command replay)

B's F3 handoff required a full replay of the rejected merge command, not the renderer-only subcommand. First replay on `0a85dcc77` was red, surfacing a fourth producer missing the binding input (`check-verify-1792616095028-2313083.log`):

- `test:satellite-fixture-network` `RUN 1 FAILED`, `STEP_FAIL network-human-gate: SATELLITE_BODY_BINDING_STALE ... body_missing` — `run-fixture-network.ts`'s recorded-weave step (`execWeaveCopy`) copies fixture `04-content` trees that never carried `bodies/`.
- M3 resolved as transient: `hooks:selftest` passed 4510/4510 on `0a85dcc77` in the same replay; the earlier hook timeouts did not recur.

Repair at `47285c101` (fixture only): `execWeaveCopy` now writes `04-content/bodies/<slug>.body.md` per manifest page — the assembled doc body with any `kind:"client"` link restored to `[[BODY_LINK_HOST]]` — so the recorded network is bound without touching the committed fixture trees. `test:satellite-fixture-network` green standalone: `check f4-fixture: 0` (`.../check-f4-fixture-1792616246996-2494550.log`).

F3-required replay of the rejected merge command on the repaired head `47285c1018c6349456881015aff241c9d7ffffa9`, base `6189a4dfa484969ac95b6e3608d624d62b6970f8`:

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run framework:verify'
```

Result: `check verify: 0` — `implementation/check-verify-1792616479515-2496666.log`. Stages `framework:verify:cheap` exit 0 (25.8s) and `framework:verify:core` exit 0 (186.9s). All previously red units green: `test:render-satellite` 246/246, `test:satellite-fixture-network` PASS, `hooks:selftest` 4510/4510. The rejected-head record remains in check.fix 3 below: attempt `4cae6be4-57b8-4104-a879-81135448acde`, head `f69f0b05d458e59462ea7f392a384f8a104a982f`, failing output in `implementation/check-verify-1792615481846-1767352.log`.

## check.fix 3 — 2026-10-21 (red-merge repair)

B's re-check found the criterion-5 case still exited `completeDispatchResult` through `NO_LOG` (the seeded handoff declared a log never written, so HALT evidence was never evaluated). Repaired at `dc9144d72`: the case now writes the declared execution log (`result: FAILED` with the HALT line, matching `dispatch-outcome.test.ts`'s failed-log fixture), and asserts `code === 'LOG_RESULT_FAILED'` plus `failure_evidence` contains `FAILED result in log` — pinning the persisted blocked outcome to the failed logged execution. Shown red with the log write disabled (`check h1v2-break: 1` — `NO_LOG` returned, `.../check-h1v2-break-1792614968991-1726566.log`); green restored (`check h1v2-restore: 0`, `.../check-h1v2-restore-1792614974081-1730093.log`).

## Known limitations

None. Wall time: render e2e file ~14s on cached seed; workers' seed builds ~3 min each in their worktrees.
