# mockup-bundle recording

- captured: 2026-10-09T12:03:25.896Z
- source revision: fb535e3ade16f2523cc234549e372251789c0206
- parent model pin (claude -p launcher): claude-sonnet-5-5 (effort medium)
- child tier: each dispatched skill's declared SKILL.md frontmatter model/effort (claude-opus-5-5/medium for design-create-mockup and design-variant-batch), verified by checkChildTier at capture and replay
- capture command: bun .claude/workflow/scripts/record-mockup-bundle.ts
- claude: 2.1.295 (Claude Code)

Stages: mockups-prep (variant-planner), mockups-b1/b2 (design-variant-batch),
mockups-finalize (variant-finalize). Each stage dir holds session.json and a
stripped transcript.jsonl (envelope fields only); batch-lane evidence,
hook-capture payloads and copied artifacts were dropped in the lean-tests trim
as nothing reads them — a re-record restores them.

Spec contract: evidence/mockup-bundle/walk.json; run via
MOCKUP_BUNDLE_PROOF_DIR + MOCKUP_BUNDLE_WALK_JSON and
npx playwright test .claude/workflow/scripts/e2e/mockup-bundle.spec.mjs.

delivery/: the recorded delivery the stage-4 replay consumes — sources/ is a
verbatim copy of the recorded consumer .spec/shared/business/media/photos
tree, assets/ the recorded staged assets tree (recorded provenance kept as
assets/provenance.recorded.json so a live re-stage never collides), pages/
the recorded per-folder variant HTML. Contents are self-authenticating:
every provenance-covered file under assets/ hashes to its recorded
derivative_hash. A re-record overwrites it.
