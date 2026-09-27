# Brief: opus-effort-pins

## What
Every top-level `.claude/skills/<name>/SKILL.md` (75 live skills, 5 batch slots, 2 retired notices, `_template`) declares `model: claude-opus-5-5` and the effort from the design's table: 6 high, 10 low (5 W2-A, 3 S-A, 2 retired notices), 67 medium. The 5 W2-A lows ship now as a named W4-A exception, like the W3 high list and S-A (operator "3a", `forks/effort-table.md` "Correction (2026-09-23): W2-A lows ship now"). (A)
`make-batch-slots.sh` writes `model: claude-opus-5-5` and `effort: medium` into all 5 slots, so regeneration keeps the pins. The meta-create-skill scaffolds emit `claude-opus-5-5` / `medium`. `contracts-verify` gains an expected-assignment oracle that fails on any skill whose pin differs from its approved assignment, on `_template` drift, on a slot/worker pin mismatch, on slots that regeneration would change, and on any non-medium assignment without an operator or paired-check basis. (B)

## Why
Today 64 pins are `claude-opus-4-8`, 11 are `claude-fable-5-1`, 1 is `sonnet`, all are medium, and the 5 slots and 2 retired notices have no pin. The only check is "model pinned without effort" (`contracts-verify.ts:323-325`), so any effort value passes and nothing stops a pin from drifting away from the approved table. Batch workers run inside unpinned slots, so their pins never take effect.

## Done-criteria
1. `bun run contracts:verify` prints `contracts: ok` on the live repo after the pin edits.
2. A committed test reads every top-level `.claude/skills/<name>/SKILL.md` and asserts model `claude-opus-5-5` and the effort in the design's table for all 83 files (6 high, 10 low, 67 medium). Nested `_shared/libraries/*/SKILL.md` files are ignored. (A)
3. Oracle fixture tests in `.claude/hooks/tests/contracts-verify.test.ts` make `verifyContracts` return a finding (exit 1) for each of these cases:
   - a high skill set to low
   - a medium skill set to high
   - a skill with no `effort`
   - a skill with no `model`
   - a skill on `claude-opus-4-8`
   - a slot with no pins
   - a `batch:` worker whose pin differs from the slot pin
   - `_template` on `claude-opus-4-8`
   - an oracle entry for a skill directory that no longer exists
   - an operator-basis entry that is not in the frozen operator list
   - a `paired_check` entry whose record path does not exist
   - a `paired_check` entry whose record file is empty (B)
   - a new skill that is not in the oracle and is pinned low
4. Fixture tests show the passing edges: a new skill that is not in the oracle and is pinned `claude-opus-5-5` / `medium` passes, and a `paired_check` entry whose record file is non-empty passes the mechanical check. That pass is not proof that the paired check passed. The W4-A comparison and accepted verdict are judged in change review. (B)
5. A regeneration test copies `make-batch-slots.sh`, `batch-slot-pool.json` and the 5 slots into a temp git repo, runs the script, and asserts that every slot has `model: claude-opus-5-5` and `effort: medium` and is byte-identical to the committed slot.
6. A scratch consumer run (design "End-to-end") invokes `meta-batch-slot-1` from a session started with a different `--model` and `--effort`. The runner writes a run receipt with the actual CLI arguments, session and dispatch identity, and the captured slot-to-child mapping. `bun .claude/workflow/scripts/check-slot-scratch-run.ts --receipt <receipt> --child <child transcript>` reads the supplied child path directly. It writes `.temp/opus-effort-pins/slot-scratch-run.json` in which every child assistant entry shows `message.model` = `claude-opus-5-5` and `effort` = `medium`, and it exits 0. (B)
7. Checker fixture tests exit non-zero for each of these: (B)
   - an unrelated child transcript whose `agentId` or `sessionId` does not match the receipt (B)
   - a child with zero assistant requests (B)
   - a child assistant entry with no `effort` field (B)
   - a receipt whose parent argv lacks a contrasting `--model` or `--effort` (for example `--effort medium`, or no `--effort`) (B)
8. `bun run hooks:selftest`, `bun run hooks:typecheck` and `bun run lint` pass. (B)
