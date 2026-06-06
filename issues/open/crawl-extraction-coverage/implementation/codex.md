# Position

The implementation plan should not execute from the current `implementation/plan.md` scaffold yet. It should synthesize the approved planning decision into a concrete execution brief, then implement the smallest shared crawl-layer and ingest-contract change that preserves the two required outcomes: faithful capture when structured-data extraction is verifiably enabled, and an honest `data_not_available` gap when it is not.

The load-bearing implementation rule is this: the static export tier can express that `full` requests `Structured Data:All`, but only the per-crawl manifest may express whether structured-data extraction was actually captured. `EXPORT_TIER_FLAGS.full.exportTabs` already requests the tab, while `CrawlManifest` and `writeManifest` are the established per-crawl evidence surface (`integrations/seo-spider/shared.ts`). Ingest should therefore trust a new manifest field, not the export tier, not the presence of `structured_data_all.csv`, and not an all-empty CSV heuristic.

The implementation should land in the shared `executeCrawlAndFetch` path because both `pull` and `resolve` call that shared function (`integrations/seo-spider/commands/pull.ts`; `integrations/seo-spider/commands/resolve.ts`). This keeps the verification re-crawl from becoming a separate special case.

# Recommended Direction

1. Start by turning the planning decision into an execution-grade `implementation/plan.md`. The current implementation brief is still a scaffold, while the planning brief already resolves Fork A, Fork B, Fork C, the manifest truth-source rule, and the no-triage-change constraint.

2. Add a typed manifest state in `integrations/seo-spider/shared.ts`, preferably a narrow string union such as `StructuredDataExtractionState = 'enabled' | 'not_captured'`, with a snake_case manifest field such as `structured_data_extraction`. Avoid a boolean because `false` cannot distinguish "known disabled" from "not verified"; avoid `unknown` because the planning decision explicitly says absent/unknown must resolve to not captured for ingest purposes.

3. Thread that state through `writeManifest` and its call site in `executeCrawlAndFetch`. The value should be `enabled` only when the crawl command used a verified structured-data extraction contract. Every unverified state, including the default profile, old manifests, bare profile names, skipped extraction discovery, and ambient Screaming Frog config, should be documented as `not_captured` for ingest purposes (`integrations/seo-spider/shared.ts`; `integrations/seo-spider/docs/spider-config.md`).

4. Make the Screaming Frog mechanism discovery a blocking implementation step before choosing the command change. If the installed CLI exposes a direct structured-data extraction flag, add it in `buildScreamingFrogCommand` for the tier that requests `Structured Data:All` and test the emitted command. If it does not, encode the profile-based contract narrowly: require the named framework-owned `.seospiderconfig` profile that has structured-data extraction enabled, pass it through the existing `--config` surface, and set the manifest field to `enabled` only when that verified profile contract is used. Do not mark a crawl as captured merely because `--config recommended` or any other unverified profile name was present.

5. Update `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` so the `structured-data` handler checks the manifest field before interpreting a present `structured_data_all` export. When the manifest says `not_captured`, emit one `data_not_available` finding for structured data before the summary handler runs. Also add `structured-data` to the absent conditional handler list so a missing structured-data export is a visible gap too. Leave `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` unchanged because `data_not_available` already becomes a visible `Data Gaps` item and `structured-data-summary` rules already exist.

6. Keep tests on the existing host-native surfaces: `integrations/tests/seo-spider-shared.test.ts` for command construction and manifest contents, `integrations/tests/seo-spider.test.ts` for pull/resolve manifest propagation, and `integrations/tests/seo-spider-subroutines.test.ts` for the ingest/triage contract text.

# Risks

- The main risk is over-trusting a profile name. The repo can see that `--config` forwards a `.seospiderconfig` path, but it cannot prove the remote profile's internal extraction settings from a name alone (`integrations/seo-spider/docs/spider-config.md`). The implementation must either verify the profile contract during the pass or keep the manifest at `not_captured`.
- A direct CLI flag may not exist on the installed Screaming Frog build. The plan should make that discovery explicit rather than hardcoding a guessed flag into command construction.
- Ingest can regress if it treats a present empty `structured_data_all.csv` as enough evidence. The new manifest check must happen before the summary handler emits `structured-data-summary` (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`).
- Triage edits are tempting but unnecessary. Changing triage would increase the blast radius and risks weakening the existing structured-data rules that the planning decision explicitly preserves (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`).

# Simpler Alternative

The smallest acceptable implementation is the honesty half only: add the non-null manifest state, default unverified crawls to `not_captured`, and update ingest so present-but-unextracted structured-data exports become `data_not_available`. That removes the false "zero structured data" finding immediately.

That simpler path is only acceptable as the planning-approved bounded fallback if the Screaming Frog extraction mechanism cannot be verified during implementation. It should not be presented as the successful end state, because the user explicitly wants a verification re-crawl of valid JSON-LD to clear the finding.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the approved planning decision before execution; do not execute from the scaffold.
- [ ] In `integrations/seo-spider/shared.ts`, add a non-null structured-data extraction state to `CrawlManifest`.
- [ ] Populate the state in `writeManifest` from information known on the shared crawl path.
- [ ] Verify the installed Screaming Frog CLI extraction mechanism before adding command behavior.
- [ ] If a direct CLI mechanism exists, add it in `buildScreamingFrogCommand` for crawls that request `Structured Data:All`.
- [ ] If the mechanism is profile-based, use only a named verified framework-owned profile contract as evidence for `enabled`.
- [ ] Keep `pull` and `resolve` untouched except for behavior inherited through `executeCrawlAndFetch`.
- [ ] Update `spider-findings-ingest.md` so manifest `not_captured` causes structured data to emit `data_not_available` before the summary handler runs.
- [ ] Add `structured-data` to the absent conditional export list in `spider-findings-ingest.md`.
- [ ] Leave `spider-findings-triage.md` severity and fixability tables unchanged.
- [ ] Add or update tests in `integrations/tests/seo-spider-shared.test.ts`, `integrations/tests/seo-spider.test.ts`, and `integrations/tests/seo-spider-subroutines.test.ts`.
- [ ] Run the focused seo-spider tests, then `bun run integrations:verify` if the integration contract changed.

## Rebuttal Addendum

Claude's position is strongest where it names the default crawl path explicitly: the SEO blueprint and crawl subroutine currently call `seo-spider:pull --url <target>` with no `--config`, while `integrations/seo-spider/config.yaml` defaults the export tier to `full`. That means the live default path requests `Structured Data:All` but still runs without a verified extraction profile. Implementation should carry that fact into the execution plan because it proves that a profile-only capture mechanism must either be selected by the shared crawl path or leave the manifest at `not_captured` (`.claude/workspaces/seo/blueprints/technical-seo-audit.md`; `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`; `integrations/seo-spider/config.yaml`; `integrations/seo-spider/shared.ts`).

I also agree with Claude's placement of the derivation: compute the extraction state in `executeCrawlAndFetch` and pass it into `writeManifest`, rather than making `writeManifest` infer it from static tier intent. That better matches the live code: `executeCrawlAndFetch` has the resolved tier, supplied config, and command-building result, while `writeManifest` is currently just the artifact writer for the final per-crawl evidence (`integrations/seo-spider/shared.ts`).

The main disagreement is Claude's attempt to promote Units 1-3, the honesty-only path, into the practical primary deliverable for this issue. The planning decision did not authorize pre-splitting capture before implementation runs the Fork B discovery gate; it kept faithful capture and honest gap handling in the same main workstream, with honesty-only as a bounded fallback if the mechanism cannot be verified in-pass. The implementation plan should therefore front-load discovery and profile verification as an early gate, then choose between direct flag, verified framework profile, or bounded fallback from evidence gathered during the pass. Treating capture as a follow-up by default would fail acceptance criteria 1 and 4 before the implementation has tested the very condition those criteria depend on (`issues/open/crawl-extraction-coverage/planning/plan.md`; `integrations/seo-spider/shared.ts`; `integrations/seo-spider/docs/spider-config.md`).

There is also a naming and contract detail to normalize during synthesis. Claude proposes `StructuredDataExtractionState = 'captured' | 'not-captured'`; I still recommend preserving the planning vocabulary and manifest style with `structured_data_extraction: 'enabled' | 'not_captured'`. The field is about whether structured-data extraction was verifiably enabled for the crawl, not whether rows happened to appear in the CSV. Keeping the value `enabled` avoids blurring the manifest contract into an output-content claim, and `not_captured` matches the repository's snake_case manifest field style (`issues/open/crawl-extraction-coverage/planning/plan.md`; `integrations/seo-spider/shared.ts`).

Claude's point about old manifests lacking the field is valid for the markdown ingest contract, but it should not loosen the TypeScript model. The new `CrawlManifest` field should remain non-null for newly written manifests, and the ingest wording should state that missing legacy fields are interpreted as `not_captured` at the external-data boundary. That keeps the illegal state unrepresentable for new crawl outputs while still preventing old evidence bundles from becoming confident zero findings (`integrations/seo-spider/shared.ts`; `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`).

One implementation caution from Claude's profile path is worth carrying forward: auto-injecting a framework-owned structured-data profile for default full-tier crawls may be necessary if Screaming Frog exposes no direct extraction switch, because the current framework crawl command passes no profile by default. But that auto-injection must be tied to a verified framework-owned profile contract, not to the documented `recommended` profile or to any arbitrary user-supplied `--config`. If the operator supplies an explicit unverified profile, the safest manifest state is still `not_captured` (`integrations/seo-spider/docs/spider-config.md`; `integrations/seo-spider/shared.ts`).

So my rebuttal position is a merge, not a rejection: accept Claude's execution-order detail, default-path evidence, old-manifest note, and profile-injection risk; reject only the move to make honesty-only the default end state. The synthesis should write an implementation plan that starts with the in-repo manifest and ingest changes, runs the Screaming Frog discovery/profile verification gate immediately, and only declares honesty-only if that gate actually fails during implementation.

## Addendum Log

- Placeholder scaffold created during seed import; awaiting the implementation phase.
- Initial independent implementation position written by Codex from the synthesized planning decision, live `seo-spider` integration surfaces, and the technical-SEO ingest/triage contracts. Claude's implementation position was not read.
- Rebuttal addendum written against Claude's independent implementation position. Accepted the default-path/profile-gate evidence, but rejected pre-promoting honesty-only to the issue's primary end state before the Fork B discovery gate runs.
