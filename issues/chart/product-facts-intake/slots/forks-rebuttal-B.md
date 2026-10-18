# Slot B rebuttal: product-facts-intake

Reviewed `forks-merged.md` and `forks-map-A.md` against main `e8668e9fc9fceb661695d1297989c2de3748478f`.

Disagreements with the merged implementation scope: none.

## Q-unknown

Absent is enough. I withdraw the stored `unknown` state proposed in B's map. The three questions are fixed, and prep's stop names the product, missing fact and question. A persisted question would duplicate that rule without serving another consumer. Absence must still stop the affected product. It must never become `not_applicable`, whose reason remains explicit. A known single-item quantity is one.

## Proof machinery

No existing runner on main supplies a product fixture record and runs the requested prep → product-page writer → copy-review chain. Existing real-session machinery can be reused, but an ecommerce fixture and its handoffs still need to be wired. Running the current capture commands unchanged would not prove this leaf.

- **P1: Closest complete chain.** `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts:595` runs research, prep, writing, review and rewrite in one consumer. Prep launches at `:390`, writing calls the real batch lane and pooled writer at `:418` and `:432`, and review launches at `:539`. This is a local-area fixture. It imports its blueprint and prep handoff from `capture-website.ts` (`capture-local.ts:64`), where the blueprint is fixed to `local-business-website` (`capture-website.ts:110`) and `has_ecommerce` is false (`:241`). It is not a product proof.
- **P2: Existing individual captures.** `capture-website.ts:415` runs prep → batch writer → verification. Its case list at `:92` has no ecommerce case. `capture-review.ts:407` launches real copy review, but its website source is the saved Hollow Brook recording (`:146`), restored with a fixed local-business configuration (`:160`), then modified with review plants (`:394`). These commands cannot accept an arbitrary product record and run the requested chain as written.
- **P3: Replay is not a new model run.** `.claude/hooks/tests/client-voice-spine.test.ts:38` explicitly runs without network or Claude launches. Its passing replay cannot substitute for the new product proof.

### Model pins and launch flags

For the reusable prep, writer and review launches above, the parent is always `claude-sonnet-5-5` / `high` (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts:26`). Child pins differ:

| Stage | Dispatched skill | Child model / effort | Pin source |
| --- | --- | --- | --- |
| Prep | `write-content`, route `prep` | `claude-sonnet-5-5` / `high` | `.claude/skills/write-content/SKILL.md:6` |
| Writer | `meta-batch-slot-6` onward, rendering `write-batch` | `claude-sonnet-5-5` / `high` | `.claude/skills/meta-batch-slot-6/SKILL.md:7`, `.claude/skills/write-batch/SKILL.md:7` |
| Copy review | `write-review-copy`, route `website` | `claude-opus-5-5` / `medium` | `.claude/skills/write-review-copy/SKILL.md:7` |

Slot selection is `6 + index` in `capture-website.ts:395`. The product-page subroutine is rendered within the writer worker, not launched as another model session. The existing website and review captures also launch `test-verify` at `capture-website.ts:441` and `capture-review.ts:427`, whose child pin is `claude-opus-5-5` / `medium` (`.claude/skills/test-verify/SKILL.md:7`).

The shared launcher builds the prompt `Invoke the Skill tool with skill "<skill>" and args "/<handoff>". Then stop.` and calls `launchSkillSession` without `skipPermissions` (`capture-shared.ts:305`). `.claude/workflow/scripts/lib/session-trace.ts:161` therefore produces this argv for each parent:

```text
claude -p --output-format json --model claude-sonnet-5-5 --effort high '<dispatch prompt>' --dangerously-skip-permissions
```

That is the existing capture behavior, not an executed probe or a new launch authorization. The helper's separate `skipPermissions: false` branch instead appends `--allowedTools Skill` and omits the skip flag (`session-trace.ts:167`). A probe using that branch must record the changed flag explicitly.

For the product proof, reuse the session helper with an ecommerce fixture record, product inventory and wireframe, then feed the actual prep outputs to the writer and its actual page to review. Retain the record, handoffs, unit spec, page before/after review, review log, session argv, transcript, observed child tier and cost. Existing helpers already check the child pin (`capture-shared.ts:322`), capture cost (`:332`) and save session evidence (`:351`). This is fixture wiring still to do, not existing product coverage. No model session was launched during this rebuttal.
