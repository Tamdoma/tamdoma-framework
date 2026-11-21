# Implementation report: resolver-keeps-output-path

Mode: serial-solo (one unit, A implemented directly, no workers).
Base: `7556d9d9b` (origin/main, unchanged at refresh; no rebase moved the branch).
Heads: test commit `94e25bd95`, fix commit `3736eea52` (committed head).
Grants: none. No paid, live or model run.

## Changed files

- `.claude/hooks/infrastructure/handoff-resolver.ts`: D1 `requiresVerification` returns false for `path_class: write-destination`. D2 `checkOverlayEntryPath` skips only the `fileExists` branch for it; `overlayPathError` still runs first.
- `.claude/skills/design-create-mockup/SKILL.md`, `.claude/skills/design-create-design-system/SKILL.md`, `.claude/skills/design-create-components/SKILL.md`: D3 `output_path` gains `path_class: write-destination`.
- `.claude/docs/input-manifests.md:125`, `.claude/workflow/orchestrator/handoff-drafting.md:51,74`: D7 the resolver keeps a not-yet-created write-destination value and adds no verification action. Missing-overlay AMBIGUOUS rule now names the exception.
- Tests (planning commit `94e25bd95`, unchanged since): `.claude/hooks/tests/handoff-resolver.test.ts` new cases, `.claude/hooks/tests/orchestrator-wrapper.test.ts` D4 expectation.

## Proofs (all on `3736eea52`)

| Criterion | Command | Result |
|---|---|---|
| 1 kept, no ambiguity, no verification | `akrogon run-check --name c1-c2 -- bun test ./.claude/hooks/tests/handoff-resolver.test.ts -t "output_path\|consumed path input"` | `check c1-c2: 0 implementation/check-c1-c2-1795096445079-98921.log`, 12 pass 0 fail |
| 2 security refused, consumed missing still AMBIGUOUS | same command | same log |
| D4 orchestrator-wrapper | `akrogon run-check --name ow -- bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts -t "path class\|boundary anchors"` | `check ow: 0 implementation/check-ow-1795096445304-105683.log`, 2 pass |
| Regression (resolver, wrapper, bindings D6, strategy relocation, schema) | `akrogon run-check --name regression -- bun test ./.claude/hooks/tests/handoff-resolver.test.ts ./.claude/hooks/tests/orchestrator-wrapper.test.ts ./.claude/hooks/tests/producer-consumer-bindings.test.ts ./.claude/hooks/tests/strategy-output-relocation.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts` | `check regression: 0 implementation/check-regression-1795096471518-105834.log`, 476 pass 0 fail |
| Typecheck | `akrogon run-check --name typecheck -- bun run hooks:typecheck` | `check typecheck: 0 implementation/check-typecheck-1795096485387-137936.log` |
| Configured checks | `akrogon verify` | `verify leaf 3736eea52eab66074598e2504c64dff76c3304c7: green`, wall time 55 s |

Red-first evidence and deliberate breaks are recorded in `plan.md` beside each criterion (base red `check-c1-red-1795096294125-4144514.log`; breaks `check-c2-break-security-…`, `check-c2-break-existence-…`, `check-c1-break-verification-…`).

## Limitations

- Existing write-destination entries (write-draft-pitch-copy, dev-build-redirects phases, test-audit-technical-seo, test-verify) also stop getting pre-spawn verification, as the design intends.
- Existing-handoff, blueprint-binding and canonical branches are covered by the shared `requiresVerification` expression, not by a dedicated case (traced reason in plan.md).
- No unverified criteria.

## Notes

- Commits carry no co-author trailer, per the operator's global CLAUDE.md.
