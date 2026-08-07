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
3. Require exactly one `<script src="https://lens.tamdoma.ai/widget-runtime.js">` under `head` and one `<script src="https://lens.tamdoma.ai/widget.js">` under `body`, with no duplicate exact-source script elements elsewhere. URL text in prose or comments is not proof. Otherwise halt `WIDGET_NOT_INJECTED`. Then run `bun .claude/skills/dev-lens-connector/scripts/verify-review-csp.ts --url "https://<site_host>/"` against its own fresh response and require `ok: true`; malformed or refusing enforced policy is `WIDGET_CSP_REFUSED`. Both failures require rerunning deploy `prep` and `review_deploy`. Do not create a review link or review state before both proofs pass.
4. Dispatch `bun run integration lens ensure-review-link --start-url "https://<site_host>/" --agent-acknowledged-write true --connector-handoff "<handoff_json_path>"`. Duplicate active normalized links propagate the integration's typed failure.
5. Through `scripts/libraries/review-state.ts`, write `site-review/session.json` with `$schema: lens-site-review-state-v1`, the project/site/deployment facts, and the ensured root `review_link`, then write the active round artifact. The session is the sole durable built-site review-link fact; do not create `site-review/review-link.latest.json`. Keep review state outside the deployed project tree.
6. Report the review URL for the operator to share. This connector never sends client notifications.

## Return

```text
DONE
Log: [handoff.outputs.log_path]
```
