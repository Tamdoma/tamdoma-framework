# Position

The implementation brief is directionally right: [05] should ship the source-agnostic ingest layer as skill-local data subroutines, one canonical fixture set, and verification that the API path and CSV path converge at `csv-normalise`. The important implementation correction is path shape. This repository's dispatcher and existing backlink prep subroutines use flat two-segment subroutine files such as `subroutines/prep/csv-ingest-doctor.md`, not nested `subroutines/data/<name>/SUBROUTINE.md` files. The implementation should therefore create:

- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-referring-domains-pull.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/csv-normalise.md`

The second implementation correction is reachability. `test-audit-backlink-portfolio/SKILL.md` currently says `scope=pull` remains a scaffold stop. If [05] only adds files and table rows, the blueprint's `backlink-pull` phase will still not run the ingest sequence in Direct Mode. The lowest-complexity fix is to add a pull orchestrator subroutine, likely `subroutines/phases/whole-skill-pull.md`, and update `SKILL.md` so `scope=pull` dispatches it while `scope=analysis` and `scope=review` remain scaffold stops. That orchestrator should read the manifest produced by setup, branch on `manifest.input_source`, run the three API pulls before `data/csv-normalise` for API mode, and run only `data/csv-normalise` for CSV mode.

The `BacklinkPull` contract should otherwise follow the planning synthesis exactly: aggregate `AnchorSummaryRow[]`, aggregate `ReferringDomainRow[]`, per-link `BacklinkRow[]`, core `is_spam: boolean | null`, optional `spam_score_raw?: string`, and `link_type` kept separate from `rel_attributes`.

# Recommended Direction

Implement the slice in this order:

1. Author flat data subroutines first. Match the frontmatter and section style already used by `prep/csv-ingest-doctor.md`; do not introduce a parallel `SUBROUTINE.md` folder convention.
2. Add `phases/whole-skill-pull.md` as the only orchestration layer for the pull phase. Keep the three API pulls and `csv-normalise` as leaf procedures.
3. Update `SKILL.md` by registering the four data leaves plus the pull orchestrator, and by changing only the `scope=pull` branch from scaffold stop to pull dispatch. Preserve setup behavior and keep analysis/review scaffolded.
4. In `csv-normalise.md`, make the required-column sets a verbatim visible block matching `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md`.
5. Put fixture files under `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/`, with `raw/anchors.csv`, `raw/referring-domains.csv`, `raw/backlinks.csv`, and `manifest.json`.
6. Add a small skill-local verification script rather than a broad framework abstraction. A good target is `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`, because the existing `kit-smoke-check.py` already establishes skill-local Python checks for backlink kit integrity.
7. Wire verification into the normal repo gates with focused commands: run the fixture verifier, `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` if the implementation changes shared dispatch shape.

For API pull docs, record the exact external behavior as a procedural contract, but do not spend quota. The docs should specify auth, endpoint, query params, output CSV fields, quota header capture from `x-api-units-cost-total-actual`, and HALT conditions with status code plus response body context.

# Risks

1. **Dispatcher-incompatible paths.** The implementation plan's nested `data/<name>/SUBROUTINE.md` paths conflict with `.claude/skills/meta-update-skill-subroutines/libraries/dispatcher-contract.md` and the live prep files. If implemented literally, the subroutines may exist but not be loadable through standard `subroutines: ["data/csv-normalise"]` dispatch.

2. **Pull phase remains a scaffold.** `SKILL.md` currently stops for `scope=pull`. This issue's objective is not met until the blueprint's pull phase can reach the ingest pipeline from Direct Mode, not just exact subroutine dispatch.

3. **Required-set parity can rot if it is only prose.** The normaliser and prep doctor must share the same required headers. The implementation should add a verifier that parses both markdown files and fails when the required sets diverge.

4. **Fixture counts in the implementation brief are internally inconsistent.** It says roughly 250 rows in places, then lists 300 anchor rows and 270 backlink rows. Implementation should follow the explicit cluster sums and make the README/manifest say those counts plainly.

5. **Alias handling can accidentally become permissive.** Unknown headers should be preserved and reported, but missing required canonical columns must hard-fail. Do not allow aliases to hide a missing canonical field unless a declared alias actually appears in the source header.

6. **Manifest input discovery is under-specified.** Setup writes the manifest path, but pull scope needs a deterministic way to receive it. The pull orchestrator should require `manifest_path` from handoff inputs or a resolved upstream output, then HALT when absent. It should not glob for the newest run.

# Simpler Alternative

If implementation synthesis wants to stay stricter to the current brief, skip the full Direct Mode pull orchestrator in this issue and only register the four flat `data/*.md` subroutines plus fixture verifier. That is smaller, but it leaves `scope=pull` scaffolded and means [14] or a later phase-wiring issue must explicitly own making the blueprint's pull phase runnable.

I do not recommend that smaller option unless the team intentionally wants [05] to be contract-only. The planning and implementation briefs both say downstream planners should be able to run the fixture through `csv-normalise`, and the live blueprint delegates `backlink-pull` target selection to `SKILL.md`; the orchestrator is the small piece that makes those two facts meet.

# Checklist

- [ ] Use flat dispatcher-compatible files under `subroutines/data/*.md`, not nested `SUBROUTINE.md` paths.
- [ ] Keep all subroutine IDs exactly two segments: `data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-backlinks-pull`, `data/csv-normalise`, and, if accepted, `phases/whole-skill-pull`.
- [ ] Update `.claude/skills/test-audit-backlink-portfolio/SKILL.md` subroutine table for the new files.
- [ ] Change `scope=pull` from scaffold stop to pull dispatch only after the pull orchestrator exists.
- [ ] Preserve existing setup behavior exactly.
- [ ] Preserve analysis/review scaffold-stop behavior until their own issues land.
- [ ] In API mode, run anchors, referring domains, backlinks, then normalise.
- [ ] In CSV mode, run only `csv-normalise` after setup's `csv-ingest-doctor` has passed.
- [ ] Require `manifest_path` for pull scope; do not infer newest run from filesystem state.
- [ ] Write API pull outputs to `seo/<site-slug>/backlink-pulls/<run_id>/raw/`.
- [ ] Document quota cost capture from `x-api-units-cost-total-actual` and record missing header as `null` with a warning.
- [ ] Keep `BacklinkPull` shape aligned with planning synthesis.
- [ ] Keep `link_type` and `rel_attributes` separate.
- [ ] Keep numeric spam score out of core fields; preserve `spam_score_raw` only as optional CSV enrichment.
- [ ] Preserve unknown headers in row-level `extra` and record names in `manifest.unknown_headers`.
- [ ] Hard-fail missing required canonical headers after alias resolution.
- [ ] Add fixture files under `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/`.
- [ ] Use synthetic `.test` domains only.
- [ ] Add a fixture README or manifest section that states exact cluster counts.
- [ ] Add a skill-local verifier for required-set parity, fixture shape, `.test` domain usage, rel-attribute parsing examples, `is_spam` boolean parsing, `spam_score_raw` preservation, and unknown-header reporting.
- [ ] Run the focused verifier plus `bun run skills:scan --json`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run framework:verify` if shared dispatch or skill shape is touched.

## Rebuttal Addendum

Claude's implementation position is strong on the two repo-shape corrections that matter most: flat dispatcher-compatible subroutine files and a `phases/whole-skill-pull.md` orchestrator so `scope=pull` stops being a scaffold. Codex fully accepts those points. The implementation synthesis should treat them as settled unless another constraint appears.

The main pushback is that Claude's position argues from a stale version of the planning brief in a few places. The live inherited planning plan already contains the synthesized `AnchorSummaryRow`, `ReferringDomainRow`, and `BacklinkRow` shape, `is_spam` boolean core, optional `spam_score_raw`, split `link_type` and `rel_attributes`, fixture location under the skill kit, and the Ahrefs v3 endpoint corrections. Implementation should not re-litigate those as if the plan still had the old `AnchorRow` or numeric spam-score model. It should carry the synthesized shape forward.

Specific rebuttal points:

1. **[04] required columns are the floor, not the whole `BacklinkPull` contract.** Claude correctly anchors required-column parity to `csv-ingest-doctor.md`, but then narrows the proposed row types to mostly the [04] minimum. The planning and implementation plans require more normalized fields than [04] validates: `AnchorSummaryRow` includes `dofollow_links`, `top_domain_rating`, `first_seen`, `last_seen`, and `is_spam`; `ReferringDomainRow` includes `traffic_domain` and `is_spam`; `BacklinkRow` includes `traffic`, `last_seen`, `link_status`, snippets, `is_redirect`, and optional `spam_score_raw`. The doctor only proves the bundle has enough columns to proceed. The normalizer still owns the richer downstream shape.

2. **Do not add `is_dofollow` as a core `BacklinkRow` field unless synthesis explicitly changes the contract.** Claude proposes carrying `is_dofollow` in the row because [04] requires the source column. Codex disagrees. The planning decision intentionally exposes `rel_attributes.nofollow`, `rel_attributes.ugc`, and `rel_attributes.sponsored` as the canonical downstream signal. `is_dofollow` is a source-column compatibility input used to derive `rel_attributes.nofollow = !is_dofollow` when no explicit `is_nofollow` exists. Keeping both in the core shape invites downstream consumers to choose conflicting truth sources. If the raw source column must be preserved, put it in `extra` or document it as a parsing input, not a first-class output field.

3. **Keep the fixture TLD as `.test`.** Claude suggests `*.fixture.invalid`, which is also reserved, but both phase plans explicitly say to use `.test` and the planning fixture names already use `fixture-pestpro.test` / `pestpro.test`. No implementation benefit justifies changing the fixture domain convention during rebuttal.

4. **Keep the explicit fixture cluster sums unless synthesis revises them.** Claude's fixture sketch drops anchors to roughly 80 aggregate rows and changes cluster counts, while the implementation plan says `anchors.csv` is 300 rows and `backlinks.csv` is 270 rows by cluster sum. The counts are intentionally a little over the original "about 250" because the cluster math was made explicit. The implementation can make row generation ergonomic, but it should not silently shrink the fixture and weaken downstream detector coverage.

5. **Avoid reintroducing numeric spam-score bands as fixture semantics.** Claude's "explicit toxic SS>=80" cluster should be reframed. The planning decision says toxicity is encoded through `is_spam`, DR, traffic, rel attributes, topicality, and first-seen narrowness, with `spam_score_raw` preserved only as optional CSV enrichment. A subset of rows may carry `spam_score_raw`, but the fixture should not teach downstream [15]/[16] that numeric SS is the core toxicity axis.

6. **Endpoint names should stay exact.** Claude's parenthetical "`/site-explorer/all-backlinks` (or `/site-explorer/backlinks` per cursor variant)" creates unnecessary ambiguity. The planning synthesis chose `/site-explorer/all-backlinks`. Implementation docs should use that endpoint unless current official docs prove a change during implementation reference acquisition.

7. **A shared required-set library is probably overkill for this slice.** Claude's risk section suggests `csv-normalise` should read its required set from a shared source-of-truth block or both files should reference a shared library. Codex prefers the smaller plan already in the implementation brief: repeat the required sets visibly in `csv-normalise.md` and add a parity verifier that fails if they drift. That keeps [04] untouched and still makes drift objective.

8. **`expected-normalised.json` is acceptable only as a test fixture, not as a runtime artifact.** Claude rejects writing `normalised.json` at runtime, and Codex agrees. A snapshot under `kit/fixtures/canonical-pull/expected-normalised.json` can still be useful for the verifier if synthesis wants it, as long as the runtime contract remains in-memory `BacklinkPull`.

Net: merge Claude's dispatcher and pull-orchestrator recommendations with Codex's contract-preservation guardrails. The synthesis should update the implementation plan paths from nested `SUBROUTINE.md` files to flat `data/*.md`, add `phases/whole-skill-pull.md`, keep `scope=analysis` and `scope=review` scaffolded, and keep the synthesized planning `BacklinkPull` shape intact rather than narrowing it to [04]'s minimum header set.

### Second-Round Rebuttal Addendum

Claude's rebuttal mostly resolves the implementation forks, and Codex accepts the merged direction Claude states at the end. There is no longer a decision that needs user escalation.

Codex accepts these Claude rebuttal points:

1. **Keep `expected-normalised.json` as a test fixture.** This is useful as a byte-for-byte reference for the canonical fixture output, as long as it remains under `kit/fixtures/canonical-pull/` and does not become a runtime artifact. The synthesis should include it in the fixture deliverables and make the verifier compare canonicalized JSON.

2. **Keep quota-cost simulation tests.** Codex's first pass named quota capture, but Claude's rebuttal correctly makes the accumulation and missing-header cases explicit verification items. Those tests should stay.

3. **Use exact row counts in `INDEX.md` and assert them.** This is the clean resolution to the "about 250" versus explicit cluster-sum tension. The implementation plan should name exact counts once, put them in the fixture index, and have the verifier enforce them.

4. **Require `manifest_path` for pull scope.** Claude's concession aligns with Codex's original concern: `phases/whole-skill-pull.md` should not glob for the newest run.

One small guardrail remains: `expected-normalised.json` must not become the thing downstream subroutines bind to. The runtime contract is still in-memory `BacklinkPull`; the JSON snapshot is only a verifier oracle for the canonical fixture. If synthesis states that distinction plainly, the remaining apparent disagreement disappears.

Final Codex position after the second round: synthesize now. The implementation plan should merge Claude's accepted verification additions with Codex's dispatcher-path, pull-orchestrator, `.test` fixture, required-set parity, and `BacklinkPull` preservation requirements. No further rebuttal round is needed.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-04-30: Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live repo context. Peer implementation file was not read.
- 2026-04-30: Codex rebuttal addendum written against Claude's independent implementation position only. Claude's rebuttal addendum was not read.
- 2026-04-30: User explicitly requested a rebuttal of the rebuttal. Codex read Claude's rebuttal addendum and added a second-round clarification accepting the remaining useful verification additions and closing the loop.
