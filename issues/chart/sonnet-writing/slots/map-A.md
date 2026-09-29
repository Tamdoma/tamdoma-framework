# Map A: writing skills to claude-sonnet-5-5

## Live surface
- Every SKILL.md pins `model: claude-opus-5-5`; contracts-verify enforces one `EXPECTED_MODEL` for all skills (`.claude/workflow/scripts/contracts-verify.ts:340,411-416`) and for `_template` (:437-448). `skill-effort-pins.test.ts:31` repeats it.
- Runtime guard compares every assistant message model to the skill pin (`.claude/hooks/infrastructure/effort-evidence.ts:198-200`), so a Sonnet pin is enforced once contracts allow it.
- Batch workers run inside `meta-batch-slot-1..5`, which pin opus/medium. `slot-worker-pin-mismatch` forces every `batch:` worker to match every slot (`contracts-verify.ts:431-436`). write-batch and write-satellite-batch are two of 12 batch workers.
- Binding lock X1-A (closed/opus-effort-tiers/chart/forks/slot-execution.md): one pool, tiered pools foreclosed, "a future worker on another tier needs an explicit pool decision".
- Binding lock W4-A (effort-table.md): paired side-by-side check (repeated trials, fixed criteria, blind judge for copy, time and tokens) before any later pin change. No harness exists, only a `paired_check` record basis in the oracle (`contracts-verify.ts:336`).
- Writing skills that produce reader copy: write-content (parent, dispatches write-batch), write-batch, write-draft-landing-copy (high), write-draft-pitch-copy, write-satellite-batch (satellite bodies in-session), write-satellite-content (script phases, low). Planners with write- prefix: write-network-link-plan, write-satellite-publish-cadence (low). Possible non-prefixed copy: cast-draft-changelog, dev-create-pitch.
- In-flight: inline-effort-unpin (implement) edits the effort oracle in contracts-verify.ts. File overlap only, not a dependency.

## Outside research (2026-09-29)
- better-than-training: Anthropic launch page https://www.anthropic.com/claude-sonnet-5-5 : "Like Opus 5.5, Sonnet 5.5 writes more clearly than our previous generation"; "Opus 5.5 remains clearly stronger at complex, open-ended work requiring sustained judgment". GDPval-AA 1844 vs 1846 Opus. $2/$10 vs Opus $4/$20.
- better-than-training: claude-api skill model table: effort default high on Sonnet 5.5, levels recalibrated from Sonnet 5; Opus 5.5 default medium. Same pin label means different depth.
- practitioner: Simon Willison 2026-09-28 (simonwillison.net) hands-on is coding/SVG only, notes an over-thinking effort bug shared with Opus.
- practitioner (previous gen): Noren blind fiction test (usenoren.ai) of Sonnet 5: "writes clearly, does not collapse" but picks the most legible, least nuanced version; lost to Opus 4.8 and Fable 5.
- Searches for Sonnet 5.5 hands-on copy/marketing tests (HN 49881850, Substack reviews, "Sonnet 5.5 writing test") found none. Release is one day old.

## Forks
1. Does the switch ship now, or only after the W4-A paired blind check shows Sonnet copy holds against Opus on real unit specs?
2. Batch pool: dedicated writing slot pool on Sonnet (reverses X1-A), or move all slots and all 12 batch workers, or keep batches on Opus?
3. Scope: which skills count as writing (copy producers only, all write-*, plus cast-draft-changelog / dev-create-pitch)?
4. Effort: keep current labels (medium/high/low) on Sonnet, or re-pick since levels are recalibrated?

## Pitfalls
- Moving only parents (write-content) changes nothing, since pages are written in write-batch inside Opus slots.
- Oracle rewrite collides textually with inline-effort-unpin; land order is free, rebase needed.
- Sonnet's weakness per Noren and Anthropic is judgment under ambiguity. Landing and pitch copy is persuasion work closest to that.

## Recommendation
Chart a paired check first (fork 1), then a per-skill model oracle plus a writing slot pool.
