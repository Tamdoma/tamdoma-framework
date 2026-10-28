1. **F1 — All three leaves: the required chain proof has no owner.** `standing-design.md` defines a chain when one leaf's output is consumed by code another leaf owns. Here `template-member-images` produces assignments consumed by `reviewed-brand-publish`'s `collect`. `shapes.md`, “Preflight and validation”, requires a spine command, stage table and stage criterion in each stage-owning leaf. None of the drafts supplies them. Existing `.claude/hooks/tests/media-intake-spine.test.ts` already runs real assignment in stage 3 and real publication plus an Astro URL consumer in stage 6. Separate assignment/extraction/publisher tests do not fulfill this explicit handoff requirement.

   **Exact additions proposed:**

   Append to `ISSUE.md`:

   > Media-chain proof uses the existing `.claude/hooks/tests/media-intake-spine.test.ts`, run directly with `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` and included in full verification through `hooks:selftest`. Stage ownership: fixed SECONDARY input and membership refusal — secondary-census-audit; reviewed member assignment, reuse and extraction — template-member-images; reviewed brand resolution, publication and URL consumption — reviewed-brand-publish. Each owner extends its existing stage with real current consumers and removes any superseded stand-in. No new runner is introduced.

   Append one done-criterion to each named leaf's `brief.md`, respectively:

   > The existing media chain consumes the fixed SECONDARY artifact through real assignment, expands valid template membership and preserves the named refusal for a genuinely unassigned page.

   > The existing media chain passes reviewed member assignments through real assignment, extraction and slot checking, preserving each member's image and alt while allowing intentional reviewed reuse.

   > The existing media chain passes a real reviewed brand assignment through map and publish, and its existing site consumer uses the mapped URL with published bytes present.

   Append to each leaf's `design.md` architecture:

   > Owned proof surface: this leaf's stage in `.claude/hooks/tests/media-intake-spine.test.ts`. Use independently satisfiable inputs on this leaf's base: the member-image case may use bundle-contained assets, and the brand-publisher case may use a real custom assignment. Do not require another leaf's unmerged behavior or introduce a whole-run criterion.

2. **F2 — secondary-census-audit: the capture driver cannot produce a valid new audit recording.** The design leaves recording compatibility open and says “No model or outside call”. However, `.claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts`, `seedPack`, stages `secondary.txt` under `WORK_TMP`; `stageAudit` supplies that location through `phaseHandoff.inputs.secondary_path`. It does not stage the new fixed artifact. After the proposed audit change, this real capture halts on missing `_secondary-units.txt`. Meanwhile `media-intake-spine.test.ts`'s stage-3a replay checks saved findings against `check`, not the changed handoff-to-assign behavior. Its green replay cannot resolve this incompatibility. The standing recorded-output rule applies to this changed model-facing audit input, and the draft readiness currently grants no capture operation.

   **Exact replacement proposed** for the design's recording-consumer bullet and “No model or outside call” statement:

   > Own `.claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts` `seedPack` and `stageAudit`: stage the finalized SECONDARY artifact at `<compositions_dir>/_secondary-units.txt` and remove the obsolete `phaseHandoff.inputs.secondary_path`. Re-record the affected audit stage with the existing capture command `bun .claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts audit`, then run the real replay consumers on current code. Never hand-patch recorded outputs. Before handoff, the door records the covering model-capture grant and any required inputs in readiness.yaml. Until that grant is complete, this capture is an unresolved handoff prerequisite, not an implicitly authorized leaf action. No live model run is required at merge.
