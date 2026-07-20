# Write Satellite Content Quick Reference

## Invocation

Pass a `handoff-v1` JSON file as `$ARGUMENTS`. Use `mode: "per-site"` for full generation and `mode: "dry-run-feasibility"` for orchestrator preflight without prose generation.

## Refusal Policy

| `body_link_target_unsatisfied_policy` | Weaver behavior |
|---|---|
| `halt` | Record refusal evidence and halt with `BODY_LINK_REFUSAL_BLOCKED`. |
| `warn` | Record refusal evidence and continue. |
| `operator_override` | Record refusal evidence and halt until the orchestrator supplies explicit confirmation. |

`body_link_refusal_mode` is not a field. Relocation belongs to a new link-plan run with `excluded_slugs`.

Worked examples:

- `halt`: a body link planned on `contact` writes a refusal, finalizes halt evidence, and stops the site.
- `warn`: the same refusal is recorded and the site continues so audit can see the missing body placement.
- `operator_override`: the site stops and the orchestrator must record an explicit operator acceptance before resuming.

## Banned-Word Rerolls

Use `banned_token_path` and `universal_voice_bans_path` from the handoff. The provider hint reduces risk, but the deterministic paragraph scan is the correctness gate. Per-paragraph exhaustion halts with `BANNED_WORD_REROLL_EXHAUSTED`; run-level exhaustion halts with `WEAVER_REROLL_CEILING_EXCEEDED`.

Expected wall-clock guidance:

- Dry run: seconds per site because no prose is generated.
- Replay-backed test weave: seconds to low minutes for a 10-page fixture, depending on validation scope.
- Live Anthropic weave: budget one provider call per page plus optional anchor probes and banned-word rerolls; large `article` pages dominate runtime.

## Voice Seed

`voice_seed` validates against `.claude/workspaces/seo/satellite-network/schemas/voice-seed.schema.json`. Changes to the persona content hash or voice-seed schema version are drift axes, not silent updates.

## Drift Acceptance

Resume checks drift per axis: persona, sitemap, link-plan, dilutors, model, and voice-seed schema. Accepted drift is written to `weave-manifest.json` as `drift_acceptances`.

## Audit Relationship

Leaf 9 consumes `weave-manifest.json`, `refusals.json`, page front matter, and page-kind anatomy. The weaver must leave enough evidence for the audit to prove every planned client link was placed or refused.

## Leaf 11 Front Matter

Leaf 11 consumes `data/page-frontmatter.schema.json`. Page front matter does not include `placed_links`; the manifest owns placement evidence.

## Fallback

Normal v1 means all 14 canonical page kinds. If prompt tuning overruns, unsupported kinds halt with `UNSUPPORTED_PAGE_KIND` only after the unblocked subset covers one full sitemap for each live `site_type`: `partner_business`, `review_or_comparison`, `info_or_blog`, and `local_qa`.
