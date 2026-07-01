# Post Render Validation

Validate the rendered changelog before any write.

1. Reconcile every claim source against the changed-file proof set.
2. Derive the canonical domain when links exist.
3. Reject malformed, non-canonical, or unmapped links.
4. Render the validator envelope and invoke the shared humanizer validator CLI.
5. Treat exit `1` and exit `2` as blocking.

Script owners: `scripts/link-check.ts`, `scripts/humanizer-wrapper.ts`.
