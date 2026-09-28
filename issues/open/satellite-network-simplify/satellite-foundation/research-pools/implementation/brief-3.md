# Brief 3: pools research docs plus skill wiring

## 1. Goal

Document the pools-and-citations research subroutine and wire it into the existing provider skill route as one session. Implements plan D5, D6, D7 plus the AREA line. Brief 2 CLI reality wins over prose where they differ.

## 2. Numbered acceptance criteria

1. `subroutines/discovery/search-pools-citations.md` states the D6 query templates, the drop-unsourced rule, the never-invent rule, and the `pool-observations.json` output matching the landed observations schema.
2. `subroutines/finalize/build-pools-file.md` states the `--check` preflight trio (pass means no session and no write, partial halts `FROZEN_POOLS_INVALID`, empty runs the session), the exact build CLI flags quoted from the landed script, and verbatim halt surfacing with exit codes.
3. `SKILL.md` routes table plus Process plus Output plus Validation Checklist cover the order search-providers, search-pools-citations, build-providers-file, build-pools-file, plus the one-session rule and the no-Anthropic-import rule.
4. `kit/quickref.md` Flow plus Search plus Halts rows cover pools plus citations codes from D4.
5. `.claude/skills/AREA.md` arch-discover-providers line includes pools plus citations, file stays at most 40 lines with exactly the four existing second-level sections.
6. `bun run skills:scan` plus `bun run sections:scan` plus the section 7 command pass.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/SKILL.md` (copy: routes table, Process, Output, Validation Checklist)
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` (copy: procedure shape)
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-providers-file.md` (copy: CLI plus halt surfacing shape)
- `.claude/skills/arch-discover-providers/kit/quickref.md`
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (landed brief-2 CLI flags plus exit codes; quote exactly)
- `.claude/skills/AREA.md`
- Leaf `plan.md` D4 to D7 plus Implementation note 5 (registered checkout, read only)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- New `subroutines/discovery/search-pools-citations.md`: read network config at `network_config_path`, resolve `network_id` plus `client.industry` plus distinct cities, run the D6 query templates per kind, drop unsourced values, write `{network_id, name_topics, slug_pools, qa_questions, qa_topics, neighborhoods, qa_geo_scopes, citations}` to `<output_path>/pool-observations.json`. Route keys to cover come from the build script error output when a pool is missing, never from running plan.
- New `subroutines/finalize/build-pools-file.md`: run `bun scripts/build-pools.ts --check` first and obey its trio, then the build invocation with the three landed flags, exit 0 verifies `pools/` plus `citations.json`, exit 1 surfaces `HALT: <CODE>: <detail>` verbatim, exit 2 surfaces usage verbatim.
- `SKILL.md`: extend the routes `default` list, the Subroutines table, Purpose, Process, Output, and Validation Checklist. Keep every providers line that still holds.
- `kit/quickref.md`: extend Invocation, Flow, Search, Halts, Quick checks.
- `AREA.md`: extend the arch-discover-providers bullet only.

## 5. Do-not, reasons and exceptions

- Do not invent halt codes or CLI flags. Reason: docs must quote the landed script; a plan-versus-script difference is followed as script reality and noted in the report.
- Do not change script behavior, tests, the runner, or schemas. Reason: docs unit only.
- Do not restructure AREA.md sections. Reason: the four-section shape is a standing contract.
- Do not write under `issues/` in the worktree. Reason: lifecycle gates reject it.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: quote the landed script, touch only listed docs, scope changes come back as a mismatch unless B revises this brief.

## 6. Ordered steps

1. Read the landed `build-pools.ts` CLI plus exit codes and note any plan difference. (Criterion 2)
2. Write the two subroutine docs. (Criteria 1, 2)
3. Edit `SKILL.md` routes plus prose plus checklist. (Criterion 3)
4. Edit `quickref.md` plus the `AREA.md` line. (Criteria 4, 5)
5. Run `bun run skills:scan`, `bun run sections:scan`, and the section 7 command. (Criterion 6)

Advisory size: 5 files, under 20 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run from the worktree root `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/research-pools`:

```bash
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
```

The two scans in section 6 are targeted steps alongside this command.

## 8. Done-when, evidence and report

Done when criteria 1 to 6 hold with pasted scan outputs plus the section 7 result. Note any plan-versus-script CLI difference found in step 1. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
