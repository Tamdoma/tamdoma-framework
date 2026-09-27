# Effort table

## Question
W1 · What is the starting effort for every skill?
W2 · Which workloads go below it (low)?
W3 · Which workloads go above it (high, xhigh, max)?
W4 · How is the table proven: doc-based starting point, or an effort sweep before it ships?
W5 · Does "Opus 5.5 everywhere" include skill-owned API calls (satellite content generator)?

### Carries
- Operator note 2026-09-23: "using Opus 5.5 everywhere inside of the skills, but with different efforts. We need to come up with different efforts for different types of work based on recommendations."
- Prior operator decision (website-run-defects model-effort-default, 2026-09-12): "5 - it needs to stay on a per skill basis".
- B D3 (../design-homepage-variants/slots/map-rebuttal-B.md): xhigh only for measured sustained-reasoning gains, never a duration rule; low only for short bounded non-intelligence-sensitive workers, not every subagent.
- Pins today: 63 opus-4-8, 11 fable-5-1, 1 sonnet, all medium (INTAKE).
- Sources read 2026-09-23:
  - platform.claude.com/docs/en/build-with-claude/effort: Opus 5.5 defaults to medium; "Run an effort sweep on your own evals rather than carrying settings over"; low "Simpler tasks that need the best speed and lowest costs, such as subagents"; xhigh "Long-running agentic and coding tasks (over 30 minutes) with token budgets in the millions".
  - platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5: medium "matches or exceeds Claude Opus 5 at high on coding and knowledge-work evaluations, and on several coding evaluations low comes close to it at much lower cost"; "Reserve xhigh and max for work where you've measured a quality gain"; Opus 5.5 thinks more per turn than Opus 5 at a given level, especially xhigh and max; lowering effort reduces thinking more reliably than prompt instructions.

## Findings
Full round: slots/effort-table-A.md, slots/effort-table-B.md, slots/effort-table-merged.md (F1-F7 and rebuttal resolution), slots/effort-table-rebuttal-B.md.
- W5 added by B.

## Taken
Operator 2026-09-23: "1a | 2a | 3 - we'll do the testing along the way. Nothing right now. The skills that I would put on a high are definitely the ones that involve strategy. So everything in the strategy department, the 7R, the strategy workspae, also the architecture creation, that is very important inside of the website workspace, etc. Find the ones where that require a bit more thinking. Consult with slot b and fable sub agent. | 4a | 5a - low effort is enough on satellite websites |"

- W1-A: explicit medium on every live skill. Carriers take the worker's effort (slot-execution). `_template` starts at opus-5-5/medium. Retired notices low. All 11 Fable and 1 Sonnet pins move to opus-5-5.
- W2-A: low only for `admin-satellite-help`, `admin-project-status`, `admin-factory-update`, `arch-define-entity`, `test-content-quality`.
- W3 (operator choice, neither slot's option): high ships now, by operator judgment, for skills that need more thinking: strategy work (journey-strategy / R1-R7, strategy workspace) and architecture creation in the website workspace, plus others found by A, B and a Fable subagent. No pre-ship test for these; testing happens along the way. No xhigh/max. List: consult below.
- W4-A: paired side-by-side check (effective effort recorded, repeated trials, fixed criteria, blind judge for design/copy, time and tokens) before any low assignment ships and before any later change. The operator's W3 high list is the named exception.
- W5-A: skill-owned API calls are in scope. The satellite content generator moves to Opus 5.5 at low effort (operator: "low effort is enough on satellite websites"), with its text-only response handling fixed.

Operator 2026-09-23 (consult round, slots/high-list-merged.md and rebuttal): "h-a | s - a"

- H-A: high for `test-audit-journey-strategy`, `arch-create-ia`, `arch-create-wireframe`, `admin-design-mini-blueprint`, `write-draft-landing-copy`, `test-audit-technical-seo`. Their batch workers (`arch-template-build-batch`, `test-meta-tag-batch`, `test-schema-batch`) stay medium. Foreclosed: B's 9 (adds `arch-design-landing-wireframe`, `meta-create-blueprint`, `write-content`).
- S-A: low now, on operator call, checked along the way: `write-satellite-content`, `arch-differentiate-satellite-anatomy`, `write-satellite-publish-cadence`. A W4-A exception like the high list. `arch-discover-page-schema`, `design-bootstrap-image-slots`, `cast-satellite-status-report`, `admin-satellite-status` stay medium until a paired check passes. Gates, approve/reject, decommission, domain purchase, deploys, the satellite audit, `arch-discover-providers` and `write-network-link-plan` stay medium. Foreclosed: all 7 low (S-B), content writer only (S-C).
- Everything else: medium.

## Correction (2026-09-23): W2-A lows ship now

Question Q3: W4-A requires a paired check before any low ships, but W2-A sets 5 lows. Ship those 5 now, or keep them at medium until each passes a paired check?

Operator answer, verbatim: "3a"

Option 3a was "Ship now (recommended): the 5 go to low right away and get checked as they run." The W2-A lows (`admin-satellite-help`, `admin-project-status`, `admin-factory-update`, `arch-define-entity`, `test-content-quality`) are a named W4-A exception, like the W3 high list and S-A. W4-A still governs every other low and every later level change. Final counts: 6 high, 10 low (5 W2-A, 3 S-A, 2 retired notices), 67 medium.
