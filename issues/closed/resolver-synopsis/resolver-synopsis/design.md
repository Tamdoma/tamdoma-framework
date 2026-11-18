# Design: resolver-synopsis

## Binding decisions, verbatim

From issues/chart/single-source-contracts/forks/resolver-synopsis.md, `## Taken` (A's pick under full autopilot), final-shape P5 with check correction K3:

One synopsis, in `handoff-drafting.md` `## Resolver Command`, with `<json-file>` for the four file flags (A,B,C,D). `invoke-contract.md` Step 2 and `input-resolution.md` replace their synopsis with a pointer to that section. Delete only the three-runbook doc loop; keep the no-argument CLI spawn check (non-zero exit, empty stdout, usage on stderr) under a renamed test (B,C,D,E). No replacement doc-literal test (B). No inline-JSON error in the reader (B,D; standing dissent C). The catcher for an inline-JSON call is the resolver's ENOENT alone; usage prints only when `draft` or the skill is missing (D).

Reason: signpost 2a (one home; the resolver's own file read still catches a wrong call) and 4a (the literal pin goes, the behaviour check stays). Foreclosed: home in `invoke-contract.md` (two merge-queue leaves edit it; `handoff-drafting.md` exists for this command, D joined); an inline-JSON error path.

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: doc change proven by one real run of the documented form and the reviewing seat's reading; the kept spawn check is the behaviour test.

## Leaf architecture

- Owned: `.claude/workflow/orchestrator/handoff-drafting.md` (`## Resolver Command`), `.claude/workflow/orchestrator/invoke-contract.md` (Step 2 synopsis only), `.claude/workflow/orchestrator/input-resolution.md` (synopsis only), `.claude/hooks/tests/handoff-resolver.test.ts` (one test).
- Source of truth for flags: `handoff-resolver.ts` usage string and argument parser; the plan reads which flags it reads as files at base.
- Overlap: `invoke-contract.md` is also edited by open leaves `walk-rewind` and `accepted-residue-close`; file overlap only. Keep the edit to the synopsis lines.
- `parallel.md` already tells readers to use a file and stays.
- Exclusion, recorded only: unknown resolver flags are stored silently (D).
