# Review A — wireframe-punished-evidence

- Base: `84fd038548` (merge-base with origin/main)
- Reviewed head: `0cabb176b4`
- Verdict: **fix** (one Fix, two Nits)

## Verification evidence

- `check-wf-p-all-1794955603962-1433876.log` — `[wf-p1]`/`[wf-p2]`/`[wf-p3]` green.
- `check-ia-spine-replay-1794955627556-1436135.log` — 130/130 green, all recordings byte-identical.
- `akrogon verify` — green on head (`implementation/check-cheap-*` verify receipts).
- Diff read whole: `git diff 84fd038548...HEAD` (11 files, 284+/32-).
- Live-surface reads: `wireframe.ts` SIDECAR/PAGE_BRIEF shapes, `keyword-research.ts` line 42-43 (`str` accepts any string, `text` requires non-blank), `assemble-wireframes.ts` lock map and bans emission, `verify-section-traceability.ts` per-page loop and lock-backing ternary.
- Doc pointers followed: contracts.md §Locks/§Sidecar/§Omission Waivers, pool-stems.md Step 2-3 + checklist, section-traceability.md code table, wireframe-merge.md notes template, quickref.md, SKILL.md table — all consistent with landed behavior; every path the docs name exists.
- AREA.md: none in the diff.
- Count audit: `env_names: []`, no paid launches; check logs match `check-*.log` files under the leaf.

## Decisions and criteria judged

- D1/D5 waiver-as-drop, emission order `not_offered → operator → waiver → host keep → LOCK_UNHOSTED`: correct. `row(read,key)?.punished` deleted; share never read. `[wf-p1]` proves.
- D2 `punished_bans` emission: correct — real row counts, `rationale`, no `borrowed`, `PUNISHED_BAN` line. `[wf-p2]` proves shape and refusals.
- D3 `unresolvedPunishedPicks`: correct six-condition logic, never consults `punished`; hoisted `operatorTopicsByRoute` shared by both callers.
- D4 gate checks: waiver backing (`source_name`, `read === readOf(page)`, `counts`, non-blank `reason`); `prohibited_topics` punished entry (exactly one read resolving to a `<read>#<topic>` counts row, non-blank `rationale`); `punished_bans[i]` pick loop. `[wf-p3]` proves accept + all six refuse cases.
- `punished` flag and `wireframe-defaults.json` thresholds correctly retained in `count-topics.ts` — they are the evidence the model weighs, not the decision.
- Model-choice rule: the replaced `punished === true` checks were script decisions on share; the new records are model-written and the gate validates references (function check), not the choice. Clean.

## Fix 1 — `omission_waivers[].reason` relaxed to `str` beyond need

- Location: `.claude/skills/_shared/libraries/wireframe/wireframe.ts` SIDECAR waiver `reason: str` (was `text`).
- Actual realistic source: a finalize-session sidecar (model output — a named realistic source class).
- Consequence today: a waiver with `reason: ' '` on a `consensus`, `rare` or `client_fact` tier now parses silently. No gate check validates `reason` on those tiers — the card topic clears with a blank record and the blank lands in `_wireframe-notes.md`. Before the diff the same file died `WIREFRAME_INVALID` at `readSidecars` in both assembly and the gate.
- Why the relaxation was not needed: the only reachability requirement is on `punished_bans[].rationale` (a blank pick must parse to reach `unresolvedPunishedPicks`' `SOURCE_UNRESOLVED`) and `prohibited_topics[].rationale` (blank must parse to reach the gate's entry check). For the lock-waiver, `[wf-p3]`'s `badDrops` assert only exit 1 — with `reason: text` a blank reason fails as `WIREFRAME_INVALID` at sidecar read, still refusing it, and all tests stay green.
- Fix: restore `reason: text` on the waiver shape; keep `str` on `punished_bans[].rationale` and `prohibited_topics[].rationale`. (Alternative equally valid: keep `str` and add a non-blank `reason` check for every waiver tier in the gate — larger diff, no gain.)
- Criterion/gap hit: schema's non-blank invariant weakened past the leaf's need; design requires each drop/ban record to carry its reason.

## Nits

- N1 — The gate's `prohibited_topics` punished-entry check validates `reads` (exactly one, row exists) and `rationale`, but not `source` or `counts` fidelity: an entry naming a real read/topic with `source: 'counts.yaml#wrong'` or fabricated `counts` passes. Deferred: page briefs are script-written and assembly copies the row faithfully; no writer today can produce the divergence. Promote if a hand-edited or second writer path appears.
- N2 — No test asserts the `PUNISHED_BAN <route> <topic>` stdout line that pool-stems Step 3 tells the session to copy to the log (same gap exists for `BORROWED_BAN` pre-leaf). Deferred: the line is a log-copy convenience, not a decision record; the emitted `prohibited_topics` entry is the proven contract.

## Report accuracy note (non-blocking)

`implementation/report.md` says the Test-Change trailer was required because `[wf-p3]` rewrote "the recorded Buffalo sidecars' waivers" — the test edits only temp `handSet` copies, no recording. Trailer itself is accurate; immaterial to verification.
