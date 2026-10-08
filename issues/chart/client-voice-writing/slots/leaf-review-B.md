# Leaf review B

Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b689b695-5ee7-422b-bbeb-ff7594f7056d/scratchpad/handoff/client-voice-writing`. Repository evidence is relative to the framework root unless an absolute path is given.

## F1. Exact research output windows have no implementation owner

Leaf: business-output-authority, consumed by voc-research-step and local-area-facts.

Disputed line: `client-research/business-output-authority/design.md:79` makes `declared-output-window.ts` read only. `client-research/local-area-facts/brief.md:22` nevertheless requires a window containing exactly VOC for default and VOC plus facts for local.

Evidence: `.claude/hooks/pretool/declared-output-window.ts:22-27` builds exact paths only from `outputs.log_path` and directory roots only from `outputs.deliverable_dir`. It cannot express two exact research paths beside a separate log. Neither research leaf owns this builder. Fact-pool Taken explicitly requires exact route outputs and prohibits a business-root window. Checking `produces` in the write gate does not supply the missing window representation.

Fix: give business-output-authority ownership of the exact-output window representation and its handoff validation/types where required. Name that output in both research consumers. Prove a real dispatch opens VOC-only and VOC-plus-facts windows without opening the business root, then run the real writes through those windows.

## F2. Website acceptance conflicts with the open locks

Leaf: website-writing-brief.

Disputed lines: `writing-briefs/website-writing-brief/brief.md:9,17` require removal of mechanics in all 16 unit files and absence of retired principles from spawned context. `design.md:149` includes those edits, while `design.md:159` forbids changes to the whole legal unit and the service hero range. `design.md:163` has no dependencies.

Evidence: `.claude/skills/write-content/subroutines/units/service-page.md:193,195` contains SPO and Vectorized CTA inside the hero-role-fields lock. The locked legal file contains humanizer instructions at `:125`, the paragraph pass at `:141-156`, Citation Nugget at `:155`, and all 12 principles at `:168`. `.claude/skills/write-batch/SKILL.md:29,33` binds those units into worker context. The existing owners' briefs do not promise to remove this rule text.

Fix: resolve ownership before handoff. Arrange release or transfer of the specific edits, or make a prerequisite deliver their removal and name its output in this brief. Keep the legal verbatim behavior and hero structural fields. Editing around these locks cannot satisfy the current acceptance.

## F3. Formula-file deletion has neither a stable owner nor coverage of all readers

Leaves: landing-writing-brief, pitch-writing-brief, website-writing-brief.

Disputed lines: `writing-briefs/landing-writing-brief/design.md:123` assigns deletion of `joanna-wiebe-methodology.md` to whichever of landing and pitch merges last, when no other reader remains. `writing-briefs/pitch-writing-brief/design.md:104` repeats that rule. Both have no dependency on the other.

Evidence: `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-manifesto.md:32,37` still reads the formula file. That consumer is absent from the listed owned surfaces of all three leaves. Scope Taken Q2 requires deletion of pure mechanics files and repair of their references. Also, two independently prepared branches can both retain the shared file because each still sees the other reader.

Fix: assign one definite deletion owner after landing and pitch unbind the file, and assign repair of the journey-audit reader. copy-gates-cleanup already follows both writing leaves through copy-review-step and could own the final deletion. Preserve journey analysis while removing its dependence on the retired formulas.

## F4. Verify is called a real script stage without a defined script boundary

Leaf: copy-gates-cleanup.

Disputed lines: `copy-review/copy-gates-cleanup/brief.md:34` requires the real `content-writing-verify` (test-verify) inside `bun run hooks:selftest`. `design.md:58` says there is no model call, grant or proof. The common spine table labels stage 6 `script, real`.

Evidence: `.claude/skills/test-verify/SKILL.md:130-139` injects context for a model skill. Its `subroutines/verify/content-writing-coverage.md:41-58` instructs the model to read artifacts and judge coverage. Moving `render-ready-core.ts` alone does not make the whole existing skill a callable deterministic verifier. Installed `standing-design.md:14` requires real scripts/checks and recorded replay for model stages, and disallows a stage labelled real that fakes its result.

Fix: specify the boundary. If the moved checks become a deterministic runner used by production test-verify and the spine, name and own that runner and prove that shared execution. For any remaining model verification, record one real consumer run, provide its grant/proof, and replay the model output. Do not require live test-verify calls in the blocking selftest.

## F5. Placeholder stages must not count as blocking spine proof

Leaves: all stage owners.

Disputed line: the common spine paragraph, for example `client-research/business-output-authority/design.md:87`, creates the blocking spine test with stand-ins for stages that have not merged. The same instruction appears in every leaf design.

Evidence: installed `/home/ivan/Work/infra/akrogon/skills/chart-issues/assets/standing-design.md:15` says stand-ins run only in a separate diagnostic run that never counts as proof. The drafts put them in the consumer's blocking `hooks:selftest` spine without that separation. The brief spine criteria do not explicitly require deleting obsolete stand-ins as required by installed `shapes.md:271`.

Fix: keep any placeholder run separate and diagnostic. Each leaf's blocking proof should exercise its implemented stage and available real consumers, with unavailable chain portions explicitly blocked rather than passed through stand-ins. Add the required removal of each replaced stand-in to the stage owner's criterion, and define the final complete spine without placeholders.

## F6. #189 sources do not cover its completion owner

Leaves: all ten leaves, especially business-output-authority.

Disputed line: `client-research/voc-research-step/state.yaml.draft:7` and `client-research/local-area-facts/state.yaml.draft:7` carry `Tamdoma/tamdoma-framework#189`, while `client-research/business-output-authority/state.yaml.draft:7` and every other leaf use `sources: []`.

Evidence: installed `/home/ivan/Work/infra/akrogon/skills/chart-issues/assets/shapes.md:261,267` requires exactly one completion owner and the source identity on every leaf beneath it. For this nested tree the completion owner is the epic, not the child client-research issue. `EPIC.md:3-6` places all four issues beneath that owner. The current source distribution cannot represent that completion contract.

Fix: if #189 is fully delivered here, place its exact identity on all ten epic leaf states. If it is only partially delivered, keep it open and record the uncovered portion rather than assigning it to just the two research leaves. Keep #187's off-route remainder explicit instead of automatically closing it.

## F7. Approved-text protection is limited to review, leaving later repairs uncovered

Leaves: website-writing-brief and copy-review-step, with the other writing lanes' later repair routes needing the same assignment.

Disputed line: `writing-briefs/website-writing-brief/design.md:120` assigns Q5-5a to enforcement in review. `copy-review/copy-review-step/brief.md:20,36` protects approved text during review only. No owned surface assigns protection to the subsequent repair writers.

Evidence: voice-voc Taken Q5-5a says a later repair never changes approved text and notes the conflict to the operator. `.claude/skills/write-batch/SKILL.md:35-41,72` still dispatches repairs and tells the worker to edit what `repair.items` flags. Website `content-writing-verify` runs after the new review, and its coverage findings still map to repair items in `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md:62-71`. Protecting the review edit does not protect this later write.

Fix: assign the approved-text refusal and conflict reporting to the existing repair writers as well as review, using the same approval source. Include a later-repair case that flags an approved passage while leaving it byte-identical. Put the instruction in the owned writer/repair surfaces without adding another repair loop.
