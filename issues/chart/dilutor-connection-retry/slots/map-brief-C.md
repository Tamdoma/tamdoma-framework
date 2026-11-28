# Map brief: dilutor-connection-retry, slot C

You are slot C, a consultant to the chart door (slot A). Write an independent territory map for one report. Do not read any other seat's map files (slots/map-*.md other than your own return path).

## Reading rule

Read process text by named section for the step you are answering: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when you cite process text. Code and test files are the subject of this work, so read them as needed.

## Intake

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/dilutor-connection-retry/INTAKE.md, section `## Source: Tamdoma/tamdoma-framework#881` (the report, unverified intake).

## Live surface (current main of /home/ivan/Work/infra/tamdoma/framework)

- .claude/skills/test-audit-satellite-network/scripts/audit-core.ts: the dilutor liveness probe (`fetchDilutorOnce`, `dilutorRetryable`, `dilutorOutcome`, `probeDilutorUrl`, `probeDilutorUrls`, `checkDilutorLiveness`, `DILUTOR_LIVENESS_REMEDY`, `AuditProbeOptions`).
- .claude/skills/dev-render-satellite/scripts/render-sites.ts: the liveness pre-pass that runs check-dilutor-liveness per target before the first build write; the per-site audit probes again later.
- Tests: .claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts, .claude/skills/test-audit-satellite-network/test/run-fixtures.ts (cases named "dilutor liveness ..."), .claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts.
- Original decisions: /home/ivan/Work/infra/tamdoma/framework/issues/closed/satellite-deploy-truth/dilutor-liveness/dilutor-liveness/ (brief.md, design.md, plan.md D3 sets 2 attempts and 50 ms with no stated reason).
- Remedy scripts named in the halt: .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts and attest-dilutor.ts.

## Locks (the session's signposts, A's picks under full autopilot)

Full record: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dilutor-connection-retry/forks/signposts.md, sections `## Question` and `## Taken`. The ones that bind this chart most:
- 3a: fix the earliest point that makes the bad state impossible and delete the chore, check, exemption or helper it makes redundant; add only what removal cannot prevent.
- 4a: fix a recurring defect once, at the shared layer that owns the invariant.
- 5a (signpost 1, carried): a test exists only as a done-criterion's proof; a limit, timeout or wait raise is never a fix; clarified: a bounded retry matched to a transient outside failure kind is not a raise, hiding an internal flake is.
- 6a: a deterministic test at the real boundary over fixtures and recorded output; live outside hosts never sit in a test.
- Operator words this session: "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."

## Task

Map the territory proportionally to the work: the material forks that change the outcome (each as a precise question with two or three options), the questions a practitioner who has run HTTP liveness checks against third-party hosts at scale would ask, and the pitfalls over the work's lifetime, saying what each option could break or invite later, not only now. Ground every claim in an inspected file (path and function) or an outside source with URL and date read; name practitioners where you rely on outside advice (who, why worth hearing, where they disagree). Say which forks you would take first and your own recommendation for each, with reason and cost. Note anything in the report you think is wrong, with evidence.

Do not edit any file except your return file. Do not make network calls to the reported hosts.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/dilutor-connection-retry/slots/map-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dilutor-connection-retry/slots/map-C.md"
