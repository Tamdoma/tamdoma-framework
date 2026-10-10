# Brief U6 — three recorded real runs + offline replay

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u6` (run `bun install` there first). This worktree already contains waves 1+2 (declared-background design system, three-state compositions, components, dev-build-astro, contrast script) — verify with `git log --oneline -5` before starting; if wave-2 commits are absent, return a mismatch.

## 1. Goal

Criterion 8: each changed model instruction runs once for real through `launchSkillSession` (`skipPermissions: false`, parent launch `claude-sonnet-5-5`/`medium`, trusted consumer, child verified by `checkChildTier` against the skill's own SKILL.md pin — all three pin `claude-opus-5-5`/`medium`), each recording carrying source, revision, date, capture command, replayed by `bun run hooks:selftest`. Plan decision D6. Output feeds wave 4's fixture site.

## 2. Acceptance criteria

1. New fixture dir `.claude/hooks/tests/fixtures/declared-surfaces/` in the composition-spine shape: `family/` seed inputs, `scripts/capture.ts`, `recordings/<stage>/{meta.json,session.json,handoff.json,transcript-child.jsonl,captures/,output/,inputs/}`, `stages.json` manifest.
2. Three recordings, each exactly one Skill dispatch of the named skill:
   - `design-system`: `design-create-design-system` on a fixture brief that needs FOUR declared backgrounds. Output tokens.yaml declares each with its own text colors and passes `verify-token-contrast.ts --verify` (run it on the recorded output as part of replay assertions).
   - `composer`: `design-create-compositions` on a small fixture whose sections use ALL THREE background states (one omitted/inherit, one declared name, one `component_owned`) and whose recorded output validates — replay asserts the three states appear in `output/` composition JSON.
   - `components`: `design-create-components` writing a component-owned background — recorded output contains `{component_owned: {component, variant}}` (or the component doc itself declaring it paints its surface, per the landed U3 contract text — mirror the contract literally).
3. `meta.json` per recording: `{stage, skill, captured_at, claude_version, revision_hint (git rev-parse HEAD of the worktree), launch: {model: claude-sonnet-5-5, effort: medium, skipPermissions: false, prompt}}` and a `capture_command` field naming the exact command (`bun <path>/capture.ts --stage <name>`).
4. New `.claude/hooks/tests/declared-surfaces.test.ts`: offline replay (no network, no claude spawn; spine precedent) — asserts one dispatch of the named skill per recording, argv contains the launch pin + `--allowedTools Skill`, `checkChildTier(dispatch, {path,entries}, pin)` passes against the LIVE repo's SKILL.md pin, plus the output assertions in AC2. `bun test --isolate ./.claude/hooks/tests/declared-surfaces.test.ts` green; `bun run hooks:selftest` still green overall.
5. Consumer: lane-dedicated sibling `.temp/proof-34b/consumer-declared-surfaces` via `acceptConsumerTrust` + rsync of `.claude/`/`integrations/`/`shared/` + manifests — the spine capture.ts pattern verbatim (acceptConsumerTrust is the established mechanism for lane siblings; comment it in the script).
6. `recordings/*/output/` contains everything wave 4 needs to seed a fixture site: tokens.yaml + design-system.md (design-system run), composition JSON(s) + component library inputs (composer run), component sources (components run). Keep family inputs minimal but sufficient.

## 3. Read-first

- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` (copy its structure)
- `.claude/hooks/tests/composition-spine.test.ts` (replay shape)
- `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/{meta.json,handoff.json}` (handoff/input shape)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `checkChildTier`)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (`acceptConsumerTrust`)
- Each target skill's SKILL.md inputs/frontmatter: `design-create-design-system`, `design-create-compositions`, `design-create-components` — build minimal handoffs satisfying their `inputs.required`.
- `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

New files only: the fixture dir + `declared-surfaces.test.ts` + regenerated `.claude/hooks/checksums.json` (run `bun .claude/hooks/scripts/generate-checksums.ts` AFTER the test file lands — it pins hooks/**/*.ts).

Handoff sketch per skill (adjust to each SKILL.md manifest):
- design-system: `output_path` under `.temp/proof-34b/declared-surfaces/`, a brief file describing a business needing four named backgrounds (canvas/paper/ink/hero style names are fine), `brand_colors`, `theme_mode: both` if the manifest supports it.
- composer: reuse the spine family pattern minimally — a `family/` with content/, ia/, design-system (seeded with a declared-names tokens.yaml matching the new contract, including a `component_owned`-able hero component), `component_library_path`, output_path.
- components: handoff for one section component that paints its own surface (e.g., a stats band with baked gradient), design_system_path seeded likewise.

## 5. Do-not

- Do NOT modify or re-record composition-spine — its `bg-surface-*` recordings stay valid under the name-match rule.
- Do NOT repin any SKILL.md model/effort.
- Do NOT launch `claude` any way except `launchSkillSession` — no ad-hoc spawns.
- Do NOT hand-write recording outputs — they must come from real runs; a run that fails to produce the required shapes gets fixed by adjusting the brief/family inputs and re-capturing, not by editing output files.
- Do NOT write `.env` files or print secrets; the consumer env stripping list is already in spine capture.ts (`STRIPPED_ENV`).
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps (advisory: ~15 files + 3 live runs, ~80 turns; live runs take minutes each)

1. Copy/adapt capture.ts: CONSUMER → `.temp/proof-34b/consumer-declared-surfaces`; per-stage handoff writers.
2. Author `family/` inputs (design brief, minimal content/ia/component-library).
3. `bun <capture.ts> --stage design-system` — inspect transcript-child for the instruction text actually being followed; fix inputs, re-capture until output meets AC2. Repeat for `composer`, `components`.
4. Write `declared-surfaces.test.ts` replay assertions; run it.
5. Regenerate checksums.json; run `bun run hooks:selftest` (whole suite green).
6. Commit; return commit ID.

Commit messages: recordings/test additions, not modifications of existing tests — if the path rule flags any existing test file edited, add `Test-Change: <path> <source and reason>`.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u6 && bun install && AKROGON_BASE=148482e13f14200191a612a986f774c62574cf7c bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Three committed recordings + green replay + green hooks:selftest. Report pastes capture commands, per-recording dispatch evidence (skill name, child model/effort check result), and test output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
