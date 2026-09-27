# Intake: website-path-contracts

## Scope
Workspace infrastructure lane and leading-slash path convention (#57). Direct item.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#57
- Operator 2026-09-23: "Look at all the issues that came in. Lets consolidate and chart them out. Use slot B, its in the next pane."
- Operator 2026-09-25: Q3 A (six-chart split). Q6 "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

## Source: Tamdoma/tamdoma-framework#57

# deployment-intake writes to an infrastructure lane the write hook does not recognize

Source: Tamdoma/tamdoma-framework#57
URL: https://github.com/Tamdoma/tamdoma-framework/issues/57

Unverified intake.

## Observation

Blueprint phase 4f (`deployment-intake`) specifies one of its two outputs as a path under a `workspaces/<workspace>/infrastructure/` directory, namely the `deploy.yaml` seed.

Writing that exact path produces an advisory from the write hook, reporting the path as unmatched and listing the recognized workspace lanes. Those lanes cover `deliverables`, `qa`, `logs`, `context`, `browser-automation`, `data-led-pr-campaign`, `orchestrator`, `checksums.json` and `user`. None covers `infrastructure`. The suggestion offered is to use the `user` lane for freeform material.

The write is allowed, so nothing is blocked. The blueprint's documented output path and the hook's lane table simply disagree.

A related path-convention note, observed separately and possibly the same root cause: `test-audit-design-impeccable` reported that `allocate-run-dir.ts` and the surrounding skill I/O treat a handoff's leading-slash spec path as an OS-absolute filesystem path when it is repo-root-relative, and it passed real absolute paths to work around this. The same convention applies at the `Skill` tool boundary, where an OS-absolute handoff path is rejected with a `handoff-invalid` block because the repo path resolver joins any leading-slash path onto the repo root.

## Location

The lane table used by the spec write hook, emitted on Write of an unmatched path.

Related: blueprint `local-business-website`, Phase 4f Deployment Intake output specification; the `allocate-run-dir` script under `test-audit-design-impeccable`; the repo path resolver used by the handoff infrastructure.

Observed in a consumer repo against upstream 661df5789.

## Reproduction

Reported steps: at phase `deployment-intake`, write the `deploy.yaml` seed to the workspace `infrastructure` directory with the shape the blueprint specifies. The advisory appears and the file is written.

Frequency: every write to that path.

## Expected behavior

Not provided as a preference between the two, but the two should agree: either the lane table gains the workspace `infrastructure` lane, or the blueprint names a path inside an existing lane.

## Urgency

Cosmetic. The write succeeds and the advisory is informational. No workaround needed; noted only because a documented blueprint output emits an unmatched-path warning on every run.

## Agent findings
Territory map and peer exchange: issues/chart/satellite-network-simplify/slots/map-merged.md, map-rebuttal-B.md.
- The infrastructure path is documented by local-business-website.md:930, national-brand-website.md:1035, ecommerce-website.md:1017, advertising-landing-page.md:803 and dev-cf-workers-deploy/SKILL.md:31,170. The lane table lacks it (validate-spec-path.ts:46-58). Adding the lane matches five documented producers. Moving the path would edit all five.
- test-audit-design-impeccable allocate-run-dir.ts treats a leading-slash spec path as OS-absolute. The handoff resolver joins it onto the repo root (#57 seed).
