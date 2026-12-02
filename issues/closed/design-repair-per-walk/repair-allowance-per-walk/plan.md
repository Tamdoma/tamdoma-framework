# Plan: repair-allowance-per-walk

Base `01b06a57e2` (leaf branch created there; no prior leaf commits at planning). Two waves, 5 units: W1 holds U1+U5 (disjoint paths), W2 holds U2+U3+U4 (disjoint paths, each depending on U1). Not serial-solo.

## Read first

- `docs/reference-index.md` → satellite fixture spine: `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` (chain seed and recordings the lookalike library feeds).
- `.claude/skills/_shared/libraries/homepage-design.ts` — `DESIGN_REPAIR_ALLOWANCE` home; the shared function lands beside it.
- `.claude/skills/_shared/libraries/site-design.ts` — manifest parse, `sitePackageHash`/`sitePackageHashSync` (the `acceptance: null, repairs_used: 0` normalization the stamp omission joins), `sitePackageRules()` (the rule list the new `SITE_PACKAGE_SPEC_AGREEMENT` line joins), `checkPackagePinning` (the exported-checker precedent U4 mirrors).
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — `readPackage` (`:574-586`), the repair branches (`:726-770`), the D6 block (`:783-790`), the spec writer (`:876-897`), `loadNetwork` (`:135-152`, ledger null under `--root`).
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `mergeVarietyFindings` (`:710-793`), the `mergeSites` build (`:1132-1149`), `mergeBlockedVarietyRows` (`:798-817`).
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `openCycleSite` (the only definition of "the site's open cycle"; reads the last cycle's entry with `state: 'open'`).
- `.claude/skills/_shared/scripts/check-site-design.ts` — the spec read at `<artifact_root>/00-network/homepage-design-specs/<site>.yaml` beside `SITE_PACKAGE_PINNING` (`:159-176`).
- `.claude/workflow/scripts/lib/homepage-lookalike.ts` — the plant rewrite (`revision`, `repairs_used`, `acceptance` precedent the alignment extends).
- `.claude/workflow/scripts/record-homepage-chain.ts` — `plantSite2` (`:500-508`), `routeContrastRepair` re-plant (`:682-686`), the `repairs_used === 1` assertion (`:661-664`, unchanged per design).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md` — the copy-instruction sentences ("`cycle`, `revision` and `repairs_used` are copied verbatim from the spec" / the repair variant) and the example manifest JSON.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` step 5 — the allowance sentence (`repairs_used < DESIGN_REPAIR_ALLOWANCE`).
- `.claude/skills/_shared/libraries/network-text/index.ts` — `SITE_PACKAGE_DECL` (`:202-219`).
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — `SITE_KEYS`.
- `learnings/LESSONS.md:2026-09-13` (`bun test` needs the `./` prefix) and `:2026-09-13` (leaf artifacts go to the registered checkout's issues tree, never the worktree).
- Gap: none. Every named resource exists.

## Notes for review

- N1. **Open-for-the-plan answer (blocked rows): a row in `00-network/homepage-design-blocked.json` from an earlier walk does not re-enter the envelope.** Traced: `runVerifyRenderedReview` rebuilds `designRepairs` purely from this run's `mergeVarietyFindings` result (`:1150-1185`); the blocked file is only *appended to* (`:1186-1208`), never read back into the envelope. The envelope write itself is replaced wholesale each run (`rmSync` at `:884`, single write after the checks). A row re-enters the envelope only when the current run's merge blocks the site again. design-prep's reader of the file (`savedBlockedRows`) feeds redesign `gate_reasons`, not the gate hold. No code change, no test — the trace is the confirmation the design asks for.
- N2. **Open-for-the-plan answer (homepage-lookalike): the plant must align `cycle`/`repair_cycle_id` to site-2's spec — decided yes, D7.** Finding: the copied manifest keeps site-1's `cycle` and stamp while rewriting `revision`/`repairs_used` to values matching site-2's spec (1 and 0). Since the rewritten revision *equals* the spec's, the agreement rule fires on all three keys wherever the save check runs, and a divergent stamp would refuse a sound planted package. In the one live consumer (record-homepage-chain) divergence is unreachable (no update cycles, both specs carry `repair_cycle_id: null`), but the design's correction demands structural consistency, so the plant copies `cycle`/`repair_cycle_id` from the destination spec when the spec carries them — the same simulate-the-worker-contract logic the existing `revision`/`repairs_used` rewrite already applies.
- N3. `mergeVarietyFindings` map entries gain `repair_cycle_id` and `open_cycle_id`. Existing tests pass neither and keep passing: `?? 0`/`?? null` defaulting makes absent entries read as a never-stamped count-only site, which is exactly their pre-leaf shape. This is compatible extension, not a fixture change.
- N4. Criterion 2's three "still blocked" cases and criterion 4's "no member holds" case pass green on base — they pin behavior the per-walk rule must not change. The one exception where behavior changes: a stamp *naming the open cycle's own id* blocks under the new rule exactly as before (same-cycle repairs stay spent inside the walk); what changes is only the earlier-cycle/absent stamp reading. The case table below marks which cases are red at planning for missing behavior vs green preservation pins.
- N5. The spec-agreement comparison helper is exported from `site-design.ts` (`checkPackageSpecAgreement`), not written inline in `check-site-design.ts`, mirroring `checkPackagePinning`: `design-instructions.test.ts`'s sweep ("site-design.ts names every SITE_PACKAGE_ rule outside the rule statement inside SITE_PACKAGE_RULES") then covers the new violation code automatically.

## Decisions

- D1. **Shared function.** `holdsDesignRepairAllowance(repairsUsed: number, repairCycleId: string | null, openCycleId: string | null): boolean`, exported from `homepage-design.ts` beside `DESIGN_REPAIR_ALLOWANCE`:
  `repairsUsed < DESIGN_REPAIR_ALLOWANCE || (openCycleId !== null && repairCycleId !== openCycleId)`.
  Callers normalize absent reads to `null` before calling; the function itself takes only the strict triplet (no per-caller loose handling inside it).
- D2. **Manifest parse.** `parseSitePackage` gains `repair_cycle_id: string | null` on `SitePackage`: a string passes through, `null` or absent reads `null`, any other type violates `SITE_PACKAGE_MANIFEST` naming `repair_cycle_id`. The `SITE_PACKAGE_MANIFEST` rule text gains the field: "`cycle`/`revision`/`repairs_used` are numbers, `repair_cycle_id` is an optional string or null".
- D3. **Hash exclusion.** In `sitePackageHash`/`sitePackageHashSync` the hashed manifest object drops `repair_cycle_id` alongside the existing `acceptance`/`repairs_used` normalization — destructured out (omit, never nulled, never present), byte format otherwise unchanged. Null-stamped manifests hash identically to absent ones because the key is never in the hashed object.
- D4. **design-prep.** `readPackage` reads `repair_cycle_id` loosely (string → value, anything else → null) into `PackageManifest`. Per config site, `open` is `ledger === null ? null : openCycleSite(ledger, siteId)` and `openCycleId = open?.cycle_id ?? null` computed once per iteration. D6 becomes: `repair !== 'not-repair' && repair !== null && repair.kind !== 'rebind' && pkg !== null && !holdsDesignRepairAllowance(pkg.repairs_used, pkg.repairCycleId, openCycleId)` → blocked row, no unit (unchanged row shape and `continue`). Spec writer adds top-level `repair_cycle_id` per unit kind:
  - ordinary repair (binding or review): the site's open cycle id or `null` when none;
  - rebind: `pkg.repairCycleId` verbatim (the manifest's value, possibly absent → `null`);
  - create/redesign (`repair === null`): the site's open cycle id or `null`.
  The key is always present in every emitted spec (value may be `null`) — this is what makes check-site-design's comparison live for post-leaf specs. `repair` object shape unchanged (no copy inside it; `REPAIR_KEYS` unchanged).
- D5. **verify-rendered-review.** `mergeSites` entries become `{ repairs_used, revision, repair_cycle_id: manifest.repair_cycle_id, open_cycle_id: ledger !== null ? openCycleSite(ledger, siteId)?.cycle_id ?? null : null }` (the ledger already read at `:891`; `openCycleSite` imported from `update-cycle`). `mergeVarietyFindings`'s `sites` param type extends to `{ repairs_used?: number; revision?: number; repair_cycle_id?: string | null; open_cycle_id?: string | null }`; `holdsAllowance` is `sites.has(siteId) && holdsDesignRepairAllowance(sites.get(siteId)?.repairs_used ?? 0, sites.get(siteId)?.repair_cycle_id ?? null, sites.get(siteId)?.open_cycle_id ?? null)`. `DESIGN_REPAIR_ALLOWANCE` import drops from both scripts.
- D6. **check-site-design rule.** New exported helper `checkPackageSpecAgreement(pkg: SitePackage, specValues: { cycle?: unknown; revision?: unknown; repairs_used?: unknown; repair_cycle_id?: unknown } | null): SitePackageViolation[]` in `site-design.ts`: returns [] when the spec is absent or `specValues.revision !== pkg.revision`; else for each key of `cycle`, `repairs_used`, `repair_cycle_id` present in the spec (`key in specValues`), `specValues[key] !== pkg[key]` yields one `SITE_PACKAGE_SPEC_AGREEMENT` violation naming the key and both values. `check-site-design.ts` reads the same spec yaml once (already loaded for pinning; extended to extract the four bookkeeping keys by presence) and pushes the helper's violations beside the pinning check. Rule text added to `sitePackageRules()` (one line, drafted in D6-text below); `SITE_PACKAGE_DECL` gains `repair_cycle_id: 'not text'`; `SITE_KEYS` gains `repair_cycle_id`; `REPAIR_KEYS` unchanged.
  - D6-text: "`SITE_PACKAGE_SPEC_AGREEMENT: when the site's spec exists, its revision equals the manifest's revision and it carries the key, the manifest's cycle, repairs_used and repair_cycle_id equal the spec's — each key stands down on its own when absent.`"
- D7. **homepage-lookalike.** `instantiatePlantedLookalike` reads `<dirname(destRoot)>/00-network/homepage-design-specs/<basename(destRoot)>.yaml` when it exists; when the spec carries `cycle` the copied manifest's `cycle` is replaced by it, and when it carries `repair_cycle_id` the stamp is replaced by it (a spec `null` nulls the copied stamp; an absent key keeps the copied value). Spec absent → both keep. A spec that exists but fails to parse is a hard `fail` (recording helper, never silent). `revision`/`repairs_used`/`acceptance` rewrite unchanged.
- D8. **Worker instructions.** `site-design.md`: the copy sentence becomes "`cycle`, `revision`, `repairs_used` and `repair_cycle_id` are copied verbatim from the spec; a create or operator-redesign unit writes `repairs_used: 0`" and the example manifest gains `"repair_cycle_id": null` after `repairs_used`. `site-design-repair.md`: the write sentence becomes "Write `manifest.json` with `cycle`, `revision`, `repairs_used` and `repair_cycle_id` copied from the spec and `acceptance: null`." The new `SITE_PACKAGE_SPEC_AGREEMENT` rule text lives only in `sitePackageRules()`; neither subroutine embeds it (the existing context test enforces).
- D9. **rendered-review-verify.md step 5** allowance sentence becomes: "Only a site with a design package can hold the allowance: `repairs_used` below `DESIGN_REPAIR_ALLOWANCE` in its package manifest, or an open update cycle whose id differs from the manifest's `repair_cycle_id` (absent reads as null); a site with no open cycle holds only below the count."
- D10. **`record-homepage-chain.ts` unchanged** (design exclusion: the `repairs_used === 1` assertion stays true — in the recording there are no update cycles, so repairs stamp `null` and the count is the only binding input).
- D11. **No doc beyond the three subroutine/phase files and the in-code rule list is affected.** Human docs: none mention `repairs_used` or the allowance (grep of `docs/`, `.claude/docs/`, guides — zero hits).

## Interfaces

- `holdsDesignRepairAllowance(repairsUsed: number, repairCycleId: string | null, openCycleId: string | null): boolean` — `homepage-design.ts`.
- `SitePackage.repair_cycle_id: string | null` — `site-design.ts`; `Decl` key `'not text'`.
- `checkPackageSpecAgreement(pkg, specValues): SitePackageViolation[]` — `site-design.ts`; consumed by `check-site-design.ts` only.
- `mergeVarietyFindings` sites param: `{ repairs_used?: number; revision?: number; repair_cycle_id?: string | null; open_cycle_id?: string | null }` (backward compatible).
- Spec top-level key `repair_cycle_id: string | null` — always emitted by design-prep; `SITE_KEYS` admits it; the repair object never carries it.
- `instantiatePlantedLookalike(srcRoot, destRoot, revision?)` — same signature; alignment is internal.

## Waves

- **W1/U1 — shared contract and manifest.** Owns `.claude/skills/_shared/libraries/homepage-design.ts` (D1), `.claude/skills/_shared/libraries/site-design.ts` (D2, D3, D6 helper + rule text), `.claude/skills/_shared/libraries/network-text/index.ts` (Decl). Shared test resource: none. Needs: nothing. Proves criterion 6 and the parse/hash half of 5.
- **W1/U5 — planted look-alike.** Owns `.claude/workflow/scripts/lib/homepage-lookalike.ts` (D7). Shared test resource: none. Needs: nothing (the leaf's test fixtures write spec files themselves; no dependency on U1's types — the library patches raw JSON). Proves the D7 alignment behavior.
- **W2/U2 — design-prep.** Owns `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (D4), `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` (`SITE_KEYS`), `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` (D8). Needs U1 (`holdsDesignRepairAllowance`). Proves criteria 1, 2, 3 and the worker-instruction half of 8.
- **W2/U3 — verify-rendered-review.** Owns `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (D5), `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (D9). Needs U1. Proves criteria 4 and 5 (its half).
- **W2/U4 — save check.** Owns `.claude/skills/_shared/scripts/check-site-design.ts` (D6 wiring). Needs U1 (`checkPackageSpecAgreement`). Proves criterion 7.

Restart boundaries: not a slow-run leaf (no paid or live stage; every proof is free and seconds-to-minutes). A failed pass resumes at the failing wave.

Docs, one line each:
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, agent doc: copy sentence + example manifest (U2).
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md`, agent doc: copy sentence (U2).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`, agent doc: the step-5 allowance sentence (U3).
- `.claude/skills/_shared/libraries/site-design.ts` `sitePackageRules()` rule list, in-code published text: `SITE_PACKAGE_MANIFEST` line gains `repair_cycle_id`, new `SITE_PACKAGE_SPEC_AGREEMENT` line (U1).
- `.claude/workflow/scripts/lib/homepage-lookalike.ts` header comment: the rewrite sentence gains the spec alignment (U5).
- `.claude/skills/_shared/scripts/check-site-design.ts` header comment: the spec read gains bookkeeping (U4).
- No human doc affected (D11).

## Observations per criterion

### C1. New walk re-serves the repair, stamped with the open cycle id

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O1.1 | design-prep exits 0 and emits `site-1.json`; spec carries `repairs_used: 1`, `repair_cycle_id: c2`, repair reasons verbatim; no blocked row for site-1; the emitted spec passes `check-design-instructions.ts --spec` | Real CLI boundary: `bun design-prep.ts <network>` spawned in a sandbox holding the producer-shaped ledger (`update_cycles` built as `update-cycle.ts` writes it) and a pending `design-review-request.json`. Before: no handoff, blocked row (red R-prep). After: unit + stamp + no row | The original #951 shape: a pre-launch repair blocking every post-launch fix; wrong stamp source (package cycle instead of the open cycle); the blocked row surviving beside the unit | `akrogon run-check --name raw-prep -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "per-walk"` | seconds | any edit to design-prep or the shared function |
| O1.2 | Same emission for a manifest stamped `c1` (earlier cycle present, not absent) | Same boundary. Before: no handoff. After: unit stamped `c2` | The "absent reads null but present differs" half of the rule | same | seconds | same |

Tests: `design-prep.test.ts` cases "criterion 1: …" and "criterion 1 variant: …" in describe `design-prep per-walk repair allowance`.

Conditions checked against criterion 1:

- K1.1. The stamp must be the *open cycle id*, never the package's `cycle` number. Decision D4. Traced: the two are different types (`c2` string vs `1` number), so a copy confusion fails the assertion outright; the rebind case (K3.1) separately proves the stamp is not blindly copied from the manifest either. Violation demo: separable only at implement time (D-note B2); at planning the missing behavior itself is the red (R-prep).
- K1.2. No blocked row for a re-served site. Decision D4 (same `continue` structure). Case: O1.1 asserts the blocked file holds no `site-1` row. Traced reason a leftover cannot hide: the blocked path and the unit path are mutually exclusive in one iteration, and the file is rewritten by `writeBlockedRows` each run — a stale row would have to come from the fixture, which writes none.
- K1.3. The request's reasons reach the spec unfiltered except dead gate reasons — existing behavior, unchanged by the leaf; covered by the reasons assertion in O1.1 and the pre-existing gate-reason tests at base. No new case.
- K1.4. A rerun while the unit is outstanding rewrites nothing (handoff id stable): the spec key order is fixed by construction of the spec object, and `repair_cycle_id` is computed deterministically from the same ledger — no new case beyond the existing idempotence assertions in the suite ("rerun byte-identical" cases), which keep passing.

### C2. Inside one walk the bound holds; no ledger or no open cycle means the count decides

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O2.1 | Manifest `repairs_used: 1, repair_cycle_id: c2` with `c2` open → no handoff, blocked row | Same CLI boundary, ledger sandbox. Before: also blocked (green preservation pin). After: same | An inverted stamp comparison (holding when stamp == open) | `raw-prep` | seconds | same |
| O2.2 | `--root` (no ledger): `repairs_used: 1` blocked with the stamp absent and with stamp `c2` | Same boundary, `--root` mode. Before: green. After: same | Reading a stamp as license without an open cycle | same | seconds | same |
| O2.3 | Ledger with `update_cycles: []` (no open cycle exists): `repairs_used: 1` blocked with the stamp absent and with stamp `c2` | Same boundary, ledger sandbox. Before: green. After: same | Treating any ledger as proof of an open cycle | same | seconds | same |

Tests: cases "criterion 2: inside one walk …", "criterion 2: with no ledger …", "criterion 2: a ledger with no update cycles …". All three are preservation pins — green at planning, recorded. Their violation demos are implement-time deliberate breaks (D-note B1/B3), since at planning the correct behavior already holds and only a wrong implementation can break them.

Conditions:

- K2.1. The comparison is `!==` (differs), never "stamp must equal open to hold". Decision D1. Case O2.1 blocks exactly when stamp == open. Violation: inverting to `===` would hold here — caught by O2.1 red at implement time (B1). A count over passing cases does not prove this; the negative assertion is the proof.
- K2.2. `openCycleId` is null both when `ledger === null` and when the last cycle holds no open entry for the site. Decision D4. Traced: `openCycleSite` is the single existing definition and returns null in both shapes (the O2.3 fixture exercises the empty-cycles shape; an unaffected site never reaches D6 at all because `affectedSites` excludes it — so "no open cycle for X while X is processed" is exactly the no-ledger and empty-cycles shapes; the closed-cycle shape is unreachable by construction and needs no case).
- K2.3. `repairs_used` 0 with any stamp never blocks — the count arm. Traced reason it cannot break: `holdsDesignRepairAllowance`'s first disjunct is the count comparison alone, and the pre-existing suite asserts first-repair emission repeatedly at base.

### C3. Home-hero rebind carries the manifest values unchanged

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O3.1 | In the c2 walk, a rebind-triggering manifest `cycle 2, revision 3, repairs_used: 1, repair_cycle_id: c1` emits a rebind spec carrying `repairs_used: 1`, `repair_cycle_id: c1` (the manifest's own stamp, NOT c2), `repair.kind: rebind`; the repair object holds no `repair_cycle_id`; no blocked row | Same CLI boundary, ledger sandbox with `LEGACY_HERO` template. Before: `repair_cycle_id` absent from the spec (red R-prep). After: exact values | Re-stamping the rebind to the new walk (double-spend semantics); leaking the stamp into the repair object shape | `raw-prep` | seconds | same |

Test: case "criterion 3: …". The create/redesign stamping half rides in case "create and redesign specs carry repair_cycle_id: null …" (`repairs_used: 0`, key present and null under `--root`, spec gate passes) — the D4 binding the check-site-design comparison depends on.

Conditions:

- K3.1. Rebind carries the manifest stamp verbatim (null when absent), never the open cycle id. Decision D4. Violation demo: copying the open id here reads as a fresh spend — implement-time break B4. Red at planning only for the missing key emission (R-prep).
- K3.2. The rebind skips the count bound entirely — existing behavior (D4 of home-rebind-repair), already pinned at base by "a rebind emits one unit past the allowance …"; no new case.

### C4. mergeVarietyFindings answers through the same function

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O4.1 | Pair (site-1 stamped `c1` with open `c2`, site-2 stamped `c2` with open `c2`), both `repairs_used: 1` → the request lands on site-1 naming the pair, spec_path `08-review/variety-findings.json`, no blocked rows | Exported-function boundary `mergeVarietyFindings` with a producer-shaped findings value through `parseVarietyFindings`. Before: both members read spent, both blocked (red R-vrr). After: request on site-1 | Count-only reading; per-member vs network-wide open cycle confusion | `akrogon run-check --name raw-vrr -- bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts -t "across walks"` | seconds | any edit to verify-rendered-review or the shared function |
| O4.2 | Absent stamp + open cycle holds the same way | Same boundary. Before: red. After: hold | Absent-stamp normalization inside the caller | same | seconds | same |
| O4.3 | A peer with no open cycle (`open_cycle_id` absent) never takes the request with stamp `c1` or `c9` (including a stamp naming the open cycle the peer is not in) | Same boundary. Before: red (the peer *is* indistinguishable from the holder). After: request on the holding member only | Reading a stamp without the member's own open entry | same | seconds | same |
| O4.4 | No member holds (same-cycle spent + no-open-cycle peer) → both blocked, no requests | Same boundary. Before: green preservation pin. After: same | Over-holding (the per-walk rule applying without an open cycle) | same | seconds | same |
| O4.5 | Fresh walk member (`repairs_used: 0`) does not rescue the spent same-cycle member: the spent member blocks, the fresh one does not, no request | Same boundary. Before: green preservation pin. After: same | The repaired-member routing inversion | same | seconds | same |

Tests: five cases in describe `design repair routing across walks` in `all-kind-review.test.ts` (the suite that already owns pair routing).

Conditions:

- K4.1. Each member's open cycle is *its own* `openCycleSite` result, never the network's last cycle id for every member. Decision D5. Violation demo: using one shared id mis-holds or mis-blocks peers — implement-time break B5. O4.3's `c9` sub-case is the sharpest guard (a stamp equal to a cycle id that is not the member's own open cycle must not hold).
- K4.2. A member absent from the map stays non-holding (pooled sites) — existing behavior, pinned by the pre-existing pooled-site tests.
- K4.3. Wiring: `mergeSites` carries real manifest stamps and the real per-site open cycle from the ledger it already reads. Traced, not cased: the run-level merge path is inside the paid verify gate, and the leaf adds no suite per signpost 3a; the boundary test plus the type-level requirement (`parseSitePackage` exposes the stamp; the map type requires the caller to supply it — absence is type-visible at the one construction site) cover what is cheaply provable. This is the plan's accepted limitation; review sees it here.

### C5. One comparison site

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O5.1 | Neither script holds `DESIGN_REPAIR_ALLOWANCE` or a `repairs_used` comparison outside the shared function | The two files post-diff. Before: both hold the import and the comparison (red R-grep). After: zero hits | A one-sided fix or a surviving second copy | `akrogon run-check --name raw-copies -- sh -c '! grep -n "DESIGN_REPAIR_ALLOWANCE" .claude/skills/design-satellite-homepage/scripts/design-prep.ts .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts'` | seconds | any edit to the two scripts |

The brief marks this criterion "(B)": the diff shows the call sites route through `holdsDesignRepairAllowance`; the grep is the mechanical half, review judges the rest. `repairs_used` writes (spec emission, fixture bookkeeping) legitimately remain — the criterion says so.

### C6. Package hash stability

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O6.1 | `sitePackageHash` and `sitePackageHashSync` of the field-less minimal fixture both equal the pinned pre-leaf digest `d3b310320ab33047a501a0b253e0c3c05d23388f992e973106e8e613c14fc43c`; the same manifest with `repair_cycle_id: null` or `'c2'`, inserted as the first or last key, hashes to the same digest in both functions | Exported-function boundary over a fixture whose every hashed byte is written literally in the test. Before: stamped variants digest differently (red R-hash); the field-less digest already equals the pin (the pin was read off the base run). After: all equal | Nulling instead of omitting (byte-format change); key-order sensitivity; async/sync divergence | `akrogon run-check --name raw-hash -- bun test ./.claude/skills/_shared/libraries/site-design.test.ts -t "repair_cycle_id"` | seconds | any edit to the hash or parse |
| O6.2 | `parseSitePackage` accepts absent/null/string stamps and violates other types as `SITE_PACKAGE_MANIFEST` | Same boundary. Before: `repair_cycle_id` reads undefined (red R-hash). After: exact behavior | Parse normalizing wrong; a number stamp silently passing | same | seconds | same |

Tests: two cases in describe `repair_cycle_id parse and hash` in `site-design.test.ts`. Pin provenance: the literal digest was computed by running the leaf's own field-less fixture against the base hash implementation during planning; since the leaf must not touch the byte format, the pinned number is the pre-leaf digest by construction.

Conditions:

- K6.1. Null vs absent produce identical bytes. Decision D3 (omit, never null). Case: the `null` sub-cases in O6.1. Violation demo: spreading `{...manifest, repair_cycle_id: undefined}` would actually omit too — the real violation is `{...manifest, acceptance: null, repairs_used: 0}` leaving a present string stamp in; the stamped cases catch it (red at planning, R-hash). No implement-time break needed beyond what the stamped cases already prove.
- K6.2. Key order in the source manifest must not matter. Case: first/last insertion positions in O6.1 — a nulled-in-place approach (`repair_cycle_id: null` overriding position) would change bytes vs absence; caught.

### C7. check-site-design spec agreement

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O7.1 | The deliberate break: spec `repair_cycle_id: c2` vs manifest stamp absent (reads null), revisions equal → exit 1 naming `SITE_PACKAGE_SPEC_AGREEMENT` and the key | Real CLI boundary `bun check-site-design.ts <site_root>` over the committed seed package with a staged spec. Before: exit 0 silent (red R-csd). After: refusal | The missing rule; comparing the wrong keys | `akrogon run-check --name raw-csd -- bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts -t "spec agreement"` | seconds (the full 6-case describe ran in 5.6 s at planning; the header-fit measurement is cached per fixture root) | any edit to check-site-design or the helper |
| O7.2 | Agreement passes: stamped manifest `c2`, spec `c2`, revisions equal → exit 0 silent | Same boundary. Before: green vacuously. After: green because compared equal | Over-refusal on agreement | same | seconds | same |
| O7.3 | `cycle` and `repairs_used` mismatches each refuse naming their own key | Same boundary. Before: red. After: refusal | Per-key comparison coverage | same | seconds | same |
| O7.4 | Stand-downs pass silently: spec revision ≠ manifest revision (even with every key mismatched); key absent from spec (stamp `c2` on the manifest); spec file absent entirely | Same boundary. Before: green vacuously. After: green by rule | Over-refusal breaking the emit→save window and ad hoc runs | same | seconds | same |

Tests: six cases in describe `spec agreement` inside `check-site-design.test.ts`. The criterion's "one deliberate break turns its test red" is satisfied structurally: the mismatched-stamp fixture case O7.1 fails red whenever the rule is absent or broken — demonstrated at planning (exit 0, the rule missing, R-csd) and preserved as the suite's own negative case.

Conditions:

- K7.1. Per-key presence gating: a key absent in the spec is never compared (older specs, fixture specs). Decision D6. Case O7.4 middle. Violation demo: comparing absent keys would refuse the fixture specs the check currently passes (the seed specs carry no bookkeeping keys) — implement-time break B6.
- K7.2. The revision gate guards the emit→save window: between emission and save the spec is *ahead* of the manifest (revision N+1 vs N), so all comparisons must stand down — not fire. Case O7.4 first. Violation demo: dropping the revision gate refuses every legitimately saved revision bump — implement-time break B7.
- K7.3. `null` in spec vs absent in manifest must agree: the parse normalizes absent to null before comparison. Traced: the comparison reads `pkg.repair_cycle_id` (parsed, null-normalized), never raw JSON — type-level, no case needed beyond O7.2's stamped/null pairs.

### C8. Worker instructions carry the copy rule; the rule text lives only in the rule list

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O8.1 | `site-design.md` copy sentence names `repair_cycle_id`; its example manifest carries the key; `site-design-repair.md` copy sentence names it | The two files post-diff. Before: neither names it. After: both do (review-verified per the brief's (B)) | Worker never writing the stamp — the agreement rule then refuses every repair save | review reads the diff; `raw-instr` covers the spec-gate half | seconds | any edit to the subroutines |
| O8.2 | No subroutine carries a copy of the new rule text; the text renders once from the live export in the design context | Existing boundary: `site-package-rules-context.test.ts` counts `SITE_PACKAGE_RULES` occurrences in built contexts (live export comparison). Before: green. After: green | Hand-copied rule text drifting from the validator | `akrogon run-check --name raw-rules-ctx -- bun test ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts` | seconds | any edit to subroutines or the rule list |
| O8.3 | A spec carrying `repair_cycle_id` passes `--spec`; one emitting outside `SITE_KEYS` fails | `check-design-instructions.ts` CLI boundary. Before: the VALID_SPEC+key fixture fails (red R-instr). After: pass | SITE_KEYS not admitting the key — every emitted spec becomes undispatchable | `akrogon run-check --name raw-instr -- bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` | seconds | any edit to check-design-instructions |

The `design-instructions.test.ts` sweep additionally forces the new violation code's text into `sitePackageRules()` because the checker lives in `site-design.ts` (N5) — the second half of the brief's "(C)".

### D-note: deliberate-break list for implement

At planning, cases for *new* behavior are red for missing behavior (recorded below); preservation cases are green and their violation can only exist in the implementation. Implement A runs each break once on the green head, confirms the named test goes red, reverts immediately, never commits, and logs the runs in `## Implementation notes` here:
- B1 (K2.1): invert the stamp comparison (`repairCycleId === openCycleId` as the hold condition) → O2.1 red (a same-cycle stamp wrongly holds).
- B2 (K1.1): stamp ordinary repairs with `String(pkg.cycle)` instead of the open cycle id → O1.1 red.
- B3 (K2.2): treat any ledger presence as an open cycle (`ledger !== null ? lastCycleId : null` without `openCycleSite`) → O2.3 red.
- B4 (K3.1): stamp rebinds with the open cycle id → O3.1 red.
- B5 (K4.1): use the last cycle's id for every member in `mergeSites` instead of per-site `openCycleSite` → O4.3 red.
- B6 (K7.1): compare keys regardless of presence in the spec → O7.4 red (and the seed specs refuse).
- B7 (K7.2): drop the revision equality gate → O7.4 red.
- B8 (D5 delegation): implement `holdsAllowance` in verify-rendered-review as a count-only local copy → O4.1 red. (Same shape as B1; both readers proven against the one function.)

## Red evidence at planning (recorded)

All runs through `akrogon run-check` on the leaf worktree head `01b06a57e2` plus the criterion tests (the product code is untouched base); logs under `implementation/`.

1. `raw-prep` (criteria 1, 2, 3): `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "per-walk"` — exit 1, 4 fail / 3 pass of the 7 per-walk cases. Sharpest failures: "criterion 1: a repair spent before launch is re-served in a new walk, stamped with the open cycle id" (the D6 block swallows the repair exactly as #951 reports — count-only) and "create and redesign … Unable to find property `repair_cycle_id`". The three criterion-2 preservation cases pass green as predicted — they pin behavior the leaf must not change. Log: `implementation/check-raw-prep-1796123007385-4113512.log`.
2. `raw-vrr` (criterion 4): `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts -t "across walks"` — exit 1, 3 fail / 2 pass. Both members blocked in the "request on A" cases because the count-only read treats the earlier-cycle-stamped member as spent; the no-open-cycle peer case fails because today it is indistinguishable from the holder. The no-member-holds and fresh-member cases pass green as predicted. Log: `implementation/check-raw-vrr-1796123010705-4130549.log`.
3. `raw-hash` (criterion 6 + parse): `bun test ./.claude/skills/_shared/libraries/site-design.test.ts -t "repair_cycle_id"` — exit 1, 2 fail. `parseSitePackage(...).repair_cycle_id` is `undefined` (the type lacks the key); stamped manifests digest differently (`1cdd9f07…` vs the pinned `d3b31032…`). The field-less digest already equals the pin — the pin was read off the base implementation against the leaf's own literal-byte fixture, so it is the pre-leaf digest by construction. Log: `implementation/check-raw-hash-1796122996090-4108856.log`.
4. `raw-csd` (criterion 7): `bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts -t "spec agreement"` — exit 1, 2 fail / 4 pass. "The deliberate break" case exits 0 silently (no refusal exists); the `cycle`/`repairs_used` mismatch case likewise. The four stand-down/agreement cases pass — vacuously at planning, by rule after; their implement-time violation demos are B6/B7. Log: `implementation/check-raw-csd-1796123016712-4131654.log`.
5. `raw-instr` (criterion 8 spec gate): `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — exit 1, 4 fail / 17 pass — every case whose fixture spec carries `repair_cycle_id` fails with `undeclared spec key repair_cycle_id`; the rest of the file stays green, so the new key is the only red cause. Log: `implementation/check-raw-instr-1796123024124-4143665.log`.
6. `raw-copies` (criterion 5): `! grep -n "DESIGN_REPAIR_ALLOWANCE" design-prep.ts verify-rendered-review.ts` — exit 1, hits at `design-prep.ts:65` + `:787` and `verify-rendered-review.ts:35` + `:729`: both readers hold the import and the count comparison today. Log: `implementation/check-raw-copies-1796122992512-4103311.log`.
7. `hlp-red` (D7 alignment): `bun test ./.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts` — exit 1, 2 fail / 4 pass: the two spec-alignment cases fail (copied `cycle`/`repair_cycle_id` never rewritten); the no-spec and pre-existing cases pass. Orphaned-file note: no package.json suite runs this file today (grep confirms); it was red at base before the leaf because its fixture's `licence_path: 'licence.txt'` predates the `fonts/`-relative strictness in `parseFont` — the leaf's test commit repairs that fixture line (the strictness is the current contract reality, and the file's own pre-existing cases require it independent of this leaf). Direct invocation is the proof command the plan table uses. Log: `implementation/check-hlp-red-1796123024499-4147006.log`.
8. `fnc-red` (criterion 5's shared function, D1 truth table): `bun test ./.claude/skills/_shared/libraries/homepage-design.test.ts -t "truth table"` — exit 1 at module load: `SyntaxError: Export named 'holdsDesignRepairAllowance' not found in module`. The sharpest possible red for the missing function. Log: `implementation/check-fnc-red-1796122992188-4102564.log`.

## Criterion tests written at planning

All in existing files inside suites already in `framework:verify:core` (no new suite, signpost 3a), plus the orphaned lookalike file run by direct invocation:
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — new describe `design-prep per-walk repair allowance` (7 cases); `FixtureSite` gains `repairCycleId`. `Test-Change` trailer.
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` — new describe `design repair routing across walks` (5 cases). `Test-Change` trailer.
- `.claude/skills/_shared/libraries/site-design.test.ts` — new describe `repair_cycle_id parse and hash` (2 cases). `Test-Change` trailer.
- `.claude/skills/_shared/scripts/check-site-design.test.ts` — new nested describe `spec agreement` (6 cases). `Test-Change` trailer.
- `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — `VALID_SPEC` gains `repair_cycle_id: null` (one line; the fixture now mirrors the emitted shape). `Test-Change` trailer.
- `.claude/skills/_shared/libraries/homepage-design.test.ts` — truth-table case for `holdsDesignRepairAllowance`. `Test-Change` trailer.
- `.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts` — spec-alignment cases (3 new), the `licence.txt` → `fonts/licence.txt` fixture repair, and the `destSpec` helper. `Test-Change` trailer.

Test commit order: all test-file commits land on the leaf branch before any product commit. The grep and truth-table reds above need no commit of their own — they are commands or ride the same files.

## Credentials

The design names no credential variables; `akrogon status repair-allowance-per-walk` prints no `Missing:` lines. `readiness.yaml` declares no grants and no paid stage: signpost 7a keeps `record-homepage-chain.ts` unrun, and every proof above is free. No blocker.

## Risks

- R1. The criterion-4 wiring (K4.3) is proven at the function boundary, not the full gate path — accepted limitation, named for review. Low: the construction is one site and type-visible.
- R2. `design-prep.test.ts` ledger sandboxes reuse the fixture-network control config (4 sites); directions writes derive from `fixtureNetwork` defaults, so the directions validator sees consistent shapes — same harness the existing partial-update test passes with. Mitigated by the recorded red runs already exercising exactly this path to exit 0.
- R3. `check-site-design.test.ts` spec-agreement cases run the full CLI (~4 s worst case each); the suite tolerates it (existing pinning cases already pay the same cost).
- R4. Live in-flight networks (pre-leaf specs without `repair_cycle_id`, manifests without stamps) read as null everywhere: the per-key stand-down and absent-reads-null rule make the upgrade transparent. The design's accepted cost (one extra repair for a pre-launch repair with no stamp in a still-open first walk) is intentional and needs no mitigation.

## Implementation notes

2026-12-01, implement A. Deliberate-break runs of the D-note, each applied on the green head `398e8c0df5` (pre-refresh tip; same content at `aabf4946b5`), run once, reverted immediately, never committed:
- B1 (invert the stamp comparison in `holdsDesignRepairAllowance`): red as predicted — the same-cycle-block case (O2.1) wrongly held and both re-serve cases died. Log: `implementation/check-break-b1-1796126268195-1727034.log`.
- B2 (stamp ordinary repairs with `String(pkg.cycle)`): red as predicted — both re-serve cases and the create/redesign null case. Log: `implementation/check-break-b2-1796126280623-1731210.log`.
- B3 (read any ledger presence as an open cycle, skipping `openCycleSite`): ran GREEN — `implementation/check-break-b3-1796126298254-1732200.log`. Traced reason the condition cannot break in design-prep: sites without an open entry in the last cycle are unreachable in the site loop because `affectedSites(ledger)` (the loop's inclusion gate) already excludes them, so `openCycleSite` and the broken shortcut agree on every reachable input. The per-member necessity of `openCycleSite` is instead proven at the verify-rendered-review boundary where closed peers do reach the map: B5. Recorded per the D-note rule; no violation exists to demonstrate here.
- B4 (stamp rebinds with the open cycle id): red as predicted — the rebind case. Log: `implementation/check-break-b4-1796126317665-1733802.log`.
- B5 (every member reads the first member's open cycle id instead of its own — adaptation of the planned break, since the planned `mergeSites` variant is untestable: the locked tests call `mergeVarietyFindings` directly with the map already built, so the defect must live in the function's per-member reading, which is the same defect class K4.1 names): red as predicted — the no-open-cycle peer in O4.4 wrongly held through the shared id. Log: `implementation/check-break-b5-1796126329705-1737272.log`.
- B6 (compare keys regardless of presence in the spec): red as predicted — the absent-key stand-down case. Log: `implementation/check-break-b6-1796126340886-1739939.log`.
- B7 (drop the revision equality gate): red as predicted — the revision stand-down case. Log: `implementation/check-break-b7-1796126349359-1740725.log`.
- B8 (holdsAllowance degenerates to a count-only copy): red as predicted — O4.1, O4.2, O4.3. Log: `implementation/check-break-b8-1796126356228-1742047.log`.

2026-12-01, implement A. Implementation-only constraint found, refining D5 without changing it: the plan's `holdsAllowance` delegation alone cannot produce the locked criterion-4 outcomes, because the base pair-routing filter (`repaired = any member not holding`) blocks any non-holding member whatever the hold kind — a walk-holder's spend suppression must live in the routing itself, inside U3's owned surface. The implementation keeps the base poison semantics (an in-map non-holder blocks the pair) and adds exactly the walk re-scoping: the poison is lifted only when a member holds *through the walk rule* (not by count), and poisoning blocks every non-holding member, not only the walk-spent one. A first worker revision poisoned only same-cycle spenders, which silently inverted the unpinned no-walk mixed-pair behavior (a count-spent member beside a count-fresh one); A corrected it to in-map non-holder semantics before landing, preserving base behavior for every no-cycle shape. All 5 criterion cases and all 27 pre-existing cases in the file pass on the landed version.

2026-12-01, implement A. Model-choice reading recorded per the implement rule: brief criteria 5 and 8 are `(B)` review-verified in the brief itself; no gate or number in this leaf decides a model's choice, so nothing else is read as a choice and no case was dropped.
