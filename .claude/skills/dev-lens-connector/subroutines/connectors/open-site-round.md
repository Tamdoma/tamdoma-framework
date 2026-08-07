---
name: connectors/open-site-round
parent_skill: dev-lens-connector
version: "1.0.0"
description: Verify a review deployment, ensure its root review link, and open durable site-review state.
inputs:
  required:
    - key: deliverable_dir
      type: path
      description: "Development deliverable folder that owns site-review state."
    - key: site_host
      type: string
      description: "Registered workers.dev staging host."
    - key: built_dist_path
      type: path
      description: "Known local built HTML page used as identity authority."
    - key: deployment_evidence_path
      type: path
      description: "Successful review_deploy evidence."
outputs:
  - key: review_url
    type: string
    description: "Shareable root review URL."
  - key: site_review_state
    type: path
    description: "site-review/session.json and round artifact."
---

# Subroutine: connectors/open-site-round

## Purpose

Open one built-site review round only after proving that the staging origin serves the intended build and that the deploy-owned wrapper injected both Lens scripts exactly once under an effective CSP that permits Lens.

## Process

1. Read the successful `review_deploy` evidence and the known local `built_dist_path`. Fetch `https://<site_host>/`. DNS, TLS, transport, or unusable HTTP failure is `SITE_HOST_UNREACHABLE`.
2. Use `.claude/skills/_shared/libraries/meta-slice/index.js` `extractMetaSlice` on the local and served HTML. Require the deterministic title, description, and first H1 slices to match. A mismatch is `SITE_CONTENT_NOT_SERVED`; do not replace this check with a new HTML regex parser.
3. Run `bun .claude/skills/dev-lens-connector/scripts/verify-review-csp.ts --url "https://<site_host>/"` and require `ok: true`. This importable runnable boundary uses the canonical script URLs to prove exactly-once `head`/`body` placement and evaluates every enforced header/meta policy on its own fresh response. Route `SITE_HOST_UNREACHABLE` to restoring the staging deployment and `WIDGET_NOT_INJECTED` to rerunning `review_deploy`. For `WIDGET_CSP_REFUSED`, inspect the reported policy and repair the served response; rerun deploy `prep` only when the wrapper is outdated or mismatched, then rerun `review_deploy`. Do not create a review link or review state before both placement and CSP proof pass.
4. Dispatch `bun run integration lens ensure-review-link --start-url "https://<site_host>/" --agent-acknowledged-write true --connector-handoff "<handoff_json_path>"`. Duplicate active normalized links propagate the integration's typed failure.
5. Through `scripts/libraries/review-state.ts`, write `site-review/session.json` with `$schema: lens-site-review-state-v1`, the project/site/deployment facts, and the ensured root `review_link`, then write the active round artifact. The session is the sole durable built-site review-link fact; do not create `site-review/review-link.latest.json`. Keep review state outside the deployed project tree.
6. Report the review URL for the operator to share. This connector never sends client notifications.

## Return

```text
DONE
Log: [handoff.outputs.log_path]
```
