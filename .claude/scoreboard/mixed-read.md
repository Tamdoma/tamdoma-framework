# Mixed-code read
run date: 2026-12-04
class table version: 2026-12-03
sampled: 89 stops over 12 codes

code: checkpoint-ambiguous
- label: right
  source: {"ts":"2026-11-30T16:00:17.732Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_018obdLyEqbpWDamaJwjex33"}
  reason: the handoff named neither phase nor scope for a skill listed in several blueprint phases, exactly the ambiguity the gate exists to catch; the repair named the phase
- label: right
  source: {"ts":"2026-11-30T16:00:40.408Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01XwPjUmYoE3EEAUuuFuyiMp"}
  reason: the same handoff re-dispatched seconds later still without phase or scope, the gate caught the repeated ambiguity

code: fork-scratch
- label: wrong
  source: {"ts":"2026-10-06T17:37:03.530Z","sessionId":"95931125-1516-4d9b-8808-4219e73920ea","toolUseId":"toolu_01MN9vDtyTtGZXTjzFtZPnXK"}
  reason: a one-off validation script at the scratchpad root overwrote nothing, the refusal cost a rewrite into the fork's own folder
- label: wrong
  source: {"ts":"2026-10-06T18:23:18.658Z","sessionId":"95931125-1516-4d9b-8808-4219e73920ea","toolUseId":"toolu_01WcX43y1oB5YArmiNYrCYky"}
  reason: helper scripts with unique names written at the scratchpad root collided with nothing, two refusals cost rewrites
- label: wrong
  source: {"ts":"2026-10-06T18:45:44.404Z","sessionId":"95931125-1516-4d9b-8808-4219e73920ea","toolUseId":"toolu_01FrNxpLBhQvLLBQZAENyTBG"}
  reason: a sync helper at the scratchpad root overwrote nothing, the refusal sent the fork on a move-into-own-folder detour
- label: wrong
  source: {"ts":"2026-10-06T19:42:07.624Z","sessionId":"95931125-1516-4d9b-8808-4219e73920ea","toolUseId":"toolu_019wyTGMWtDFY2TmGUhzdz36"}
  reason: a transform script at the scratchpad root overwrote nothing and the fork simply abandoned it and edited its target directly
- label: wrong
  source: {"ts":"2026-10-06T20:44:55.491Z","sessionId":"95931125-1516-4d9b-8808-4219e73920ea","toolUseId":"toolu_019uZzpeRv59qNa3bt23oKnM"}
  reason: helper scripts at the scratchpad root with unique names, a rewrite detour protected nothing
- label: wrong
  source: {"ts":"2026-10-06T21:03:11.403Z","sessionId":"95931125-1516-4d9b-8808-4219e73920ea","toolUseId":"toolu_01HdkG3J2gS2zYqpRp4GTTvb"}
  reason: same root-write shape, a helper script at the scratchpad root, nothing else of that name existed
- label: wrong
  source: {"ts":"2026-10-06T22:08:10.502Z","sessionId":"95931125-1516-4d9b-8808-4219e73920ea","toolUseId":"toolu_01Ro6uLTLwmhizdd3d7UiZ8j"}
  reason: a data file at the scratchpad root with a unique name, the refusal cost a rewrite and protected nothing
- label: wrong
  source: {"ts":"2026-10-07T07:13:53.435Z","sessionId":"95931125-1516-4d9b-8808-4219e73920ea","toolUseId":"toolu_01LDjxen9uGamcAbbtf3F313"}
  reason: a brief draft at the scratchpad root overwrote nothing, the refusal cost a move plus rewrite
- label: wrong
  source: {"ts":"2026-11-10T12:36:55.761Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01DkZY3CNptzZ6sQ4MT59XKp"}
  reason: a per-town facts file in a shared facts scratch folder was new and unique-named, the refusal blocked a harmless scratch write
- label: wrong
  source: {"ts":"2026-11-15T08:31:49.298Z","sessionId":"81978408-abaa-4506-9cc6-f8be44d76457","toolUseId":"toolu_014SmFzqy2N5brrWk8iX7qYp"}
  reason: the blocked write was the fork's final result file before reporting, the refusal meant the proof output was never written at all
- label: wrong
  source: {"ts":"2026-11-17T03:29:58.899Z","sessionId":"cb33ae6d-ea24-4235-9f9b-cc2d9140d467","toolUseId":"toolu_013FvSLcNazq2RJGzaLzNW7h"}
  reason: a document draft at the scratchpad root of a detached run, nothing overwritten, evidence thin because the transcript only shows the rewrite detour
- label: wrong
  source: {"ts":"2026-11-18T16:35:47.392Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_015V684MNbnaiKzGRDxAPEH2"}
  reason: an apply script at the scratchpad root with a unique name, the refusal cost a create-own-folder plus rewrite detour
- label: wrong
  source: {"ts":"2026-11-18T22:33:37.085Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01TkvNGDvqYfC45CqoJk3Rf2"}
  reason: a notes file at the scratchpad root overwrote nothing, the fork went on to read the data from elsewhere
- label: wrong
  source: {"ts":"2026-11-18T23:43:27.793Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01TxR9M2v9NXBUn36FiUFwRs"}
  reason: a generator script at the scratchpad root overwrote nothing, the refusal cost a move plus rewrite detour
- label: right
  source: {"ts":"2026-11-19T00:45:29.974Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01GELGdDftXkVqC1f9QAbS3W"}
  reason: the edit targeted a shared working brief other parallel forks were reading and the fork's own instructions forbade editing any project file, the refusal stopped an out-of-scope edit of shared material
- label: right
  source: {"ts":"2026-11-19T01:14:04.561Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01LKkA6LThm1gPqsHGGgGuzT"}
  reason: the write targeted another fork's scratch folder, cross-fork namespace interference is exactly what the check guards and the dispatch prompt even anticipated the fallback
- label: right
  source: {"ts":"2026-11-19T01:19:18.177Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01MLxsWcrFtFuKHEeThMCpGC"}
  reason: same shape, a write into another fork's scratch folder refused, the fork used the fallback path its prompt named
- label: wrong
  source: {"ts":"2026-11-19T02:11:27.775Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01BFjQUGF7bZgJHVfKo3RmUJ"}
  reason: a batch rows report at the scratchpad root with a unique batch name, a rewrite detour protected nothing
- label: wrong
  source: {"ts":"2026-11-19T02:17:57.676Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01TRYYaq93mf7hdEeYMeXMPj"}
  reason: same rows-report shape at the scratchpad root, unique name, nothing overwritten
- label: wrong
  source: {"ts":"2026-11-19T02:19:21.656Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01CX9NRa2auXmHxqjJqTdrpc"}
  reason: same rows-report shape at the scratchpad root, unique name, nothing overwritten
- label: right
  source: {"ts":"2026-11-19T02:19:41.004Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01ER6p5dx4yQbatRH5Jj6pmz"}
  reason: the write targeted a rows file inside another fork's scratch folder, cross-fork folder ownership is the check's core case
- label: wrong
  source: {"ts":"2026-11-19T02:21:49.362Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01AvDMmK7Vevj8xH8QpwWQtX"}
  reason: same rows-report shape at the scratchpad root, unique name, nothing overwritten
- label: wrong
  source: {"ts":"2026-11-19T02:22:52.431Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_014D7y5Zt3UiCzWgQNASt3xh"}
  reason: same rows-report shape at the scratchpad root, unique name, nothing overwritten
- label: wrong
  source: {"ts":"2026-11-19T02:26:42.350Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01UwLDbY2YwJJrecaGbHZqgJ"}
  reason: same rows-report shape at the scratchpad root, unique name, nothing overwritten
- label: wrong
  source: {"ts":"2026-11-28T06:44:27.899Z","sessionId":"a6eb8915-9d8f-43a2-a959-e6c914e2c55d","toolUseId":"toolu_013eJQeknMC8wSygq99W2kfF"}
  reason: an apply script at the scratchpad root with a unique name, the refusal cost a rewrite detour
- label: wrong
  source: {"ts":"2026-11-28T17:15:14.076Z","sessionId":"fba5657d-014e-40f0-b686-21f978ccab50","toolUseId":"toolu_01BwRopaHKH5DdSAmkWYfS7K"}
  reason: a results file for a probe harness inside the harness's own shared scratch folder, nothing else owned that name
- label: wrong
  source: {"ts":"2026-11-30T13:33:45.521Z","sessionId":"18c8a0f2-9281-46d8-98dd-221e4b31f924","toolUseId":"toolu_01DSkUjpfKfFjU55fCNgZFHa"}
  reason: a check script at the scratchpad root with a unique name, the refusal cost a rewrite detour
- label: wrong
  source: {"ts":"2026-12-01T16:36:46.492Z","sessionId":"0ac91a51-fc53-443a-bffc-e8215e8f3564","toolUseId":"toolu_01Mh2e6W6VzPP3JWdCQZ8jEB"}
  reason: the dispatch contract named the batch output path in the shared output folder, the refusal broke the contract and the batch output landed outside it
- label: wrong
  source: {"ts":"2026-12-01T16:38:07.618Z","sessionId":"0ac91a51-fc53-443a-bffc-e8215e8f3564","toolUseId":"toolu_011HiwnB8F6Q6bSNWbisiywb"}
  reason: same batch-contract break, the worker's report states the file is not at the output path it was given
- label: wrong
  source: {"ts":"2026-12-01T16:38:47.852Z","sessionId":"0ac91a51-fc53-443a-bffc-e8215e8f3564","toolUseId":"toolu_01EZpfuda4Y3pqEJVGq161Ha"}
  reason: same batch-contract break, the worker wrote its batch result to its own folder and told the caller the contract path was blocked

code: handoff-invalid
- label: right
  source: {"ts":"2026-11-19T18:34:55.789Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01Gxwn7UhCSpod7Pps2PP4AB"}
  reason: the dispatch named a placeholder handoff path that was never written, a real defect caught before a skill ran on nothing
- label: right
  source: {"ts":"2026-11-27T13:05:12.181Z","sessionId":"a6eb8915-9d8f-43a2-a959-e6c914e2c55d","toolUseId":"toolu_01DLyyjkV91pN5iXYeJHqGxD"}
  reason: the orchestrator drafted the handoff in scratch but dispatched the canonical handoff path it never wrote, a real missing-file defect
- label: right
  source: {"ts":"2026-11-27T14:11:34.599Z","sessionId":"a6eb8915-9d8f-43a2-a959-e6c914e2c55d","toolUseId":"toolu_01UA5q1qxhZEZMCxtT2L9X4q"}
  reason: same session and shape, the dispatched handoff file did not exist at the canonical path

code: handoff-schema-invalid
- label: right
  source: {"ts":"2026-10-06T18:18:32.282Z","sessionId":"95931125-1516-4d9b-8808-4219e73920ea","toolUseId":"toolu_01SsuDG4EM3GN32tmNhNaror"}
  reason: required inputs including the target path were missing, the dispatch would have run without knowing what to work on
- label: wrong
  source: {"ts":"2026-10-06T21:14:07.898Z","sessionId":"95931125-1516-4d9b-8808-4219e73920ea","toolUseId":"toolu_01Ep4f4LWqf8a3XwXBnfR4QM"}
  reason: every input was present and only the verified-inputs bookkeeping list was incomplete, the refusal sent the orchestrator on a multi-edit repair detour
- label: wrong
  source: {"ts":"2026-10-06T21:14:15.690Z","sessionId":"95931125-1516-4d9b-8808-4219e73920ea","toolUseId":"toolu_01LzKUxeN1N3t7oZ7k8whzmw"}
  reason: same dispatch moments later, same bookkeeping-only verified-inputs refusal
- label: right
  source: {"ts":"2026-10-06T21:38:14.247Z","sessionId":"95931125-1516-4d9b-8808-4219e73920ea","toolUseId":"toolu_01BUUhT51rdTugoga1vgLEJg"}
  reason: the output directory input was missing so the worker would have had no write target, a real contract gap
- label: right
  source: {"ts":"2026-11-03T22:30:06.032Z","sessionId":"87ed6c11-10b9-41c2-bc51-5f44cdcc9dac","toolUseId":"toolu_01FzfJvES1cPMAZ7AZkBfAuT"}
  reason: two required input paths were absent, the skill could not have found its configuration or provider data
- label: wrong
  source: {"ts":"2026-11-10T10:33:29.536Z","sessionId":"b22ee54b-74be-486d-850a-6b0dda71e50c","toolUseId":"toolu_019JjE27rewo7aha3fd9df5r"}
  reason: the only errors were retired bookkeeping fields the schema no longer carries, nothing the dispatch needed was missing
- label: wrong
  source: {"ts":"2026-11-10T10:33:30.279Z","sessionId":"b22ee54b-74be-486d-850a-6b0dda71e50c","toolUseId":"toolu_018ie974G6khSDU5JFYeeAhE"}
  reason: same retired-fields refusal on the sibling dispatch seconds later
- label: right
  source: {"ts":"2026-11-10T11:30:01.466Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_019FQDwkPJeH1H4fBeUbQaiF"}
  reason: the handoff claimed a blueprint phase whose assigned skill is a different one, a genuine mode and phase inconsistency
- label: right
  source: {"ts":"2026-11-18T13:52:57.058Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01XQQXFGbRRgRkAb7tYDaEei"}
  reason: the handoff declared direct mode while being a blueprint phase dispatch, the mismatch was real and the repair corrected the mode
- label: right
  source: {"ts":"2026-11-19T10:30:24.209Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01SJPVNJHVBKX3MCfLRmfFYu"}
  reason: the phase field plus several required inputs were missing, the dispatch genuinely lacked its input set
- label: wrong
  source: {"ts":"2026-11-19T11:10:08.067Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01SL7vhPgRknLs9RMu133xbn"}
  reason: the only error was a retired bookkeeping field the schema no longer carries, nothing the dispatch needed was missing
- label: right
  source: {"ts":"2026-11-19T16:27:56.437Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01SbUmkogmQEuGFNrLXfbjRt"}
  reason: a required input naming the existing composition maps was missing, the skill could not compose without it
- label: right
  source: {"ts":"2026-11-19T18:37:02.581Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_019pmzugq6ZGeNjYcdkNrXMU"}
  reason: the write window could not resolve because the handoff omitted the workspace, a real input gap
- label: right
  source: {"ts":"2026-11-20T11:22:13.616Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01F9ZhLGwB1zFCQxFWwvigmq"}
  reason: a required input path for the writer content was missing, the dispatch genuinely lacked the location it builds from
- label: wrong
  source: {"ts":"2026-11-20T11:48:27.980Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01Gk6tpbXGCjMUo7dK4xAjtA"}
  reason: the blocker was a missing ownership bookkeeping field with an opaque message, the input payload itself was complete and the detour went into framework source, evidence thin
- label: right
  source: {"ts":"2026-11-20T13:12:10.198Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_018b7vXBcGT81S6PzzrB9fvd"}
  reason: the handoff dispatched a skill into a phase assigned to a different skill, phase integrity caught a real mismatch
- label: right
  source: {"ts":"2026-11-20T17:39:59.464Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01AkEZsLe2oBUmemnEAsPiZw"}
  reason: the operator election input the manifest requires was missing, the skill is defined not to run without it
- label: right
  source: {"ts":"2026-11-20T20:30:31.034Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01N2wpRbQN5jpuuu8Li1YcYR"}
  reason: the execute route needed the output directory as an input and the handoff omitted it, outputs could not resolve
- label: right
  source: {"ts":"2026-11-21T18:37:18.738Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01V1nnn7YFMziakeh97XVdfm"}
  reason: a batch dispatch carried no work items at all, there was nothing to run
- label: right
  source: {"ts":"2026-11-21T18:50:29.463Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01RNfPLTp6ycDH2v2SfepfTe"}
  reason: the named phase does not exist in the blueprint, the handoff was genuinely inconsistent
- label: wrong
  source: {"ts":"2026-11-22T13:22:04.069Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01CF4XWC8y5cTU9LGPxFQHRp"}
  reason: several hundred mechanically generated input paths carried parent-segment form that resolved inside the repo, a benign form violation, evidence thin
- label: right
  source: {"ts":"2026-11-25T21:45:58.193Z","sessionId":"3ef1a398-d5aa-4d86-a59f-2868b148bd3a","toolUseId":"toolu_01XavwtDYGDrQPMYCToWCyQV"}
  reason: a batch unit was missing its required read key, the unit could not have done its work
- label: right
  source: {"ts":"2026-11-27T14:11:43.306Z","sessionId":"a6eb8915-9d8f-43a2-a959-e6c914e2c55d","toolUseId":"toolu_01N7HDewzFSKEQZ5FP3rryQm"}
  reason: the handoff named no route for a skill whose route selects the subroutine set, a real dispatch input
- label: right
  source: {"ts":"2026-11-27T16:06:55.597Z","sessionId":"a6eb8915-9d8f-43a2-a959-e6c914e2c55d","toolUseId":"toolu_017nn6NsTauj66i4frUfXFkV"}
  reason: same missing-route shape on a second audit dispatch
- label: wrong
  source: {"ts":"2026-11-30T16:02:28.291Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_0125MLFs751Mamapvg7BopXt"}
  reason: the blocker was a phase-machinery bookkeeping state rather than anything the dispatch itself lacked
- label: right
  source: {"ts":"2026-12-03T18:59:10.148Z","sessionId":"2075fc8b-ff60-4700-9659-483255eefe28","toolUseId":"toolu_01WEgbEY94sosgav3RzX6rDa"}
  reason: the handoff claimed a phase assigned to a different skill, the amendment dispatch genuinely bypassed the phase assignment
- label: right
  source: {"ts":"2026-12-03T19:25:51.386Z","sessionId":"2075fc8b-ff60-4700-9659-483255eefe28","toolUseId":"toolu_01SdcKaNsNhyb69yuZmzLnWK"}
  reason: the output directory input was the repository root itself, the check caught an over-broad write window
- label: right
  source: {"ts":"2026-12-03T22:24:55.766Z","sessionId":"2075fc8b-ff60-4700-9659-483255eefe28","toolUseId":"toolu_017YiGbZmkXsRxXZGAiE3VPw"}
  reason: the required scope input was missing and the carried scope contradicted the phase, a genuine input gap
- label: right
  source: {"ts":"2026-12-03T22:35:14.005Z","sessionId":"2075fc8b-ff60-4700-9659-483255eefe28","toolUseId":"toolu_014yu9AUHQ76BZkUXeoejSdV"}
  reason: the output directory input was missing so the dispatch had no write target

code: log-facts-context-missing
- label: right
  source: {"ts":"2026-11-10T09:52:03.850Z","sessionId":"t1","toolUseId":null}
  reason: the write was a log file with no dispatched handoff behind it, the exact provenance gap the check guards, and the write itself only probed the refusal
- label: right
  source: {"ts":"2026-11-10T09:52:03.908Z","sessionId":"t1","toolUseId":null}
  reason: same probe shape at a workspace log path, a context-less log write refused as designed

code: log-route-skill-unknown
- label: wrong
  source: {"ts":"2026-11-10T09:51:38.637Z","sessionId":"t1","toolUseId":null}
  reason: the refusal rests on the check's own failure to resolve an existing skill from the log path, not on a demonstrated defect in the write, evidence thin

code: model-not-available
- label: right
  source: {"ts":"2026-11-15T23:25:53.091Z","sessionId":"8627eeb7-0e32-47c7-8994-975087304dbd","toolUseId":"toolu_01EEaDQ6YCzfq7rTr8uNDBmq"}
  reason: the skill is pinned to a model the effective available-models list does not hold, running anyway would silently void the cost pin and the refusal surfaced a real configuration mismatch

code: orchestrator-write
- label: right
  source: {"ts":"2026-10-07T07:41:08.700Z","sessionId":"95931125-1516-4d9b-8808-4219e73920ea","toolUseId":"toolu_016qHrpSdHwzmyyLFyDNkjWp"}
  reason: the main session wrote a fact-pool artifact straight into the writing deliverable tree, bypassing skill provenance, exactly what the check guards
- label: right
  source: {"ts":"2026-11-18T16:34:09.831Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01T6fpK7SWS3rRv5JCVwALAb"}
  reason: a main-session edit of an architecture deliverable with no declared-output window, provenance protection, and a proper skill route existed and was used afterwards
- label: right
  source: {"ts":"2026-11-18T16:34:11.235Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01PvMPis2Q33Xb6LaF9nsHGw"}
  reason: second retry of the same deliverable edit seconds later
- label: right
  source: {"ts":"2026-11-18T16:34:12.739Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01JDP3Bj3ir2CXPTL7226UGs"}
  reason: third retry of the same deliverable edit seconds later, the orchestrator then reverted and dispatched through the skill route

code: owned-by-other
- label: wrong
  source: {"ts":"2026-11-19T09:01:24.568Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_019onzGJWZcvC12h1QmBgUE5"}
  reason: the lease holder was the same conversation's own earlier session id before a resume, no second orchestrator existed and the refusal blocked a legitimate batch dispatch
- label: wrong
  source: {"ts":"2026-11-19T09:01:25.321Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01Rbj4cNitecAAHF97KXTp7a"}
  reason: same self-collision on the second dispatch of the same fan-out
- label: wrong
  source: {"ts":"2026-11-19T09:01:26.023Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01LTaSEPxborQDihZpPt1Ea1"}
  reason: same self-collision on the third dispatch of the same fan-out
- label: wrong
  source: {"ts":"2026-11-19T09:01:26.721Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01ARLCJUYSpCpVoB59FQhgUx"}
  reason: same self-collision on the fourth dispatch of the same fan-out
- label: wrong
  source: {"ts":"2026-11-19T09:01:27.385Z","sessionId":"3b1c7061-d985-437f-a0c4-53da791f3c4e","toolUseId":"toolu_01NwRwvj4i8HNjz9L97UK689"}
  reason: same self-collision on the fifth dispatch of the same fan-out

code: phase-sequence
- label: wrong
  source: {"ts":"2026-11-18T13:53:01.567Z","sessionId":"7c7ff43f-0087-46d7-ab45-ac37b32c2177","toolUseId":"toolu_01WJ7quBoQmK4jzTvshxDwR2"}
  reason: the dispatch itself was legitimate in-order work and only the saved-phase bookkeeping had drifted from the index, the refusal started a long repair hunt through rewind mechanics
- label: wrong
  source: {"ts":"2026-11-27T13:08:50.375Z","sessionId":"a6eb8915-9d8f-43a2-a959-e6c914e2c55d","toolUseId":"toolu_019aVPA5tnyuQuE4bSXwkVC7"}
  reason: the state bookkeeping still named an old revision round while the run's actual work was continuous and legitimate, a bookkeeping drift not a real skip
- label: wrong
  source: {"ts":"2026-11-27T13:08:51.042Z","sessionId":"a6eb8915-9d8f-43a2-a959-e6c914e2c55d","toolUseId":"toolu_01MrPUPuewTNxaPb1QTXWxpu"}
  reason: same bookkeeping drift refusal on the sibling batch dispatch a second later

code: selection-fields
- label: wrong
  source: {"ts":"2026-12-03T21:26:28.850Z","sessionId":"2075fc8b-ff60-4700-9659-483255eefe28","toolUseId":"toolu_01YYugu29FtQv4xDwvJWVRin"}
  reason: the write created a fresh workspace state whose selection fields were absent so no selection record was overwritten, the guard blocked workspace activation on a template write

code: undeclared-agent
- label: right
  source: {"ts":"2026-11-27T15:14:48.876Z","sessionId":"a6eb8915-9d8f-43a2-a959-e6c914e2c55d","toolUseId":null}
  reason: the review skill does not declare the agent tool and tried to fan out fork reviewers, declared-tool discipline is the check's purpose and the skill did the reading itself after
- label: right
  source: {"ts":"2026-11-27T15:14:57.686Z","sessionId":"a6eb8915-9d8f-43a2-a959-e6c914e2c55d","toolUseId":null}
  reason: the second fan-out attempt of the same undeclared pair seconds later
- label: right
  source: {"ts":"2026-11-28T17:20:08.968Z","sessionId":"118edc62-c7f6-461f-a8b2-0e997fa0bad5","toolUseId":null}
  reason: the build skill does not declare the agent tool and tried to fork per-slug figure edits, an undeclared fan-out refused
- label: right
  source: {"ts":"2026-11-28T17:20:12.817Z","sessionId":"118edc62-c7f6-461f-a8b2-0e997fa0bad5","toolUseId":null}
  reason: the second sibling fan-out attempt of the same undeclared batch
- label: right
  source: {"ts":"2026-11-28T17:20:18.970Z","sessionId":"118edc62-c7f6-461f-a8b2-0e997fa0bad5","toolUseId":null}
  reason: the third sibling fan-out attempt of the same undeclared batch
- label: right
  source: {"ts":"2026-11-28T17:20:22.415Z","sessionId":"118edc62-c7f6-461f-a8b2-0e997fa0bad5","toolUseId":null}
  reason: the fourth sibling fan-out attempt of the same undeclared batch
- label: right
  source: {"ts":"2026-11-28T17:20:25.769Z","sessionId":"118edc62-c7f6-461f-a8b2-0e997fa0bad5","toolUseId":null}
  reason: the fifth sibling fan-out attempt of the same undeclared batch
- label: right
  source: {"ts":"2026-11-28T17:20:32.728Z","sessionId":"118edc62-c7f6-461f-a8b2-0e997fa0bad5","toolUseId":null}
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
