# Merged territory map (A, B) 2026-09-29

## Runtime
- Model is chosen by the host from skill frontmatter when `context: fork` (Claude Code skills docs, read by B). Every live skill pins `claude-opus-5-5`. (A,B)
- contracts-verify holds one global `EXPECTED_MODEL` (`contracts-verify.ts:340`, checked `:411-416`, template `:437-448`); `skill-effort-pins.test.ts:31` repeats it; `make-batch-slots.sh:19` regenerates slots with Opus. (A,B)
- Pretool admits a slot only when slot and worker pins match (`pretool-skill.ts:161-216`, `effort-guard.ts:93-99`); completion checks every assistant message's model (`effort-evidence.ts:198-200`). A wrong-model run is caught, so pins are live. (A,B)
- Batch workers run inside `meta-batch-slot-1..5` (Opus/medium). The slot renders the worker body, so the worker's own `model:` is never a separate launch (`inject-context.ts:269`). Orchestrator picks the lowest free slot, not by model (`parallel.md:103`). (A,B)
- Lock X1-A (closed/opus-effort-tiers slot-execution, 2026-09-23): one pool, tiered pools foreclosed, "a future worker on another tier needs an explicit pool decision". (A)
- Lock W4-A (closed/opus-effort-tiers effort-table, 2026-09-23): paired side-by-side check (repeated trials, fixed criteria, blind judge for copy, time and tokens) before any later pin change. No harness exists; only a `paired_check` record basis (`contracts-verify.ts:336`). (A)
- Oracle Effort type allows only low/medium/high (`contracts-verify.ts:333`). (B)

## Copy producers
- Primary: write-content → write-batch (site pages, medium), write-draft-landing-copy (high), write-draft-pitch-copy (medium), write-satellite-content prep (chrome.json copy, low) → write-satellite-batch (satellite bodies, medium). (A,B)
- Search copy: test-audit-technical-seo → test-meta-tag-batch writes title tags and meta descriptions. (B)
- write- prefix but planning only: write-network-link-plan, write-satellite-publish-cadence (its prompt bans article prose). (A,B)
- Edge: cast-draft-changelog renders operator narrative deterministically; design-create-mockup refine and dev-build-astro annotation apply accepted edits. (B)
- Other 9 batch workers write artifacts, not prose (design, dev, test). (B)

## Outside evidence (read 2026-09-29)
- Anthropic launch page: "Like Opus 5.5, Sonnet 5.5 writes more clearly than our previous generation"; "Opus 5.5 remains clearly stronger at complex, open-ended work requiring sustained judgment". GDPval-AA 1844 vs 1846. $2/$10 vs $4/$20. "Up to 30% less per task" is against Sonnet 5, not Opus. (A,B)
- Effort levels on Sonnet 5.5 are recalibrated (A). Default is medium in Claude Code and the apps, high on the Claude Platform; this repo runs Claude Code forks (B, launch page).
- r/WritingWithAI blind benchmark 2026-09-29 (10 script tasks, 5 drafts each, 3 AI judges): Sonnet 5.5 #2 behind Opus 5.5; Sonnet at max ≈ $1.32 and 13 min per script, Opus xhigh matches it at about half the cost. Opened by B; A could not fetch reddit. Author-reported, small sample, AI judges. (B)
- Angus Sewell 2026-09-25: Opus 5.5 marketing copy 4/5, still needs revision; no Sonnet run. (B)
- Simon Willison 2026-09-28: hands-on is coding/SVG only. (A)
- Noren blind fiction test of Sonnet 5 (previous gen): clear, but picks the least nuanced version; lost to Opus 4.8 and Fable 5. (A)
- r/WritingWithAI discussion 2026-09-28/29: one user prefers Sonnet's voice consistency in long roleplay, another prefers Opus dialogue and character voice but finds Sonnet's sentences cleaner. Anecdotes, no controlled prompts. (B)
- Neither consultant found a matched Sonnet-vs-Opus test on marketing or web copy. Release is one day old. (A,B)

## Forks
1. Evidence gate: switch now, measure first, or stay on Opus. (A,B)
2. Scope: which skills count as writing. (A,B)
3. Batch routing: writing slot pool, all slots, or batches stay Opus. (A,B)
4. Effort on Sonnet: keep labels or re-pick. (A,B)

## Pitfalls
- Moving only parents misses page bodies, which are written inside Opus slots; it still changes parent-authored copy such as satellite chrome.json. (A,B)
- Rewriting every Opus string in test fixtures hides mixed-model bugs; add mixed-model cases instead. (B)
- `provider-capabilities.json` does not select the writer. (B)
- Lower token price is not lower cost per accepted page if Sonnet needs higher effort or more repairs. (B)
- inline-effort-unpin (implement) edits the same oracle file. Overlap only. (A,B)
