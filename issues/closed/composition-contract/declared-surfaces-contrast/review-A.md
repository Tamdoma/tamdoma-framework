# Review A: declared-surfaces-contrast

Base: `148482e13f14200191a612a986f774c62574cf7c` — reviewed head: `0b75bcc67` (7 commits)

Verification evidence observed: `hooks:parity` 23/23, `contracts:verify` ok, `hooks:selftest` 2291/2291, `test:e2e:declared-surfaces` 5/5, `measure-text-contrast.ts --self-test` 14/14, satellite suite green (report.md). Spot-verified in the worktree: composition-checks.js Check-3 block deleted cleanly; recorded composer output exercises inherit/declared/component_owned; blueprint TCM rows parse via contracts:verify; satellite paths untouched by the diff (0 files under test-audit-satellite-network/dev-render-satellite/semantic-carrier-contract); `.claude/docs` and `.claude/agents` carry no `bg-surface` text — human-doc line in plan holds.

## Fix

**F1 — mockup pipeline still teaches the closed surface trio.**
Files: `.claude/skills/design-create-mockup/kit/contracts.md:29` ("Surface colors | base, card, elevated"), `kit/pattern-mockup-template.html:49-53` (tailwind config map binds `surface.base/card/elevated` token paths) and `:145` (`<body class="bg-surface-base">`), `subroutines/phases/whole-skill-page-mockups.md:146` ("Surface colors (base, card, elevated)").
Source: a real design-system run — the recorded `design-system` output in this leaf declares `canvas/paper/ink/hero`, not base/card/elevated; that tokens.yaml is exactly what `design-create-mockup` prep reads via `design_system_path`.
Consequence today: mockup prep reads a contract requiring keys the new vocabulary does not emit, and the template's `tailwind.config` surface map + `bg-surface-base` body class target names that may not exist — token substitution either leaves `[tokens.semantic.colors.light.surface.base]` literals or invents values, so the approved design's surfaces render wrong or unresolved in the client-facing mockup, upstream of every downstream composition surface.
Criterion/gap: brief 1 (declared backgrounds must flow end to end) and the leaf's "update every doc the diff makes stale" — the diff changed the vocabulary contract these three files assert. Live listing trace: `grep -rn "base, card, elevated|surface\.base|surface\.card|surface\.elevated" .claude/skills/` hits only these three files outside touched/satellite/test paths.

## Nits

**N1 — flat 4.5:1 on all five roles per declared background at token time.** `verify-token-contrast.ts` `verifySchemePairs` rejects any declared pair under 4.5:1, including roles a design might use only at large sizes (WCAG-legal 3:1). Design says "Token pairs are not held to universal 4.5:1 before rendering" — the worker read "only pairs the design uses are checked" as declared-pair AA. Defensible, and the recorded run passes under it. Deferred: no design has yet needed a sub-4.5 declared pair for a large-text-only role. Promotion evidence: a real design-system run halted on a WCAG-legal pair.

**N2 — collector ignores a background painted on `<html>`.** `collectPageEvidence`/`resolveBackground` walks ancestors stopping below `documentElement`, then defaults the base to white. An Astro build styling `html`/`background` on the root element would misclassify. Deferred: the leaf's own templates paint `body`; promotion evidence is a real built page whose root element carries the background.

**N3 — `SEED_MISSING_OUTPUT` refusal unexercised.** The seed script exits 1 when a recorded output is absent, but no spec flips it (U7 report, unverified-criterion note). Promotion evidence: a missing recording producing a silent or confusing failure.

**N4 — dark-scheme detection is a text heuristic.** `emittedSchemes` greps all `.css`/`.html` for `prefers-color-scheme: dark`; a page mentioning the literal string in content or a code sample would add a dark pass. Deferred: benign extra coverage, not a false pass; promotion evidence: a real page text-triggering dark measurement.

**N5 — recordings use `theme_mode: light`** so the e2e site's dark-emission branch is unexercised; dark measurement is proven only by the synthetic `--self-test` fixture. Promotion evidence: a theme_mode=both fixture site.

## Verdict

`fix` — F1 blocks; nits recorded for the repair pass to leave or absorb.

Last operation and phase result are emitted by the caller.

---

## 2026-10-08 — Re-review after repair (slot A)

Base: `e077b26b850e1f83bc53cf3be1a7e827193283c1` — reviewed head: `ec94b2ee7` (20 leaf commits). Prior reviewed head: `0b75bcc67`. Repair diff inspected: B fixes (`163d1be5d`..`6e5abc636`: token gate, root background, ancestor opacity, mockup trio) plus operator fixes (`341fcfcea` coverage regen, `7e7ab04fd` scan timeout 120s, `7bb4204dd` checksums, `ec94b2ee7` trailer). Upstream rebase changes excluded (not leaf scope). Did not read peer's current review.

No AREA.md in diff, so no area path listing required. Started from changed behavior: token stamping now validates resolvability only (color-system.md:64 explicitly defers thresholds to rendered measurement); collector includes html and checks opacity across full chain (subroutine promise now delivered); mockup consumes declared names end to end. No documented behavior contradicts the code.

Prior findings:
- F1 (mockup trio): FIXED by `6e5abc636`. Contracts, template, and page-mockups instructions all use declared names with role bindings; body uses selected declared surface. Grep confirms zero `base, card, elevated` refs in skills outside test/fixture/recordings. `test:mockup-refine` passes.
- N1 (flat 4.5): ABSORBED by token-gate fix. Universal gate removed, invalid-color boundary kept, docs align. No longer a concern.
- N2 (html bg): ABSORBED by root-background fix. Walk includes html, self-test passes. No longer a concern.
- N3 (seed refusal), N4 (scheme heuristic), N5 (light-only e2e): remain deferred. No promoting evidence observed in this pass (e2e still light-only by recorded mode, no missing-output failure, no text-triggered dark). B recorded lessons; A holds no active Nits.

New changes reviewed: scan-timeout bump cites observed 5166/5413ms reds under load with repo precedent, scan content unchanged; coverage regen adds the new subroutine entry via generator, trailer supplied. Both correct, no defects. No new Fixes introduced by repairs.

Verification: `hooks:parity` 23/23, `test:token-contrast` 2/2, `test:mockup-refine` pass (rerun this pass). Full evidence reused from slot-A check.fix entry 3 on same head (no code change since): `contracts:verify` ok, `hooks:selftest` 2370/0, measure self-test 16/16, composition/canonical/local-business/ecommerce/sb-arch green, satellites green (render 145/145, fixture-network 352/0), e2e 5/5, `framework:verify` exit 0 (2119s, fast 175s, core 1944s, cf-workers-deploy 346/346). No checks rerun beyond spot verification (no code change, evidence current, no specific concern).

Verdict: `ready` — no Fixes, no active Nits.

---

## 2026-10-08 — Re-review after M2 repair (slot A)

Base: `bed02c4ef48c1bcdc20bb47d4d78b91d0b63e118` — reviewed head: `be569c84a` (repair `a0602dbf1` + trailer-only `be569c84a`). Prior A-reviewed head: `ec94b2ee7`. Inspected only the M2 repair range from merge-resolved head `b6479b868`: 9 fixture files + checksums, no production code, checker, or test assertion changed. Upstream rebase content excluded (not leaf scope). Did not read peer's current review.

No AREA.md in repair diff, so no area path listing required. Changed behavior is test evidence only: the shape-inline receipt now binds the integrated component skill tree. No documented runtime behavior changed by this repair.

M2 repair verification (all observed this pass): all 12 fixture files byte-identical to raw run dir `.temp/shape-inline-trace/b6479b8-20261008T142647Z/` (cmp clean on every file). Receipt records live source `b6479b868`, skill tree `7809c72` matching HEAD tree, captured 2026-10-08T14:26:47Z, Claude 2.1.294, full `claude -p` argv, 5 expected samples, 5 shape manifests, 1 inventory write, child tier opus-5-5/medium. Checker CLI exits 0 with pass. Suite `check-shape-inline-trace.test.ts` 9/9 (committed replay green, fresh-checkout and all negatives green). No hand-patch, no checker weakening, no relabel — genuine live capture per M2 requirement.

Prior findings: F1 (mockup trio) fix intact (template still carries declared-name bindings); token-gate deferral intact (color-system still states no universal token-time 4.5:1); root-background and ancestor-opacity collector fixes intact (opacity pre-check present). N1/N2 remain absorbed. N3/N4/N5 remain deferred with no promoting evidence observed; A holds no active Nits.

Checks rerun this pass (repair touches test fixtures, so targeted rerun justified): checker CLI exit 0, shape-inline suite 9/9. Full same-head evidence reused from slot-A check.fix entry 4 (no code change since): parity 23/23, contracts ok, selftest 2519/0, token/composition/canonical/measure/mockup/LB/ecommerce/sb-arch green, satellites green (render 145/145), e2e 5/5. No further rerun needed.

Verdict: `ready` — M2 genuinely repaired, no new Fixes, no active Nits.

---

## 2026-10-08 — Re-review after M3/M4 flake resolution (slot A)

Base: `41e7a1ce7cc01d944fa2140e161702a3141c4be1` — reviewed head: `ee8ff248e21b44e772d03b1b0a803bccf0d71283` (no new commits; rebase + flake rerun). Prior A-reviewed head: `be569c84a`. Inspected the rebase conflict resolutions in leaf-owned composition instructions and the M3/M4 evidence. No repair diff beyond the rebase (fix required no code change). Did not read peer's current review.

No AREA.md in leaf conflict-resolved files, so no area path listing required. No documented runtime behavior changed by this fix (no commits).

Rebase resolution verification (observed this pass): `design-create-compositions/kit/contracts.md` carries upstream candidate bindings (rule 21, binding docs :225, required `binding` on content sections) with leaf three-state contract intact (:45, :81 `component_owned`/inherit/declared-name) and zero parity refs (no `BACKGROUND_PARITY`, no rule 20). Page/template composition and validator merged consistently per B's recorded resolution. `test:composition-rules` PASS and `test:token-contrast` 2/2 in the green framework rerun confirm criteria hold through the merge.

M3/M4 verification: leaf diff vs base contains no satellite or cf-workers-deploy files (confirmed in fix pass). Base `framework:verify` core green (audit Done 0 FAILs, cf Done, core Done 441s); base exit 1 is solely the temp-worktree root-state-guard artifact, which does not explain leaf M3/M4 — no red-on-base. Isolated `test:audit-satellite-network` passes on leaf HEAD (M3 only under parallel load). Leaf `framework:verify` rerun exit 0 in 587s (audit 0 FAILs, cf 348/348, core Done 405s). Logs: `checkfix-A-M3M4-evidence/base-framework-verify.log`, `leaf-framework-verify-rerun.log`, results JSONs. Flake diagnosis sound; no code fix warranted.

Prior findings: all Fixes remain repaired through the rebase (composition, token, collector, mockup, M2 receipt all green in rerun). N3/N4/N5 remain deferred with no promoting evidence; A holds no active Nits.

Checks: rerun none beyond inspection (no code change; same-head green framework run + e2e 5/5 + measure 16/16 from fix pass are current). No new Fixes.

Verdict: `ready` — rebase resolutions correct, M3/M4 resolved without code change, no active Nits.
