# Map A: completion-false-stops

HEAD of /home/ivan/Work/infra/tamdoma/framework, inspected 2026-11-18. Inspection only, no test run yet.

## 1. Reproduction at head

- #688 present. `effort-evidence.ts:784` keeps every `type === 'assistant'` entry, `collectObserved` (`:288-309`) pushes `message.model` as given, and `classifyEvidence` (`effort-guard.ts:168-180`) requires every model to equal the pin. A Claude Code synthetic entry carries `"model":"<synthetic>"`, no `effort` field and zero usage. Seen in this host's own transcripts: 10 entries, 4 "No response requested." (`isApiErrorMessage: false`) and 6 API-error texts (`isApiErrorMessage: true`). Command: grep `"model":"<synthetic>"` over `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/*.jsonl`. A synthetic entry is not a model request, but it fails both the model and the effort count. The block it causes on later dispatches is `verification-gate-failure.ts:100-125` (effort mismatch is a hard veto).
- #685 present. `evaluateAgentStopOnMap` (`hook-state-tracking.ts:1886-1939`) marks a launched child non-terminal unless the ledger holds its terminal stop, and only a caller passing `childJudge` can prove it from the transcript. The comment at `:1876` says "Live callers pass no judge". The only judge is `proveAbsentChildTerminal` in `recheck-completion.ts:313`, used at `:443`. A child that crashes without a SubagentStop never gets a ledger stop, so every live parent stop stays `suspended`. `subagentstop-skill.ts:117-131` records the suspension and returns, with no notice.
- #702 present. `design-prep.ts:231-235` deletes every handoff not emitted by this prep (`:481`, `:834`). `advance-phase.ts:157-166` keeps a record only when `parseHandoffFile(record.handoff_path)` parses, so records whose handoff was pruned drop out and the manifest rule finds no record.
- #691 not proven at head. The gate runner and completion both derive the phase from the same handoff (`run-verification-gates.ts:92-94`, `skill-completion.ts:220`, match at `:1037-1040`). A `direct-mode` gate run against a non-`direct-mode` completion needs two different handoff readings. Low confidence on the mechanism. Next evidence: the display-copy handoff shape design-prep writes (`design-prep.ts:808` area) and the consumer's `gate_runs` entry.

## 2. Mechanism

One pattern across the four reports: the completion judge reads evidence that does not describe the work, and refuses when it does not match.
- #688: transcript entries that are not model requests are counted as requests.
- #685: child completion is proven only by a ledger event a crashed child never writes. The transcript proof exists but only the manual recheck uses it.
- #702: the record's identity is a handoff file that a later prep is allowed to delete.
- #691 (suspected): the gate run's phase and the completion's phase are read separately.

These are four different code paths, so they are four mechanisms. They share a cause class, not a fix.

## 3. Systems

- Stock: completion judges. There are 4 or more independent verdict sources (offer state, child terminal, effort evidence, gate runs, manifest coverage), and each can refuse. Inflow: each fixed escape adds a condition. Outflow: none.
- Reinforcing loop: a false stop leads to a manual recheck or rerun (#688 costs about 127K tokens and #685 a 36-minute phase). The rerun proves the work, but the judge is not changed, so the same false stop repeats.
- Divergence loop: recheck-completion grew a better judge (`proveAbsentChildTerminal`) than the live path. Two rules for one verdict drift apart, and the live one keeps failing.
- Balancing that under-corrects: a suspended stop is silent (`subagentstop-skill.ts:117-131`), so nothing feeds the false stop back except the operator noticing a stall.
- Removing the class means one rule per verdict, used by both live and recheck callers, judging the work's own evidence, and a refusal that always names its recovery (signpost 5a).

## 4. Forks

- K1 #685: (a, A's pick) live stops pass the same transcript child judge as recheck, so there is one rule. (b) Add a notice to the suspended branch only, which keeps the divergence. (c) Both: one rule plus a notice when a stop stays suspended with a named recovery. Pick (a). Add (c)'s notice only if a suspended stop can still be right and long-lived, which needs evidence.
- K2 #688: (a, A's pick) drop entries whose `message.model === '<synthetic>'` before counting. They are not model requests (zero usage, no effort). (b) Drop only non-error synthetic entries. Cost of (a): an API-error-only batch counts as no-model-request, which is already a distinct status (`effort-guard.ts:170`).
- K3 #702: (a) design-prep keeps handoffs that records still reference. (b) advance-phase identifies records by the stored record, not by reparsing the handoff file. (c) Prune records with their handoffs. Pick open, pending the merged map. Leaning (b) because the record should own its identity.
- K4 #691: pending mechanism.
- K5 leaf split: one leaf per mechanism (signpost 7a), so up to 4 leaves with no blocked-by.

## 5. Pitfalls

- P1 The synthetic filter could hide a real wrong-model turn. It doesn't, because the filter keys on the exact `<synthetic>` literal Claude Code writes, which is not a model id.
- P2 The live child judge reads child transcripts during a hook, which adds latency. Bound it to children the ledger cannot prove, as recheck already does.
- P3 The tests may pin the no-judge live behaviour (signpost 4a). Check `hook-state-tracking` tests for "Live callers pass no judge" pins.

## 6. Outside the intake

- #706 (dilutor challenge) is recorded only, in satellite-build-blockers.
