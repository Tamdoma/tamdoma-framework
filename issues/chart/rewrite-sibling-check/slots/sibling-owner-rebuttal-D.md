# sibling-owner rebuttal, slot D (2026-11-14)

Paths are under `/home/ivan/Work/infra/tamdoma/framework/.claude`. Lines read today.

## Q2

None.

## Q3

Different pick on one clause: "through the existing batches of 8 with carry-forward" and the cost "about 140 product pages read once per rewrite".

- The merged pick makes the reviewer read every untouched page of the type whole. The removed payload failed on exactly this volume: 321,994 bytes, `pages_needed=12 max_pages=10` (INTAKE, Observation). The review is one forked session (`skills/write-review-copy/SKILL.md:12`), so the same bytes land in one context.
- The batch rule at `skills/write-review-copy/SKILL.md:118` describes pages under review. Untouched pages are reference, not review targets. Putting them through the batches of 8 also runs the four questions (`SKILL.md:120`) on pages the reviewer may not edit.
- My pick stays: the lane states the outcome (a selected page repeats no passage of an untouched page of its `page_type`) and leaves the reading method to the reviewer, who has Grep (`SKILL.md:9`). No clause about batches for untouched pages.
- Missing evidence: nobody measured the reference set. K-list has no size observation. Add one: `wc -c` over a flat type's pages dir on one consumer.

The leaf proof that hashes untouched pages before and after: agreed, since it is a test in the leaf and not a runtime block. I withdraw my operator question on a refusal.

## Q4

I hold O4a (lane only) against O4b and B's "both".

- `SKILL.md` Step 4 is read by four routes (`SKILL.md:39-49`). An edit to its repeat bullet (`SKILL.md:121`) changes the model-facing input of the landing, pitch and satellite review recordings. The named exceptions (purchase facts, legal pages, area facts) exist only on the website lane (`skills/write-review-copy/subroutines/lanes/website.md:24-26`).
- The lane is loaded after Step 4 and is the more specific text (`SKILL.md:106-108`). One sentence there resolves the conflict with `SKILL.md:121` without touching it. B's "qualify Step 4 to defer to the lane" adds a second sentence that says nothing the lane sentence does not.
- If A takes O4b, the recording fork's count must include the three non-website lanes. The merged notes do not say this under O4b.

## Q5

I withdraw O5b on both points and take O5a with a write-batch handoff as `previous_phase_handoff_path`.

- Carrier: #617's selection came from no prep handoff, and a new declared `unit_ids` covers that path.
- Previous handoff: both recorded website reviews point at a write-batch handoff (`hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/handoff.json:13`, `.../ecommerce/good/03-review/handoff.json:13`). Matching them keeps one shape.

Two gaps in the merged notes:

- "Lowest-batch write-batch handoff from step 2" must say the rewrite round's handoffs. The recorded rewrite has round 1 (`website-writing-r1-b1`) and round 2 (`website-writing-r2-b1`) in the same handoff dir (`hooks/tests/fixtures/client-voice-spine/website/rewrite/02-write-1/handoff.json`, `.../05-rewrite-1/handoff.json`). "Lowest batch" alone can resolve to the original round.
- The blueprints say the review gets the finalize handoff (`workspaces/website/blueprints/local-business-website.md:1389`, `ecommerce-website.md:1291`, `national-brand-website.md:1347`), while the recordings use a write-batch handoff. The merged notes cite only the recordings. The leaf should not copy the blueprint wording into `parallel.md`, and should not fix the blueprints either. Name it as out of scope.

## Key parts

- K7 missing: size of the untouched same-type reference set on a flat catalog (Q3 above).
