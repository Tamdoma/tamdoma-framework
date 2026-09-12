# Issue: reconcile-recovery-contract

- [liveness-two-fields](liveness-two-fields/brief.md): one liveness definition for reconciliation, read from active_agent and workflow_state only, cited by the doc and the hard-block text
- [reconcile-log-retry](reconcile-log-retry/brief.md): no-mutation reconciliation runs log under a distinct identity so the merge range stays retryable
