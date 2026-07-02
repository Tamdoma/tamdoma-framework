# Implementation Plan

Issue root: `issues/open/polish-framework-quality/02-skills/12p-polish-write-skills/`

## Inherited Intent Snapshot

Requested change: Polish the six `write-*` skill folders (~15.3k lines) to quality-standards Parts I–II.
Execution outcome sought: identical content contracts and validators with deduplicated prose — all named runners green, validator-matched strings and threshold numerals byte-identical, writer-facing section contracts unchanged.
Why this implementation matters now: content methodology prose is the framework's largest duplication-prone surface; `write-content` alone is 10,158 markdown lines, and the series' largest verbatim-duplication finding (32 humanizer block instances + 15 Spec-First blocks) lives in its unit files.
Constraints and exclusions: seed Operator-Locked Decisions 1, 2, 4, 5, 6, 7, 8, 9, 16, 19, 20 bind; humanizer-contract rules and validator-matched strings frozen; drip-cadence halt/alias tokens dual-frozen with leaf 06; leaf-05 shared sources untouchable from this leaf; no JS-to-TS conversion.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Here that means: no new tooling, no new abstractions — ledgers are markdown evidence files, gates are existing package scripts and fixture runners.
Execution trigger: issue reaches I-ready after operator approval of this synthesis.

## Implementation Scope

`.claude/skills/write-*/**` excluding fixture corpora, executed as five strictly ordered stages with hard gates between them. No prose edit lands before the frozen-surface ledger, the dedup ledger, the mechanism verdict, and a green runner baseline exist as evidence artifacts. Skill order inside the prose lane is small-to-large with `write-content` last and budgeted as roughly half the leaf (Decision 20): `write-draft-pitch-copy` (73 md) → `write-network-link-plan` (441 md) → `write-pbn-drip-cadence` (265 md + 932 TS) → `write-pbn-content` (759 md + 1,463 TS) → `write-draft-landing-copy` (1,460 md) → `write-content` (10,158 md + 158-line CJS).

## Non-Goals

- No content-rule changes: humanizer thresholds, paragraph-structure rules, and link-plan constraints are behavior.
- No frontmatter edits except meaning-preserving `description` (40–80 words, schema-bounded).
- No resolution of the `write-content` SKILL.md vs `library-injection.ts` contract collision (deferred finding only).
- No enrichment of the 20 drip-cadence subroutine stubs (new authoring, not polish).
- No JS-to-TS conversion; `competitor-content-metrics.js` stays `.js`, format/comment-only. The rule is flat — no "unless restructured" carve-out.
- No repair of any item on the seven-item deferred-findings slate; those are behavior changes and land only as recorded findings.
- No reduced-scope fallback lane. A units-canonicalization-only pass would violate Decision 20 uniform depth; if the budget cannot sustain uniform depth, the honest exit is `Status: Blocked` with the operator deciding, never a thinner pass.

## Deliverables

- Polished methodology prose across all six skills with a parity note per changed file.
- Evidence artifacts under this issue root, subordinate to this plan (this plan is the sole execution authority; the artifacts are proof, not policy):
  - `implementation/evidence/file-classification.md` — every file in the six folders classified (editable prose / frozen contract / script / schema / fixture / generated example).
  - `implementation/evidence/frozen-surface-ledger.md` — every frozen literal as a grep-able string (see Stage 0).
  - `implementation/evidence/dedup-ledger.md` — the 32 + 15 duplicate instances with per-file hash proof, the Stage-1 mechanism verdict with its evidence, and per-instance execution outcomes.
- Deferred-findings slate (seven items, each with the reason it is behavior).
- The two escalations filed: pass-1/pass-2 checklist gap (both readings), version-pin desync.
- Index rows updated only where purposes changed.

## Risks

- **Frozen-string near-miss:** a Part II rewording changes a sentence the validator partially matches. Mitigation: the frozen-surface ledger includes the validator pattern sources (humanizer-validator kit/rules YAML), not just the numerals; a string adjacent to a matched phrase is treated as frozen — restructure around it or leave it alone.
- **Silent enforcement removal via dedup:** replacing inline humanizer blocks with a reference on a route where the reference is never resolved would strip pass-1 enforcement from 16 content units while every runner stays green. Mitigation: the Stage-1 mechanism verdict is a hard blocker for the dedup lane, and the existing test suite does not count as the proof — `test-library-injection.ts` exercises whole-skill `write-content` injection only, so the verdict requires an actual trace or purpose-run probe of the selected-unit spawn path.
- **Canonicalization drift during Stage 3:** editing framing prose in the 16 unit files can smuggle whitespace/wording drift into adjacent frozen blocks. Mitigation: after every unit-file edit, re-hash all 32 + 15 block instances against the Stage-0 ledger; any hash change is an automatic revert.
- **Mechanism verdict surprises:** if Stage 1 proves reference-replacement viable (outcome a), deleting 32 blocks in one motion is a proof-was-subtly-wrong hazard. Mitigation: replace in two pilot unit files first, run `test:content-quality`, record a ledger entry, then proceed to the remaining 14.
- **write-content fatigue regression:** 10k lines reviewed late invites mechanical, unverified edits. Mitigation: per-sub-group gate cadence in Stage 3; if uniform depth cannot be sustained, stop and record `Status: Blocked`.
- **Cross-leaf token breakage:** drip-cadence halt/alias tokens are dual-frozen with the leaf-06 `admin-pbn-drip` wrapper. Mitigation: ledger marks them dual-frozen; the leaf-06 wrapper surface is grepped read-only in Stage 4.
- **Behavior repair sneaking in as polish:** the slate items (broad catch, model fallback, missing main() catch, schema-version outlier, checklist gap, version pins, injection collision) are tempting one-line "fixes." Mitigation: all seven are named in this plan as deferred-only; touching any of them fails review.

## Ordered Execution Structure

Checkpoint rule across all stages: one rollback checkpoint per skill (per sub-group inside `write-content`) — a recorded diff snapshot plus parity note at minimum, realized as a commit where the implement-issue workflow's commit conventions apply — so any red gate bisects to a single skill's or sub-group's diff.

**Stage 0 — Baseline and ledgers (no skill file edited).**
1. Run and record exit codes plus summary output for all seven targeted runners: `bun run test:content-quality`, `bun run validators:rule-consistency`, `bun run validators:verify-fixtures`, `bun .claude/skills/write-network-link-plan/test/fixture.ts`, `bun .claude/skills/write-pbn-content/test/content-weaver-contract.test.ts`, `bun .claude/skills/write-pbn-drip-cadence/test/run-fixture.ts`, `bun run skills:scan`. Record any environmental blocker concretely.
2. Write `implementation/evidence/file-classification.md` for all six folders; fixture corpora marked excluded.
3. Write `implementation/evidence/frozen-surface-ledger.md`: humanizer-validator thresholds (em-dash 12/1000w and 2/paragraph; 34 banned words at 18/1000w and 3/paragraph; 24 hard-fail phrases; 5 knowledge-cutoff patterns) plus their rules-YAML pattern sources; weaver exports (`BODY_LINK_SENTINEL "[[BODY_LINK_HOST]]"`, `DILUTOR_TOKEN_PATTERN`, 14-member `CANONICAL_PAGE_KINDS`, `RefusalReason`, `DRIFT_HALT_CODES`); drip `DripCadenceError` codes and version regex `^# version: (\d+\.\d+\.\d+)$`; the `DONE\nLog:` return format; dual-frozen leaf-06 halt/alias tokens; registry-consumed frontmatter keys; CLI flags; package-script names; fixture expectations; template spans in `kit/templates.md` and unit files.
4. Write `implementation/evidence/dedup-ledger.md`: all 32 humanizer instances and 15 Spec-First instances enumerated with per-file block hashes (identical hashes are the byte-diff proof).

**Stage 1 — Mechanism verdict (hard gate for the dedup lane).**
Trace the `write-content` selected-unit spawn/load path against `library-injection.ts:149–156` (`library-mode-mismatch-plural` fires when `legacy_full` combines with selected subroutines) and `SKILL.md:151–152` (`context_loading.mode: legacy_full` beside advertised `subroutines/units/` dispatch). The existing snapshot tests do not settle this — run an actual trace or probe. Record the three-outcome verdict in the dedup ledger with evidence inline:
- (a) proven delivery → reference-replace, two pilot unit files first (see Risks);
- (b) no proven delivery → canonicalize byte-identically in place: verify all instances still hash-identical, add one drift-check note in the ledger (not in the blocks), leave the duplicated spans untouched — Stage 3 then edits only framing prose around them;
- (c) proof incomplete → defer that deletion with evidence.
Presumed outcome: (b). The same verdict answers whether multi-file subroutine dispatch is confirmed for this skill, which decides the `extract-unit-specs.md` split-vs-in-place question in Stage 3.

**Stage 2 — Small-skill Part II passes (rehearsal lane).**
In order, with the exact per-skill gate commands mapped (a red gate halts the lane before the next skill):
1. `write-draft-pitch-copy` — add the PAS / Rule of One / Seven Sweeps pointer (in-scope Part II §1 clarity). Gates: `bun run skills:scan`, `bun run test:content-quality`, frozen-ledger grep against the diff.
2. `write-network-link-plan` — Gates: `bun .claude/skills/write-network-link-plan/test/fixture.ts`, `bun run skills:scan`, ledger grep. The `_schema_version "0.1.0"` outlier stays untouched (deferred finding 3).
3. `write-pbn-drip-cadence` — markdown only in this stage; the 20 four-line stubs untouched. Gates: `bun .claude/skills/write-pbn-drip-cadence/test/run-fixture.ts`, `bun run skills:scan`, ledger grep including the dual-frozen leaf-06 tokens.
4. `write-pbn-content` — markdown only in this stage. Gates: `bun .claude/skills/write-pbn-content/test/content-weaver-contract.test.ts`, `bun run skills:scan`, ledger grep.
5. `write-draft-landing-copy` — Gates: `bun run test:content-quality`, `bun run skills:scan`, ledger grep.
After each skill: parity note written, checkpoint recorded, then the next skill starts.

**Stage 3 — write-content (the budgeted half).**
Sub-group order, each sub-group ending with `bun run test:content-quality` + `bun run skills:scan` + ledger grep + checkpoint:
1. `SKILL.md` — description tune, structure pass; file the two escalations verbatim (pass-1/pass-2 checklist gap at `:371–383` vs `:472–473` with both readings; `humanizer-contract@2.5.1` / `seo-conversion-blueprint@6.0` version pins).
2. `kit/` — template spans pre-marked frozen; heading-hygiene confined to framing prose.
3. `libraries/` — version-pin lines untouched.
4. `subroutines/` non-unit files — `extract-unit-specs.md` split only if Stage 1 confirmed multi-file dispatch; otherwise in-place structure pass with a deferred split note.
5. `subroutines/units/` last — edits touch only framing prose outside the canonicalized blocks; after every unit-file edit, re-hash all 32 + 15 blocks against the Stage-0 ledger; any hash change reverts.

**Stage 4 — Script polish and closeout.**
1. Part I on `content-weaver-contract.ts` and `run-drip-cadence.ts`: exported names, halt codes, version regex, and test assertions byte-frozen; test-helper types polishable.
2. `competitor-content-metrics.js` format/comment-only; stays `.js`.
3. Full battery: all seven targeted runners, then `bun run framework:verify` once as the closeout umbrella (its ~30 gates catch cross-skill fallout the targeted runners cannot).
4. Frozen-token grep-diff empty, including a numeral check on every threshold value and a read-only grep of the leaf-06 wrapper surface.
5. Preservation checks per the planning brief: write-content render-ready/paragraph-validation/section-pattern/metadata-delimiter/SEO-evidence; write-network-link-plan body-link/dilutor/anchor-allocation and fixture/live-test boundaries; write-pbn-content sentinel/refusal/drift/dry-run/reroll/render; write-pbn-drip-cadence cap/stale-inventory/sibling-domain/provenance/audit-log/dry-run/`--apply` ledger boundaries.
6. Deferred-findings slate written in full (seven items); dedup ledger closed with per-instance evidence; index rows updated only where purposes changed.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-02
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check verified the C-fix repair complete: the six evidence artifacts are committed on the worktree branch (`4838391f`, byte-identical to control-root `1dee5a08`), the repair commit touches only issue artifacts, the implementation code diff is still exactly the ten in-scope files ending at `7714178a`, and both reviewer checklists are fully verified-and-checked. Earlier review verification stands: `test-library-injection.ts` 17/17, `test:content-quality` and `skills:scan` exit 0, all 16+16 humanizer instances hash-identical to the ledger, no frontmatter or frozen-token changes.

#### Fix Checklist
- [x] Sync the committed control-root issue artifacts into this worktree's issue folder so the Codex findings can be re-verified in place.
  - [x] Copy `implementation/evidence/` (baseline-runners.md, file-classification.md, frozen-surface-ledger.md, dedup-ledger.md, deferred-findings.md, parity-notes.md) from the control root (`main` commit `1dee5a08`) into this worktree's `implementation/evidence/`. (Done at the 2026-07-02 re-check; copies verified byte-identical to the committed versions.)
  - [x] Re-verify each open item in `### Review - Codex` against the synced evidence and check the boxes that the evidence satisfies (implementer/QA checkbox pass; do not alter the Codex verdict prose).
  - [x] Where an item asks for a record "in this plan", confirm the QA-annotated Regression Checklist entry (Stage 0 line names the pre-existing `STALE_PAGE_INVENTORY` time-rot blocker recorded in `evidence/baseline-runners.md`) satisfies it, or add the pointer. (Confirmed: the merged Stage 0 checklist line carries the blocker record.)

### Review - Codex

- Last review date: 2026-07-02
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Contract re-check found no remaining required-fix items. The synced evidence, branch diff, targeted gates, and `framework:verify` satisfy the plan; the drip-cadence fixture remains the recorded baseline-identical `STALE_PAGE_INVENTORY` time-rot blocker, not a new regression.

#### Fix Checklist
- [x] P0: Complete the required Stage 0 and Stage 1 evidence before claiming the prose polish is done.
  - [x] Add `implementation/evidence/file-classification.md` covering every file in the six `write-*` folders, with fixture corpora marked excluded.
  - [x] Verify the classification ledger against the live tracked file set: all 157 tracked files across the six folders are represented; no missing or extra rows.
  - [x] Add `implementation/evidence/frozen-surface-ledger.md` with the frozen literals, validator pattern sources, threshold numerals, halt codes, template spans, fixture expectations, package-script names, and dual-frozen leaf-06 tokens named in this plan.
  - [x] Add `implementation/evidence/dedup-ledger.md` with the 32 humanizer instances and 15 Spec-First instances hash-proven, plus the selected-unit mechanism verdict and per-instance outcome.
  - [x] Record the Stage 0 baseline runner exit codes and summary output, or record a concrete blocker for any red baseline.
- [x] P0: Bring the implementation scope up to the plan contract instead of the current partial patch.
  - [x] Polish all six scoped skills in the required order, including `write-pbn-content` and `write-draft-landing-copy`, which currently have no implementation diff.
  - [x] Finish the required `write-content` subgroup pass, including escalations, unit-block hash checks, and parity notes for every changed file.
  - [x] Complete the Stage 4 closeout items: allowed TS script polish, `.js` format/comment-only treatment, seven deferred findings, frozen-token grep-diff, preservation checks, and `framework:verify`.
- [x] P1: Close the red required gate `bun .claude/skills/write-pbn-drip-cadence/test/run-fixture.ts` by repair or explicit blocker record.
  - [x] Current review run fails at `STALE_PAGE_INVENTORY: site-1 last_synced_at 2026-05-10T00:00:00Z` before the fixture completes.
  - [x] Record the explicit blocker in this plan before returning to review; the fixture/test determinism repair is out of scope for this polish leaf.
- [x] P1: Add parity proof for the seven changed files already present in the worktree.
  - [x] Cover `.claude/skills/write-draft-pitch-copy/SKILL.md`.
  - [x] Cover `.claude/skills/write-network-link-plan/subroutines/connectors/browser-core-verify.md`.
  - [x] Cover `.claude/skills/write-network-link-plan/subroutines/validation/preflight.md`.
  - [x] Cover `.claude/skills/write-pbn-drip-cadence/data/cadence-defaults.sources.md`.
  - [x] Cover `.claude/skills/write-content/SKILL.md`, `kit/quickref.md`, `kit/templates.md`, `subroutines/prep/extract-unit-specs.md`, `subroutines/research/competitor-analysis.md`, and `subroutines/units/location-page.md`.

## Regression Checklist

- [x] Stage 0: seven runners baselined with recorded exit codes; the three evidence artifacts written under `implementation/evidence/`. (QA: `baseline-runners.md` records all seven with exits and the pre-existing `STALE_PAGE_INVENTORY` time-rot blocker; `file-classification.md` covers all 157 tracked files across the six folders; ledgers present.)
- [x] Stage 1: mechanism verdict recorded with trace/probe evidence (not a pointer at existing snapshot tests) against `library-injection.ts:149–156` and `test-library-injection.ts`; dedup lane fixed to (a)/(b)/(c); `extract-unit-specs.md` decision derived from the same verdict. (QA: live `rule.run()` probe with three handoff results recorded in `dedup-ledger.md`; outcome (b); no split.)
- [x] Stage 2: five small skills polished in order, each with its mapped gate commands green except the recorded drip-cadence time-rot blocker, and a parity note before the next skill; pitch-copy pointer added; stubs and `_schema_version` untouched. (QA: gates re-run at review — link-plan fixture, weaver test, skills:scan, test:content-quality all exit 0; drip fixture fails with baseline-identical `STALE_PAGE_INVENTORY site-1 2026-05-10` signature; `_schema_version: "0.1.0"` confirmed untouched.)
- [x] Stage 3: write-content polished in sub-group order with per-group gates; both escalations filed; unit-block hashes unchanged after every unit-file edit; template spans unedited. (QA: re-hash at review — all 16+16 humanizer instances hash `97a8a9c58e64e7d57889f59438facd52` / `aa40902c978e3dd12e52efdfc605d1db`; escalations filed as `deferred-findings.md` items 1–2; templates.md diff is one framing H1 line, all template spans byte-untouched, no consumer of the old H1 exists.)
- [x] Stage 4: Part I on the two TS scripts with assertions byte-frozen; `.js` format/comment-only; targeted runners green except the recorded drip-cadence time-rot blocker, and `framework:verify` green; frozen-token grep-diff empty including numerals and leaf-06 tokens; preservation checks pass; seven deferred findings recorded; dedup ledger closed. (QA: both TS scripts and the `.js` received zero diff with recorded no-polish-warranted justification; `framework:verify` re-run at review, exit 0; frozen-token/numeral grep of all changed diff lines empty; slate has all seven items; ledger closed with per-instance outcomes.)
- [x] One checkpoint per skill / per write-content sub-group so any regression bisects to one diff. (QA: seven commits, one per changed skill / sub-group; no-change skills carry parity-note justifications.)
- [x] No frontmatter change outside `description`; no `.js`-to-`.ts` conversion; no slate item repaired. (QA: diff touches no frontmatter at all; no file renames; all seven slate anchors verified intact at review — `anthropic.ts:23` fallback, `main()` no-catch, broad `.js` catch, `0.1.0` outlier, `@2.5.1` pin, `legacy_full` block, checklist gap.)

## Rollout Notes

All changes are documentation-and-prose plus behavior-preserving script polish inside one leaf; no runtime deploy surface. The rollback unit is the per-skill / per-sub-group checkpoint. If any gate stays red after a revert, the leaf stops with `Status: Blocked`, the blocking evidence, and the unblock condition — it does not proceed around a red gate or thin the pass to fit budget.

## Done Means

All six write skills conform to Parts I–II or carry justifications, targeted runners are green except the recorded baseline-identical drip-cadence `STALE_PAGE_INVENTORY` time-rot blocker, `framework:verify` is green, content contracts are byte-unchanged, the dedup ledger proves every dedup outcome with a mechanism verdict, the seven deferred findings and two escalations are on record, and every changed file carries a parity note.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md`
- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-content/subroutines/units/`
- `.claude/skills/write-pbn-content/scripts/content-weaver-contract.ts`
- `.claude/skills/write-pbn-content/scripts/llm/anthropic.ts`
- `.claude/skills/write-pbn-drip-cadence/scripts/run-drip-cadence.ts`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`
- `.claude/hooks/tests/test-library-injection.ts`

## Doc/Code Tensions

- `write-content/SKILL.md` advertises selected-subroutine unit dispatch while `context_loading.mode: legacy_full` (SKILL.md:151–152) makes `library-injection.ts:149–156` block library injection under exactly that dispatch (`library-mode-mismatch-plural`). On the advertised route the humanizer library is not injected, making the duplicated inline unit blocks the plausible sole humanizer delivery — this is the Stage-1 gate and deferred finding 7; resolving the collision is out of scope.
- `test-library-injection.ts` proves whole-skill `write-content` legacy injection byte-equivalence and conditional plural subroutine targets in fixture skills, but not `write-content` selected-unit library delivery — so a green suite is not the mechanism proof.
- `write-content/SKILL.md:371–383` lists 11 humanizer rules (pass-1 and pass-2) while the validation checklist at `:472–473` lists only pass-1 — escalated with both readings, not silently picked.
- Discovered during implementation: SEO principle 8 is `Definition Nugget` in the frozen library (`seo-conversion-blueprint.md:249`) and SKILL.md, but `Citation Nugget` throughout kit/quickref, kit/contracts, kit/templates, paragraph-validation, and the unit files; both variants span frozen surfaces, so neither was renamed (recorded in `evidence/parity-notes.md`).
- Discovered during implementation: principle 2 is `Vector Space & Semantic Clustering` in the frozen library and SKILL.md but `Vector Space & Semantic Embeddings` across kit and unit files — same cross-frozen-surface fork, left in place.
- QA-noted wording tension: `evidence/frozen-surface-ledger.md` §8 marks `kit/templates.md` frozen whole-file while this plan's Stage 3.2 permits heading hygiene on kit framing prose; the plan is the execution authority, the H1 edit touched no template span, and no consumer of the old heading exists.
- Discovered during review: the implementation evidence and QA bookkeeping were committed to the control root (`main` `1dee5a08`) while the peer review inspected this worktree's issue-folder copy, which lacked them — the checkout split, not the implementation, produced the C-fix findings; reconciled by the Claude review pass (plan.md merged in the worktree; evidence sync is the open repair item).
- QA-noted evidence count tension: `file-classification.md` headings/totals say 154, but its row inventory covers all 157 tracked files across the six folders when `.gitkeep` placeholders are included; no live file is missing from the ledger.

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis merged both independent positions and both rebuttal addendums: Claude's five-stage gated structure with per-skill/per-sub-group gate cadence, write-content sub-group ordering, block re-hash drift guard, and two-pilot-files hedge adopted; Codex's canonicalization default, deferred-behavior slate, selected-unit test-coverage-gap proof obligation, `framework:verify` closeout, checkpoint-not-mandatory-commit calibration, named evidence paths, and exact per-skill gate command mappings adopted; Codex's reduced-scope Simpler Alternative rejected as a Decision-20 violation (2026-07-02).
- Codex review addendum written by Codex (GPT-5) on 2026-07-02; verdict `C-fix` because the implementation is partial, evidence artifacts are missing, and the drip-cadence fixture runner is red.
- Claude review addendum written by Claude (Claude Fable 5) on 2026-07-02; re-verified gates and hash guards green in the worktree, traced all four Codex findings to the control-root/worktree artifact split (evidence committed on `main` `1dee5a08`, absent here), merged the QA-checked regression checklist and Doc/Code Tensions from the control root into this copy without altering the Codex subsection, and held the phase at `C-fix` pending the evidence sync and Codex-item re-verification.
- Claude re-check by Claude (Claude Fable 5) on 2026-07-02; reconciled the remaining issue-folder drift by copying the six committed `implementation/evidence/` files into this worktree (byte-identical to `main` `1dee5a08`), confirmed the in-plan blocker record, and held at `C-fix` — the sole open repair action is the implementer/QA checkbox pass over `### Review - Codex` against the now-present evidence.
- Codex repair pass by Codex (GPT-5) on 2026-07-02; re-verified the synced evidence, reran the seven targeted commands plus `framework:verify`, confirmed the drip-cadence runner still has the recorded `STALE_PAGE_INVENTORY` blocker signature, and checked off the Claude/Codex review checklist items satisfied by the evidence.
- Codex QA review by Codex (GPT-5) on 2026-07-02; verified the repair pass changed only `plan.md` plus untracked synced evidence, confirmed the six evidence files are byte-identical to control-root commit `1dee5a08`, confirmed no runtime code changes in the pass, corrected checklist wording so the drip-cadence gate is recorded as the expected time-rot blocker rather than green, and marked the Codex review subsection merge-ready.
- Claude re-check by Claude (Claude Fable 5) on 2026-07-02; confirmed the repair evidence committed on the worktree branch (`4838391f`, artifacts only, byte-identical to `1dee5a08`), the code diff still exactly the ten in-scope files at `7714178a`, and both reviewer checklists fully verified-and-checked; composed result merge-ready with phase held at `C-ready`, awaiting operator approval for `D-merge`.
- Codex check-issue review by Codex (GPT-5) on 2026-07-02; re-read the active worktree plan, verified all reviewer checklist items checked, confirmed the implementation diff and 157-file classification coverage, reran six targeted green gates plus the documented drip-cadence blocker and `framework:verify`, and held lifecycle at `C-ready` as merge-ready pending operator approval.
