# Extension rebuttal B

## D1

I change to A 22a / C O1: remove executable contributions and use inserted phases. The only installed user is the proof fixture, so a new contribution-route mechanism is unnecessary. My conditional override question also falls away.

## D3

Do not drop the invariant check or put it unconditionally in `fixture-final`. The current carry explicitly says not to delete the contribution until a route carries its work (`forks/extension-contributions.md:7`). The proof names render coverage followed by invariant adherence (`.claude/extensions/fixture-extension-proof/extension.md:64-72`). Not executing today explains the defect, not permission to discard the obligation.

Concrete fix: add an extension attach point after `fixture-final-check`, and insert a selected-extension phase there on the existing `invariant-adherence` route (`.claude/skills/test-verify/SKILL.md:80-81`). The current sole attach point is after setup (`.claude/workspaces/global/blueprints/fixture-extension-proof.md:17-20`), so inserting the check there changes its order. Record the new phase boundary and preserve attached/unattached coverage. This is a fixture change, not a new route-composition feature.

## Input merge

A saved input contribution does not itself prove merging. C's proposed dispatch test proves it only if it exercises the actual drafting path, rather than supplying an already merged handoff. The collision implementation inspected is inside the test (`.claude/hooks/tests/extension-verify-gates.test.ts:364-376`); the runbook describes the drafting procedure (`.claude/workflow/orchestrator/extension-composition.md:45-54`).

Automatic input merging can be its own issue. This chart must still make its retained fixture claim accurate and size the final drafted handoff, including contributed inputs. Do not call the fixture an input-merge proof until that path is observed. No new general merge implementation is required merely to remove the dead executable field.
