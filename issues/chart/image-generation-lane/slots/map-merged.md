# image-generation-lane, merged map notes (A, B) — 2026-11-09

Sources: /home/ivan/Work/infra/tamdoma/framework/issues/chart/image-generation-lane/slots/map-A.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/image-generation-lane/slots/map-B.md (both blind). These maps carry each slot's independent position on every fork below, so they serve as the blind notes for fork `producer-shape`.

## Agreed shape

- Backend: a repo Bun CLI calling `POST https://api.openai.com/v1/images/generations` with `OPENAI_API_KEY` from the consumer repo's `.env`, model pinned `gpt-image-2.5-flare-2026-09-08`, 1536x1024, n=1, JPEG. Rejected: `codex exec` with ChatGPT login (built-in `gpt-image-2`, no 2.5 selector, no output-path flag, stdin trap, plan limits used 3-5x faster), official Go `openai` CLI (not installed, adds a tool), both behind a switch. (A,B) Cost: API spend and one API key per consumer repo.
- Position: inside the existing gate dispatch, before `done`, as a separately callable producer CLI; no new blueprint phase; ordinary `done`/`skip`/`keep` make zero calls. (A,B)
- Opt-in: per run, against a concrete plan listing pages, count, model, size, quality and attempt bound; nothing persisted as a network default; a saved artifact is no permission to rerun. (A,B) B adds: the approval binds to the plan hash.
- Prompts: the orchestrating agent authors one page-specific subject per selected page from the parsed sitemap row and the page body, plus one authored photographic direction per site (light, framing, palette, mood); the fixed constraint block (photorealistic, 3:2 landscape, people unidentifiable, no text/logos/brands/watermarks/readable screens) comes from one definition in code. No slug or title templates, no second LLM call. (A,B) B: `homepage-directions.json` does not exist yet at this gate on a fresh network, and `persona-seeds.json` holds only `seed` and `sites`, so the direction is authored in the plan.
- Uniqueness: within this network only; exact-duplicate prompt and output sha256 refused; visual sameness judged by the agent across sites; no perceptual score, no cross-repo registry. (A,B)
- Alt: draft from the subject, finalized by the existing placement lane after viewing bytes. (A,B)
- Provenance: one structured record under `00-network/`, written by the CLI at save time: site, page, file, model snapshot, full prompt, settings, request id if returned, timestamps, sha256, usage tokens, outcome; failed or uncertain attempts kept; a separate contract from the manual `photo-sources.tsv`. (A,B)
- Placement: generated files are candidates in the drop folders and go through the existing placement lane and `--reply done --placements`; `hero-image` (target `hero`), never `hero`. (A,B) B F4 (A checked `replyEntries`: `done` returns only the group's entries): placements must carry each site's retained entries too, or a partial addition erases existing photos.
- Review: unchanged relevance rule and rendered review; no source exemption; no automatic regeneration; a replacement needs a fresh opt-in. (A,B)
- Retries and resume: bounded transient retries counted against the attempt bound, structured warnings, then raise with params, status and body; completed jobs of the same plan are not called again; an ambiguous timeout is reported as possibly charged. (A,B)
- Batch API, stock retrieval and Codex route: off route now. (A,B)

## Points where slots differ

1. Coverage. A: a hero for every still-empty page folder by default. B: an explicit per-page selection with skip reasons; no promise of a subject photo on factual or contact pages.
2. Output normalization. A: request JPEG 1536x1024 and add no conversion; the existing `validatePhotoEntries` refuses anything else. B: validate bytes and normalize through installed `sharp` only when necessary, keeping the provider bytes' hash.
3. Live rendered review in the leaf. B C6: the leaf proves existing rendered review accepts a useful generated photo and rejects an off-topic one. A: none; the relevance review is unchanged and has its own tests; a live model run would be a new proof burden for unchanged code.
4. Charting proof size. A: one generation call, at most 2 attempts. B: two different-site jobs for the same treatment, at most 4 attempts, recording request ids, latency, usage.
5. Resume key. A: folder occupancy plus provenance. B: job id plus saved output hash in the plan's record.

## Evidence (tiers)

- better-than-training: photo-gate.ts (`runPhotoGate`, `replyEntries`, parseArgs), photo-image.ts (`validatePhotoEntries`, `MAX_LONGEST_SIDE` 1600, JPEG/WebP only), photo-gate.md "Procedure" 3 (reply inside the same dispatch), satellite-review-records.ts (`PHOTO_RELEVANCE_RULE_*`), verify-rendered-review.ts (`requirePhotoVerdicts`), generate-sitemap.ts (`SitemapPage` page_kind, display_title, subject, city), package.json `sharp`.
- better-than-training, read 2026-11-09: OpenAI gpt-image-2.5-flare model page (snapshot 2026-09-08, $5/M text in, $30/M image out, Build tier 20 images/min), image generation guide (1536x1024, JPEG/WebP, quality low..max), Images create reference (no seed), learn.chatgpt.com image-generation (Codex built-in gpt-image-2, API key for larger batches), rate-limit and error-code guides.
- practitioner, read 2026-11-09: Daniel Vaughan, codex.danielvaughan.com 2026-06-04 (Codex output lands in `$CODEX_HOME/generated_images/`, batches need pacing, API for large runs); OpenAI image prompting cookbook (explicit photorealism, framing, exclusions).
- Free observations: `codex --version` 0.167.0, `codex features list` image_generation stable true, `codex exec --help` no image output flag, `codex login status` ChatGPT login, `command -v openai` none. B names-only `.env*` scan of framework and MDConsultingNY consumer roots: no `OPENAI_API_KEY` declared.

## Pitfalls and removals

- stdin and output-path traps: removed by the API backend. (A,B)
- `placement: "hero"` rejected: existing validator plus a real `hero-image` entry in the leaf proof. (A,B)
- Retained photos erased by a partial `done`: merged placements, leaf criterion. (B; A confirmed)
- Re-entry charges again: same-plan completed jobs skipped; leaf criterion. (A,B)
- Model alias drift: dated snapshot pinned in plan and provenance. (A,B)
- Key leak: read inside the CLI, never printed, never on argv, never in provenance. (A,B)
- Off-topic or fabricated-identity output: byte inspection in the placement lane plus rendered review. (A,B)

## Open questions

- Need: `OPENAI_API_KEY` in the consumer repo that will run the lane (younger-you-aesthetics or another), on an API org with GPT Image 2.5 access. Not present in any inspected `.env*` (B). Blocks the charting proof.
