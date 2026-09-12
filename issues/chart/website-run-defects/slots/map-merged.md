# Merged map: website-run-defects

## Classification (both) unless tagged
- FIXED: A50, A56, A60, A63, A65, A75, A77, A83, F30, F34, F35, F38 halt. (A) A77 and A83 are fixed: `.claude/hooks/scripts/validate-handoff.ts` and the manifest-loader test at `test-input-manifest-vocabulary.ts:414-427` exist. (B) listed both as open; live tree says fixed.
- OWNED by skill-lane-rebuild: A62, A66, A67, A68, A73, A76, A79, A86, A103. (B) called A67 "done on main"; (A) it is carried by design-create-compositions today and by batch-skills for the batch skill. Either way excluded here.
- LANE-DEAD: none (both).
- OPEN: 41 A-items in groups G1-G14 (A) and 8 reports (both). (A) adds A105-A107 as open F40 items.

## Material forks
- MF1 coverage unit: sentence for mockup coverage, paragraph for render census (both).
- MF2 pass 2 audit: delete (both).
- MF3 sanctioned register: generalize impeccable-exceptions into one shared per-workspace file, downgrade-not-suppress (both). (B) asks who writes entries and where the schema lives. (A) hand-written by operator direction, schema under `_shared`.
- MF4 press release: library under write-content (both).
- MF5 A51/A80 install-wide default: (A) drop both; (B) keeps A51 as a leaf item under content-authoring.
- MF6 framing props: dataSource projection (both).
- MF7 A82 family extraction script (both).
- MF8 A59 handoff-level skipped_phases record (both).
- MF9 pending-log one hook change (both).
- MF10 F40 producers own outputs in phase YAML (both).
- MF11 spa_mode: (A) derive from astro.config, drop the input; (B) asks which contract consumes it. Consumers: fetch-docs, plan-summary, write-deliverables inside the same skill, so the derivation is internal.

## Pitfalls
- P1 dev-build-astro leaves blocked-by batch-skills (both).
- P2 hook leaves coordinate with hook-test-consolidation (both).
- P3 A99 fixed at the shared report emitter, not per runner (both).
- P4 A25 derivation rule not a data row (both).
- (B) P2 re-anchor anything naming design-compose-batch to the incoming batch skills. Accepted.

## Split
Six issues (both), leaf membership per map-A section 4 with these (B) moves accepted: A84 log-stamp naming rides with the assembly leaf's log naming only if batch-skills does not name logs; it does (`make-batch-handoffs.sh:11,82`), so A84 stays hook-side as the collision check. A75 dropped as fixed. A107 deploy intake stays in astro-assembly-and-seo. A51 dropped per MF5 unless the operator keeps it.
