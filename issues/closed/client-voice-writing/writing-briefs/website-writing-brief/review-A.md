# Review A: website-writing-brief (check.review)

Base `08a6c3a0de7de59c3dccbacaabbee0e68f7523a0`. Reviewed head `0d3c3e76e181878bd8498aab9a84c4052d98c897`.

**Verdict: fix.** There are five Fixes. F1 stops every website build at content-quality-check. F2, F3 and F5 break the B1-2 refine route (criterion 8). F4 leaves the title template and 50-60 line in the planning output template (criterion 5).

## Verification evidence

- Checks on this head (run at implement end, head unchanged since):
  - `bun run hooks:selftest`: 3032 pass, 5 todo, 0 fail (120 s).
  - `AKROGON_BASE=08a6c3a… bun run hooks:parity`: 23 pass.
  - `bun run contracts:verify`: `contracts: ok`.
  - `bun run hooks:typecheck`: exit 0.
- Re-run during review: `business-read-guard` 4 pass, `website-writer-voice` 15 pass, `website-writer-context` 23 pass, `client-voice-spine` 37 pass / 4 todo.
- Path probes against the real `pretool-read.ts` with a live `source_paths` window:
  - Blocked: `..`, `./`, `//`, `/./`, trailing `/`, and symlinks into the business folder from outside the repo, inside the repo and inside the folder.
  - Allowed: the declared `voice.md`.
- Deleted-file references: grepped all 11 deleted paths over `.claude` and `docs`. Hits remain only in historical recordings, arch-create-wireframe's own `research/page-section-intelligence.md` (`.claude/docs/browser-pack-candidates.md:71`, `context-loading-coverage.md:33`, `validate-handoff-schema.test.ts:4489` all name that file), and the two copy-gates-cleanup files already in the report.
- `AREA.md`: none in the diff. Docs: `creating-components.md` and the fixture README changed, and both match the code. No other documented behavior changed except F3 (the design-create-mockup SKILL.md invariant).

## Fixes

### F1. content-quality-check stops on every new unit spec
- **Where:** `write-content/subroutines/prep/extract-unit-specs.md` Step 0 writes `inputs.voice` as `{ sources, neutral_draft_approval }`. `test-content-quality/scripts/content-depth-core.ts:193-205` `parseVoice` throws `INVALID_UNIT_SPECS` when `vocabulary` is missing. `meta-jargon-core.ts:19` reads `voice.vocabulary.use`.
- **Source:** the recorded real `happy` prep specs (`happy/artifacts/.../unit-specs/*.yaml`, `voice: { sources: [...], neutral_draft_approval: null }`). Real `buildSpecIndex` on them: `HALT ValidatorHalt INVALID_UNIT_SPECS Unit spec inputs.voice.vocabulary must be an object: .../contact.yaml`. `content-quality-core.ts:77` calls it unconditionally. LBW phase 9 `content-quality-check` (`local-business-website.md:53`, the same in NBW and ECOM) runs right after content-writing-verify.
- **Consequence today:** after merge, every LBW, NBW and ECOM build stops at content-quality-check, the neutral-draft path included. copy-gates-cleanup removes that phase, but it is in `plan.synthesis` and blocked by copy-review-step, which waits on this leaf. Main would stay broken for at least two merges.
- **Criterion:** the brief's "Structural contracts other code reads keep working", and criterion 6 (pages still pass the writing gates). The report lists this as R1 "decision needed", but no design decision covers it.
- **Smallest repair:** `parseVoice` treats a missing `vocabulary` as `{ use: [] }` (no exemptions). This is parse compatibility, not a check change.

### F2. Refine Step 10 coverage halts every applied content edit
- **Where:** `design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:240-242`. Coverage pairs `final.html` with the writer deliverable and makes a failure `HALT: REFINE_COVERAGE_FAILURE`. Under B1-2 the writer page changes only in the later writer sync, so an `applied_content` round always has one missing line at Step 10.
- **Source:** the recorded real refine `refine/01-refine/return.txt`: "23 matched, 1 missing. The missing line is the one the client replaced." The child returned DONE against its own instruction.
- **Consequence today:** a child that follows Step 10 halts. The pending halt then blocks the write-content sync spawn, so approved wording never reaches the writer page.
- **Criterion:** 8. design.md B1-2: "M2 … is fixed only if the live refine proof still hits it under this route". The live proof hit it, so the design requires the fix. The plan note (2026-10-09, after B1) defers it against the design.

### F3. design-create-mockup SKILL.md invariant still orders the writer-page write
- **Where:** `design-create-mockup/SKILL.md:215`, "Refine shared-string parity: Every applied content edit writes one shared replacement string into both the HTML and the paired writer deliverable in the same step."
- **Source:** the recorded refine child's context carries this line (`grep -c` = 1 in `refine/01-refine/transcript-child.jsonl`).
- **Consequence today:** the refine child gets two opposite orders: this invariant and the subroutine's PROHIBITED line. Following the invariant is the first-pass path, refused with `[orchestrator-write]` (`implementation/evidence/refine-mismatch/`), which leaves a PARTIAL round with no `final.html`.
- **Criterion:** 8, and B1-2 ("mockup-refine … never writes the writer page").

### F4. The planning output template keeps the title template table and the 50-60 line
- **Where:** `test-audit-technical-seo/kit/planning-meta-mapping-template.md:75-80` ("Length: 50-60 characters (optimal for SERP display)", "Primary keyword: Near the beginning", "Format by Template" table) and `kit/meta-mapping-template.md:75-76`.
- **Source:** `kit/quickref.md:28` names it the "planning output format", and `SKILL.md:124` maps `planning-meta-mapping` to it. The recorded real planning runs (`schema-spine/recordings/producer-{local,national,ecommerce}/transcript-child.jsonl`) read the file, and the local output carries template-shaped titles annotated with character counts. The file is unchanged in this leaf, so planning runs on the head read the same text.
- **Consequence today:** local, national and ecommerce planning still receive the template table and the 50-60 rule next to the new sentence.
- **Criterion:** 5 ("The template table and the 50-60 length line are gone"). `website-writer-context.test.ts:152` scans only the injected context, so it misses this file.

### F5. Refine sync deletes text around an extending edit
- **Where:** `write-content/subroutines/targeted/apply-change.md:36` replaces the whole `edit_evidence.absent` literal with `applied_text`. `whole-skill-mockup-refine.md:232` says that when the replacement extends the old text (`Ship faster` → `Ship faster and further`), refine must "widen the `absent` literal with enough surrounding source that it cannot survive". The widened literal carries text that is not in `applied_text`.
- **Source:** a real client annotation that lengthens a line, which is the case the refine contract itself names at :232.
- **Consequence today:** the sync swaps the widened literal (`Ship faster. We build`) for `applied_text` (`Ship faster and further`) and drops the surrounding text from the writer page. This is silent data loss in a client deliverable. No recording covers it, but it is a reachable data-loss path, so rarity does not downgrade it.
- **Criterion:** 8 (the approved replacement lands word for word, with nothing else changed: apply-change Refine sync step 4 "Change nothing else").

## Nits

- **N1. Business reads through Bash.** The read guard covers the Read tool only (`settings.json:113`). Slot workers have Bash (`meta-batch-slot-*/SKILL.md:9`), and recorded prep and verify children did `cat` business files. Deferred: the closed `bash-guard-removal` leaf records the operator ruling that "current models do not need terminal command guards". D10 names the Read refusal, and the recorded batch worker made Reads only. It becomes a Fix if a recorded batch worker reads an undeclared business path through Bash, or if the operator reverses that ruling.
- **N2.** `hook-state-tracking.ts:61-62` `work.items.flatMap` throws on a non-array `items` or a `null` item, and a throw blocks the Skill dispatch. Deferred: every producer writes arrays. It becomes a Fix with a real handoff of another shape.
- **N3.** `hook-state-tracking.ts:71` stores `source_paths` without `path.posix.normalize`, so a `/./` spelling is refused (fails closed). Deferred: every recorded path is plain.
- **N4.** The `client-voice-spine.test.ts` stage 4 read check filters `'/.spec/shared/business/'` and misses relative Bash reads. It is correct for today's recording.
- **N5.** `_shared/business-data-discovery.md:11` (approved copy, then voice.md, wins on tone) against :15 (strategy files are authoritative for tone of voice). Deferred: no recorded run selects the journey-strategy extension, and Step 0 never lists the strategy file as a voice source.
- **N6.** `extract-unit-specs.md:35-40,78-79` keeps the `word_count_targets` and `entity_vectors` inputs, whose producers were deleted. This is dead text. It becomes a Fix if a handoff passes them.
- **N7.** 27 unit bracket prompts keep counts or placement ("2-3 sentences", "service + location in first sentence", "Minimum N internal links"). Deferred: no recorded page shows them driving output. A recorded page shaped by them would promote it.
- **N8.** Criterion 9's log proof reads the attempted write-batch log Write from the transcript. The file never reached disk (`[log-route-file-missing] … targeted/violations`, a validator unchanged from base). The conflict did reach the operator through the reply (`APPROVED_TEXT_CONFLICT homepage`), and the approved text stayed byte-identical. The report should say "attempted log".
- **N9.** `write-content/libraries/press-release/INDEX.md:5,80-82` still points at humanizer-contract. It is not on any route, and the report lists it.
- **N10.** apply-change Refine sync leaves undefined what happens when a later round re-edits an already-approved passage (`writer-brief.md:61`: no targeted subroutine changes an approved passage). No recording covers it.
- **N11.** The three website blueprints' "Writer sync" paragraph does not order the sync before the operator checkpoint and the Lens resolve dispatch. Lens resolve needs the synced page (`integrations/lens/closure-proof.ts:395-412`).
- **N12.** The recorded sync log lacks the shared apply-change log sections (`## Summary/Deliverables/Decisions/Affected Files`). Nothing failed on it.
- **N13.** No committed test admits the sync spawn under a pending mockups-refine gate. The code admits it (`checkpoint-gate.ts:114,157`, `phase-sequence.ts:22`), and the implement-pass rehearsal showed it, but the proof is not committed.

## Tests against criteria

- Criteria 1, 2, 3, 4, 7, 9 and 10 each have a test that would catch failure. Criterion 8's tests catch the recorded path, but not F2 (the child ignored the HALT) or F5 (no extending edit recorded).
- Criterion 5's test misses F4, which is outside the injected context.
- No test mocks the unit under test.
- `Test-Change` trailers: every commit that changed an existing assertion cites D17, D7 or the B1-2 recording. The `validate-handoff-schema` STRUCTURE_B swap is safe, because that case rejects any value.
