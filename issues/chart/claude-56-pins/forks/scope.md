# Scope: what moves and what stays

## Question

### Q1 Which files move

Research: better-than-training · scratch clone at 651bbe02ac, 2026-12-24T16:37:05Z · recorded-session tests compare with the recorded pin and stay green · no recording has to change.

- 1a: move everything that decides what the next run uses, keep everything that says what a past run used. Cost: the hits are sorted by role, not by path.
- 1b: move everything. Cost: false records.

### Q2 Effort levels

Research: better-than-training · bundled claude-api skill, shared/model-migration.md, Opus 5.6 and Sonnet 5.6 sections (read 2026-12-24) · levels do not mean the same amount of thinking on 5.6, and the default on both is medium · every skill already pins its effort, so no default changes silently.

- 2a: keep each pinned effort. Cost: nothing is re-tuned.
- 2b: re-tune per skill. Cost: paid tests across 98 skills, which the operator did not ask for.

### Q3 Basis for the moved pins

Research: better-than-training · contracts-verify.ts EFFORT_ORACLE (read 2026-12-24) · each basis explains the tier and effort · the generation move needs one dated note, not a new basis per skill.

- 3a: keep the bases, add one dated comment and one line in each pin record. Cost: none found.
- 3b: a new basis kind for every row. Cost: hides why each skill is on Sonnet or on its effort.

## Findings

- Both IDs run as forked skill pins: see Charting proofs.
- Opus 5.6 needs 30-day data retention on the account (same migration notes). The probe answered on this machine's login.
- Prices are the same as 5.5: Opus 4/20, Sonnet 2/10 per million tokens.

## Charting proofs

- Probe 2026-12-24, Claude Code 2.1.358, one forked skill per ID with that ID in its frontmatter, parent claude-haiku-5-5 low, cap 0.50 USD each. Both exit 0 and answered PIN-OK, and modelUsage names claude-opus-5-6 and claude-sonnet-5-6. Cost 0.14 and 0.07 USD. Run straight from A's shell, not through run-check. Limits: shows the harness accepts the pin, not output quality.

## Taken

A's picks, not operator words, 2026-12-24: 1a, 2a, 3a, by evidence and the standing value simplicity. Rejected 1b (false records), 2b (not asked), 3b (more parts, less information).
