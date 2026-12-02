# Implementation report: claim-number-reader

Slot A, implement, 2026-12-01. Serial-solo run: the plan's single wave holds one unit, so A implemented the leaf itself with no workers and no sub-briefs.

## Base and head

- Prior base at pass start: `62a67b1670a48179bf694700b76396d29fef9635`
- Refreshed base: `15ff5c808d1f9a94c70761a7dccebdf3c403e31f` (`origin/main`, unchanged at the second refresh — no movement)
- Committed head: `31ee3de9cc146d390491f5608c9651bfc2f2e5bd`
- Refresh moved the branch once: test commit `bf37f97f60` rebased to `a790782758`, clean, no conflicts.

## Changed files and reasons

- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (commit `a790782758`, planning-era): the `claim-number-reader` describe block proving criteria 1–4, carried over from plan.synthesis with its `Test-Change:` trailer.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (commit `31ee3de9cc`): D1/D2 — one module-level number reader (`NUMBER_PATTERN_SOURCE`, `NUMBER_PATTERN`, `OF_NUMBER_PATTERN`, `readNumbers`) consumed at all six scan sites: `resolveBinding` fact scan, `dossierNumberSet`, `rankingCategoryTotals` of-scan, `categoryTotalOwners`, `maskCategoryTotalFigures` scan, `printedNumbers`. No inline `\d+(?:\.\d+)?` scan literal survives in the file.

## Commands run with results

1. `akrogon run-check --name content-weaver-contract -- bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` on the implementation commit, before commit: `check content-weaver-contract: 0` — 95 pass 0 fail (log `implementation/check-content-weaver-contract-1796139890311-2283338.log`). This is the single planned proof command for every done-criterion; it ran on the final code, and the test file is unchanged since the planning-era commit, so it is the current green proof for criteria 1–4 on head `31ee3de9cc`.
2. `akrogon verify` on the committed head: setup `0` (check-setup-1796139912424-2289298.log), cheap `0` (check-cheap-1796139944102-2289298.log), receipt line `verify leaf 31ee3de9cc146d390491f5608c9651bfc2f2e5bd: green`. No merge_checks run — the land run owns them.

Wall times: both runs are seconds, not minutes; no slow run exists in this leaf.

## Done-criteria linkage

- Criterion 1: `claim-number-reader` › crit-1 test — positive comma-comma binding pass with `Source:` credit; unbound probes throw exactly `CLAIM_BINDING_MISSING: 1800` both ways (base-red evidence in plan.md; green in run 1 above).
- Criterion 2: crit-2 test — both directions, bound pass and unbound probe at `: 1800` (green in run 1).
- Criterion 3: crit-3 test — "12,500.5" → `: 12500.5`, "1,8000" → `: 8000`, "1, 2" → `: 1`, "in 2026, patients" → `: 2026` (green in run 1; mutant red evidence in plan.md).
- Criterion 4: crit-4 test — the mixed-price body fails exactly `CLAIM_BINDING_MISSING: 1800` (green in run 1).
- D5 structural and masking-consistency cases green in the same run.

No real bugs beyond the leaf's own target were found; no test was written or edited during implement. No proof-command correction was needed — the planned command ran green as written.

## check.fix round 1, 2026-12-01

- Repair scope: F1 only (B repaired F2 itself in check.repair). One wave, one unit, serial-solo per the implement protocol.
- Action: no product change. F1 is a test-expectation defect, not a product defect. Plan corrected first (implementation note under plan.md), then the criterion-4 test corrected under the wrong-expectation exception: the mixed-price body's "$1,900" print was decorative (B's probe: removing it yields the identical `: 1800`), and the brief's literal wrong-price-only scenario cannot fail under the design-consistent reading — probing showed even fragment reading passes it, because fact fragments 1/800 and price fragments 1/900 never collide. The corrected test asserts the only discriminating construction available: the atomic exact message `CLAIM_BINDING_MISSING: 1800` on the mixed construction (fragment collision downgrades the same sentence to `: 1` at base), plus the two pass assertions recording the correct outcome of the literal scenario.
- Evidence: `check-cnr-f1-corrected-green-1796141687758-3164636.log` (corrected tests green before commit); `check-cnr-f1-base-red-1796141848999-3338259.log` (corrected test red at base — the crit-4 case fails on the atomic-vs-fragment message difference); `check-cnr-f1-deliberate-break-1796141702178-3276683.log` (comma-join mutation attempted — fails crit-3 cases but not crit-4, because comma-joined reading is a superset of atomic reading on these inputs; evidence, not a proof gap, since the discriminating red is the base run); `check-content-weaver-contract-1796141902764-3348773.log` (97 pass 0 fail on the exact head).
- Product file unchanged this round; the branch diff gain is one corrected test.
- verify leaf dc46292f2e804f3c5f2d296028e30aef315526f4: green — setup 0, cheap 0 (check-cheap-1796141931802-3349538.log).
- Failure note for the record: the first `run-check` attempt timed out in the tool harness before the capture pair existed — the run never started (no capture pair, no issues-log entry, pure local bun test, nothing to discover or clean) — retried successfully once the shared capture queue cleared.

## check.fix round 2, 2026-12-01

- Repair scope: F1 repeated. No product change — the product cannot satisfy the criterion's literal demand within the locked design, and the evidence now shows the demand names the bug itself.
- B's factual correction accepted: the round-1 "no near-miss collision" account was wrong — fragments 1/800 and 1/900 share the fragment 1. The round-1 probe ran under the comma-join mutation (atomic group reading), not fragment reading; a probe artifact. Corrected in plan.md.
- Fresh probes on the true base product file sharpen the structural fact: `Peel Co lists a chemical peel at $1,900.` fails `CLAIM_BINDING_MISSING: 1` at base AND `Peel Co lists a chemical peel at $1,800.` — the correct price — fails identically. The base rejection the criterion names was price-indifferent fragment noise; it never detected wrongness. At head: wrong price unbound passes; correct price unbound fails `CLAIM_BINDING_MISSING: 1800`; wrong price bound-plus-credited passes. Rejecting the same-provider wrong print post-fix requires one of three forbidden changes: retaining fragment noise (the bug), making `covered()` value-aware, or removing the dossier-membership gate for every number on every page — each is machinery the locked design excludes ("no new machinery", "a wrong value printed without the comma shape is outside this leaf").
- Action: test re-encoded on B's exact same-provider construction with the design-consistent outcomes (`96100f7b4e`). Discriminating red evidence: `check-cnr-r2-base-red-1796142533709-3879698.log` — the wrong-price-only assertPass fails at base with `CLAIM_BINDING_MISSING: 1` (the artifact), plus the exact-message difference on the guard assertions; green at head in `check-cnr-r2-green-1796142544416-3883333.log`. Planned command green on the exact head: `check-content-weaver-contract-1796142554528-3885985.log` (97 pass 0 fail).
- verify leaf 96100f7b4ec0849fe85fff27d63798b7de33fc1b: green — setup 0, cheap 0 (check-cheap-1796142583790-3886341.log).
- The brief-versus-design conflict is surfaced in plan.md's implementation note for a scope decision: either criterion 4 is reinterpreted as what the design delivers (wrong values can no longer smuggle through fragment noise; the true dossier figure is guarded exactly), or value-detection machinery belongs to a different leaf. No leaf-internal construction satisfies both documents; design wins per the standing rule in the meantime.

## check.fix round 3, 2026-12-01 — operator scope decision

- The operator resolved the brief-versus-design conflict by revising criterion 4: this leaf stays limited to normalization; a wrong-price-only page is outside this coverage check; price-mismatch validation is consulted out to a separate leaf (`claim-number-reader-1`).
- The implemented behavior and the criterion-4 test already encoded exactly the revised criterion's outcomes. The repair is alignment, not behavior: the test comment now cites the operator decision (commit `10d86136d0`), and plan.md records the resolution with the impossibility analysis as its evidence.
- No product change in any fix round — the product code has been identical since `bfdc47e638`.
- `check-cnr-r3-green-1796143863598-500237.log` green before commit; planned command green on the exact head `check-content-weaver-contract-1796143868615-505058.log` (97 pass 0 fail).
- verify leaf 10d86136d0ed5b87cf5ad8366653fd6a0ae9601f: green — setup 0, cheap 0 (check-cheap-1796143897720-506277.log).

## Known limitations and unverified criteria

- The open limitations recorded in plan.md stand: "1,234,5678"-class malformed multi-group input reads [1234, 5678] under the locked pattern, and criterion 4's literal single-print scenario cannot fail post-fix under the locked reader-only design (the note-for-review conflict, resolved per plan D4 with the mixed-price construction as the proof).
- No doc affected: planning's grep found no comma/number-format guidance anywhere in the skill docs, and none was added.

## Docs

None — per the plan's Docs section, confirmed during implement: the diff adds no new contract surface (the reader is module-private), so no `AREA.md` line goes stale.
