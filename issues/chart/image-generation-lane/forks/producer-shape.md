# producer-shape

## Question

1. Which image service does the lane call: the OpenAI Images API from a repo Bun CLI with GPT Image 2.5 Flare pinned, or `codex exec` with the ChatGPT login (built-in gpt-image-2)?
2. How does the operator switch generation on for one run, and which pages get an image: an approved per-run plan with an explicit page selection and skip reasons, a hero for every empty drop folder, or a saved network setting?
3. Where do prompts come from: an agent-authored subject per page plus an authored photographic direction per site and a fixed constraint block from code, or templates from sitemap titles?
4. How does a rerun avoid paying twice and avoid reusing the wrong image: plan identity (site, page, prompt, settings) plus the saved output hash, or folder occupancy?

### Carries

- Signposts: forks/signposts.md (A's picks, with the 2026-11-09 correction: paid charting proofs under standing approval with scoped grants; normal runs add no recurring paid spend unless opted in per run; consumers stay independent).
- Earlier chart: issues/chart/photo-sourcing-lane/forks/generation-lane.md (no producer then; open question GPT Image 2.5 vs Codex route) and the delivered leaf issues/closed/photo-relevance-review.
- Operator preference (INTAKE.md #576 Request): GPT Image 2.5 through a CLI.

## Findings

Merged notes: slots/map-merged.md (A: slots/map-A.md, B: slots/map-B.md, both blind; the maps carried each slot's position on every question here). Rebuttal: slots/map-rebuttal-B.md.

- Evidence and pitfalls as in slots/map-merged.md "Evidence (tiers)" and "Pitfalls and removals".
- (A checked) photo-gate.ts `replyEntries`: `done` returns only the reply group's entries, so a partial placements file erases a site's existing photos (B F4).
- Rebuttal outcomes: B withdrew conditional sharp normalization (B2) and the leaf's live rendered-review proof (B3); B holds explicit page selection (B1), two different-site proof jobs (B4), plan identity plus output hash as the resume key (B5); B disowns the exact-duplicate-prompt refusal (B6, A's only); B asks for an explicit hash meaning and a cost outcome in provenance (B7).
- Final-shape check: slots/producer-shape-final-check-B.md, one defect B8 ("treatment or equipment visible" must not sit in the universal block; home and location pages differ under the relevance rule), adopted.

## Taken

A's pick under full autopilot (operator words "Full autopilot mode (signposts autopilot, too)", door pane t3k 2026-11-08; 2026-11-09 "o2 - I approve all the tests immediately. Use slot b as a consultant."), not operator words: **1a 2a 3a 4a**, decided by signposts 2a (smallest producer that removes the failure) and 3a (no spend without a per-run opt-in; consumers independent).

Binding shape: slots/producer-shape-final.md, with B8 applied: the fixed constraint block holds photorealistic, 3:2 landscape, people unidentifiable or absent, no text/logos/brands/watermarks/readable screens, never presented as the actual clinic or staff; "treatment or equipment visible" applies only to treatment and service jobs; pages whose subject is a named place or landmark are skipped with the reason that a generated landmark is fabricated evidence (B map D6).

Drawing (2a flow):

```text
gate dispatch (no reply yet)
  -> agent writes plan: pages + skip reasons + count/model/size/quality/attempt bound
  -> operator approves plan (reply in same dispatch; binds plan hash)
  -> photo-generate CLI: Images API, JPEG 1536x1024 into drop folders + 00-network/photo-generation.json
  -> placement lane (bytes, relevance rule, final alt, retained entries kept)
  -> photo-gate --reply done --placements
```

Rejected: 1b codex exec (no 2.5 selector, output dug from CODEX_HOME, plan limits 3-5x, stdin trap); 2b hero per empty folder (spend on pages without a photo need); 2c saved network setting (silent recurring spend, signposts 3a); 3b title templates (recreates keyword mismatch); 4b folder occupancy (reuses a different plan's or changed image).
Standing consultant dissent: B7 computed cost field in provenance (A: usage tokens only, no price table in code).

## Charting proofs, 2026-11-13 (A, door t3k)

Need N1 supplied: operator 2026-11-13, verbatim "I created the API key". Presence check (akrogon `gaps` over slots/leaf-drafts/presence/readiness.yaml, holder `/home/ivan/Work/personal/MDConsultingNY/Younger You Aesthetics`) printed `[]`. The key value was never read or printed: the probes ran with `bun --env-file=<consumer>/.env`.

- P1 free. Command: `bun --env-file=<consumer>/.env slots/p2/p1.ts` = `GET https://api.openai.com/v1/models/gpt-image-2.5-flare-2026-09-08`. Identity: the consumer repo's `OPENAI_API_KEY`. Version: bun 1.4.4. Result: 200, id `gpt-image-2.5-flare-2026-09-08`, owned_by system, shutdown_date null, request 16cb62ef-8265-4dce-89f7-cb8eb4b56605. Cleanup: none. Limits: no generation entitlement or billing.
- P2 paid, under the standing approval (2026-11-09 "o2 - I approve all the tests immediately."), grant recorded first in slots/leaf-drafts/presence/readiness.yaml (at most 4 generation requests). Command: `bun --env-file=<consumer>/.env slots/p2/p2.ts`: two jobs, the same lip filler subject on site-01 (warm, close) and site-02 (cool, wide), the request shape of producer-shape-final pick 1 (`model gpt-image-2.5-flare-2026-09-08, size 1536x1024, quality medium, n 1, output_format jpeg`) plus the fixed constraint block. Result: 2 requests sent, both 200, no moderation refusal; req_d9bc3b88d9e84f0badd4abfb2d345855 12.0 s 136302 bytes, req_74c7996c65114293808de2e212bdb42a 10.6 s 157582 bytes; both start `ffd8ff` (JPEG), response echoes `output_format jpeg, size 1536x1024, quality medium`; usage 122/123 text input tokens, 343 image output tokens each; both pass `validatePhotoEntries` as `hero-image`/`hero` entries; sha256 7683c5db…4e22 and cf43544a…b3c2 differ. Viewed by A: both show the lip filler treatment and are visibly different (palette, framing, chair). Outputs kept in slots/p2/. Cleanup: none needed (local files only). Limits: not 100-300 image throughput, not the reviewer's catch rate, not cost per image in dollars (usage tokens only).
- P2 finding F1: the constraint "people unidentifiable or absent" was not fully met. site-01 shows the client's lower face and nose, site-02 the client's face in profile with eyes closed. A prompt cannot guarantee it; the leaf must name who catches it (design correction D1).
- P3 paid, same grant (requests 3 and 4 of 4; the bound is now used up). Command: `bun --env-file=<consumer>/.env slots/p3/p3.ts`: P2's two jobs with the constraint line changed to "No visible face: people shown from behind, from the shoulders down, or as hands only" (correction D1), one attempt each, raw response bodies saved. Result: 2 requests, both 200; req_0777b128fe8f4f5993d2efdccbd006cb 10.3 s 135122 bytes, req_c4693543a93247bca024804c39a709b1 11.4 s 154625 bytes; JPEG 1536x1024 medium, 124/125 input and 343 output tokens; both pass `validatePhotoEntries`. Viewed by A: in both, the practitioner's hands cover the eyes and only lips, chin and neck show; neither person is recognizable; both show the treatment and differ visibly. Kept in slots/p3/ (raw responses are the leaf's recorded fixtures; P2's stripped responses removed, its JPEGs kept). Cleanup: none needed. Limits: two outputs on one treatment; a face treatment needs part of the face, so the placement rule (D1) judges "recognizable", not "visible".
