# Brief: photo-generate

## What

Add an optional producer to the satellite-network-v2 `network-photo-gate` dispatch. Before the operator answers `done`, the orchestrating agent may write a generation plan `00-network/photo-generation-plan.json`: per selected site one photographic direction, the selected pages (by sitemap slug) each with a page-specific subject, and a one-line reason for each eligible page it skips. A new Bun CLI `.claude/skills/dev-render-satellite/scripts/photo-generate.ts` prints the plan's job count, fixed settings, request limit and plan hash without calling anything; the operator approves that hash in the same dispatch; the CLI run with that approval calls the OpenAI Images API (`POST /v1/images/generations`, model `gpt-image-2.5-flare-2026-09-08`, 1536x1024, quality medium, n 1, JPEG) once per job, saves the returned JPEG bytes unchanged as `06-images/pages/<slug>/generated.jpg` and records each attempt in `00-network/photo-generation.json`. The placement lane then places the generated files through the existing `photo-gate.ts --reply done --placements`.

## Why

The photo gate only creates empty folders, so operators source photos by hand. On network `younger-you-sacramento-2026-11`, 17 of 30 hand-picked stock photos did not show their page's treatment, and generated replacements fixed them (Tamdoma/tamdoma-framework#576). The relevance check already landed (photo-relevance-review); the producer is the remaining part.

## Done-criteria

1. Run with an approval equal to the plan's hash, the CLI saves one JPEG per job from the Images API response bytes unchanged at `06-images/pages/<slug>/generated.jpg`, writes one provenance entry per attempt (plan hash, site, slug, file, model snapshot, full prompt, settings, request id, start and finish times, outcome `saved`, `failed` or `uncertain`, usage tokens, sha256 of the saved file, and status and error body on failure), and `photo-gate.ts --reply done --placements` accepts a saved file as a `hero-image` entry.
2. Run without an approval, or with one that differs from the plan's hash, the CLI makes no Images API call: it prints the job count, settings, request limit and hash, and an unequal approval exits non-zero naming both hashes.
3. Run again under the same approval, the CLI makes no call for a job whose latest entry is `saved` with the same plan hash, prompt and settings and a sha256 equal to the file's current bytes, and none for a job with an `uncertain` entry or with 2 requests already recorded; a request that fails or times out after it was sent is recorded `uncertain` and reported as possibly charged; an unparseable provenance file stops the run before any call.
4. A 429, a 5xx or a network error before the request is sent is retried once within the job's 2-request limit with a structured warning; any other 4xx is not retried; the last error raises with the request parameters, status and body; the API key never appears in output, argv, error text or provenance.
5. Every request carries the fixed constraint block of the design, with "Treatment or equipment visible." only for jobs marked `treatment_visible`.
6. `photo-gate.md` tells the agent how to write the plan and get the hash approved inside the same dispatch, and tells the placement lane to carry every retained entry of each site it touches and to leave out a generated file (named in `photo-generation.json`) that shows a recognizable face, with a one-line reason in the run report.
