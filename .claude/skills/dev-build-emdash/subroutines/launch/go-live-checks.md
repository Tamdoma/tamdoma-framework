---
name: go-live-checks
parent_skill: dev-build-emdash
version: "1.0.0"
description: Verify the domain after go-live switches it.
inputs:
  required:
    - key: domain
      type: string
      description: Production domain to verify.
    - key: workspace
      type: string
      description: Active workspace name for evidence paths.
    - key: project
      type: string
      description: Project identifier for evidence paths.
    - key: deploy_config_path
      type: path
      description: Deploy config with workers_dev_post_go_live.
    - key: go_live_evidence_path
      type: path
      description: Go-live evidence with custom domain results.
outputs:
  - key: go_live_checks_path
    type: path
---

# Go Live Checks

Resolve the evidence dir once:

```text
<repo_root>/.spec/workspaces/<workspace>/deliverables/development/emdash-launch/<project>/
```

`<repo_root>` is the repository root from `git rev-parse --show-toplevel` in the checkout holding `.spec`.

Run after go-live deploy evidence confirms the domain exists. Crawl, cache and mutation-purge checks run before human GitHub sign-in when the domain preconditions pass. An unlinked setup admin still produces `GO_LIVE_OAUTH_UNLINKED` and a non-zero exit. After the operator signs in once with GitHub on the domain, rerun to verify the complete launch:

```bash
bun .claude/skills/dev-build-emdash/scripts/verify-go-live.ts --domain <domain> --project <path> --evidence-dir <evidence_dir> --deploy-config <deploy_config_path> --go-live-evidence <go_live_evidence_path> --admin-user-id <admin_user_id> --client-env <path>
```

Halt on non-zero with its code and detail. The run writes `go-live-checks.json` in the evidence dir. Never print env values, tokens, or header values; names only in errors.
