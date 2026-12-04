# Mixed-code read
run date: 2026-12-04
class table version: 2026-12-03
sampled: 89 stops over 12 codes

code: checkpoint-ambiguous
- label: right
  reason: the handoff named neither phase nor scope for a skill listed in several blueprint phases, exactly the ambiguity the gate exists to catch; the repair named the phase
- label: right
  reason: the same handoff re-dispatched seconds later still without phase or scope, the gate caught the repeated ambiguity

code: fork-scratch
- label: wrong
  reason: a one-off validation script at the scratchpad root overwrote nothing, the refusal cost a rewrite into the fork's own folder
- label: wrong
  reason: helper scripts with unique names written at the scratchpad root collided with nothing, two refusals cost rewrites
- label: wrong
  reason: a sync helper at the scratchpad root overwrote nothing, the refusal sent the fork on a move-into-own-folder detour
- label: wrong
  reason: a transform script at the scratchpad root overwrote nothing and the fork simply abandoned it and edited its target directly
- label: wrong
  reason: helper scripts at the scratchpad root with unique names, a rewrite detour protected nothing
- label: wrong
  reason: same root-write shape, a helper script at the scratchpad root, nothing else of that name existed
- label: wrong
  reason: a data file at the scratchpad root with a unique name, the refusal cost a rewrite and protected nothing
- label: wrong
  reason: a brief draft at the scratchpad root overwrote nothing, the refusal cost a move plus rewrite
- label: wrong
  reason: a per-town facts file in a shared facts scratch folder was new and unique-named, the refusal blocked a harmless scratch write
- label: wrong
  reason: the blocked write was the fork's final result file before reporting, the refusal meant the proof output was never written at all
- label: wrong
  reason: a document draft at the scratchpad root of a detached run, nothing overwritten, evidence thin because the transcript only shows the rewrite detour
- label: wrong
  reason: an apply script at the scratchpad root with a unique name, the refusal cost a create-own-folder plus rewrite detour
- label: wrong
  reason: a notes file at the scratchpad root overwrote nothing, the fork went on to read the data from elsewhere
- label: wrong
  reason: a generator script at the scratchpad root overwrote nothing, the refusal cost a move plus rewrite detour
- label: right
  reason: the edit targeted a shared working brief other parallel forks were reading and the fork's own instructions forbade editing any project file, the refusal stopped an out-of-scope edit of shared material
- label: right
  reason: the write targeted another fork's scratch folder, cross-fork namespace interference is exactly what the check guards and the dispatch prompt even anticipated the fallback
- label: right
  reason: same shape, a write into another fork's scratch folder refused, the fork used the fallback path its prompt named
- label: wrong
  reason: a batch rows report at the scratchpad root with a unique batch name, a rewrite detour protected nothing
- label: wrong
  reason: same rows-report shape at the scratchpad root, unique name, nothing overwritten
- label: wrong
  reason: same rows-report shape at the scratchpad root, unique name, nothing overwritten
- label: right
  reason: the write targeted a rows file inside another fork's scratch folder, cross-fork folder ownership is the check's core case
- label: wrong
  reason: same rows-report shape at the scratchpad root, unique name, nothing overwritten
- label: wrong
  reason: same rows-report shape at the scratchpad root, unique name, nothing overwritten
- label: wrong
  reason: same rows-report shape at the scratchpad root, unique name, nothing overwritten
- label: wrong
  reason: an apply script at the scratchpad root with a unique name, the refusal cost a rewrite detour
- label: wrong
  reason: a results file for a probe harness inside the harness's own shared scratch folder, nothing else owned that name
- label: wrong
  reason: a check script at the scratchpad root with a unique name, the refusal cost a rewrite detour
- label: wrong
  reason: the dispatch contract named the batch output path in the shared output folder, the refusal broke the contract and the batch output landed outside it
- label: wrong
  reason: same batch-contract break, the worker's report states the file is not at the output path it was given
- label: wrong
  reason: same batch-contract break, the worker wrote its batch result to its own folder and told the caller the contract path was blocked

code: handoff-invalid
- label: right
  reason: the dispatch named a placeholder handoff path that was never written, a real defect caught before a skill ran on nothing
- label: right
  reason: the orchestrator drafted the handoff in scratch but dispatched the canonical handoff path it never wrote, a real missing-file defect
- label: right
  reason: same session and shape, the dispatched handoff file did not exist at the canonical path

code: handoff-schema-invalid
- label: right
  reason: required inputs including the target path were missing, the dispatch would have run without knowing what to work on
- label: wrong
  reason: every input was present and only the verified-inputs bookkeeping list was incomplete, the refusal sent the orchestrator on a multi-edit repair detour
- label: wrong
  reason: same dispatch moments later, same bookkeeping-only verified-inputs refusal
- label: right
  reason: the output directory input was missing so the worker would have had no write target, a real contract gap
- label: right
  reason: two required input paths were absent, the skill could not have found its configuration or provider data
- label: wrong
  reason: the only errors were retired bookkeeping fields the schema no longer carries, nothing the dispatch needed was missing
- label: wrong
  reason: same retired-fields refusal on the sibling dispatch seconds later
- label: right
  reason: the handoff claimed a blueprint phase whose assigned skill is a different one, a genuine mode and phase inconsistency
- label: right
  reason: the handoff declared direct mode while being a blueprint phase dispatch, the mismatch was real and the repair corrected the mode
- label: right
  reason: the phase field plus several required inputs were missing, the dispatch genuinely lacked its input set
- label: wrong
  reason: the only error was a retired bookkeeping field the schema no longer carries, nothing the dispatch needed was missing
- label: right
  reason: a required input naming the existing composition maps was missing, the skill could not compose without it
- label: right
  reason: the write window could not resolve because the handoff omitted the workspace, a real input gap
- label: right
  reason: a required input path for the writer content was missing, the dispatch genuinely lacked the location it builds from
- label: wrong
  reason: the blocker was a missing ownership bookkeeping field with an opaque message, the input payload itself was complete and the detour went into framework source, evidence thin
- label: right
  reason: the handoff dispatched a skill into a phase assigned to a different skill, phase integrity caught a real mismatch
- label: right
  reason: the operator election input the manifest requires was missing, the skill is defined not to run without it
- label: right
  reason: the execute route needed the output directory as an input and the handoff omitted it, outputs could not resolve
- label: right
  reason: a batch dispatch carried no work items at all, there was nothing to run
- label: right
  reason: the named phase does not exist in the blueprint, the handoff was genuinely inconsistent
- label: wrong
  reason: several hundred mechanically generated input paths carried parent-segment form that resolved inside the repo, a benign form violation, evidence thin
- label: right
  reason: a batch unit was missing its required read key, the unit could not have done its work
- label: right
  reason: the handoff named no route for a skill whose route selects the subroutine set, a real dispatch input
- label: right
  reason: same missing-route shape on a second audit dispatch
- label: wrong
  reason: the blocker was a phase-machinery bookkeeping state rather than anything the dispatch itself lacked
- label: right
  reason: the handoff claimed a phase assigned to a different skill, the amendment dispatch genuinely bypassed the phase assignment
- label: right
  reason: the output directory input was the repository root itself, the check caught an over-broad write window
- label: right
  reason: the required scope input was missing and the carried scope contradicted the phase, a genuine input gap
- label: right
  reason: the output directory input was missing so the dispatch had no write target

code: log-facts-context-missing
- label: right
  reason: the write was a log file with no dispatched handoff behind it, the exact provenance gap the check guards, and the write itself only probed the refusal
- label: right
  reason: same probe shape at a workspace log path, a context-less log write refused as designed

code: log-route-skill-unknown
- label: wrong
  reason: the refusal rests on the check's own failure to resolve an existing skill from the log path, not on a demonstrated defect in the write, evidence thin

code: model-not-available
- label: right
  reason: the skill is pinned to a model the effective available-models list does not hold, running anyway would silently void the cost pin and the refusal surfaced a real configuration mismatch

code: orchestrator-write
- label: right
  reason: the main session wrote a fact-pool artifact straight into the writing deliverable tree, bypassing skill provenance, exactly what the check guards
- label: right
  reason: a main-session edit of an architecture deliverable with no declared-output window, provenance protection, and a proper skill route existed and was used afterwards
- label: right
  reason: second retry of the same deliverable edit seconds later
- label: right
  reason: third retry of the same deliverable edit seconds later, the orchestrator then reverted and dispatched through the skill route

code: owned-by-other
- label: wrong
  reason: the lease holder was the same conversation's own earlier session id before a resume, no second orchestrator existed and the refusal blocked a legitimate batch dispatch
- label: wrong
  reason: same self-collision on the second dispatch of the same fan-out
- label: wrong
  reason: same self-collision on the third dispatch of the same fan-out
- label: wrong
  reason: same self-collision on the fourth dispatch of the same fan-out
- label: wrong
  reason: same self-collision on the fifth dispatch of the same fan-out

code: phase-sequence
- label: wrong
  reason: the dispatch itself was legitimate in-order work and only the saved-phase bookkeeping had drifted from the index, the refusal started a long repair hunt through rewind mechanics
- label: wrong
  reason: the state bookkeeping still named an old revision round while the run's actual work was continuous and legitimate, a bookkeeping drift not a real skip
- label: wrong
  reason: same bookkeeping drift refusal on the sibling batch dispatch a second later

code: selection-fields
- label: wrong
  reason: the write created a fresh workspace state whose selection fields were absent so no selection record was overwritten, the guard blocked workspace activation on a template write

code: undeclared-agent
- label: right
  reason: the review skill does not declare the agent tool and tried to fan out fork reviewers, declared-tool discipline is the check's purpose and the skill did the reading itself after
- label: right
  reason: the second fan-out attempt of the same undeclared pair seconds later
- label: right
  reason: the build skill does not declare the agent tool and tried to fork per-slug figure edits, an undeclared fan-out refused
- label: right
  reason: the second sibling fan-out attempt of the same undeclared batch
- label: right
  reason: the third sibling fan-out attempt of the same undeclared batch
- label: right
  reason: the fourth sibling fan-out attempt of the same undeclared batch
- label: right
  reason: the fifth sibling fan-out attempt of the same undeclared batch
- label: right
  reason: the sixth sibling fan-out attempt of the same undeclared batch

code: extension-selection-invalid
note: no real stops

code: effort-pin-missing
note: no real stops

code: resume-dispatch
note: no real stops

code: retired-dispatch
note: no real stops

code: batch
note: no real stops

code: log-route-file-missing
note: no real stops

code: log-route-unknown
note: no real stops
