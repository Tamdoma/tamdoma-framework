# Brief 3 — W1U3: docs & instruction sweep to `blepsis`

## 1. Goal

Every framework doc, instruction, schema and comment that names `browser-core`/`browser_core`/`BROWSER_CORE` moves to `blepsis` (plan D2, D8, D11, D17). After this unit plus wave-mates, `git grep 'browser-core'` outside issues/, learnings/ and rejection fixtures returns only policy/validator files (wave 2's job) and blepsis-internal socket-name literals.

Binding strings:
- Canonical call: `blepsis <op> [args...]`; `blepsis --port <N> <op>` for CDP ops; `blepsis --self-check`.
- Install message (verbatim wherever absence is documented): `Install blepsis: \`git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install\` (Node 22+, Chrome-family browser).`
- Env: `BLEPSIS_RUNTIME_DIR`, `BLEPSIS_QUIET` (replace `BROWSER_CORE_*`); `CDP_PROFILE_DIR`, `CDP_BROWSER_BINARY`, `CHROME_PATH`, `CDP_PORT_FILE`, `CDP_HOST` unchanged.
- Runtime dir: `~/.blepsis/runtime/`. Skill/command name: `blepsis`.
- blepsis ops = old 32 plus `extract_text_style_evidence` (33 total) — blepsis COMMAND_MAP parity.

## 2. Numbered acceptance criteria

1. `.claude/skills/_shared/subroutines/connectors/browser-automation.md` rewritten: frontmatter description names blepsis; `**Entrypoint (both runtimes):**` line = `` `blepsis` `` (validator-pinned marker, keep the exact `**Entrypoint (both runtimes):**` prefix and backtick value); transport = `blepsis <op>` spawned as a command (no node runner); discovery = blepsis resolves on PATH after `blepsis install`; prerequisites = install message + Node 22+ + Chrome-family browser; `## Canonical Operations` section header kept verbatim with the two tables, ops equal to old set PLUS a `extract_text_style_evidence` row in the Render table (33 ops total, same argument shapes); every example invocation `blepsis <op>`; response-shape section keeps the stderr JSON envelope (`code`, `retryable`) and the known-codes table; Environment table = `BLEPSIS_QUIET`, `BLEPSIS_RUNTIME_DIR`, `CDP_PORT_FILE`, `CDP_HOST`, `CHROME_PATH`, `CDP_BROWSER_BINARY`, `CDP_PROFILE_DIR`; no `browser-core` string remains; install message present.
2. `.claude/docs/browser-default.md`: Tier-1 call = `blepsis <op>`; install message present where absence is discussed; new short paragraph documenting the unresolved-indirection limit (a shell segment whose executable is a variable like `node "$B"` or `$runner` stays unclassified — literal `blepsis` is the only approved spelling); verifier skip-list drops the `.claude/browser-core/**` line; `--self-check` line names `blepsis --self-check`. Do NOT touch its `chrome-cdp`, `claude-in-chrome`, or `mcp__claude-in-chrome` lines (peer leaf chrome-tools-removal owns them).
3. `.claude/docs/getting-started.md:81` names `blepsis --self-check`.
4. `.claude/skills/_shared/subroutines/invoke/browser-pack.md`: `browser-core`→`blepsis` throughout; `BROWSER_CORE_QUIET=1`→`BLEPSIS_QUIET=1` (validator checks the literal `BLEPSIS_QUIET=1`).
5. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`: all `skill: browser-core` → `skill: blepsis`; phase name `pr-browser-core-recording` → `pr-blepsis-recording` EVERYWHERE (phase list `- name:`, arrow `->`, Phase Contracts `produced_by`/`consumed_by`/`blocks_at_target` cells, contract row `id` strings, manifest `"phase"` example, prose); `browser-core` prose → `blepsis`; `browser-core stop` → `blepsis stop`; leaf ref `11p-pr-browser-core-recording` in prose may keep its literal leaf id OR update — pick `11p-pr-blepsis-recording` only if that leaf name also lives in this repo's prose; if unsure, keep `11p-` refs verbatim (they are external leaf names). Phase Contracts table must stay internally consistent (consumed_by entries match the new name).
6. `write-network-link-plan`: `subroutines/connectors/browser-core-verify.md` renamed to `blepsis-verify.md` (`git mv`), title/procedure updated to `blepsis` ops; references updated in `SKILL.md:75,91,95` and `subroutines/discovery/source-dilutor-candidates.md:15`; `process.md`, `kit/{quickref,handoff-fieldmap}.md`, `subroutines/validation/preflight.md` text updated.
7. Every other owned file below: `browser-core`/`browser_core`/`BROWSER_CORE` → `blepsis`/`blepsis`/`BLEPSIS` equivalents with same meaning (e.g. `BROWSER_CORE_CONNECTION_LOST` halt code was REMOVED by a wave-mate — doc references to it must go, not be renamed: `check-dilutor-liveness.md` drops the halt-code line and the bullet item).
8. `run-fixture-network.ts:966` `tool_checks.browser_core` → `tool_checks.blepsis`; `test-satellite-network-blueprint.ts`: stub `fixture-browser-core` references updated to `fixture-blepsis` (`fixtureBrowserSnapshot`→`fixtureBlepsisSnapshot`, expected-stub list `fixture-browser-core.ts`→`fixture-blepsis.ts`) — NOTE: the actual stub file rename is YOURS too: `git mv .claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/stubs/fixture-browser-core.ts fixture-blepsis.ts` and update its exported name.
9. Comment-only `.ts`/`.mjs` files (`landing-measures.mjs`, `review-variants.mjs`, `site-nav-e2e-run.ts`, `verification-gates.json` description): browser-core→blepsis wording; env names per binding strings (`review-variants.mjs` `BROWSER_CORE_RUNTIME_DIR`→`BLEPSIS_RUNTIME_DIR` comment).
10. `git grep -n 'browser-core\|browser_core\|BROWSER_CORE' -- <your owned files>` returns nothing except `11p-pr-browser-core-recording` leaf refs kept per AC5 and any `browser-core-<id>.sock` literal.
11. `git grep -rn 'blepsis-verify\|pr-blepsis-recording'` shows consistent renames; `git grep -n 'browser-core-verify\|pr-browser-core-recording'` returns nothing outside `issues/`.
12. Docs must not instruct `node <path>` or `./<path>` browser invocation anywhere — `blepsis <op>` only.

## 3. Read-first list

- Connector `browser-automation.md` (the doc every validator pins; keep `## Canonical Operations` heading + `Entrypoint` marker)
- `.claude/docs/browser-default.md`, `getting-started.md:75-85`
- `.claude/hooks/infrastructure/pack-registry.ts:311-371,403` (what the connector doc/invoke doc must contain — read it first)
- `data-led-pr-campaign.md` Phase Contracts section :292-345
- `ponytail.md` in the skill folder.

## 4. Change list and needed interfaces

Owned files (full list):
```
.claude/browser-packs/{README.md,local-business-competitor-search/pack.yaml}
.claude/docs/{architecture,browser-default,browser-pack-authoring,browser-pack-candidates,browser-packs,getting-started}.md
.claude/README.md
.claude/schemas/browser-pack.schema.yaml
.claude/skills/admin-satellite-network-decommission/{SKILL.md,kit/quickref.md,subroutines/phases/stage-1.md,subroutines/validation/{post-deploy-live-verify,preflight}.md}
.claude/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md
.claude/skills/design-create-{components,mockup}/subroutines/validation/visual-validation.md
.claude/skills/dev-build-astro/verification-gates.json
.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts
.claude/skills/_shared/libraries/diffusion-curve-method/{geo-emulation,supply-signal}.md
.claude/skills/_shared/libraries/digital-pr-angles/SKILL.md
.claude/skills/_shared/subroutines/{README.md,connectors/{_principles,browser-automation}.md,invoke/browser-pack.md,validation/{build-check,form-integration,page-speed}.md}
.claude/skills/test-audit-design-impeccable/kit/scripts/{lib/landing-measures.mjs,review-variants.mjs}
.claude/skills/test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md
.claude/skills/test-audit-satellite-network/{kit/quickref.md,subroutines/validation/{check-dilutor-liveness,check-rendered-contrast}.md}
.claude/skills/write-network-link-plan/{SKILL.md,process.md,kit/{quickref,handoff-fieldmap}.md,subroutines/{connectors/browser-core-verify.md→blepsis-verify.md,discovery/source-dilutor-candidates.md,validation/preflight.md}}
.claude/workflow/scripts/test-satellite-network-blueprint.ts
.claude/workspaces/seo/blueprints/data-led-pr-campaign.md
.claude/workspaces/seo/data-led-pr-campaign/README.md
.claude/workspaces/seo/satellite-network/test/{run-fixture-network.ts,fixtures/blueprint-integration-fixture/stubs/fixture-browser-core.ts→fixture-blepsis.ts}
```

Interfaces consumed by wave 2 (must land exactly):
- Connector doc `**Entrypoint (both runtimes):**` `` `blepsis` `` and `## Canonical Operations` with the 33-op table.
- `invoke/browser-pack.md` literal `BLEPSIS_QUIET=1`.
- Blueprint `skill: blepsis` phases + renamed recording phase (validator follows).
- `test-satellite-network-blueprint.ts` consistent with the renamed stub file.

## 5. Do-not, reasons and exceptions

- Do NOT touch `chrome-cdp`/`claude-in-chrome`/`mcp__claude-in-chrome`/`USER_BROWSER_SKILLS`/`pretool-web-surface` content anywhere — peer leaf chrome-tools-removal owns that; parallel edits would conflict.
- Do NOT edit files under `.claude/hooks/`, `package.json`, `.gitignore`, `dev-cf-domain-purchase/`, spawned caller code (W1U2 list), or `issues/`/`learnings/` — other units own them.
- Do NOT add a forwarding wrapper doc, a `browser-core` alias instruction, or a fixed `$(git rev-parse …)/…` path — foreclosed (fixed path + forwarding wrapper).
- Do NOT change canonical op names/signatures in the ops tables — they are the validator-checked contract (add only `extract_text_style_evidence`).
- Do NOT rename `pr-browser-core-recording` partially — the Phase Contracts checker compares cells; all occurrences move together.
- Return a mismatch with evidence instead of widening scope; exception: revised brief from A.
- Restating: docs/text only within the owned list; no peer-leaf surfaces; no new wrappers/paths; contract table and validator-pinned strings land exactly; conflicts come back as mismatch.

## 6. Ordered steps

1. Connector `browser-automation.md` full rewrite (AC1) — highest blast radius, do first.
2. `browser-default.md` + `getting-started.md` (AC2-3).
3. `invoke/browser-pack.md` + schema + packs docs (AC4).
4. Blueprint `data-led-pr-campaign.md` renames (AC5) — single file, verify Phase Contracts internal consistency after edit.
5. `write-network-link-plan` rename + refs (AC6).
6. Remaining `.md` files (AC7) — mechanical sweep.
7. Comment-only code files + `run-fixture-network.ts` + `test-satellite-network-blueprint.ts` + stub rename (AC8-9).
8. Sweep check (AC10-12).
9. Run `test_changed`; commit. `Test-Change:` trailers for changed files matching test-file rule: `site-nav-e2e-run.ts`, `test-satellite-network-blueprint.ts`, `run-fixture-network.ts`, `fixture-browser-core.ts` rename (reason: "blepsis cutover: comment/identifier rename per D14").

Advisory size: ~45 files, under 160 turns (mostly single-line edits).

## 7. Commands

```
AKROGON_BASE=89714d0ae240fee67b54db5d9d0f5585e83a4a0a && bun run hooks:parity && bun run contracts:verify
```
Plus grep proofs in step 8. `contracts:verify` parses the blueprint Phase Contracts table — run it. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/blepsis-link-u3` — `bun install --frozen-lockfile` first.

## 8. Done-when, evidence and report

All ACs hold; pasted grep and test_changed output; commit ID(s) returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
