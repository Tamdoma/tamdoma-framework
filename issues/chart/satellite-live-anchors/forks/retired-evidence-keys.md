# Retained evidence that holds a key the schema dropped

## Question

Q2 · A retained page's evidence holds `client_anchor_text`, which the strict evidence schema dropped on 2026-12-10, so finalize halts `EVIDENCE_UNSTAMPED` and the recovery re-assembles from a stale brief. What removes that?

### Carries

Signposts 1a 3a 4a. forks/anchor-source.md.

## Findings

slots/forks-merged.md Q2; rebuttals B (point 2), C (D3).

- `page-evidence.ts` `checkPageEvidence` maps any schema error to `evidence_missing` (B, C). Evidence schema `additionalProperties: false` (B).
- No other hash covers retained evidence bytes: `checkDrift` checks staged plan files, the snapshot hash is read-only, `unit-outcomes.ts` hashes evidence only for manifest units (B, 2026-12-12).

## Taken

A's pick under Full autopilot, 2026-12-12 (signpost 1a, 3a): the update run's first step removes, from each retained page's evidence file, top-level keys the evidence schema does not list, reading the schema's own property list; pages and body hashes are untouched. finalize then checks the file as today, so a corrupt or unstamped file still halts.

Rejected: writing schema keys only at assembly (only helps on the re-assembly route, which re-injects stale brief words; C withdrew it); stripping one named key (a legacy branch); B's condition to strip only when the result passes (finalize's own check already refuses a file that is still broken, so the condition adds a second copy of that check). The stale-field refusal test for new drafts in `assemble-page.test.ts` stays.

Dissent: B would leave a still-failing file untouched; not taken, reason above.

Correction 2026-12-12 (A, after the final-shape check, B 2): the cleanup is staged in memory with the plan and written only in the non-preview commit phase, after every refusal, so `--preview` and a refused run write nothing (`arch-plan-satellite-network/SKILL.md` preview contract).
