# Position

The planning brief already carries a settled decision layer: a three-outcome dedup gate with canonicalization as the evidence-backed default, small-to-large Part II ordering with write-content last, a seven-item deferred-findings slate, and a flat no-JS-conversion rule. Implementation planning therefore does not need to re-argue direction — it needs to convert those decisions into an ordered, checkpoint-gated execution sequence where the expensive irreversible work (editing 10,158 lines of write-content markdown) happens only after every cheap gate has run and passed.

My position: structure execution as **five strictly ordered stages with hard gates between them**, where no prose edit lands before the frozen-surface ledger, the dedup ledger, the mechanism verdict, and the green baseline all exist as committed artifacts. The controlling risk in this leaf is not "the edit is hard" — it is that a plausible-looking Part II edit silently touches a validator-matched string, a threshold numeral, or a template span, and the damage surfaces only when a runner fires (or worse, doesn't, because the string was prose-frozen but not test-covered). The counter is artifact-first sequencing: build the ledgers as files inside the issue's implementation folder, then treat every subsequent edit as a transaction against those ledgers.

Two implementation-specific facts shape the ordering:

1. **The mechanism verdict is a stage-1 blocker, not a stage-3 detail.** The dedup lane (the leaf's largest single win, ~300 lines of Spec-First duplication plus 32 humanizer block instances) cannot start until the selected-unit execution path is proven or disproven. The `legacy_full` + selected-subroutines hard block is live (`library-injection.ts:149–156` pushes `library-mode-mismatch-plural` exactly when `handoff.subroutines` is non-empty), and `write-content/SKILL.md:151–152` declares `context_loading.mode: legacy_full` while advertising unit dispatch via `subroutines/units/` (.claude/hooks/infrastructure/enforcement/rules/library-injection.ts; .claude/skills/write-content/SKILL.md). Unless implementation proves an injection route the planning pass missed, outcome (b) canonicalization fires — which means the 32 humanizer instances are **kept, byte-identically, with drift-check notes**, not deleted. The execution plan must budget for both outcomes but presume (b).
2. **write-content is roughly half the leaf and is last.** That makes the first five skills the rehearsal: every category of edit that write-content will need (description tune, heading hygiene, threshold-adjacent prose, template-span adjacency) should have occurred at least once in a smaller skill before write-content is opened. If a runner regression appears during the small skills, the process fix costs little; the same discovery inside write-content costs a re-verification of hundreds of files.

# Recommended Direction

Ordered execution structure, five stages, each ending in a verifiable checkpoint:

**Stage 0 — Baseline and ledgers (no skill file edited).**
Run and record exit codes plus summary output for all seven runners: `bun run test:content-quality`, `bun run validators:rule-consistency`, `bun run validators:verify-fixtures`, `bun .claude/skills/write-network-link-plan/test/fixture.ts`, `bun .claude/skills/write-pbn-content/test/content-weaver-contract.test.ts`, `bun .claude/skills/write-pbn-drip-cadence/test/run-fixture.ts`, `bun run skills:scan` (package.json). Build three artifacts in the issue implementation folder: (a) file classification inventory for all six skills (editable prose / frozen contract / script / schema / fixture / generated example); (b) frozen-surface ledger with every literal token as a grep-able string — validator thresholds (em-dash 12/1000w, 2/paragraph; 34 banned words at 18/1000w, 3/paragraph; 24 hard-fail phrases; 5 knowledge-cutoff patterns), weaver exports (`[[BODY_LINK_HOST]]`, `DILUTOR_TOKEN_PATTERN`, 14 `CANONICAL_PAGE_KINDS`), drip halt codes, version regex `^# version: (\d+\.\d+\.\d+)$`, `DONE\nLog:` format, dual-frozen leaf-06 tokens, frontmatter keys; (c) dedup ledger enumerating all 32 humanizer instances and 15 Spec-First instances with byte-diff proof (hash each block per file; identical hashes are the proof).

**Stage 1 — Mechanism verdict (gate for the dedup lane).**
Trace the selected-unit spawn path against `library-injection.ts` and `.claude/hooks/tests/test-library-injection.ts`; record the verdict in the dedup ledger as reference-replace / canonicalize / defer with the evidence inline. Presumed outcome: canonicalize. Under (b), the "dedup execution" for the unit blocks becomes: verify all instances are still byte-identical, add one drift-check note (a single comment-style line in the ledger, not in the frozen blocks), and leave the files' duplicated spans untouched — the Part II pass in Stage 3 then edits only non-frozen framing prose around them.

**Stage 2 — Small-skill Part II passes (rehearsal lane).**
In order: `write-draft-pitch-copy` (73 lines — includes the PAS / Rule of One / Seven Sweeps pointer), `write-network-link-plan` (441), `write-pbn-drip-cadence` (265 md; the 20 stubs untouched), `write-pbn-content` (759 md), `write-draft-landing-copy` (1,460). After **each** skill: run that skill's own runner(s) plus `skills:scan`, grep the frozen-surface ledger against the diff, and write the parity note. A red runner halts the lane before the next skill.

**Stage 3 — write-content (the budgeted half).**
Sub-order inside the skill: SKILL.md first (description, structure, the two escalations filed verbatim — pass-1/pass-2 checklist gap with both readings, version pins), then `kit/` (template spans pre-marked frozen), then `libraries/`, then `subroutines/` non-unit files (including the `extract-unit-specs.md` in-place structure pass with deferred split note unless multi-file dispatch was proven in Stage 1), then `subroutines/units/` last — where edits touch only framing prose outside the canonicalized blocks. Run `test:content-quality` + `skills:scan` + ledger grep after each sub-group, not once at the end.

**Stage 4 — Script polish and closeout.**
Part I on `content-weaver-contract.ts` and `run-drip-cadence.ts` with exported names, halt codes, and test assertions byte-frozen; `competitor-content-metrics.js` format/comment-only. Then the full Workstream-D battery: all runners, full frozen-token grep-diff (empty required), the preservation checks named in the plan, the seven-item deferred slate written out, index rows only where purposes changed.

Risk containment rule across all stages: one commit per skill (per sub-group inside write-content), so any red gate bisects to a single skill's diff.

# Risks

- **Frozen-string near-miss:** a Part II rewording changes a sentence the validator matches partially (not one of the enumerated literals). Mitigation: the frozen-surface ledger must include validator *pattern sources* (the rules YAML), not just the numerals; when in doubt a string adjacent to a matched phrase is treated as frozen and the sentence is restructured around it or left alone.
- **Canonicalization drift during Stage 3:** editing framing prose inside the 16 unit files risks accidental whitespace/wording drift inside the adjacent frozen blocks. Mitigation: after every unit-file edit, re-hash all 32 + 15 block instances against the Stage-0 ledger; any hash change is an automatic revert.
- **Mechanism verdict surprises:** if Stage 1 proves reference-replacement viable after all, deleting 32 blocks changes what unit executions actually read. Mitigation: even under proven (a), replace in only two pilot unit files first, run `test:content-quality`, and require an explicit ledger entry before the remaining 14.
- **write-content fatigue regression:** 10k lines reviewed late in the leaf invites mechanical, unverified edits. Mitigation: the per-sub-group gate cadence in Stage 3 plus the Decision-20 uniform-depth bar; if depth cannot be sustained, stop and record a `Status: Blocked` honestly rather than thinning the pass.
- **Cross-leaf token breakage:** drip-cadence halt/alias tokens are dual-frozen with leaf 06's wrapper. Mitigation: the ledger marks these dual-frozen; the leaf-06 wrapper file is grepped read-only as part of Stage 4 verification.

# Simpler Alternative

Collapse Stages 0–1 into a single pre-flight and skip the per-skill commit granularity: one ledger pass, one big Part II sweep in the planned order, one verification battery at the end. This saves perhaps a fifth of the process overhead and would be defensible for a leaf without frozen validator-matched prose. I recommend against it here: the end-only battery localizes a red runner to "somewhere in ~13k changed lines," and this leaf's whole planning history is about proving edits safe instance-by-instance. The cheap insurance (per-skill gates, block re-hashing) is proportionate to the one risk that actually threatens the series contract — silent behavior drift in content validators.

# Checklist

- [ ] Stage 0: seven runners baselined with recorded exit codes; classification inventory, frozen-surface ledger, and dedup ledger (32 + 15 instances, hash-proven) written to the issue implementation folder.
- [ ] Stage 1: mechanism verdict recorded with evidence against `library-injection.ts:149–156` and `test-library-injection.ts`; dedup lane plan fixed to (a)/(b)/(c) accordingly (presume (b) canonicalize).
- [ ] Stage 2: five small skills polished in order, each with its runner(s) + `skills:scan` + ledger grep green and a parity note before the next skill starts; pitch-copy pointer added.
- [ ] Stage 3: write-content polished in sub-groups (SKILL.md → kit → libraries → non-unit subroutines → units last) with per-group gates; both escalations filed; `extract-unit-specs.md` handled per the Stage-1 dispatch answer; unit-block hashes unchanged after every unit-file edit.
- [ ] Stage 4: Part I on the two TS scripts (assertions byte-frozen), `.js` format/comment-only, full battery green, frozen-token grep-diff empty, preservation checks pass, seven deferred findings recorded, index rows updated only where purposes changed, dedup ledger closed with per-instance evidence.
- [ ] One commit per skill / per write-content sub-group so any regression bisects cleanly.

## Rebuttal Addendum

Pending rebuttal against the peer's independent implementation position.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live re-confirmation of the mechanism anchors; peer file not read (2026-07-02).
