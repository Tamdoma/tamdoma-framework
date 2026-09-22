# Brief 1: content-weave wrapper inputs (AC1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-weave-ban-inputs`. Run all commands from there. Never write under `issues/` in the worktree. Never commit.

## 1. Goal

Wire the two shipped ban lists into the content-weave phase: map entries (plan D1),
framework-root resolution plus handoff command (D2/D3), runbook row 10 (D4), and
wrapper tests (D8 part 1).

## 2. Numbered acceptance criteria

1. `per-site-content-weave` in `phase-input-map.json` equals the exact 5-entry D1 list, in order.
2. Exported `phaseInputPaths` resolves `.claude/`-prefixed entries to absolute repo-root paths for any siteRoot; all other rules behave as before.
3. `content-weave-handoff-inputs <network-id> <site-id>` prints `{"banned_token_path": <abs>, "universal_voice_bans_path": <abs>}` with both files existing on disk.
4. Runbook row 10 carries the D4 instruction verbatim; rows 8 and 11 byte-identical.
5. Three new tests in `orchestrator-wrapper.test.ts` pass; no existing test modified; the whole file green.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/phase-input-map.json`
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` (`phaseInputPaths` ~80-87, resolver map ~222-225, Usage ~231)
- `.claude/workspaces/seo/satellite-network/runbook.md` (rows 8/10/11 ~40-43)
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` (map pin ~261-270, CLI spawn ~150-170 and ~210-230)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing `image-bootstrap-handoff-inputs` resolver plus its CLI test.
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Shipped files (absolute repo-relative, live and verified):
`BANNED=.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json`
`UNIV=.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json`

1. `phase-input-map.json`: set `per-site-content-weave` to exactly
   `["02-schema/schema.json", "04-content/dilutors.json", "04-content/link-plan.json", BANNED, UNIV]`.
2. `orchestrator-wrapper.ts`:
   - Add `import { repoRoot } from '../../../../hooks/infrastructure/paths';`
   - Export `phaseInputPaths` (name and signature stay) and add the first branch:
     `input.startsWith('.claude/') ? join(repoRoot(), input) : ...`, trailing slash included.
   - Add `export interface ContentWeaveHandoffInputs { banned_token_path: string; universal_voice_bans_path: string }`,
     `export function buildContentWeaveHandoffInputs(): ContentWeaveHandoffInputs` (pure, hardcodes the two D1 literals via `join(repoRoot(), ...)`),
     `export async function resolveContentWeaveHandoffInputs(): Promise<ContentWeaveHandoffInputs>` (zero args, returns the build result),
     map entry `'content-weave-handoff-inputs': resolveContentWeaveHandoffInputs`,
     and extend the Usage string with `content-weave-handoff-inputs`. No existence check inside.
3. `runbook.md` row 10 becomes verbatim: "Produces content pages. Resolve handoff inputs with `bun .claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts content-weave-handoff-inputs <network-id> <site-id>` and assign its JSON output to `handoff.inputs` before dispatch."
4. `orchestrator-wrapper.test.ts`: append 3 new tests, modify none:
   - map pin: full 5-entry deep equality for `per-site-content-weave` in exact D1 order;
   - two fake siteRoots (need not exist): framework entries identical across roots, `isAbsolute`, `existsSync`; site entries differ by root;
   - handoff: build plus resolve plus spawned `content-weave-handoff-inputs` CLI (same spawn shape and `TAMDOMA_TEST_SPEC_ROOT` env as the existing CLI tests, reusing fixture network `orchestrator-wrapper-2026-q2` / `site-1`); stdout JSON deep-equals build output, both paths absolute and existing.

## 5. Do-not, reasons and exceptions

- Do not modify any existing test, especially the "unchanged declarations" test: it pins other leaves' declarations. Exception: none.
- Do not read the map inside the resolver: D3 hardcodes literals per precedent, no filename sniffing. Exception: a revised brief from B.
- Do not touch `loadPhaseInputMap`, `per-site-dispatch.ts`, either data file, any `layout_plan_path` entry, the blueprint test, or `kit/quickref.md`: all out of scope or owned by sibling leaves. Exception: a revised brief from B.
- Do not invent halt codes or extra commands: only `content-weave-handoff-inputs`. Exception: a revised brief from B.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Reasons restated: existing tests guard siblings, literals beat sniffing, sibling-owned files belong to siblings, one command is the whole scope; every exception flows through a revised brief from B.

## 6. Ordered steps

1. Write the 3 tests in `orchestrator-wrapper.test.ts` (criteria 1-3, 5) and run the targeted file: red (map pin fails, `phaseInputPaths` import fails).
2. Edit `phase-input-map.json` (criterion 1); confirm JSON parses.
3. Edit `orchestrator-wrapper.ts` (criteria 2-3).
4. Edit `runbook.md` row 10 (criterion 4); diff rows 8 and 11 unchanged.
5. Rerun the targeted file: green, whole file passes (criterion 5).
6. Run the section 7 commands.
- Advisory size: about 4 files and under 16 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

`AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3`. From the worktree root:

```bash
bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts
AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3; export AKROGON_BASE; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Keep the `./` prefix on `bun test` (bare paths run zero tests green). No full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted red then green runs of the targeted file plus the section 7 results. No end-to-end artifact beyond the CLI stdout JSON. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
