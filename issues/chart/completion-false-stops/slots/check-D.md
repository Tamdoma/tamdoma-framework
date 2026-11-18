# Check D: completion-false-stops

Read at HEAD fbc38bcc00, 2026-11-18. `H:` = `.claude/hooks/`.

## 1. Final shape

- S1 Taken 2a says the full-unit manifest keeps "the request identity stable". It does not by itself. `requestIdFor` hashes the manifest's unit list (`.claude/skills/_shared/scripts/unit-outcomes.ts:143-153`), and the first prep writes a plan-only manifest (`design-prep.ts:473-479`). The plan's outcome is then stored under a request id that the later full list no longer produces. Fix: bind that the full unit list, with byte-stable unit entries, is written from the first prep, before the plan dispatch.
- S2 Taken 1a keeps "declared `gate.artifacts`" bound but does not say they must be files. `gateInputRevision` tree-hashes any directory it is given (`H:infrastructure/residue-triage.ts:458-475`), so one declared folder brings #691 back. Fix: bind that a declared artifact is a file and a directory entry is refused as a config error.

## 2. Leaf review

crashed-child-stop
- C1 Criterion 2 needs "exactly one notice reaches the orchestrator", but the surface is left open for the plan and the stop hook prints only to its own log. A key part has no proof it can be met. Fix: bind the surface now (the completion notice state at `H:infrastructure/hook-state-tracking.ts:976-977` is the candidate) and word the criterion as "the next orchestrator-visible hook output carries the notice once, also when the worker stops again".
- C2 Missing decision: a handed-back worker whose child is listed running in the stop's task snapshot. Criterion 2 does not list it and criterion 3 covers only handback and shells. Fix: add it to criterion 3 (stays suspended, no notice), because the notice tells the orchestrator to recover and this is live work.

synthetic-turn-evidence
- none on criteria. Checked: 4 subagent transcripts on this host with `<synthetic>` entries all carry `agentId` and `sessionId`, so the attribution check at `effort-evidence.ts:792-794` does not block criterion 1.

gate-input-scope
- G1 "Stops hashing directory arguments" has no rule for how a directory is recognised. Fix: bind "by stat at gate run time", so a path arg typed `path` that is a file stays bound.
- G2 Old runs with a stored directory revision are left open for the plan. Fix: bind "no migration: such a run reads stale, and the notice names the input and the recovery command". Runs are attempt-bound, so only in-flight attempts are affected.
- G3 After S2 and G1 the directory walk in `gateInputRevision` and `generated_artifacts` (used only as directory excludes, `verification-gates.ts:490,503,509`) have no caller left. The brief does not say whether to delete them. Fix: add "delete both if the plan finds no other caller" (signpost 2a), or state they stay and why.
- G4 Criterion 4 depends on arch-create-analytics-config gaining artifacts. Its gates declare none today and pass only `${deliverable_dir}` (`.claude/skills/arch-create-analytics-config/verification-gates.json:12,22`). The owned list covers it; name `outputs.json` in the brief's part 2 so the criterion and the change match.

design-close-evidence
- E1 Wrong path: the dispatch record is written in `H:infrastructure/hook-state-tracking.ts` at three sites (`:350`, `:776` replacement, `:819`), not in `hook-state-core.ts`. That file is not in Owned. Fix: add it, and bind that the replacement at `:776` carries the stamp over.
- E2 Criterion 1 cannot be met inside the owned surfaces unless S1 holds. If a site unit's manifest entry is not known before the plan dispatch, the leaf needs `unit-outcomes.ts`, which it does not own. Fix: S1, and add `unit-outcomes.ts` to Owned only if the plan shows the entries cannot be stable.
- E3 Criterion 4 names the folder scan in `run-satellite-live-replay.ts` (`:839`), a paid live runner the leaf cannot run. Fix: state the property the scan depends on: after each prep the handoffs folder holds only that round's handoffs.

All leaves
- A1 Every `state.yaml` lists all four issues under `sources`. If completion closes sources per leaf, the first merged leaf closes #685, #688, #691 and #702. Fix: one source per leaf. Low confidence on the convention.
- A2 Three designs (synthetic-turn-evidence, gate-input-scope, design-close-evidence) have a line starting ". Interpretation:" with the "Standing design:" path missing. Fix: restore the path line as in crashed-child-stop.
