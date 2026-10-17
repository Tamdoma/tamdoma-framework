# Browser Automation

Route dashboard-only Cloudflare setup through the shared `connectors/browser-automation` capability.

The shared connector requires running from a repo checkout.

## Procedure

1. Use readiness items classified as `operator_dashboard_action` as the source of truth.
2. Open only the official doc or provider URL named by the readiness item.
3. Before any dashboard action that changes public hostname, GitHub App, token, or route state, require a parent-recorded approval for that action. If it is missing, record the action as `operator_approval` in the readiness report and HALT naming the missing approval before mutation so the parent can collect it.
4. Record the action path in the setup log or operator guidance; never record secret values.

## Outputs

- operator action record
- follow-up readiness rerun instruction
