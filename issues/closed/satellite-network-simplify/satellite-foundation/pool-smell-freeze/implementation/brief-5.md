# Brief-5: restore Notes/Answers name-topics for C4 (unit U5, repair)

## 1. Goal

Repair the `POOLS_C4` regression U3 introduced: `pool-observations.json` name-topics dropped `Notes` and `Answers`, so template literals in `generate-persona.ts` (`{descriptor} {topic} Notes`, `{geo} {topic} Answers`) became forbidden skill words and `pools-test.ts` fails `site-3 business_name "Plain Estate Septic Notes" carries skill topic words: notes` before `assertPoolSmell` runs. Restore the two topics sourced, rebuild clean, re-record 04/07 via the tool. Serves AC5/AC6. Lane head is 90385792e (U1+U2+U3+U4).

## 2. Numbered acceptance criteria

1. `pool-observations.json` `name_topics` gains exactly `Notes` and `Answers` as sourced entries (https `source_url` + `observed_at`; prefer `--resume d3950b35-d248-4677-a9a0-a404520daffe` to keep one-session evidence, else restore the exact base entries from `fa6c347b1` with a note). No other `00-network/` file changes. Gated `build-pools.ts` exits 0 and `pool-smell.ts` CLI over built pools exits 0.
2. Reseed via `freshCtx` + `runSteps` through `network-plan` and rerun `record-model-artifacts.ts` as the only writer of `sites/*/04-content`, `*/07-build`, `*/07-project`. Zero hand edits to pools or 04/07 bytes.
3. Standalone `bun phases/pools-test.ts` prints `POOLS_TEST PASS` with `smell_geos=2` (U4 assertion active) and the pre-existing `names_with_frozen_topic`/`legacy_paths` counts green. Pasted output proves both C4 and C5 pass.

## 3. Read-first list

- `issues/open/satellite-network-simplify/satellite-foundation/pool-smell-freeze/plan.md` (D6, N1, N2)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/pools-test.ts` (`assertNameTopics` forbidden logic, `assertPoolSmell` from U4)
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` `renderBusinessName` (templates with literal `Notes`/`Answers`)
- U3 report in this thread (session `d3950b35-d248-4677-a9a0-a404520daffe`, transcript under `~/.claude/projects/...-u3/`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owns (no other unit touches these): `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json` and regenerated `sites/*/04-content`, `*/07-build`, `*/07-project`. Chunks that must land first: U1-U4 on lane head. Shared resources: none.

Needed interfaces: `claude --resume d3950b35-d248-4677-a9a0-a404520daffe -p "<add Notes+Answers>"` (subscription, `ANTHROPIC_API_KEY` absent, verify first); or `git show fa6c347b1:<observations-path>` to restore exact base entries; gated build + smell CLI as in brief-3 section 4; `freshCtx`/`runSteps`/`record-model-artifacts.ts` as in brief-3.

## 5. Do-not, reasons and exceptions

- Do not set, print, or request any secret; verify `ANTHROPIC_API_KEY` absent before any `claude` call. Reason: subscription-only constraint. Exception: none.
- Do not hand-edit any frozen pool or 04/07 byte; do not invent values or URLs. Reason: tool-owned trees and sourced-only rule. Exception: restoring the two exact base-sourced entries verbatim is allowed if `--resume` is unavailable, with the base commit cited.
- Do not touch code, tests, ban file, docs, or other `00-network` files. Reason: U1/U2/U4 own those; D6 scope is observations plus regenerated trees. Exception: none.
- On any conflict return a mismatch with evidence instead of changing scope; the only exception is a revised brief from B.
- Restated: no secrets because subscription-only; no hand edits or invented values because tool-owned and sourced-only (verbatim base restore is the one exception); no sibling files because ownership; mismatch back because scope changes need B.

## 6. Ordered steps

1. Presence + session (criterion 1): print `ANTHROPIC_API_KEY: absent`, then `--resume d3950b35-d248-4677-a9a0-a404520daffe -p` to append `Notes` + `Answers` sourced entries to `name_topics` (instruct self-check against the ban file). If resume fails, restore the two exact entries from `fa6c347b1` and note it. Verify `name_topics` length is prior +2 and the two values present. Advisory size: about 2 path groups, under 12 turns.
2. Gate proof (criterion 1): gated build to temp exits 0; `pool-smell.ts` CLI over temp pools exits 0. Paste both.
3. Reseed + record (criterion 2): `freshCtx('pool-smell-u5')` + `runSteps` through `network-plan`, then `record-model-artifacts.ts`. Confirm only owned paths differ via `git status`.
4. Green proof (criterion 3): standalone `bun phases/pools-test.ts` → `POOLS_TEST PASS ... smell_geos=2`. Paste full line.
5. Run section-7 commands; commit only owned paths with message `pool-smell-freeze u5: restore name-topics for C4`.

## 7. Commands

Run `bun install` once first. Then:

```bash
export AKROGON_BASE=fa6c347b1a36444e4028c8ff7c7aff413db8b30b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/pools-test.ts
```

Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted absent print, resume/restore evidence, build/smell outputs, record output, green `POOLS_TEST PASS`, and section-7 green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
