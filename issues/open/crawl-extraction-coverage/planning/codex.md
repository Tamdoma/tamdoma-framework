# Position

The planning brief is directionally correct, and I would make Fork A the central decision: ingest must not infer capture quality from the contents of `structured_data_all.csv`. The crawl layer is the only layer that knows whether Screaming Frog structured-data extraction was enabled, so the crawl manifest should carry an explicit structured-data extraction state, and the ingest subroutine should use that state before running the `structured-data` summary handler. This follows the framework's config-grounded issue-skill contract that live lifecycle/config surfaces provide executable law while skills provide prompt-native phase semantics (`.claude/docs/llm-context.md`; `issues/.scripts/lifecycle.ts`; `issues/config.yaml`).

The current code confirms the failure mode. The full export tier requests `Structured Data:All`, but `buildScreamingFrogCommand` only emits `--export-tabs`, `--bulk-export`, `--save-report`, and optional `--config` / `--auth-config`; there is no typed extraction setting or manifest evidence that structured-data extraction was enabled (`integrations/seo-spider/shared.ts`). The `pull` and `resolve` commands both call `executeCrawlAndFetch`, so the fix belongs in the shared crawl path rather than either command wrapper (`integrations/seo-spider/commands/pull.ts`; `integrations/seo-spider/commands/resolve.ts`).

The ingest side also confirms that "add structured data to the absent conditional list" is necessary but not sufficient. `spider-findings-ingest.md` already treats missing required columns and missing conditional exports as `data_not_available`, but `structured-data` is a normal tab handler, and a present empty file reaches `structured-data-summary` instead of the conditional gap rule (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`). Triage already has the desired destination: `data_not_available` is visible in `Data Gaps`, classified as `info`, and fixability is `external`, so the planning brief should explicitly preserve triage unchanged (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`).

For Fork B, I would avoid planning around an unverified Screaming Frog CLI flag. The repo already has a profile concept: `.seospiderconfig` files live on the VPS, `--config` is already wired, `project` can list remote profiles, and the documentation currently says profiles should control crawl behavior while the integration controls exports (`integrations/seo-spider/docs/spider-config.md`; `integrations/seo-spider/shared.ts`). The lowest-risk plan is therefore: first verify whether the installed CLI exposes direct extraction switches; if it does not, introduce a named framework-required crawl profile for the full technical SEO crawl and validate its presence/configuration through the existing profile/config surfaces rather than inventing a parallel provisioning lane.

For Fork C, keep this structured-data-specific for the issue. The framework does have a broader class of extraction-dependent exports, but this defect has one proven false negative and one proven downstream category contract. A general "every export tab declares every hidden Spider setting" model would be useful only if implementation can express it as a tiny typed extension of the existing tier metadata. Otherwise it is scope creep.

# Recommended Direction

Choose the manifest-signal path for Fork A.

- Add a non-null structured-data extraction state to the crawl manifest, populated by the same shared execution path that writes `config_profile`, `export_tier`, and the raw file inventory (`integrations/seo-spider/shared.ts`).
- Treat `Structured Data:All` requested plus extraction state not enabled as `data_not_available` in ingest, before the `structured-data` summary handler can emit a zero-coverage finding (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`).
- Add `structured-data` to the missing conditional export gap list as a secondary cleanup, because a missing structured-data export is also a data gap.
- Leave triage rules unchanged; the existing `data_not_available` and `structured-data-summary` rows already express the two outcomes the issue needs (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`).
- Resolve extraction enablement in `integrations/seo-spider/shared.ts`, not in `pull.ts` or `resolve.ts`, so both fresh crawl and verification re-crawl inherit it.

For the crawl-layer enablement decision, implementation should run one explicit discovery step against the installed Screaming Frog CLI/profile behavior. If direct CLI extraction flags exist, use them in `buildScreamingFrogCommand` and test the emitted command. If they do not, require a named `.seospiderconfig` profile for full-tier technical SEO crawls and surface missing/untrusted profile state as `data_not_available` rather than as a successful structured-data absence claim.

# Risks

- **Profile ambiguity.** A user-supplied config name such as `recommended` does not prove structured-data extraction is enabled. If the plan uses profiles, it needs a specific framework-owned profile name or a verifiable profile contract, not "any config was passed" (`integrations/seo-spider/docs/spider-config.md`; `integrations/seo-spider/shared.ts`).
- **Old manifest compatibility.** Existing manifests do not carry the new extraction state. The ingest boundary must make the missing field an explicit "not captured / unknown" data-gap state instead of accepting old manifests as proof of zero structured data.
- **Over-generalization.** Turning this into a full extraction-dependency registry could obscure the small fix. The implementation should add only the typed metadata needed for structured data unless the same tiny shape naturally serves command generation, manifest writing, and ingest.
- **False confidence from all-empty CSVs.** An all-empty heuristic is tempting but unsafe: a site can genuinely have no structured data. The manifest signal is more honest because it records capture state, not content inference.
- **Remote verification burden.** Faithful capture cannot be fully proven by unit tests alone. Unit tests can verify command construction and manifest/ingest behavior; the acceptance test still needs one real or fixture-equivalent crawl where JSON-LD appears in `structured_data_all.csv`.

# Simpler Alternative

If the implementation pass cannot verify or provision structured-data extraction safely, ship the honesty half first: add the manifest extraction state, mark full-tier structured-data extraction as not captured when it is not proven enabled, and make ingest emit `data_not_available`. That does not satisfy faithful capture, but it immediately removes the harmful false negative and preserves the framework's evidence-backed audit contract (`.claude/skills/test-audit-technical-seo/SKILL.md`; `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`).

# Checklist

- [ ] In `integrations/seo-spider/shared.ts`, extend the full-tier crawl metadata with structured-data extraction state without changing core or extended tier exports.
- [ ] In `buildScreamingFrogCommand`, verify and implement the actual extraction enablement mechanism: direct CLI flag if proven, otherwise a named required `.seospiderconfig` profile.
- [ ] Ensure `pull.ts` and `resolve.ts` inherit the behavior through `executeCrawlAndFetch`; do not duplicate command logic in the wrappers.
- [ ] In `writeManifest`, write the structured-data extraction state alongside `config_profile`, `export_tier`, and `files`.
- [ ] In `spider-findings-ingest.md`, route present-but-unextracted `structured_data_all` evidence to one `data_not_available` finding before the `structured-data` summary path runs.
- [ ] Add `structured-data` to the absent conditional export list so a missing export is also reported as a data gap.
- [ ] Preserve `spider-findings-triage.md` severity and fixability rows for both `structured-data-summary` and `data_not_available`.
- [ ] Update `integrations/tests/seo-spider-shared.test.ts` for command construction and manifest contents.
- [ ] Update `integrations/tests/seo-spider.test.ts` for pull/resolve manifest behavior on full-tier crawls.
- [ ] Update `integrations/tests/seo-spider-subroutines.test.ts` so the documented conditional gap contract includes structured data.
- [ ] Verify a captured structured-data crawl reports real structured-data presence, and an un-captured crawl reports a `data_not_available` gap rather than a zero-coverage finding.

## Rebuttal Addendum

Claude's position is strong on the central diagnosis: the live failure is a present-but-empty `Structured Data:All` export, not merely a missing export, and the conditional missing-export rule cannot fix that symptom by itself (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`). I agree with Claude that Fork A should choose a manifest signal over an all-empty CSV heuristic, because `CrawlManifest` and `writeManifest` are the existing cross-layer surfaces that can carry crawl facts into analysis without asking ingest to guess from content shape (`integrations/seo-spider/shared.ts`).

I also agree that triage should remain untouched. The target category already lands in `Data Gaps`, uses `info` severity, and has `external` fixability, while `structured-data-summary` already covers genuine summary outcomes (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`). Synthesis should treat any triage rewrite as overreach unless implementation discovers a concrete category mismatch.

Where I would tighten Claude's recommendation is the priority of the faithful-capture half. Claude frames honesty-only as the guaranteed deliverable and suggests it can be staged first if extraction enablement is uncertain. That is a valid fallback, but it should not become the primary plan because the planning brief's outcome sought includes both faithful capture and an honest gap. The shared crawl path already feeds both `pull` and `resolve`, so the implementation plan should keep extraction enablement in the main workstream and explicitly verify the Screaming Frog mechanism before deciding whether capture must be deferred (`integrations/seo-spider/shared.ts`; `integrations/seo-spider/commands/pull.ts`; `integrations/seo-spider/commands/resolve.ts`).

The other place to be precise is profile ownership. Claude names a committed `.seospiderconfig`, a direct CLI flag, or documented remote provisioning as candidates. The current integration docs say profiles live on the VPS and should control crawl behavior, while the integration controls export settings (`integrations/seo-spider/docs/spider-config.md`). So a synthesis should not casually promise a committed local profile unless it also resolves how that profile is provisioned and verified on the remote host. If the profile route wins, the plan needs a named framework-required profile contract and a manifest state that reports "not captured" unless that contract is actually used or otherwise verified.

For Fork C, Claude's structured-data-specific scope matches the host code and the issue evidence. I would only generalize if the implementation can extend existing tier metadata in a tiny typed way that serves command construction, manifest writing, and ingest together. A standalone extraction-dependency registry would be too much for this issue.

Net: I would synthesize Claude and Codex into the same core path: manifest signal first, structured-data ingest gap before the summary handler, no triage change, shared crawl-layer enablement for both `pull` and `resolve`, and a strictly bounded fallback that ships honesty-only only if the Screaming Frog extraction mechanism cannot be verified inside the implementation pass.

### Rebuttal of Claude's Rebuttal

Claude's deeper response is mostly convergence, and I accept its useful tightening: faithful capture belongs in the main workstream, but it is not equally certain at planning time because the decisive surface is the installed Screaming Frog CLI or the remote `.seospiderconfig` profile state, which this repo cannot inspect from the phase brief alone (`integrations/seo-spider/docs/spider-config.md`; `integrations/seo-spider/shared.ts`). That is not a reason to demote capture; it is a reason to make the implementation gate explicit.

I also accept Claude's correction on where the extraction signal must live. The static tier can declare that `full` requests `Structured Data:All`, and a tiny tier metadata extension may help command construction, but the evidence that extraction actually happened must be written on the per-crawl manifest through `CrawlManifest` / `writeManifest` (`integrations/seo-spider/shared.ts`). In other words, tier metadata can express intent or requirements; the manifest expresses observed or verified crawl fact. Ingest should trust only the manifest fact.

The synthesis should therefore avoid a plain boolean that lets unknown collapse into either "enabled" or "disabled." The safer contract is a non-null structured-data extraction state whose enabled value is available only when a verified extraction contract was used; old manifests, bare profile names, missing profiles, or unverified remote config all resolve to "not captured" for ingest purposes (`integrations/seo-spider/shared.ts`; `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`). That preserves the issue's no-false-zero invariant without requiring ingest to know Screaming Frog internals.

Where I still want synthesis to be firm is the acceptance posture. The plan should not present honesty-only as the successful end state for this issue, because the user asked for valid JSON-LD to clear on verification re-crawl. Honesty-only is the correct bounded fallback if the SF extraction mechanism cannot be verified during implementation; otherwise the target plan remains faithful capture plus honest gap, inherited by both `pull` and `resolve` through `executeCrawlAndFetch` (`integrations/seo-spider/commands/pull.ts`; `integrations/seo-spider/commands/resolve.ts`).

Net after the deeper round: no real unresolved fork remains. The implementation plan should encode one rule for the manifest truth source, one ingest rule for present-but-unextracted structured-data exports, no triage rewrite, shared crawl-layer enablement, concrete tests in the existing seo-spider test files, and an explicit implementation gate that falls back to honesty-only only when capture cannot be verified in-pass.

## Addendum Log

- Codex independent planning position written from the planning brief and live repo surfaces; rebuttal remains pending.
- Codex planning rebuttal written against Claude's independent position; both planning rebuttals are complete and synthesis is next.
- Operator-requested deeper round: Codex rebuttal-of-rebuttal written against Claude's rebuttal-of-rebuttal. Codex accepts Claude's verification-gated capture nuance and manifest-evidence tightening, while preserving faithful capture plus honest gap as the target outcome and honesty-only as a bounded fallback.
