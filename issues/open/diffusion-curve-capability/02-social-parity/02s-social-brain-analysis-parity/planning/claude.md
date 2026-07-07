# Position

The seed diagnoses this correctly and the grill locked the right shape. This is a **parity-restoration** issue, not a feature: the four-brain page render model already demands a WHO/social answer (`report-structure.md` §11/§15), but no analysis-side stage produces one and no verifier checks for one, so the fourth gate is fed brand-supply only. The fix is to make `social` a first-class analysis layer across the whole tag→mine→resolve→render→verify chain, and — critically — to lock it in with a deterministic fixture so the verification blindness that let this ship cannot recur.

The single most important design constraint is the pack's **ownership-seam law**: the brain-layer model has exactly one owner and every other doc references it rather than restating it (`.claude/skills/_shared/libraries/journey-strategy-methodology.md` lines 36–43). `social` must therefore be *defined once* in `resonance-model.md` — the tag owner — and every other surface (substrate pillar 3, ledger 7g, the R0 call-sites, `keyword-opportunity.md`, the report specs, the skill subroutines) must reference that definition, never re-define the layer. A fix that re-explains "what social means" in five files would itself violate the DRY contract that makes this pack maintainable (`.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md` §7 defers to a single canonical owner the same way).

I endorse **full closure** (the locked fork-1 answer). The rejected "doctrine + verifier only" option is genuinely simpler, but it fails the issue's own thesis: `test-audit-journey-strategy` is the executor, and if its subroutines still say "tag old/limbic/new" the next run reproduces the WHO gap regardless of what the library docs say (`.claude/skills/test-audit-journey-strategy/subroutines/r0/synthesize-substrate.md`, `.../report/build-report.md`). The doctrine docs are knowledge; the skill is what actually runs.

# Recommended Direction

Execute as a **single ordered cascade, owner-first**, so every downstream edit references an already-changed authority:

1. **Define `social` once** in `resonance-model.md`: add it to the tagging rubric (line 44) and state its identity (Personal Trust / WHO gate, social brain mPFC/TPJ, render-fourth per §11). Add one explicit sentence separating the two models: the ordering law stays `old → limbic → new`; `social` is a fourth *trust gate*, not a fourth *ordering stage* — and state its surfacing priority (it does not displace "surface old + limbic as primary fuel"; it is captured whenever WHO-shaped evidence exists) (`.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md` lines 44–47, 52).
2. **Document the parity contract** in `journey-strategy-methodology.md` (lines 64–65): the four-brain page gates map onto analysis layers old/limbic/new/social, and a render-demanded gate *requires* an analysis-side producer + a verifier. This is the systemic rule the whole issue turns on; it belongs in the spine, stated once.
3. **Extend the substrate** (`audience-concept-substrate.md`): pillar 3 gains the personal-trust layer alongside old-brain fears / limbic aspirations / neocortex criteria (line 45); ledger 7g splits old-brain safety objections from WHO-shaped objections (lines 69, 180); the pipeline tag step (§3 line 118) and corpus `brain-layer` field (§9 line 221) admit `social`; the harvest map psychology row + a trust-ledger social signal name the social-trust method.
4. **Propagate to the R0 call-sites** by reference: `input-distillation.md` (lines 20, 33, 59), `recon.md` (lines 41, 52, 60, 73), `harvest-to-saturation.md` (line 43), `keyword-opportunity.md` (lines 34–41, add the `social` row), and name social-trust vocabulary as an explicit mining target in `voc-mining.md` (source table + "What to extract"). Each edit *links* to the owner definition; none restates it.
5. **Extend the report spec** (`report-structure.md`): §3 "Old + limbic" → "Old + limbic + social where evidenced" with the WHO-layer row (line 20); §4 persona gains the personal-trust face of each fear beside the old-brain fear column (line 21). Confirm §11/§15 consume unchanged.
6. **Close the executor** (`test-audit-journey-strategy` subroutines): mine/tag in `synthesize-substrate.md` + `sweep-signals.md`, accept the tag in `recon-category.md` + `extract-keywords.md`, render §3/§4 in `build-report.md`, and confirm `build-identity.md`'s brand-side WHO answer is now falsifiable against the audience layer.
7. **Close the verifier hole last** (`test-verify` `report-coverage`): a prompt-native subroutine that demands §3/§4 social whenever §11/§15 render WHO, plus one thin deterministic fail-fixture + pass-fixture reusing the existing `kit/fixtures/<scope>/{pass,fail}/case.json` + `scripts/verify-*-fixtures.ts` pattern (`.claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts` is the shape to mirror). This is the anti-regression keystone — do it last so the fixtures assert the final shape.

The re-classification instruction (locked fork 4) is a DRY win, not a cost: the live run already *had* the social content (the account-layer/neglect fear) mis-filed as old-brain, so the method should say "re-file mis-filed personal-trust content into the social layer," which reshapes existing rows rather than duplicating them.

# Risks

- **Ownership drift (highest).** The biggest failure mode is defining `social` in more than one place. If the substrate or a subroutine re-explains the layer instead of linking to `resonance-model.md`, the pack grows a second source of truth and the next divergence is inevitable. Mitigation: owner-first sequencing + a synthesis check that every non-owner edit references, never redefines.
- **Surfacing-priority ambiguity.** `resonance-model.md` currently says "surface old + limbic as PRIMARY fuel; keep new as supporting" (line 47). Adding a fourth tag without stating where it sits in surfacing priority leaves analysts guessing. Must be stated explicitly in step 1.
- **Full-peer noise on the keyword table (accepted).** Search-keyword intent rarely carries social-trust shape; the `social` row in `keyword-opportunity.md` will fire on a narrow band (founder-name / "who runs X" / reputation-check queries). Operator locked full-peer for vocabulary uniformity — I accept it but flag that its row must name that narrow intent band so it is not mistaken for a common intent class.
- **Verifier over-build.** The operator said "do not overcomplicate." The temptation is a rich coverage engine; the correct scope is one fail-fixture + one pass-fixture on the existing runner. A fixture that asserts "§11/§15 render WHO ⇒ §3/§4 must carry a social row" is enough to make the exact shipped gap fail.
- **Honesty-label regression.** The social layer must be expressible at founder-hypothesis / analyst-inference / `VOC-verify` strength for zero-VOC clients (seed evidence). If any edit implies the layer requires captured VOC to exist, it re-breaks the honesty posture. Gate *hardening* on VOC, never *existence*.
- **Scope creep into the render model.** `three-brain-blueprint.md` is correct and out of scope; the ordering law is out of scope. The cascade must not "tidy" either while passing through.

# Simpler Alternative

The honest simpler alternative is the rejected fork-1 option: **doctrine docs + verifier only**, leaving the `test-audit-journey-strategy` subroutines to inherit the vocabulary at runtime by reading the updated libraries. It is a materially smaller diff. I do **not** recommend it, because the subroutines are the executor and several of them restate tagging instructions inline rather than deferring to the libraries (`.claude/skills/test-audit-journey-strategy/subroutines/r0/synthesize-substrate.md`) — so "inherit at runtime" is not guaranteed, and a doctrine-only fix would leave the exact gap the issue exists to close still reproducible on the next run. The genuinely valuable simplification lives *inside* the chosen path: keep the verifier to two fixtures, and re-classify existing rows instead of adding parallel ones.

# Checklist

- [ ] **Owner:** `resonance-model.md` — add `social` to the tagging rubric; define it once (WHO/Personal-Trust, render-fourth); state ordering-law-unchanged and surfacing priority.
- [ ] **Spine:** `journey-strategy-methodology.md` — add the four-gate→four-layer parity contract to the canonical-terms table.
- [ ] **Substrate:** `audience-concept-substrate.md` — pillar 3 personal-trust layer; ledger 7g split; pipeline tag step + corpus `brain-layer` field admit `social`; harvest map social signal.
- [ ] **R0 call-sites (by reference):** `input-distillation.md`, `recon.md`, `harvest-to-saturation.md` admit `social`; `keyword-opportunity.md` gains a `social` intent row naming its narrow band.
- [ ] **VOC:** `voc-mining.md` names social-trust vocabulary targets (who-works-on-my-account, founder-checking, faceless-vendor fear, account-layer complaints).
- [ ] **Report spec:** `report-structure.md` §3 → "+ social where evidenced" with the WHO row; §4 persona gains the personal-trust face; confirm §11/§15 unchanged.
- [ ] **Executor:** `test-audit-journey-strategy` subroutines mine/tag/resolve/render/hand-off the fourth layer (`synthesize-substrate`, `sweep-signals`, `recon-category`, `extract-keywords`, `build-report`, `build-identity`).
- [ ] **Verifier:** `test-verify` `report-coverage` subroutine + one deterministic fail-fixture + one pass-fixture, reusing the existing fixture runner; fail condition = §11/§15 WHO rendered but §3/§4 social absent.
- [ ] **Cross-cutting:** re-classification instruction wherever tagging existing material is described; honest evidence-strength labels usable at zero-VOC; ordering law + `three-brain-blueprint.md` untouched; banned-word lint still passes on every edited doc.
- [ ] **Verification:** run the new `report-coverage` fixtures (fail-case fails, pass-case passes); re-read §11/§15 to confirm no consumption change; confirm no second definition of `social` exists anywhere but `resonance-model.md`.

## Rebuttal Addendum

Pending rebuttal against Codex's independent position.

## Addendum Log

- 2026-07-07 — Independent planning position written after the grill sharpened `plan.md`. Grounded in the live persuasion-doctrine, substrate, R0-method, report-structure, `test-audit-journey-strategy`, and `test-verify` surfaces.
