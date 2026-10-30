# judgment-bound rebuttal, slot C

## Q1

### Still disagree with B: fresh whole-network judgment under a counted budget

The merged line gives B an advantage I do not accept: "needs no finding identity". Both shapes need the same hard piece, stored state bound to a logical cycle, which the merged open questions already name as unsolved for all slots. Finding identity under the frozen shape costs no new scheme: the script stores the first verdict verbatim and rechecks reference its findings by position and pages. So B saves only subset validation, and pays for it with up to 3 whole-network judgments plus a residual list at the bound that the intake shows growing per pass (39, 96, 101 entries), most of it never repaired once. A frozen residual list has had its repair attempts when the operator decides. A fresh-pass residual list asks the operator to accept findings nobody has tried to fix.

Evidence: unverified field report, INTAKE.md section "Source: Tamdoma/tamdoma-framework#505" for the counts and the 1 to 1.5M token cost per round, read 2026-10-30. Direct code read, HEAD be6bb957cf, 2026-10-30: `verify-network.ts` sections `loadCopyVerdict` and `routeCopyVerdict` hold findings as free text plus pages in one session-written file, so storing that file is the whole identity mechanism. Tier for the drift point: practitioner paper per merged notes, Shankar et al., UIST 2024, criteria depend on the outputs seen, which is why "keeps the full rule each pass" is not the same rule application each pass.

### Correction to merged attribution

The merged line "old per-page lifetime cap removed in b6c428d8e6 for #465 (A,C)" overstates my evidence. I did not inspect that commit or issue. My source was narrower: the tests under `write-satellite-content/test/` record the absence of `VERIFY_COPY_REPAIR_LIMIT` after its removal. Direct test read, HEAD be6bb957cf, 2026-10-30.

## Q2

### Still disagree with A: one owner per finding

Merged states my reasons correctly. One addition on weight: A's shape is the largest spend against the least-proven cause. Cause (2) stays a supported hypothesis with no recorded outcome for the consumer's coordinated-plan workaround (unverified field report, INTAKE.md section "Suspected cause", read 2026-10-30), while the restructuring cost is certain. Direct code read, HEAD be6bb957cf, 2026-10-30: repair units are pages with findings carrying `group: bucket.site_id`, and `_shared/scripts/batch-lane.ts` enforces unique membership and one group per batch, so per-finding ownership conflicts with the unit the whole lane is built on.

### Still disagree with B: exact replacement passages over directions

Exact wording authored by the verify session makes the judge the writer of the copy it later rechecks. Directions keep the split: the judge assigns shapes, the page writer owns wording in site voice, the recheck judge judges someone else's text.

Exact wording is also authored from the wrong inputs. The judge reads `copy-evidence.json`, which carries headings, opening paragraph, client mentions and heading sequence only, not the page body, its evidence draft, or its `topic_bindings` and `claim_bindings`. An exact replacement opening can state facts that need binding or marking in the page evidence, which the judge cannot see. The page writer holds the repair brief, the site voice fields, and regenerates the evidence, so it can make a direction fit the page. Under B's own pitfall rule, a worker facing a stale or conflicting exact passage does not improvise and returns it, which adds a serial loop back to the author for what could be over 100 passages.

Evidence: direct code read, HEAD be6bb957cf, 2026-10-30, `verify-network.ts` section `collectCopyEvidence` for the evidence fields, section `voiceFields` and the per-bucket repair brief writes for what the writer holds, and `subroutines/shared/cross-site-copy-rule.md` sections "Rule" and "Marking" for binding and marking duties on authored passages. Worker behavior tier: merged evidence line on the `write-satellite-batch` repair-paragraphs subroutine, supplied by B, not re-read by me.

Cost concession, not agreement: exact replacements do give the strongest check that two replacements differ, because both texts exist before dispatch. My disagreement is price and fit, not that property. Directions plus the Q1 recheck buy most of that check one round later, at far lower authoring cost, and the Q1 bound caps the loss either way.

### Dropped from the merge

- My open question on whether one model pin writes every site's repairs in a round. It sets how strong cause (2) is and how concrete directions must be: one pin across sites means shared replacement shapes are structural and directions must differ in content and structure, not just say "differ". Source: my Q2 questions in `judgment-bound-C.md`, 2026-10-30. No direct evidence yet, which is why it was a question.
- My pitfall that directions are per-round: a recheck that keeps a finding open writes new directions against the current passages instead of reusing round one's. The merge records staleness only for B's exact wording. This matters because under directions, staleness is handled inside the normal recheck at no extra step, while under exact wording it triggers the return-to-owner loop above.
