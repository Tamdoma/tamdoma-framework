# Map A: website-run-defects

Base: main at 8d4c2ad14. Two verification passes against the live tree (one over A24, A25, A47-A107; one over the eight standalone reports).

## 1. Classification

FIXED on main (drop, nothing to hand off): A50 (browser-policy approves the browser-core entry), A56, A60 (deliverable_dir required by handoff-contract-slim), A63, A65, A75, A77 (`.claude/hooks/scripts/validate-handoff.ts` exists), A83 (manifest loader runs in `test-input-manifest-vocabulary.ts:414-427`), F30 derivable inputs, F34 enum values, F35 path_class, F38 halt itself.

OWNED by an open skill-lane-rebuild leaf (exclude, do not duplicate): A62 and A103 (repair units, batch-skills + make-repair-handoffs.sh), A66 and A86 (make-batch-handoffs.sh, batch-scripts landed; wiring is batch-skills), A67 (design-compose-batch contract, batch-skills), A68 (blueprint-phase-split `repairs_with`), A73 batch size (batch-skills sets 8 everywhere), A76 (two-turn worker, batch-skills), A79 (agent-lane-removal).

LANE-DEAD: none. Pending-log rule, declared-output window and phase-sequence hook survive on the Skill lane.

OPEN (41 A-items + 8 reports), grouped by the file family that changes:

G1 humanizer-validator and render-ready constants: A24 blockquote paragraph kind, A25 conventional-title exemptions derived from IA standard pages instead of the hand list.
G2 mockup coverage library and design-create-mockup: A47 five library fixes plus fixtures, A48 stdout summary and deliverable-path report, A49 mockup skill runs the gate itself, A52 reference is a constraint, A53 reference_site_path/reference_url inputs, A54 map every reference section.
G3 browser-core: A55 port file or `--port` (only CDP_PORT_FILE env today).
G4 hook state: A57 kill clears window and pending entry, A87 in-flight forks exempt, A78 partial Read must not clear (posttool-read matches on path only), A84 DONE-log collision error, A59 sanctioned phase-skip transition.
G5 manifest lint: A64 reject `type: object` required inputs (four live offenders in prep subroutines), A71 subroutine-required vs skill-optional conflict, A98 runner input keys checked against manifest.
G6 impeccable audit: A61/A81 pass 2 never produces a finding, still HALTs by contract.
G7 design-create-compositions: A69 framing props bound not literal, A70 ends-on-CTA and one-geo-surface rules, A74 orphan-section gate, A89 Gate 6 background parity ERROR not WARN.
G8 design-create-design-system: A85 surface_foreground gate in brand-tokens, A95 targeted run re-runs contrast gate.
G9 design-create-components: A58 sampling per stem not per page (route half already fixed).
G10 dev-build-astro: A72 shared-data prepass, A82 deterministic family extraction script, A88 brand assets copied and nav logo path, A90 batch-assignments lane named, A91 hero required fields per page type, A92 site-chrome.json owned by prep, A96 slug joins and unrendered-keys list (lands in the new assemble-batch skill), A100 kit section-content.ts reader, A104 phase YAML owns JSON-LD, robots.txt, 404 rule, A105 BaseLayout noIndex suppresses canonical and og:url, A106 CSP posture decided once in analytics apply-config, A107 deployment-intake writes deploy-accounts.yaml before build phases.
G11 test-verify: A93 marker check in component-coverage (build half fixed), A101 render-coverage census over every route, A102 meta plan summary scripted.
G12 shared runners: A97 one artifact-root resolver plus rooted fixture, A99 runners never write reports to log_path (image-slot-coverage and mockup-paragraph-coverage both do).
G13 analytics config: A94 spa_mode read from astro config (today `tracking.spa_mode` is an analyze-requirements input).
G14 defaults: A51 install-wide model/effort default, A80 per-skill effort medians in collect-analytics.sh. Values already unified by skill-frontmatter-sweep (72 files pin `effort: medium`).

Reports: R1 component-slot-coverage (section-shape-contract.ts:123-131 hero requires heading only; add eyebrow/subheadline and a fixture; gate composition-coverage). R2+R3 annotation leaks (markdown-leak-walker LEAK_PATTERNS lacks html-comment and lexeme rules; one leaf, fixtures under scripts/fixtures/markdown-leak; the `--` to em-dash item is not actionable). R4 sanctioned-canon-invisibility (only per-skill waivers exist; needs a per-workspace register, resolver, consumption in test-verify and composition-coverage, precedence text in orchestrator/verification.md). R5 press-release-playbook (no skill or library exists; raw material seeking a home). R6 wireframe traceability (gate lives only in the fixture script; contracts.md:127-128 single stem per template; extract a real verify script with manifest as authority and multiple stems). R7 detector-rendition-blindness (no coverage_basis in the verdict shape). R8 script-firing-unverified (14 static gates, zero runtime; add a script-execution gate through browser-core asserting `window.google_tag_manager[<id>]` and a completed gtm.js request, no-op when analytics-config declares nothing).

## 2. Material forks

MF1 D12 coverage unit: sentence for mockup coverage, paragraph for the render census. Recommend that split.
MF2 pass 2 of the impeccable audit: delete vs keep and stop halting. Recommend delete; a check that always halts and never produces a finding is pure cost.
MF3 sanctioned register: generalize the existing impeccable-exceptions per-workspace pattern into one shared file read by every verify-class gate, entries written by hand at operator direction, effect is downgrade to WARN with the entry cited, never suppress. Recommend that shape as a leaf, not another chart.
MF4 press release: library under write-content vs new write-* skill vs drop. Recommend library.
MF5 A51/A80: install-wide default vs keep the unified per-file pins. Recommend drop A51 and A80. contracts-verify requires the pin, the values are uniform, and an injector default is skill-injection territory.
MF6 framing props (A69): dataSource projection, no literal escape. Recommend projection.
MF7 A82: deterministic script per template family, agents only for CUSTOM pages. Recommend script.
MF8 A59: handoff-level `skipped_phases` record, no new workflow state. Recommend record.
MF9 pending-log (A57, A87, A78): one hook change, kill-clear plus in-flight exemption plus path-and-full-read rule.
MF10 F40: producers own the outputs in phase YAML (page-assembly-finalize for JSON-LD, robots.txt, 404), no prose contract.
MF11 spa_mode (A94): derive from astro.config at analyze-requirements, drop the operator input.

## 3. Pitfalls

P1 dev-build-astro leaves must wait for batch-skills so they write against the new assemble-batch skill, not the deleted batch subroutines.
P2 hook leaves (G4, G5, G12) touch files hook-test-consolidation is moving; land tests inside the same leaf, blocked-by the consolidation leaf that owns the test folder.
P3 A99 recurs in every runner that takes log_path; fix the report-emitter contract once, not per runner.
P4 A25 needs the derivation rule, not a `terms` row.
P5 The intake's A105-A107 were charted by the classifier as part of F40 territory and are open.

## 4. Proposed split

Issue website-verify-gates: leaves mockup-coverage-library (G2 minus reference items), annotation-leak-rules (R2+R3), render-census-and-meta (A100-A102), slot-and-hero-fields (R1+A91), wireframe-traceability-script (R6), script-execution-gate (R8), coverage-basis-verdict (R7).
Issue website-build-contracts (blocked-by batch-skills): leaves astro-prep-and-extraction (A72, A82, A88, A90, A92), astro-assembly-and-seo (A93 build half, A96, A104-A107, A94), compositions-rules (G7), components-stem-sampling (A58).
Issue design-system-gates: leaves token-gates (A85, A95), impeccable-pass-two (A61/A81).
Issue hook-ergonomics: leaves pending-log-semantics (G4 minus A59, plus A84), phase-skip-record (A59), manifest-lint (G5), runner-paths (G12).
Issue verification-semantics: leaves sanctioned-register (R4).
Issue content-authoring: leaves mockup-reference-contract (A52-A54), humanizer-exemptions (G1), press-release-library (R5), browser-port (A55).
