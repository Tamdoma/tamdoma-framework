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

delivery/: the recorded delivery the stage-4 replay consumes — sources/ is a
verbatim copy of the recorded consumer's .spec/shared/business/media/photos
tree, assets/ the recorded staged assets tree (recorded provenance kept as
assets/provenance.recorded.json so a live re-stage never collides), pages/ the
recorded per-folder variant HTML. Contents are self-authenticating: every
provenance-covered file under assets/ hashes to its recorded derivative_hash
(source revision 90360490b804d585c71218f073d32f6857d2df71). A re-record
overwrites it.
