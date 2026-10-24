# Opening map brief: suite-reshape (framework)

You are a charting consultant. Write your own independent territory map; do not read other slots' files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-reshape/slots/.

Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-reshape/INTAKE.md (read it fully). Destination: /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-reshape/CHART.md.

Locks (operator, verbatim in INTAKE.md):
- Precision unchanged: every check that runs today still runs with the same assertions and verdicts. No test is dropped, sampled or moved after landing.
- The full suite runs once per leaf, at merge (framework `merge_checks: verify`, `checks: cheap`, `merge_covers: [cheap]`). Do not propose running the full suite earlier as well.
- Speed, accuracy and cost all matter.
- Off route already: parallel speculative merges, risk-tiered suites, moving hooks:selftest into leaf checks.

Repo: /home/ivan/Work/infra/tamdoma/framework (package.json scripts framework:verify, :fast, :cheap, :core, :rest-a, :rest-b; .claude/hooks/scripts/run-verify-stages.ts; .claude/skills/test-verify/test/storefront-evidence.test.ts). Measured run logs: akrogon `issues/verify-runs.jsonl` in the framework repo lists each merge verify with its log path; read logs with `akrogon log <path>`. History charts: issues/chart/verify-speed, merge-flow (forks/core-speed.md), test-cost.

Map, grounded in inspected files (path:line) and measured logs:
1. Where the 12 min wall actually goes now (critical path), with numbers and sources.
2. Each material fork the destination needs answered (one line question each, with options and what each could break or invite later).
3. Why rest-b is sequential today: name any real shared resource (ports, browsers, files, env) per member, or say none found.
4. Practitioner sources on test-suite sharding and shared fixtures (named, dated, fetched) and what they warn about.
5. Pitfalls over the work's lifetime (flakes from parallel load, hidden shared state, lane drift as tests are added).
6. Whether a small measurement is needed before forks can be answered, and the exact command (no paid model runs).
Keep it under about 120 lines. Write to the return file named in your prompt.
