# mockup-bundle recording

- captured: 2026-10-09T10:50:21.686Z
- source revision: 90360490b804d585c71218f073d32f6857d2df71
- model pin: claude-sonnet-5-5 (effort medium)
- capture command: bun .claude/workflow/scripts/record-mockup-bundle.ts
- claude: 2.1.294 (Claude Code)

Stages: mockups-prep (variant-planner), mockups-b1/b2 (design-variant-batch),
mockups-finalize (variant-finalize). The mockups dir holds batch-lane evidence
(fit.txt, create.txt, emitted handoffs). Each stage dir holds session.json,
transcript.jsonl, hook-capture payloads, and copied artifacts.

Spec contract: evidence/mockup-bundle/walk.json; run via
MOCKUP_BUNDLE_PROOF_DIR + MOCKUP_BUNDLE_WALK_JSON and
npx playwright test .claude/workflow/scripts/e2e/mockup-bundle.spec.mjs.
