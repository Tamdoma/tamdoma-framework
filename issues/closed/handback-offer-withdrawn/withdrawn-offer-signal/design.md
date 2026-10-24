# Design: withdrawn-offer-signal

## Binding decisions, verbatim

Source: issues/chart/handback-offer-withdrawn/forks/withdrawn-offer.md, Taken (repository-root path).

### Withdrawn offer

A's pick (autopilot, 2026-10-21): 1a 2a.

1a: A `deferred_tools_delta` in the worker's own transcript whose `removedNames` array contains `SubagentHandback` is a `not-offered` signal, returned from `offerSignal` so the existing attribution rule applies (an unattributed one stays `unknown`). Latest own signal wins: a later addition, call or refused result changes it again. A delta with the name in both `addedNames` and `removedNames` is `offered`. A delta whose `removedNames` is missing, not an array, or names only other tools is no signal. Reason: the harness's own field-level evidence, the same class the refused-handback lock accepts, and it removes the whole offered-never-called-withdrawn class. Both-names as `offered` never excuses a handback (a recorded one satisfies it) and stays replaceable by a later signal. Rejected: 1b both-names as a new ambiguous state (adds a fourth state for an unobserved case); removal permanent over later signals; removal wins inside a both-names delta (could excuse a live obligation); removal only when no call was attempted (latest-signal order already covers it); wording match. Standing dissent B: both-names should stay ambiguous until the harness contract on overlap is known, and a real harness transcript should be obtained before claiming the lifecycle works.

2a: Already-stuck runs close only through new stops judged under the corrected rule: resume each affected child, confirm its terminal stop in the ledger, then each affected ancestor bottom-up, then `recheck-completion`. Frozen stop events and offers are never re-resolved or edited. Reason: stop events are recorded verdicts and `resolveHandbackOffer` has no as-of bound. Cost: one resume per affected child and per ancestor, more if the harness re-offers on resume (B). Rejected: 2b recheck re-resolving frozen offers; recursive reclassification without new stops; hand-editing the ledger.

### Inherited locks

- resumed-agent-completion/forks/refused-handback.md Taken: a `SubagentHandback` result with `success: false` is `not-offered`; latest own signal wins; matched on harness fields, never wording. Unchanged by this leaf.
- completion-evidence-gate: a worker never offered SubagentHandback is not held to a handback; unfinished work is still refused. Unchanged.

### Evidence carried

Real harness transcript on the charting host (`~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7194f47b-fb9f-44af-a3f4-69ad45589a59.jsonl`, read 2026-10-21): a tool's removal appears in `removedNames` alone; a re-add appears in both `readdedNames` and `addedNames`. The delta field set (`addedNames`, `addedLines`, `removedNames`, `readdedNames`, `wireHiddenNames`, `surfacedNames`, `surfacedDefinitions`) matches the existing fixture in `.claude/hooks/tests/fork-terminal-stop.test.ts`. No real transcript with SubagentHandback itself removed exists on the charting host; fixtures use the real field set with the #342 values.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation for this leaf: the fix is a bug fix, so each criterion's test fails before the change and passes after. Tests drive the real hook code (`resolveHandbackOffer`, the stop recorder and `recheck-completion`) over hand-written transcripts and hook state, which are allowed edge inputs; no model or outside call is needed because the property is the hook's reading of a fixed transcript. No new machinery: the existing hook tests' transcript and state helpers are used. No vanity tests.

## Leaf architecture

Owned surfaces:
- `.claude/hooks/infrastructure/effort-evidence.ts` `offerSignal`: the attachment branch returns `not-offered` when `removedNames` is an array containing `SubagentHandback` and `addedNames` does not contain it; `offered` when `addedNames` contains it (including the both-names case); otherwise `null`. The doc comment above `offerSignal` listing the typed signals names the removal.
- Hook tests under `.claude/hooks/tests/` (the existing `fork-terminal-stop.test.ts` or a sibling) for criteria 1-3.

Consumers of the changed state:
- `effort-evidence.ts` `resolveHandbackOffer`: unchanged; its attribution check runs on every non-null signal, so an unattributed removal returns `unknown` (criterion 2).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` stop recording (`recordAgentStop`) freezes the resolved offer on the stop event, and `evaluateAgentStopBefore` judges it; unchanged.
- `.claude/hooks/posttool/subagentstop-skill.ts` `handleSubagentStop` completes the dispatch through `completeDispatch` on a terminal bound stop, so a recovered run may complete there; `recheck-completion` refuses a record whose completion already passed. Unchanged. (B)
- The parent's own offer is judged by the same rule: a parent stop with offer `offered` and no handback stays `missing-handback`, so recovery needs the parent's handback or its own withdrawal. (C)
- `.claude/hooks/scripts/recheck-completion.ts` `replaySuspended` judges the frozen offer and only child stops recorded before the parent stop; unchanged, which is what keeps already-frozen stops unresolved until new stops arrive (criterion 3).

Exclusions: no re-resolution of frozen offers, no ledger rewrite, no resolver version stamp, no change to the countermand or refused-call signals, no distinct `detail` text per signal. Recovery of a run whose sessions cannot be resumed is outside this leaf.
