# Design: in-repo-adapter

## Binding decisions, verbatim

### browser-core-runtime/forks/payload-source.md · Taken
Operator 2026-09-18: "4a"
- A: run the in-repo adapter from the checkout, delete install/uninstall/verify scripts and the global-copy story, replace the connector's no-checkout promise, define daemon ownership across checkouts (B R3), fix the stale-UUID return at cdp-core.mjs:348. Reason: removes the drift class. Foreclosed: global copy with capability verification.

Carries: `browser-policy.ts:57` already allows `node <any path>/browser-core/scripts/browser-core.mjs <op>`.

Excluded here: profile and launch flags (dedicated-profile), policy classification (policy-segments).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: verification is the adapter test suite plus one live connector operation from the checkout. Negative tests mandatory (B): foreign-owner and legacy unowned daemons refused, stale port-file UUID never returned. Agent-owned; no human prerequisite.

## Leaf architecture

Owned surfaces: `.claude/browser-core/scripts/{install,uninstall,verify-install}.mjs` (deleted), `.claude/browser-core/package.json`, root `package.json:18-20`, `.claude/browser-core/README.md`, `.claude/browser-core/SKILL.md`, `.claude/browser-core/scripts/cdp-core.mjs:348` and daemon state writer, `.claude/skills/_shared/subroutines/connectors/browser-automation.md` and `dev-cf-workers-setup/subroutines/connectors/browser-automation.md`, `.claude/docs/browser-default.md:148`, `.claude/docs/architecture.md:157`, `.claude/hooks/tests/fixtures/browser-policy/classifier-cases.json:3-4`.

Interfaces: invocation form above; daemon record field `adapter_path` beside the socket entry in `pages.json` or the per-daemon file.

Exclusions: no copies to `~/.claude/skills` or `~/.codex/skills`; no capability probe of an installed copy.

Dependencies: none. Prerequisite for policy-segments (resolved adapter path).

Credentials: none. `CDP_BROWSER_BINARY` and `CHROME_PATH` are optional env overrides documented in the connector; not required.
