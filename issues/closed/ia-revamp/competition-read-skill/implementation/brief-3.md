# Brief U3: arch-extract-competition-data skill files and registrations

## 1. Goal

Write the skill `arch-extract-competition-data` (SKILL.md, five subroutines, pin record) so a forked Haiku agent reads Google result pages by driving the U2 scripts, and register it in the contracts checker, the orchestrator and the generated indexes. Plan decisions D1, D2, D11, D12, D13, D16 and notes N2, I1.

## 2. Acceptance criteria

1. `bun run contracts:verify` passes with the skill pinned `model: claude-haiku-5-5`, `effort: medium`.
2. `bun run skills:scan` passes (skill-shape contract: ten page lines, `default` route, no subroutine inspects the route, route order).
3. `bun run generate:deps` and `bun .claude/hooks/tests/scan-context-loading.ts` regenerate `.claude/workflow/skill-dependencies.yaml` and `.claude/hooks/tests/context-loading-coverage.md` with the new skill and its `phrases_path` input bound to the keyword skill's `produces` key.
4. The planned case `the competition-research phase sits after keyword-research ... (criterion 6)` in `.claude/hooks/tests/ia-spine.test.ts` checks SKILL.md frontmatter `model: claude-haiku-5-5`, `agent: arch-competition-reader`, `context: fork` and routes exactly `default`, `national-brand`, `ecommerce`, `targeted`. It stays red in your worktree only because blueprints come later (U4); its SKILL.md assertions must hold. You never edit tests.
5. `bun run lint` and `bun run skills:typecheck` pass.

## 3. Read first

- `.claude/workflow/skill-shape-contract.md:26-111, 143-160`
- Pattern to copy: `.claude/skills/arch-research-keywords/SKILL.md` and its `subroutines/**` (how a subroutine runs a script via Bash, resolves `/.spec/...` handoff paths, and writes the log)
- `.claude/workflow/scripts/contracts-verify.ts:420-470` (`ExpectedModel`, `EFFORT_ORACLE`, `paired_check` basis), `.claude/hooks/tests/contracts-verify.test.ts` (imports `ExpectedModel`)
- `.claude/skills/arch-create-analytics-config/pin-record.md` (pin record precedent)
- `.claude/workflow/orchestrator.md:46, 72-74`, `.claude/workflow/orchestrator/domain-routing.md:15`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths: `.claude/skills/arch-extract-competition-data/SKILL.md`, `.../subroutines/**`, `.../pin-record.md`, `.claude/workflow/scripts/contracts-verify.ts`, `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/domain-routing.md`, generated `.claude/workflow/skill-dependencies.yaml` and `.claude/hooks/tests/context-loading-coverage.md`. Not owned: `scripts/**` in the skill folder (U2 writes them in parallel; you only name them). No shared test resource.

SKILL.md frontmatter (D1, I1): `name`, `description` (dense prose, same length band as the keyword skill: reads Google result pages 1 and 2 for every page's head term in the operator's Chrome through claude-in-chrome, one search at a time; city reads at the office or town place, national and e-commerce reads with no place; saves hostname and path per result; checks the footer place by script; stops at the first CAPTCHA and reports skipped reads per page), `version: "1.0.0"`, `_schema_version: "3.0.2"`, `model: claude-haiku-5-5`, `effort: medium`, `tools` and `allowed-tools`: `Read, Bash, ToolSearch, mcp__claude-in-chrome__tabs_context_mcp, mcp__claude-in-chrome__tabs_create_mcp, mcp__claude-in-chrome__browser_batch, mcp__claude-in-chrome__navigate, mcp__claude-in-chrome__javascript_tool, mcp__claude-in-chrome__tabs_close_mcp`, `output-type: artifact`, `workspace: architecture`, `context: fork`, `agent: arch-competition-reader`, `argument-hint: "[handoff-json-path]"`, `argument-kind: handoff`, ten `inject-context.ts` page lines (as the keyword skill). No `mcp_tools` field. Inputs: required `phrases_path` (type path, default `/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml`). Outputs: `deliverable_dir` (run folder: reads-plan.yaml, reads/, pending/, report.yaml) and `log_path`. Produces: `competition_report_path`, `output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/competition/report.yaml"`, format yaml.

Routes (D2), in this order:
- `default`: `prep/city-reads`, `search/read-google`, `output/write-report`
- `national-brand`: `prep/area-reads`, `search/read-google`, `output/write-report`
- `ecommerce`: `prep/area-reads`, `search/read-google`, `output/write-report`
- `targeted`: `targeted/resume-reads`, `search/read-google`, `output/write-report`

Script interfaces (written by U2 under `.claude/skills/arch-extract-competition-data/scripts/`, run with `bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-extract-competition-data/scripts/<name>"`):
- `plan-reads.ts --phrases <phrases.yaml> --kind city|area --run <run dir>`: writes `reads-plan.yaml`, prints `planned <n> saved <n> to-read <n> unread <n>` and `to-read <id>` / `unread <id> <reason>` lines. Exit 1 `ROUTE_MISMATCH` when the phrases file does not fit the kind.
- `next-read.ts --run <dir>`: prints the next step (`read <id> page <n>`, `url <url>`, `js <code>`, a `save` command with a `<<'RAW'` heredoc and one instruction line), or `DONE`, or `STOP: CAPTCHA at <id> page <n>`.
- `save-page.ts --run <dir> --read <id> --page 1|2`: raw page output on stdin; saves and prints the next step the same way; exit 3 with the STOP line on a CAPTCHA.
- `clear-stop.ts --run <dir>`: prints `kind: <kind>` and `cleared: <path or none>`.
- `report-reads.ts --run <dir>`: writes `report.yaml`, prints counts, `skipped <page>: <n>` lines and `stop: ...`.

Subroutines (one job each, never inspect the route):
- `prep/city-reads.md`: run `plan-reads.ts` with `--kind city`, the resolved `inputs.phrases_path` and `outputs.deliverable_dir`; log its first line.
- `prep/area-reads.md`: the same with `--kind area`.
- `targeted/resume-reads.md`: run `clear-stop.ts`, then `plan-reads.ts` with the printed kind. Started by the operator after a CAPTCHA.
- `search/read-google.md`: ToolSearch `select:` the chrome tools in one call; create one tab (`tabs_create_mcp`); run `next-read.ts`; for each step make exactly one `browser_batch` call with one `navigate` item (`{url, tabId}`) and one `javascript_tool` item (`{action: "javascript_exec", text: <js>, tabId}`), then run the printed save command with the javascript output pasted unchanged between the RAW lines; repeat with what the save prints until `DONE` or `STOP`; then close the tab. Copy only: never edit, judge, reorder, skip or retry a step; never search on your own; at STOP stop searching at once and never solve, retry or bypass a CAPTCHA.
- `output/write-report.md`: run `report-reads.ts`; write the log at `outputs.log_path` with the printed counts, skipped-page lines and stop line; at a stop name the `targeted` route as the operator's rerun.

Registrations:
- `contracts-verify.ts` (N2): add `'claude-haiku-5-5'` to `ExpectedModel` and one `EFFORT_ORACLE` entry `'arch-extract-competition-data': { model: 'claude-haiku-5-5', effort: 'medium', basis: { kind: 'paired_check', record: '.claude/skills/arch-extract-competition-data/pin-record.md' } }`.
- `pin-record.md`: skill, pin, basis: operator design E1 verbatim "yeah, let's pick haiku." (Search result lists come from a `claude-haiku-5-5` agent reading Google in the operator's Chrome), measured $0.036-0.044 and 134-198 s per 12 searches; effort medium is the contracts default.
- `orchestrator.md:46`: add `arch-extract-competition-data` to the arch row. `orchestrator.md:74` Tier 4 text (D16): the hook denies `mcp__claude-in-chrome__*` for every subagent except the `arch-competition-reader` agent of `arch-extract-competition-data`; a `general-purpose` fork is denied.
- `domain-routing.md`: a row after Keyword research: `Competition reads | arch-extract-competition-data | Google result pages 1-2 per page head term, competitor hosts and paths, skipped-read report | Use after keyword research, before IA; reads results, does not judge competitors`.

## 5. Do-not, reasons and exceptions

- Do not write `scripts/**`, the agent file, the hook, blueprints or capture tooling: other units own them.
- Do not edit any test (locked after planning). A wrong planned test is a mismatch you return.
- Do not add an `mcp_tools` field or a `.claude/mcp-tools.json` entry: the browser-policy scanner treats registry entries as browser registrations.
- Do not let any subroutine branch on the route or let the model choose order, retries or stops: scripts decide.
- Do not use a name holding a `browser` or `chrome` token: `browser-path-policy` blocks such skill names.
- Change no interface named here; return a mismatch with evidence and the smallest correction. Exception: a revised brief from A.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile`.
2. SKILL.md, subroutines, pin record.
3. contracts-verify, orchestrator, domain-routing.
4. Regenerate the two generated files.
5. Run section 7; fix your own files until green. If a check fails only because `scripts/` is missing in your worktree, report it as a limitation, not a fix.
6. Commit only owned paths: `feat: add arch-extract-competition-data skill`.

Advisory size: 11 files, under 40 turns.

## 7. Commands

- `akrogon run-check --name u3-contracts -- bun run contracts:verify`
- `akrogon run-check --name u3-scan -- bun run skills:scan`
- `akrogon run-check --name u3-contracts-test -- bun test --isolate ./.claude/hooks/tests/contracts-verify.test.ts`
- `akrogon run-check --name u3-lint -- bun run lint`
- `akrogon run-check --name u3-skill-case -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "criterion 6"` (expected red only at the blueprint lookup)

## 8. Done-when, evidence and report

Done when criteria 1-3 and 5 pass, criterion 4's SKILL.md assertions hold, and one commit holds only owned paths. Paste each `check <label>: <exit> <path>` line with a short excerpt; read logs with `akrogon log <path>`. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
