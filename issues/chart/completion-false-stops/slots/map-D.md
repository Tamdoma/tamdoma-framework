# Map D: completion-false-stops

HEAD `e5f8edf389`, read 2026-11-18. Scratch fixtures: /tmp/completion-false-stops-d/. Origin repos gill-aesthetic-institute and drc360 are not under /home/ivan/Work/personal/MDConsultingNY/, so no live hook state was read. `H:` = `.claude/hooks/`.

## 1. Reproduction at head

- R1 #685: present, by inspection. `H:posttool/subagentstop-skill.ts:117-131` records the suspended stop and returns with no `emit`. The only non-test readers of the `suspended` outcome are that branch and `H:scripts/recheck-completion.ts:226` (grep `'suspended'` over `H:`, tests excluded). The live rule gets no judge: `evaluateAgentStop` at `H:infrastructure/hook-state-tracking.ts:1942-1944` passes none, so `:1935` adds `child-not-terminal` for every child with no terminal stop.
- R2 #688: present, by fixture. `bun /tmp/completion-false-stops-d/synth.ts` calls `classifyEvidence` (`H:infrastructure/effort-guard.ts:168-181`): two real turns give `verified`, one real plus one `<synthetic>` gives `mismatch`. No `synthetic` filter exists in `H:` (grep, only comments in unrelated files).
- R3 #691: the stop exists at head, the reported cause does not. Both sides derive the same phase: completer `H:posttool/skill-completion.ts:220`, runner `H:scripts/run-verification-gates.ts:92-94`, both `handoff.phase ?? 'direct-mode'`. The real miss is M3 below, shown by `bun /tmp/completion-false-stops-d/inputs.ts`: `gateInputsCurrent` is `true` right after the run and `false` after a sibling site writes its own file under the same root. Medium confidence that this is what fired in the report (10 of 10 ran in parallel; live state not available).
- R4 #702: present, by inspection. `pruneHandoffs` unchanged at `.claude/skills/design-satellite-homepage/scripts/design-prep.ts:231-235`, called at `:481` and `:834`. `blueprintPhaseRecords` still rebuilds each record from the file on disk at `.claude/workflow/scripts/advance-phase.ts:156-167`. The refusal text is at `:488-490`.
- R5 truncated gate id (#691 side note): present. `formatCompletionNotice` strips the words `complete` and `passed` from every blocked detail at `H:posttool/skill-completion.ts:180`, so `home-display-complete` prints as `home-display-`.

None of the four is already fixed. None closes under 6a.

## 2. Mechanism

- M1 (#685) Two judges for one question. The live stop rule treats "no stop event on the ledger" as "child still running" (`hook-state-tracking.ts:1919-1935`). `recheck-completion` answers the same question with the child transcript (`recheck-completion.ts:325-395`, harness-ended shape accepted as `failed-terminal` at `:388`). A crashed child never fires SubagentStop, so the live judge can never become terminal, and nothing re-judges or tells anyone.
- M2 (#688) Unknown entry counted as a wrong model. `collectObserved` pushes every string `message.model` and counts every assistant entry (`H:infrastructure/effort-evidence.ts:288-309`); `buildForkEvidence` filters only on `type === 'assistant'` (`:784`). Real `<synthetic>` entries (37 transcripts under ~/.claude/projects, 3 sampled) carry `version`, no `effort`, `output_tokens: 0`, text "No response requested." So the efforts length check at `effort-guard.ts:174` fails too. This answers the report's "not inspected".
- M3 (#691) Gate run bound to a tree that legitimate later work changes. `gateInputs` hashes every `path`-typed arg (`H:infrastructure/verification-gates.ts:494-512`). `home-display-complete` passes `${network_root}` (`.claude/skills/write-satellite-content/verification-gates.json:31`), typed `path` in SKILL.md (`network_root`, `path_class: workspace-artifact-root`). `gateInputRevision` on a directory hashes the whole tree (`H:infrastructure/residue-triage.ts:458-475`). `gateRunCurrent` requires that hash unchanged at stop (`:487-495`). The display-copy handoffs live inside that root (`design-prep.ts:124`), and each sibling site writes `site-N/04-content/home-display.json` there. Any write under the network root between gate run and stop voids the run, and `consumeVerificationGates` then reports it unrun (`skill-completion.ts:1037-1042`). Recheck re-runs the gate and consumes it in one step, so it passes. Introduced by `2e9c75f9a3` (2026-10-29).
- M4 (#702) A record that points at a file the lane deletes or overwrites. `SkillDispatch` stores `handoff_path` but not mode, blueprint, phase or `inputs.manifest_path` (`H:infrastructure/hook-state-core.ts:453-493`). 31 non-test sites re-read `parseHandoffFile(record.handoff_path)` later. Prep prunes the plan handoff on its next run (`design-prep.ts:834`) and reuses `site-N.json` for repairs, so the phase's records vanish or change meaning.
- Shared roots: M1 and M3 are the same shape (stop path refuses, recheck passes at once, because recheck re-derives evidence and the stop path trusts a frozen or missing one). M3 and M4 are the same shape (evidence tied to bytes that normal later work rewrites). M2 stands alone. R5 is a point defect inside the notice.

## 3. Systems

- S1 Stock: evidence sources a completion must satisfy. Ledger events, offer state, shells, children, effort models, efforts, versions, gate identity triple, artifacts, input trees, build, handoff file, manifest. Each landed as a fix for a false pass (`2e9c75f9a3`, #466, #567, #514 in comments). 23 of 320 chart folders concern completion, recheck, stop, effort or gates.
- S2 Reinforcing loop: a false pass is reported, a new evidence binding is added, every binding treats absence or change as failure, a new false stop appears, a recovery arm is added to `recheck-completion` (now 1001 lines, four replay kinds at `:215`). The live path stays strict and silent, the manual path gets smarter. M1 and M3 are this loop.
- S3 Missing balancing loop: nothing counts stops that a recheck clears with no change to the work. That number is the false-stop rate. #691 produced 10 in one phase and it was still filed as a guess.
- S4 Missing flow: a suspended stop has no outflow except a human running recheck. No notice, no timer, no next-event re-judge (R1).
- S5 Default direction: unknown input falls to refusal (`child-not-terminal`, `mismatch`, `unrun`, "no admitted record"). Refusal is right only when a named owner can read evidence that proves the failure (2a, 3a).
- S6 What removing one part fixes: make the live stop run the same judge and the same gate re-run that recheck runs. Then "recheck passes at once" cannot happen, and M1 plus M3 lose their silent form. Second cut: stop re-reading mutable files for identity (M4) and stop hashing whole artifact roots (M3).

## 4. Forks

- K1 #685, how the live stop handles children with no stop event.
  - O1 Pass recheck's absent-child judge on the live stop when the worker has handed back. Could break: a child that is alive but slow. The judge already refuses a transcript with no terminal ending (`recheck-completion.ts:366`) and one stamped at or after the worker stop (`:377`). Removes the silent state for crashed children.
  - O2 Keep the rule, emit a notice with the replay command. Keeps a manual step for every crash and keeps two judges.
  - O3 Both: O1, and a notice whenever the stop still ends suspended.
  - Pick O3. O1 removes the class, the notice covers what cannot be judged (5a). Extract the judge so the hook and the script share one function.
- K2 #688, what an observed model is.
  - O1 Count only entries that are model requests: drop `message.model === '<synthetic>'` before `collectObserved`, so lengths stay aligned. Could invite: a run made only of synthetic turns, which then reads `no-model-request` (`effort-guard.ts:170`). That is true.
  - O2 Allowlist `<synthetic>` inside `modelsOk` only. Leaves the efforts length check failing.
  - O3 Delete the per-turn model check and trust the dispatch pin. Loses the only reader of the actual model.
  - Pick O1. One filter at `effort-evidence.ts:784` and its inline twin near `:859-884`.
- K3 #691, what a gate run is bound to.
  - O1 Bind only file inputs and declared artifacts; never tree-hash an arg whose `path_class` is an artifact root. Could invite: a gate that scans the root passes on a stale run. Still caught by the phase-close coverage check, which re-reads artifacts (`residue-triage.ts:442-444`).
  - O2 Keep bindings; when a run is found for the attempt but not current, the completer re-runs that gate once before reporting. Removes the false stop for every gate, costs one gate run.
  - O3 Declare `artifacts` on this gate (`site/04-content/home-display.json`) and drop `network_root` from hashed inputs for this gate only. Fixes one gate; `chrome-copy-complete` and `editorial-direction-complete` use the same arg (`verification-gates.json:11,21`).
  - Pick O1, plus rename the outcome: a run that exists but is stale must not print as "unrun". O2 is the fallback if a consultant shows a gate that needs the tree binding.
- K4 #702, where a record's identity lives.
  - O1 Stamp mode, blueprint, phase, route and `inputs.manifest_path` on the dispatch record at admission; `blueprintPhaseRecords` reads the record. Removes the class for every lane that prunes or rewrites handoffs. Older records with no stamp keep the file read (5a).
  - O2 Stop pruning dispatched handoffs in design-prep. Brings back the relaunch risk the prune was added for (comment at `design-prep.ts:227-230`), and repairs still overwrite `site-N.json`.
  - O3 Change SKILL.md step 7 to close through `enter-blueprint --at`. Skips the manifest check and the auto-mode classifier blocks it (intake).
  - Pick O1.
- K5 Leaf split (7a). Four leaves:
  - L1 live-stop-child-judge: K1. Proof cases #685.
  - L2 effort-model-requests: K2. Proof case #688.
  - L3 gate-run-bindings: K3 plus R5 (same notice path). Proof case #691.
  - L4 record-owned-identity: K4. Proof case #702.
  - L1 and L3 both touch stop-time completion but different files (`subagentstop-skill.ts` and `hook-state-tracking.ts` against `verification-gates.ts` and `residue-triage.ts`). Parallel is safe. L4 touches `hook-state-core.ts`; check overlap with L1 before running them together.
- K6 False-stop counter (S3). O1 add a log line when a recheck clears a stop with no artifact change. O2 nothing. Pick O2 for this chart under 3a: no owner or recovery is named for it. Record it under part 6.

## 5. Pitfalls

- P1 Fixing #691 as a phase-key mismatch. The keys already match at head (R3). Removed by a done-criterion that reproduces with a sibling write, not a phase rename.
- P2 A self-test that pins `mismatch` for any non-expected model string would block L2. Under 4a: one case with a `<synthetic>` turn verifies, one case with a real wrong model fails.
- P3 L1's judge accepting a child that is still running. Removed by keeping the two existing refusals (`recheck-completion.ts:366`, `:377`) and a failing test for a child with no terminal entry.
- P4 L4 migrating old records. Do not. Unstamped records fall back to the file read; a missing file there gets a named recovery line, not "matches no admitted record".
- P5 R5 fix by widening the word list. Delete the regex at `skill-completion.ts:180`; the `blocked:` prefix already says the result. Its comment names no reader that needs it.
- P6 Adding a notice for #685 as a new periodic check. The notice belongs in the existing suspended branch only (3a).

## 6. Outside the intake

- X1 The final `homepage-design-manifest.yaml` holds `units: []` after the last prep (intake #702 step 4). `coverageMissingUnits` on an empty manifest proves nothing, so even after L4 the manifest check at close is weak for this lane. Low confidence, not traced.
- X2 Repair handoffs reuse `site-N.json`, so an earlier record for the same site reads the repair's content. Same root as M4, fixed by L4's stamp.
- X3 `gateRunKey` omits `window_key` (`hook-state-core.ts:178-190`): two attempts in one session with the same `opened_at` and unit ids share a key. Low likelihood, not seen.
- X4 31 `parseHandoffFile(record.handoff_path)` re-reads and 26 `'direct-mode'` literals, each a copy of one rule. L4 gives them one source; converting all of them is not in this chart.
- X5 No count of stops cleared by an unchanged recheck exists (S3, K6).
