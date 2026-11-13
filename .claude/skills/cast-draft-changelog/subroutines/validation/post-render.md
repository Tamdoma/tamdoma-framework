# Post Render Validation

Validate the rendered changelog before any write.

1. Reconcile every claim source against the changed-file proof set.
2. Derive the canonical domain when links exist.
3. Reject malformed, non-canonical, or unmapped links.

Script owner: `scripts/link-check.ts`.
