## Operator decision, 2026-12-05 (framework, lean-tests re-opened cut rule)

Operator's words, verbatim: "I want to trim as much as possible, and keep only the important deterministic stuff inside. I also hope we are building a rule set on how the tests have to be done in this agentic era. Remember, we only need deterministic code where it's really, really important, not for small details because and not for something that the agents can  think about and decide." and "4a - but we still need to be thorough and delete all of the redundancies."

Keep rule taken (1a), proposed for SD1:

- A test stays only with a named keep reason: lint, types, schemas, contract verifiers; protection negatives; money and spend, data loss, outside service contracts, crash and recovery, races, migrations; a kept end-to-end journey; the exact case that caught a real regression.
- Any other case stays only if its wrong result is silent and reaches a deliverable or an outside system. A failure that stops the next run with a message is not a keep reason.
- A small detail, or a quality verdict an agent can judge, is not a keep reason.
- Redundant cases go. Deletes need no planted defect or second agent outside risk areas; one reviewer reads the delete list.

Evidence: per-case redundancy audits under the old rule deleted 292 of 3,294 cases (8.9%) in about 30 hours, because most tests are the only cover for some small behavior. Source: Tamdoma framework `issues/chart/lean-tests/forks/cut-rule.md` Taken 2026-12-05.
