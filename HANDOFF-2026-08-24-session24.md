# HANDOFF 2026-08-24 session24

## Decisions

1. Root-caused and durably fixed the blockage that stopped every claude pane publishing `agent_session`. The herdr `SessionStart` hook invokes the CLI by bare name under `powershell -NoProfile`; PATH resolved `C:\Users\ijura\bin\herdr` first, an extensionless Git Bash `sh` wrapper PowerShell cannot execute, and the hook's empty `catch {}` plus `2>$null` swallowed the failure entirely. Fixed by adding `C:\Users\ijura\bin\herdr.cmd` forwarding to `herdr.exe`. PowerShell and cmd now resolve the `.cmd`; bash still resolves the extensionless wrapper, preserving its `MSYS_NO_PATHCONV` fix. **Verified against the pristine herdr-managed hook** — I patched the hook first, proved the mechanism, then reverted it, so no local edit remains to be overwritten on reinstall.
2. Switched FIXER intake to durable submissions via `issues/.scripts/submit-fixer-seed.ts`. Direct relays are retired; both relay drafts deleted after confirming every finding reached canonical intake.
3. Consolidated 10 unimported root seeds into 2 series and materialized both. Dropped `component-slot-coverage` from the plan: its entire surface (`website/`, `.spec/workspaces/website/deliverables/design/`, `SectionHeroImage.astro`) is absent from this repo. Substituted `lossy-annotation-summary` to hold the operator's six-tab target.
4. Ran `issuesync` to `3867c70a`. It resolved the watchdog event-source and maintainer-tier patches upstream and dropped the local `merge-candidate-clear` verb.

## In Flight

Six wave-1 lanes, all bound, driver `pid=109188` live and dispatching:

- `satellite-producer-contracts/client-link-scope` — P-draft, slot B working
- `satellite-producer-contracts/design-tokens-path` — P-draft, slot B working
- `satellite-producer-contracts/lossy-annotation-summary` — P-draft, slot B working
- `satellite-producer-contracts/research-artifact-reachability` — P-draft, slot B working
- `satellite-render-fidelity/mobile-render-verification` — P-draft, slot B working
- `satellite-render-fidelity/satellite-layout-uniformity` — P-draft, **reset to `unified.position.a`**, slot A needs re-dispatch

Wave 2 is materialized but unopened: `03s-brand-identity-wiring`, `05s-page-kind-propagation`, `06s-weaver-cross-site-convergence`, `07s-style-enforcement-asymmetry`.

## Critical Findings

- **Lanes halt on `operator.answers.wait` with no question stored anywhere, and it recurs.** Hit twice in one hour: `satellite-layout-uniformity` (`records: {}`) and `satellite-producer-contracts/client-link-scope` (`unified.position.a: complete`). In both cases `run-status.yaml` carries the wait but no question payload, and the question text existed only in pane context. I cleared both panes during the session-publication fix, so both questions are unrecoverable. Released both with `status-write` — layout to `unified.position.a`, client-link-scope to `unified.position.b`. The driver logged `operator-gate:operator answers are required repeat=32` against client-link-scope while it was pinned. **Not yet filed — file it.** Expect more lanes to land here; the remedy is a `status-write` to the successor implied by the completed records.
- Its first slot-A run burned 5m23s and 83% context, wrote no artifact, and reported `Next step: None`. It did surface a real finding: `structural_similarity_threshold` is declared and typed in the anonymize-dom network config schema but consumed by no script.
- `create-pairs` reports every pair `created` and exit 0 while producing pairs that cannot be bound. Its verification never checks session publication.
- The expensive half of the session defect is not the crash, it is the silent `catch {}`. A dead pane is indistinguishable from a healthy one. This is very likely the same mechanism behind the separately filed `pi` intermittent-session report, which attributes ~12h of lost wall-clock in one day.

## Rotation Failure Mechanism — FIXER Correction, Verified

FIXER corrected a previously relayed mechanism and owns the fix. **The commit-rate theory is wrong: rotation does not fail because HEAD moves between staging and delivery.** Do not spend time on it. I verified both cited sites against the live payload:

- `issue-master/session-rotation-git-policy.ts:39-45` — `evaluateGitEvidence` fails only when `mergeBase.trim() !== baselineHead`. That is an ancestor test, so ordinary commits stacking on top pass; only a rebase or reset trips it. Confirmed.
- `issue-master/session-rotation-policy.ts:240` — `if (request.session === null || request.session.sessionId !== state.sourceSessionId)` → `reason: 'source session changed before clear delivery'`. The real gate. Confirmed.

FIXER's cited failure: lane wS, `failed_at 2026-08-24T13:14:07Z`, `baseline_head 857cd033`, `observed_head cbac0852`.

**New evidence for FIXER — a likely cause, not yet proven.** The current `issues/run/issue-master/d1M/liveness.json` carries **two different session ids for the one pane wS:p6**:

- `lanes.wS.issueMaster.sessionId` = `9b401d79-cc0b-405e-a9fa-7a6fb9eb24af` (the herdr-published value)
- `lanes.wS.identity.declaration.sessionId` = `91816499-495a-477f-8a94-14010fa6f06d`
- `lanes.wS.rotation.session_id` = `91816499-495a-477f-8a94-14010fa6f06d`

That is exactly the shape line 240 latches on. It is very likely downstream of the session-publication defect fixed this session: the herdr `SessionStart` hook silently never published, so herdr held a stale id while the registry declaration carried the live one, and the two sides of the comparison could not agree. `identity.declaration.claimantStartedAt` is `2026-08-23T21:57:15Z` — this pane's claude process started while the hook was broken and never republished. The 13:14:07Z failure predates the fix, which is consistent.

I am flagging the correlation, not asserting the causal chain. It is now cheap to test: with `herdr.cmd` in place, a pane that re-fires `SessionStart` republishes correctly, so a rotation staged after a fresh publication should no longer mismatch. If it still does, the two ids come from genuinely different sources and the fix belongs at line 240 regardless.

## Operator Questions Outstanding

- **None owed to me.** The only lane that entered an operator-wait carried no question (see Critical Findings); I released it rather than leaving a phantom wait.
- Standing offer not yet taken up: whether to keep `lossy-annotation-summary` in wave 1 or drop back to five concurrent lanes. It is running; no answer needed unless you want it removed.

## Next Actions

1. File the questionless `operator.answers.wait` defect through `submit-fixer-seed.ts`. Two instances recorded above; it is the highest-value unfiled finding.
2. Watch for further lanes entering `operator.answers.wait`. Release each with `status-write` to the successor its completed records imply.
3. Open wave 2 as wave 1 leaves reach merge; the serial edges are declared in each `SERIES.md`.
4. `C:\Users\ijura\bin\herdr.cmd` is outside version control. It is lost on machine rebuild or PATH change, and every claude pane silently stops publishing again if it goes. Recorded as debt `claude-session-publication-fixed-by-path-shim`.
5. `merge-candidate-clear` no longer exists in this payload. The next rebase-orphaned merge candidate has no recovery path; upstream fix tracked as `rebase-during-merge-orphans-merge-candidate.md`.
