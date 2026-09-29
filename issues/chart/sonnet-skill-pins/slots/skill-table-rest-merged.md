# Merged: skill-table remainder

Merged 2026-09-29 from skill-table-rest-A.md, -B.md, -C.md. Tags name agreeing slots. Inline `lane: script` skills and `meta-batch-slot-N` are excluded. T1, T2, T4, P1 unchanged.

## Shared basis
- A trial costs a paired run, plus an Opus high judge where no whole-contract check decides. Priority goes to skills with large output, many runs, large uncached input or long wall time. These are priorities, not conditions. (A,B,C)
- No row starts at high. High is only the T3 retry after a medium fail. (A,C) B proposes one high start (Q4).
- Opus low baselines: Sonnet medium may think more than Opus low, so D5 may keep Opus there. (A,C) Savings need measurement either way. (B)
- No usage receipts were available to this review. Frequency and output weights are estimates from each skill's job and kit size (C measured kit bytes). (A,B,C)

## Q1 Core trials at Sonnet medium (agreed)
`dev-extract-batch`, `dev-assemble-batch`, `test-meta-tag-batch`, `test-schema-batch`, `arch-template-build-batch` (pool workers, slots 6-10), `arch-discover-page-schema`, `write-draft-pitch-copy`. Repeated, clear spec, checkable output. (A,B,C) A first held `arch-template-build-batch` for templates-scope and withdraws: that fork covers skill templates, not page templates.
- Pitch copy is not website copy (T1). Judge persuasion, evidence accuracy and narration. (B,C)
- Assembly is judged on rendered fidelity, not only build success. (B)

## Q2 Checkers at Sonnet medium with seeded defects
`test-verify`, `test-check-batch`. The paired check must include known-broken inputs, or a fluent false pass looks like a pass. (B,C) A first said stay Opus because reviewers guard Sonnet output. A accepts: seeded defects test exactly that, and the D3 judge is separate. (A,B,C)

## Q3 Disputed small row
- `write-satellite-publish-cadence` (Opus low): test medium (C). The five suggestion classes are model-written and validated after (`write-satellite-publish-cadence/SKILL.md:46-52`), repeated per site. Stay Opus (A,B), quarterly and an Opus low baseline.
- Settled in rebuttal, moved to Q5: `cast-draft-changelog` is a seven-step script pipeline (`cast-draft-changelog/SKILL.md:86-92`), `dev-create-pitch` is rare and mixed (`dev-create-pitch/SKILL.md:6`, `:90`), and `arch-define-entity`'s script writes the persona JSON (`arch-define-entity/SKILL.md:60`). (A,B,C)

## Q4 Wireframes
- `arch-create-wireframe` (Opus high parent): test medium (B). Stay Opus (A,C), it is the structural authority for every later phase and not "design" in T2.
- `arch-design-landing-wireframe` (Opus medium): test at high (B). Stay Opus (A,C), it carries landing conversion strategy. Answer 2a held landing copy only, so it does not decide this row. (B)

## Q5 No test, stay on current Opus pin (agreed)
- Operator buttons and state: all `admin-satellite-*`, `admin-activate-*`, `admin-create-resume-state`, `cast-satellite-status-report`. (A,B,C)
- Deploy, domains, indexing, connectors: `dev-cf-*`, `dev-index-urls`, `dev-lens-connector`. Side effects, rare, refusal fallback risk. (A,B,C)
- Script-run steps: `cast-draft-changelog`, `dev-create-pitch`, `arch-define-entity`, `dev-render-satellite`, `arch-plan-satellite-network`, `arch-differentiate-satellite-anatomy`, `test-content-quality`, `write-satellite-content`, `design-bootstrap-image-slots`. (B,C) A first proposed trials for the last two and withdraws: `write-satellite-content` writes no copy (prep/finalize/verify, `SKILL.md:58`) and `design-bootstrap-image-slots` uses deterministic renderers (`SKILL.md:69`). (A,B,C)
- Planning and research: `arch-create-ia`, `arch-create-analytics-config`, `arch-discover-providers`, `write-network-link-plan`, `admin-design-mini-blueprint`, `meta-*`. (A,B,C)
- Audits: `test-audit-*`, `test-rendered-satellite-batch`. (A,B,C) Screenshot token cost must be measured against Opus, the blog's figure compares older Sonnets. (B)
- `dev-build-astro` parent: long-horizon component conversion. (B,C) A first proposed a medium trial and withdraws. (A,B,C)
- Any of these can reopen later with usage receipts. (A,B,C)

## Pitfalls
- Pool workers trial in scratch Sonnet slots with no dependency on T1 or T2. Production moves with the matching P1 group. (B)
- Cover every advertised mode per worker (create, review, repair). (B)
- Refusal fallback may run Sonnet 5 instead of the pin. Deploy and credential skills are likeliest to trip it. (C)
- Do not count a child's saving in the parent. (B)

## Rebuttals
- B (skill-table-rest-rebuttal-B.md): F1-F6 applied above.
- C (skill-table-rest-rebuttal-C.md): withdrew changelog, pitch builder and entity trials. Holds the cadence trial.
