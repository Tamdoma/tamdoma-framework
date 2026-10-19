# Brief 2 — cadence-ideation U2: producer + admin docs (wave 1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/cadence-ideation-u2`

## 1. Goal

Rewrite the producer skill's documentation so `write-satellite-publish-cadence` produces only `drip-proposal.json` and `admin-satellite-publish-cadence` dispatches it through the canonical Skill lane, replacing the Bash engine invocation. Plan decisions D1, D2, D3, D10, D11 plus Implementation notes in `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/plan.md`.

## 2. Acceptance criteria

1. `admin-satellite-publish-cadence/SKILL.md` gains `Skill` in `tools`/`allowed-tools`, removes the "Never invoke the Skill tool" prohibition and the Bash engine step in favor of a `handoff-resolver.ts draft --mode direct` + `Skill` dispatch to `write-satellite-publish-cadence`, keeping the engine invocation afterward unchanged (`bun .claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts --network-id <id> --apply`).
2. `write-satellite-publish-cadence` SKILL.md + all `subroutines/` rewritten so the skill's contract is "read the shared context, judge, atomic-write `<controlRoot>/drip-proposal.json`" — no engine invocation, no bundle writes, no pool reads, no canned output.
3. `kit/quickref.md` reflects the new contract.
4. `.claude/workspaces/seo/satellite-network/runbook.md` and `README.md` name `drip-proposal.json` as the cadence input and drop approved-pool references.
5. `subroutines/validation/preflight.md` checks: open-cycle gate, `input_binding` fields present, no stale `last_curated_at` references.
6. `scripts/verify-shape.ts`'s expected subroutine list (U1 edits that file) uses the same subroutine names your docs keep or rename; report the final name list so U1 can match, or match whatever is currently in the file at handoff — coordinate via the report.

## 3. Read-first

- `.claude/skills/write-satellite-publish-cadence/SKILL.md`, `kit/quickref.md`, every file under `subroutines/` (read them all first)
- `.claude/skills/admin-satellite-publish-cadence/SKILL.md`
- `.claude/skills/admin-satellite-decommission/SKILL.md` and `admin-satellite-decommission*/SKILL.md` — canonical `handoff-resolver.ts draft --mode direct` + `Skill` pattern to copy
- `.claude/skills/write-satellite-publish-cadence/scripts/proposal-context.ts` (new U1 file — read the current head version if present, else the interface in plan.md D11)
- `.claude/workspaces/seo/satellite-network/runbook.md`, `README.md`
- `data/drip-proposal.schema.json` shape from the recorded fixture `.claude/workflow/scripts/fixtures/satellite-update-replay/proposals/cycle-1/drip-proposal.json`
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns:

- `.claude/skills/admin-satellite-publish-cadence/SKILL.md`
- `.claude/skills/write-satellite-publish-cadence/SKILL.md`
- `.claude/skills/write-satellite-publish-cadence/kit/quickref.md`
- All of `.claude/skills/write-satellite-publish-cadence/subroutines/`
- `.claude/workspaces/seo/satellite-network/runbook.md`
- `.claude/workspaces/seo/satellite-network/README.md`

Interface contract (verbatim from plan; U1 implements it):

- `networkProposalPath(networkId)` → `.spec/workspaces/seo/satellite-network/<id>/drip-proposal.json`.
- `scripts/proposal-context.ts --network-id <id>` prints `config_hash`, `ledger_updated_at`, site classifications, per-class recency keys, citation URLs, banned/sibling domains.
- Producer must not overwrite `drip-proposal.json` while `ledger.json` holds an open `update_cycles` entry.
- Proposal site entries cover every engine-processed site (live full, typed_empty for paused/halted, handed_off). `output_mode` values `full`/`typed_empty`. `new_article.dilutor_fit` minItems 1. `dilutor_refresh.candidates` minItems 1. Every URL-bearing entry carries `source_url` and `rationale`/`authority_rationale`.
- The admin step runs the engine exactly once after the Skill returns, never inside it.

## 5. Do-not

- No code edits — docs only. No `run-drip-cadence.ts`, `network-paths.ts`, schema, script, or test edits. If a doc references an interface that does not exist on the head, name it in the report rather than inventing a substitute.
- Do not rename `subroutines/` files unless the plan's D10 split requires it; if it does, the new name list is the report's contract for U1's `verify-shape.ts`.
- Do not describe `drip-suggestions.json`, approved pools, canned output, or `llmIdeate` as live machinery anywhere.
- No test edits, no `package.json` edits.
- Restating: docs in the owned list only; anything else returns to A.

## 6. Ordered steps

1. Read every subroutine file. Map which are kept verbatim, renamed, deleted, or new. Emit the final subroutine-name list.
2. Rewrite `admin-satellite-publish-cadence/SKILL.md`: `tools`/`allowed-tools` gains `Skill`; dispatch step = draft handoff via `handoff-resolver.ts draft --mode direct --to write-satellite-publish-cadence`, invoke `Skill`, then Bash engine step unchanged.
3. Rewrite `write-satellite-publish-cadence/SKILL.md`: `argument-kind: handoff`, routes (default/per-site/dry-run) now produce `drip-proposal.json`; `outputs_written` = the proposal path; contract states open-cycle refusal.
4. Rewrite each subroutine to the producer contract: prep reads proposal-context + ledger + persona + pages + citations; mapping judges the five classes and `dilutor_fit` with `source_url`+rationale; validation = open-cycle gate + binding fields; finalize = atomic write of `drip-proposal.json`. Remove pool/history reads and all prompt-template references.
5. Update `kit/quickref.md`, `runbook.md`, `README.md`.
6. Verify `verify-shape.ts`'s subroutine list agrees with the surviving files on the head at handoff; report the exact name set used.
7. `git add` only owned docs; commit `docs(cadence-ideation): proposal contract for producer and admin cadence`.

Advisory size: ~15 doc files, under 30 turns.

## 7. Commands

No test command this unit owns. Spot-check with `git diff --stat` and a read of the changed files. A runs `verify-shape.ts` against the result after both waves land.

## 8. Done-when

- All docs consistent with section 4 contract; no retired machinery referenced.
- `admin` dispatch uses `Skill`, not Bash, for the producer.
- Final subroutine-name list in the report.
- Commit landed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
