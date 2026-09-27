# Design: rendered-variant-review

## Binding decisions, verbatim

### forks/pre-selection-review.md · P1-A
Operator 2026-09-23: "1a | 2a | 3b"

- P1-A: content verify, file count and the structural motion-coverage CLI stay. The existing impeccable audit phase becomes the rendered functional review of all 3 variants at desktop and mobile on the agreed browser floor: copy visible, brand facts used, fonts rendered, assets loaded, readable layout, real contrast, keyboard/touch and CTAs working, signature motion running, reduced motion and failed JS leaving content visible. Taste rules report as advisory. Taste and engine greps are removed. No browser means missing evidence, never a pass. Evidence is tied to the tested files by the publish.json hashes. Foreclosed: split ownership (B), source checks only (C).

### forks/pre-selection-review.md · P2-A
Operator 2026-09-23: "1a | 2a | 3b"

- P2-A: the same reviewer compares the 3 rendered pages and briefs on structure, type, color use, imagery and motion and names concrete overlaps. A converged variant gets one revised brief and one isolated rebuild with the named overlap, never sibling HTML, then a recheck. Persistent convergence stops for the operator. No thresholds or quotas. Client colors, fonts and re-skin structure are legitimate overlap. Foreclosed: advisory only (B), loop until distinct (C).

### forks/pre-selection-review.md · P3-B
Operator 2026-09-23: "1a | 2a | 3b"

- P3-B: no served smoke test on the live Lens host. Lens behavior is checked locally in an environment that mimics the Lens prefix and widget, and the connector's existing gallery identity check is trusted after upload. Accepted limit: real Lens CSP and widget behavior are not proven before the client sees the variants. Foreclosed: post-upload served smoke test (A).

### forks/pre-selection-review.md · Correction (Lens testing dropped)
Operator 2026-09-23: "keep fable review, but remove the tests, forget about lens for now". Clarified by choice: "Lens testing only". Then: "I meant, lens testing only".

- P3-B's local Lens simulation (mimicked Lens prefix and widget) is removed. No Lens-specific check runs before or after upload. Variants still go to the client through Lens, and the Lens-safe output rules stay (relative paths, allowed file types, no custom cursor, scroll lock or preloader).
- P1-A and P2-A are unchanged.

### forks/fable-review.md · V2-A
Operator 2026-09-23: "1a | 2a | 3a | 4a | 5a | 6a | effort chart: | 1a | 2a | Build: | 1a"

- V2-A: add `emulate_media <target> <reduced-motion|none>` and `set_script_enabled <target> <true|false>` to browser-core's control path (next to the existing Emulation overrides in cdp-core.mjs), plus real wheel scrolling if `scroll` does not send wheel events. Foreclosed: source reading as the evidence for those checks.

### forks/fable-review.md · V4-A
Operator 2026-09-23: "1a | 2a | 3a | 4a | 5a | 6a | effort chart: | 1a | 2a | Build: | 1a"

- V4-A: one kit-owned review script on browser-core emits JSON per variant (overflow at 360 and 1440, console errors, request hosts, focus order, contrast pairs, reduced-motion and JS-off visibility, structure signature: section order and per-section layout shape) plus screenshots. The reviewer still judges, and inspects interaction or source where the evidence is not enough (B D2). Shared G1 hard requirements and industry-frame conventions are not repair targets.

### forks/fable-review.md · V5-A
Operator 2026-09-23: "1a | 2a | 3a | 4a | 5a | 6a | effort chart: | 1a | 2a | Build: | 1a"

- V5-A: the repair worker gets its own previous files plus the revised brief, never sibling files. The recheck runs P1 on the rebuilt variant and P2 across all 3.

### forks/operator-guidance.md · Operator addition (industry bounds)
Operator 2026-09-23: "One more thing, when the agent explores freely, it has to explore within industry standards. So it shouldn't be building agency type layouts for a medical aesthetics company, for example."

- Free exploration (including "explore freely") stays inside the client's industry norms. The planner keeps its web research of the industry (`variant-planner.md:97-109`, Step 4). It turns that research into a short industry frame covering what visitors of this industry expect: tone, key sections, trust and booking patterns, and layout types that don't fit (for example agency or portfolio-style experimental layouts for a medical clinic). Every brief follows the frame, and variety happens inside it.
- The frame is researched per job, not taken from a fixed industry table. This keeps the chart's lock ("no hardcoded design") and Q3-A's deletion of the industry-fit table.
- The P2 review treats the frame's shared conventions like G1 hard requirements: sharing them is not a repeat that needs repair.

Excluded here: Q1-A, Q3-A, Q4-A, K1-A, G1-A belong to variant-brief-planner (it writes `hard_requirements` and `industry_frame`). Q2-A, K5-A (rule metadata and the audit severity table) and T1-A belong to design-facts-only. K2-A, K3-A, K4-A, V1-A, V3-A, V6-A, M1-A and M4-A variant-side belong to isolated-variant-workers. M2-A, M3-A and M4-A build parity belong to variant-code-carry. T2-A, T3-A and T4-A belong to client-font-delivery. L1-A's landing checks belong to landing-variant-route. P3-B's local Lens simulation is removed by the Correction and is not built. Lens testing, the post-merge E2E, the Safari tester prerequisite, model and effort pins (`test-audit-design-impeccable/SKILL.md:7-8`) and E1-E6 are excluded. (A)

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation:
- Tests: browser-core unit tests for the new ops. Fixture self-test of the review script in real Chrome. `audit-routes.test.ts` through the real injector. `check-review-summary.ts --self-test` for the summary state rules. A literal `make-repair-handoffs.sh` fixture. `test:lens-connector` fixtures for staging and the evidence check. Taste results are asserted as advisory, never as a block. (B)
- Negative and edge cases: bad op args, no browser available, each P1 failure class, a variant without motion, required shared structure accepted, an isolated repair and its recheck, a second convergence (HALT), a changed asset, a missing summary, a failed review, stale HTML, an empty glob and a refine round with no `final.html`. (B)
- Measured vs judged: the script writes measured fields only. The thinking reviewer writes the P1 and P2 verdicts and the repair state in `summary.json`. (B)
- Refine rounds: publish rounds after round 1 upload the refined `final.html`, which the rendered review never saw (P1-A covers the initial 3 variants). The evidence check records `review: none (refine round)` for them instead of passing vacuously. (B)
- Lens: publish-set staging and the evidence check are local delivery wiring. No Lens test, no Lens simulation and no upload in tests. (A)
- End-to-end artifact: this is a browser flow. The standing design says Playwright, but V2-A and V4-A bind the review to browser-core. The real invocation is `bun run test:variant-review` (browser-core, headless Chrome). JSON and screenshots go to `.temp/homepage-variant-process/rendered-variant-review/`, and the check is the exit code. Playwright is not added here.
- Browser floor: the review runs in Chrome through browser-core and records `browser`. Firefox and Safari are not run (forks/e2e-proof.md Correction 2: browser gaps are fixed as found).
- Human prerequisites: none.
- Secrets: none.

## Leaf architecture
Owned surfaces:
- `.claude/browser-core/scripts/cdp-core.mjs`: Emulation ops near `set_viewport` (1838) and `emulate_device` (1922-1956), `scroll` (1443-1477, unchanged, new `wheel` beside it), arg parsing (2431-2456), the op switch (2093-2221), help text (2480-2520) and `NEEDS_TARGET` (2522).
- `.claude/browser-core/scripts/browser-core.mjs`: adapter op table (~146-166).
- `.claude/browser-core/tests/unit/override-commands.test.mjs`, `.claude/browser-core/tests/unit/scroll.test.mjs`, plus new unit tests.
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`: ops table 35-64.
- New `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`, except the landing measures call site, which landing-variant-route owns. New `kit/scripts/check-review-summary.ts`. New `test/variant-review-fixtures/` and `test/repair-fixtures/`. New `test:variant-review` script in `package.json`. (B)
- `.claude/skills/test-audit-design-impeccable/SKILL.md`: frontmatter (add `routes`, keep 7-8), Execution 59-61, Process step 6 (107) and step 11 (112). New `subroutines/phases/whole-skill-default.md` and `subroutines/phases/rendered-variant-review.md`. Lines 72-82 and steps 3, 5, 9 and 10 belong to design-facts-only. (B)
- New `.claude/hooks/tests/audit-routes.test.ts`. (B)
- `.claude/skills/design-variant-batch/SKILL.md`: the `repairs` key and `reads.repair` in the frontmatter `batch` block (13-20), and the repair sentence of Work Turn 2 (42). (B)
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`: Step 3 88-96, Step 6 126-156, the Validation CDN line (213). Step 6.6 belongs to client-font-delivery. (B)
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`: new Steps 2.5 and 2.6, Step 3 55-60 (`<publish_dir>` is the staged directory), Step 6 79-87. Step 2.9 belongs to client-font-delivery. New `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` and `scripts/check-review-evidence.ts`. Their fixtures run from `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` (`test:lens-connector`, package.json:31). (B)
- `.claude/workspaces/website/blueprints/local-business-website.md`: 71-73. `national-brand-website.md`: 70-72. `ecommerce-website.md`: 70-72.
Interfaces:
- browser-core ops: `emulate_media <target> <reduced-motion|none>`, `set_script_enabled <target> <true|false>`, `wheel <target> <dx> <dy>`.
- Review CLI: `review-variants.mjs --variants-dir <dir> --plan <_variant-assignments.yaml> --out <dir>`. (A)
- Review evidence: `[output_path]/_variant-review/variant-NN.json` (measured fields as in done-criterion 5), screenshots `variant-NN-360.png` and `variant-NN-1440.png`. (A)
- `[output_path]/_variant-review/summary.json`: `{schema: "variant-review-summary-v1", accepted: boolean, variants: [{id, file, files: [{path, sha256}], p1: pass|fail, p2: distinct|converged, repair: none|pending|repaired|halted, evidence}], recheck: {repaired: string|null, p1: [], p2: []}}`. `evidence` is the path of that variant's `variant-NN.json`. (B)
- Repairs file: `[output_path]/_variant-review/repairs.json` = `{blueprint, output_dir, units_per_batch: 1, repairs: [{unit_id, kind, items, path, spec_path, tokens_path, content_files, ia_path, asset_paths, reference_path}]}`. `kind` is `functional` or `distinctness`. `output_dir` is repo-absolute with a leading `/`, `path` is relative to it, and every other path is repo-relative. (B)
- Repair generator command: `bash .claude/skills/_shared/scripts/make-repair-handoffs.sh <fixture>/repairs.json .temp/homepage-variant-process/rendered-variant-review/handoffs fixture__mockups-repair 1 <fixture>/objective.txt .spec/testing/logs/homepage-variant-process mockups design-variant-batch`. (B)
- Revised brief: `.spec/workspaces/[workspace]/context/design/[project]/unit-specs/variant-NN-brief-r1.md`, free Markdown like the original. (B)
- `design-variant-batch` frontmatter: `repairs: {functional: build/variant-builder, distinctness: build/variant-builder}`, `reads.repair: [path, spec_path, tokens_path, content_files, ia_path]`. A repair is not injected. It reads the revised brief through `reads.repair`. (B)
- Audit routes: `default: [phases/whole-skill-default]`, `rendered-variants: [phases/rendered-variant-review]`. (B)
- Publish set: `stage-publish-set.ts --variants-dir <dir> --round <n> --out <deliverable_dir>/_lens-publish/round-NNN/`. `check-review-evidence.ts --publish-dir <dir> --summary <summary.json> --round <n>`. (B)
- Reads from variant-brief-planner: `_variant-assignments.yaml` `hard_requirements[]`, `industry_frame` and `variants[].section_ids`. (B)
- Reads from isolated-variant-workers: `variant-NN-[slug].html`, `assets/`, `data-section` on each section, and `<script type="application/json" id="font-delivery">`.
- Reads from design-facts-only: taste rules with `severity: advisory`.
- HALT literals `VARIANTS_CONVERGED`, `REVIEW_EVIDENCE_STALE`, `REVIEW_EVIDENCE_MISSING`, `BROWSER_UNAVAILABLE`. (B)
Exclusions: no Lens-host simulation, no Lens test and no served smoke test. Font license checks (T4-A) and publish Step 2.9 belong to client-font-delivery. `variant-assembler.md` Steps 1, 2, 4, 5, 7 and 6.6 belong to other leaves. Landing-specific checks and the landing measures in `review-variants.mjs` belong to landing-variant-route. (A)
Dependencies: none. The fixtures in this leaf are hand-made variants, plans and summaries, so it does not wait for the planner or workers leaves.
Credentials: none. Chrome must be installed locally for browser-core, which is already true for `browser-core:test-render`.
