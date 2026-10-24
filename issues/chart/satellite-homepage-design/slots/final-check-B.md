# Slot B: remaining final-shape disagreements

Draft paths are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fe0d0677-3e57-489f-a040-f5c46cf4ebcb/scratchpad/handoff/satellite-homepage-design/`.

## B1. Moving the spine to a dependent leaf does not satisfy the stage-owner rule

**Lines:** `home-display-copy/design.md:70`, `design-render-path/design.md:120`, `homepage-design-route/design.md:110`, `network-variety-review/design.md:85`; `forks/split.md:41`.

The correction removes false stand-in proof, but also removes every product owner's spine criterion. The table still names those leaves as the stage writers/consumers. Assigning final integration to a later leaf does not change that ownership. This is not yet the regrouping needed to meet both rules.

**Evidence:** `/home/ivan/.claude/skills/chart-issues/assets/shapes.md:355` explicitly requires each stage-owning leaf to have a done-criterion placing its stage in the spine and refuses one without it. The shared tables still identify the separate stage owners, for example `home-display-copy/design.md:74` through `:78`.

**Replacement:** “Regroup the chain-owning product work and its recorded spine completion into ownership that can finish together, or provide the recordings/spine as actual prerequisites to the stage owners. Each stage-owning leaf retains its required spine done-criterion. A downstream recording leaf does not retroactively complete an earlier leaf's missing criterion.” Remove the `(A,B)` attribution from the current exemption, which B has not accepted.

## B4. Saved-font delivery still conflicts with retained inner-page profile checks

**Lines:** `design-render-path/design.md:152`, `:154`; `brief.md:46` through `:49`.

The profile correction now says inner pages keep drawn-profile expectations, but font delivery still copies saved fonts **instead of** the profile fonts. A design may choose families absent from the drawn profile. Inner pages then reference profile families whose files are no longer delivered, despite being required to retain their current behavior.

**Evidence:** Existing profile faces are resolved, passed into stylesheet generation, and copied at `.claude/skills/dev-render-satellite/scripts/site-dist.ts:795`, `:803`, `:905`. Profile CSS assigns the drawn families to body/headings at `.claude/skills/dev-render-satellite/templates/styles.ts:128`, `:145`. The retained gate expects those profile families for inner pages at `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:314`, `:329`.

**Replacement:** “Deliver saved-design faces for the designed homepage and retain the profile faces required by inner pages. Scope homepage font/style overrides to their intended pages. A designed site with font families different from its profile passes both its homepage expectations and the retained inner-page checks, with all referenced font files delivered.” Add this mixed-font result to the renderer criterion rather than leaving it implicit.

## B8. Target-size acceptance was narrowed by A, not by the operator

**Lines:** `homepage-chain-recording/design.md:81`, `network-variety-review/design.md:80`; `forks/cost-budget.md:31`.

The correction describes size-two proof as “narrowed at the handoff review,” but the cited paragraph is explicitly A's autopilot answer. The operator's limit of one paid test establishes the spend authorization. It does not itself change the 10-site target or waive the standing target-size acceptance rule. Reporting the limitation remains insufficient to claim that rule is met.

**Evidence:** Standing design's group-size rule at `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:18` requires a known-acceptable and known-unacceptable case at target size. Shapes, “Preflight and validation” (`:353`), requires narrowing an unachievable criterion with the operator at handoff. The approval recorded in `homepage-chain-recording/readiness.yaml:7` names the two-site run, not a narrowed delivery scope.

**Replacement:** “The two-site run is authorized, but target-size acceptance remains unresolved. Before handoff, record the operator's explicit narrowed acceptance scope or a covering approval for the required target-size proof. Until then, do not describe B8 as resolved or the target-size rule as satisfied.”

## N1. The planted copied palette fails the unchanged audit before visual review

**Lines:** `homepage-chain-recording/brief.md:10` through `:12`; `design.md:108`.

Rebinding site-1's saved design to site-2's copy also retains the manifest palette. Both sites then emit identical tokens, so the existing design-system uniqueness audit fails. The correction therefore creates a negative case that can stop the production build before the intended model variety verdict. Continuing while that unrelated product gate fails would not establish the claimed passing chain.

**Evidence:** The renderer writes the saved palette per `design-render-path/design.md:151`. The audit defines design identity from the token hash at `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:634` and fails equal identities at `:1923`, `:1929`. The render runner treats a failed network comparison as a failed build at `.claude/skills/dev-render-satellite/scripts/render-sites.ts:742`. D17 retains these checks unchanged at `issues/chart/satellite-homepage-design/forks/variety-gate.md:39`.

**Replacement:** “Construct the hand-written look-alike input on the same two sites so it passes the unchanged deterministic build/audit gates while remaining visually alike. Keep its functional inputs and token identity distinct, and retain the exact negative input as evidence. If no such input reaches visual review through the existing gates, stop and report the incompatible prerequisite instead of bypassing a gate or counting a diagnostic continuation as passing proof.”

## N2. Repair output must be rebuilt and recaptured before the positive re-review

**Lines:** `homepage-chain-recording/brief.md:13`, `:14`, `:39` through `:45`; `design.md:108`.

The new round sequence goes from site-2's design repair directly to re-review. The design route writes saved source. Re-review must see a new rendered build and captures, not the planted page's old evidence. The five-stage table also does not say how the negative review and repaired positive review are both replayed against their corresponding real inputs. Merely covering both sites is not the known-acceptable result the design claims.

**Evidence:** `homepage-design-route/design.md:128` makes repair reuse the source-writing default route. Existing rendered repair explicitly rebuilds and recaptures before re-judgment at `.claude/skills/test-audit-design-impeccable/subroutines/repairs/rendered-satellite-repair.md:28`, `:40`. Current review verifies capture/build identity and profile evidence, including `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:195`, `:715`. Standing design requires recorded stages to run through their real consumers on current inputs.

**Replacement:** “After the negative review, run the real verify consumer to issue site-2's repair request. Record the repair output, then rebuild and audit through the production renderer and recapture both current homepages before re-review. The re-review must clear the planted pair and the real gate must accept the repaired build. Preserve and replay the negative and repaired sequences in order, with their exact design, build, capture, findings, and repair inputs. No extra paid launch or replacement recording is permitted outside the grant.”
