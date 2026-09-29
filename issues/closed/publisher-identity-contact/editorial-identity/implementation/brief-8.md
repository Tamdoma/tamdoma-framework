# Brief U8: skill docs and pool record review

## 1. Goal

Implement plan checklist 15 plus the AC1 pool agent review: update every skill doc that names a changed surface, and review all 20 pool records for invented personal/treatment facts.

## 2. Numbered acceptance criteria

- UC1 `.claude/skills/arch-define-entity/SKILL.md` documents the `identity_blacklist` handoff input, the `editorial_identity` persona output, and the `data/editorial-identities.json` pool file.
- UC2 `.claude/skills/arch-define-entity/kit/quickref.md` updates its seed paragraph and output-keys/schema-version claims for the identity draw and persona 1.1.0.
- UC3 `.claude/skills/arch-plan-satellite-network/SKILL.md` documents the identity reservation: config-order blacklist like persona cells (peer ids pushed in config order, affected picks pushed as drawn) plus a post-draw retry with the full pre-scanned peer set when a pick collides with a peer id, and the pool-fit halt (`identity_pool_exhausted`, message naming pool size and site count). B ruling 2026-09-28: plan D4's literal pre-scan-into-seed was unsatisfiable with update-plan byte-identical personas (blacklist feeds the seed), so reservation is enforced post-draw; D4's `identity_pool_too_small` name was also a descriptive erratum for `identity_pool_exhausted`.
- UC4 `.claude/skills/write-satellite-content/SKILL.md` and `kit/quickref.md` are grepped for claims naming removed about sections (`founding-story`, `team-snippet`), brief fields, or evidence fields; every hit is updated, and the report lists the grep patterns plus each hit and its fix (or states no hits).
- UC5 The worker reads all 20 pool records and records per-record findings (pass, or the exact invented personal/treatment fact with its fix) in its report; if any record violates the ban, the worker fixes the record in the pool file and re-runs the U1 pool tests.
- UC6 No other file changes; `contracts:verify` and the skill scans pass (skill-shape contract).

## 3. Read-first list

- `.claude/skills/arch-define-entity/SKILL.md` and `kit/quickref.md` (current handoff/seed/output claims)
- `.claude/skills/arch-plan-satellite-network/SKILL.md` (plan-route behavior paragraph)
- `.claude/skills/arch-define-entity/data/editorial-identities.json` (landed U1 pool records)
- `.claude/skills/write-satellite-content/SKILL.md` and `kit/quickref.md` (grep targets)
- Skill folder `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: the three SKILL.md files, the two quickref.md files (write-satellite-content pair only if UC4 finds hits), and `data/editorial-identities.json` (record-text fixes only, no shape change).

Prerequisites landed: all units (docs describe final behavior; pool records exist to review). Consumed output: none. Shared test resource: none.

Binding facts to state in docs: persona schema 1.1.0 with required `editorial_identity`; `identity_blacklist` handoff input; pool of 20 records at `arch-define-entity/data/editorial-identities.json`; planner uses a config-order identity blacklist like persona cells with post-draw peer-collision retry (B ruling 2026-09-28, plan D4 erratum), and the pool-fit halt surfaces as `identity_pool_exhausted` with pool size and site count in the message; config/brief/evidence versions unchanged (0.5.0/1.0.0/1.0.0); disclaimers marked in evidence, never phrase-inferred.

## 5. Do-not, reasons and exceptions

- Do not rewrite docs beyond the changed-surface claims: keep diffs to the listed claims plus their immediate sentences. Exception: none.
- Do not change pool shape, ids, or record count: only violating prose may change, and only to remove the violation. Exception: none.
- Do not touch scripts, schemas, subroutine docs, or other tests: sibling units own them. Exception: re-running (not editing) the U1 pool tests after a record fix.
- Do not change plan scope or an interface: return a mismatch with evidence to B instead. Exception: a revised brief from B authorizing the change.
- Restated: doc diffs stay surgical; pool fixes stay prose-only; code stays untouched; scope changes go back to B.

## 6. Ordered steps

1. UC1/UC2: update the arch-define-entity SKILL.md and quickref.md claims.
2. UC3: update the arch-plan-satellite-network SKILL.md behavior paragraph.
3. UC4: run the documented greps; fix every hit; record patterns, hits, fixes.
4. UC5: read all 20 records; record per-record findings; fix violations if any and re-run `bun test ./claude/skills/arch-define-entity/test/select-identity.test.ts` (or the folded U1 test file).
5. Run section 7 commands.

Advisory size: about 6 files and under 12 turns.

## 7. Commands

Run from the worktree root. Install once first: `bun install`.

- Targeted: the UC4 greps (paste commands and hits) plus, only if pool prose changed, the U1 pool test file above.
- Changed-test: `export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Done when UC1-UC6 hold, the commands pass, and the worker commits only its owned paths on the detached worktree with message `editorial-identity u8: skill docs and pool review`. Return the commit id, pasted command results, the per-record review findings, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
