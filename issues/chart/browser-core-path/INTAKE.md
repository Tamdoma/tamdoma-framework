# Intake: browser-core-path

## Scope
Agents use the sanctioned browser-core adapter in consumer projects without hitting browser-path-policy and without shell tricks, and the hook names the allowed command. One standalone issue, completion owner for #110.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#110
- Operator: 2026-10-01 chart-issues note and split answer "1a, 2a"

## Source: Tamdoma/tamdoma-framework#110
# browser-path-policy blocks the global browser-core skill, which should be the only framework browser path

Source: Tamdoma/tamdoma-framework#110
URL: https://github.com/Tamdoma/tamdoma-framework/issues/110

Unverified intake.

## Observation
In consumer Stopsol at release `2ea28369923436a4f91a6fd8a61451f1eb28f236`, the `browser-path-policy` pretool rule blocks the globally installed browser-core skill:

```
[tamdoma][BLOCK][browser-path-policy] Framework browser work must use connectors/browser-automation or browser_packs:; raw-browser-core is not an approved framework browser path. tool=Bash violationKind=raw-browser-core
```

Command that was blocked: `node ~/.claude/skills/browser-core/scripts/browser-core.mjs list_tabs`.

`classifyNodeScriptToken` in `.claude/hooks/infrastructure/browser-policy.ts` allows only `<checkout>/.claude/browser-core/scripts/browser-core.mjs` (`browser-core-adapter`). Any other token matching `BROWSER_CORE_TOKEN_PATTERN`, including the global install at `~/.claude/skills/browser-core/`, is classified `raw-browser-core` and blocked. The browser-core SKILL.md documents the global installs (`~/.claude/skills/browser-core/`, `~/.codex/skills/browser-core/`) as the shared capability.

Side observation: earlier calls in the same session written as `B=~/.claude/skills/browser-core/scripts/browser-core.mjs; node $B ...` were not blocked, apparently because the `$B` token is unresolvable and doesn't match the pattern. So enforcement depends on how the command is spelled.

## Location
Consumer project Stopsol. Rule `browser-path-policy`, `.claude/hooks/infrastructure/browser-policy.ts` (`classifyNodeScriptToken`, `CANONICAL_BROWSER_REPLACEMENT = 'connectors/browser-automation or browser_packs:'`), hit through `.claude/hooks/pretool/pretool-bash-astro-init.ts`.

## Reproduction
1. Install browser-core globally (`~/.claude/skills/browser-core/`).
2. In a consumer project, run `node ~/.claude/skills/browser-core/scripts/browser-core.mjs list_tabs` through the Bash tool.
3. The hook blocks it with `raw-browser-core`.

## Expected behavior
Operator's requirement: the global browser-core skill must be the only way for the framework to use the browser. The policy should approve the global install and route framework browser work through it, not through a repo-local copy or other paths.

## Urgency
Blocks agent browser research (live Chrome profile via CDP) in consumer projects. Hit while researching business data during `info-gathering`. Known workaround: none sanctioned.

## Source: operator 2026-10-01
Let's chart everything that we need to chart. Use slot B conusltant (exists).

Split answer: "1a, 2a" (six charts, one per seed, the satellite size defect as a leaf under #115, browser-core-path first).

## Agent findings
- (A,B) Only `<repoRoot>/.claude/browser-core/scripts/browser-core.mjs` is allowed (`.claude/hooks/infrastructure/browser-policy.ts:603-624`). `node $B` is unclassified by accepted limitation D11 (`issues/closed/browser-core-runtime/policy-segments/plan.md:17`). The connector's ENTRY pin relies on it (`.claude/skills/_shared/subroutines/connectors/browser-automation.md:100,107`).
- (A,B) The seed's Expected reverses lock L1 (`issues/closed/browser-core-runtime/in-repo-adapter/design.md:6-7,22`).
- (A) The seed quotes the stale global `~/.claude/skills/browser-core/SKILL.md` (scripts dated 2026-07-22 and 2026-09-08). The repo copy says checkout-only (`.claude/browser-core/SKILL.md:8,123`). Installers were deleted in e054e3017. The stale global skill is the only registered skill named browser-core (Skill tool allowed at `browser-policy.ts:680`) and tells agents to run the blocked path. Prior report #13 (`issues/closed/browser-core-runtime/chart/INTAKE.md`) asked the same.

Territory map: chart/browser-core-path/slots/map-A.md, map-B.md, map-merged.md, map-rebuttal-B.md (all six seeds).
