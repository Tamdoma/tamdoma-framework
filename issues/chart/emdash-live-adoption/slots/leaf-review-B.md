## F1. Define preflight evidence after removing the config transition

The draft's `preflight-transition/brief.md:4` keeps preflight evidence, criterion 1 at `:12` only requires that the file exists, and `preflight-transition/design.md:31` limits ownership to the preflight write. But `.claude/skills/dev-build-emdash/scripts/launch-core.ts:252-253` records `runtime: "emdash"` and review mode from `nextConfig`, which currently represents the config just written. Keeping those values after removing the write would report EmDash/review-off while deploy.yaml remains static/review-on. Removing `nextConfig` also requires changing the evidence expression that references it.

Exact fix: include the evidence construction at `launch-core.ts:243-256` in ownership. Specify that `preflight.json.runtime` reports the unchanged config's runtime, treating an absent runtime as static, and `reviewMode` reports its existing review mode or is omitted when no review block exists. Extend criterion 1 to check those values against the unchanged config while preserving callback and secret-redaction behavior.

Draft paths are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/ela/preflight-transition/`.
