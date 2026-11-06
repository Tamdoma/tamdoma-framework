# Review B: sitemap-membership-mapper

Date: 2026-11-05
Base: d2939bbfed10e02bfc49179aa38859a37b5456b9
Reviewed head: c75d4e5b99ec22958bbe63d63ea12221ecbaab7a
Verdict: **nits**
Fixes: none. Operator actions: none.

Reviewed all 25 changed files across three commits against the brief, design, plan D1-D15, implementation report, live ingest and triage instructions, CSV parser, discovery and completeness contracts. No AREA.md or lesson removal occurs in the diff. Initial review was independent of the peer's review.

## Nits

N1. Blank Inlinks is coerced to zero.
map-sitemap-membership.ts:220 uses Number(ic(internal, "Inlinks")) === 0, so an empty cell emits sitemap_only_orphan with an invented measurement of zero. This differs from plan D6. The kept probe changes only the edge fixture's orphan Inlinks cell to blank and observes that finding. Deferred because no actual Screaming Frog export supplying an indexable member with blank Inlinks was established. A scan of committed internal_all exports found zero indexable rows with blank Inlinks. Promote to Fix with representative real output or a traced upstream path producing that state. No permanent test or new issue for this unsupported input case.

N2. Both CSVs are buffered rather than streamed.
map-sitemap-membership.ts:160-165 reads complete files and parseCsv materializes every row, retaining all link types before selecting XML Sitemap rows. The design's streaming choice is not implemented. Deferred because the real committed g2b link export (2,783,983 bytes) and edges bundle complete successfully, and no realistic supported bundle with a memory or runtime failure was established. Promote to Fix with a representative supported export and a measured failure or concrete operational limit it breaches. No additional test or new issue for an unestablished scale case.

## Verification and criterion mapping

- C1: g2b produces exactly 57 members, excludes sitemap.xml from missing, and cites all_inlinks.csv. The deliberately broken Type filter previously produced 383 members and failed the g2b test.
- C2: edges produces 12 unique members, two bad members, two missing HTML pages including charset content type, and one orphan. Bad-before-orphan, out-of-crawl link evidence, non-indexable/non-HTML exclusions, dedupe, and rerun idempotence hold. Replay preserves orphan collapse and description bounds.
- C3: all three direct gap cases and the full-tier missing-link preflight pass. The core-tier direct call reaches the gap. Recorded preflight red shows exit 0 before the Bulk Exports blank-line fix, while the current case receives exit 1.
- C4: registry retains Sitemaps:All, states the handler emits no membership facts, names the mapper, and retains the orphan/Inlinks rule. Process step 10 invokes it. All five recorded membership findings have handler sitemap-membership and source all_inlinks.csv. Unchanged triage consumes these categories and collapses orphan/inlinks facts.
- C5: unchanged driver captured committed head 161c60f36f under the approved grant. All ten canonical recording files match the complete generated directory byte for byte. g2b and technical-pack-selection recordings have no diff and no membership findings.

Current proof command, after all test, fixture and helper changes:
bun test --isolate ./.claude/skills/test-audit-technical-seo/test/ && bun test --isolate ./integrations/tests/seo-spider-subroutines.test.ts
Result: 87 + 24 pass, zero failures. This unfiltered run includes every planned filtered case with the same runner semantics. No proof-command correction, skipped planned case, or disabled runner was found. The two assertion corrections match generated output: "zero inlinks" is evidence rather than an inlinks category, and page-title wording is outside the description-length rule.

Evidence read back through akrogon log:

- check b-current-criteria: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-sitemap-membership/sitemap-membership-mapper/implementation/check-b-current-criteria-1793891231522-3547911.log
- check b-blank-inlinks: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-sitemap-membership/sitemap-membership-mapper/implementation/check-b-blank-inlinks-1793891197733-3546135.log
- check b-real-input-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-sitemap-membership/sitemap-membership-mapper/implementation/check-b-real-input-audit-1793891131572-3538319.log
- check b-evidence-summary: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-sitemap-membership/sitemap-membership-mapper/implementation/check-b-evidence-summary-1793891197970-3546218.log
- check b-boundary-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-sitemap-membership/sitemap-membership-mapper/implementation/check-b-boundary-context-1793891080124-3505249.log
- check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-sitemap-membership/sitemap-membership-mapper/implementation/check-cheap-1793888453592-2982183.log
- check sitemap-edges-capture: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-sitemap-membership/sitemap-membership-mapper/implementation/check-sitemap-edges-capture-1793888378351-2972408.log
- check sitemap-red-no-typefilter: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-sitemap-membership/sitemap-membership-mapper/implementation/check-sitemap-red-no-typefilter-1793887906735-2948182.log
- check sitemap-doc-preflight-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-sitemap-membership/sitemap-membership-mapper/implementation/check-sitemap-doc-preflight-red-1793887910579-2949041.log

The report names 3cb37a05f5 rather than current HEAD. Both have identical tree 2dff21c7ee41dd96eedf48054ff1cab65fd7e102. This is commit metadata drift, not stale code evidence. Current-head criterion tests were rerun to remove uncertainty about pre-commit test runs. Configured cheap is green on the identical tree. No full check suite or paid capture was rerun in review.

Two inspection mistakes were corrected: an initial Python invocation received no stdin, and a later inspection used the wrong technical-pack-selection output path. The corrected summary reads output/findings.json. All scratch probe files were removed.

## Grant audit

readiness.yaml grants[0]: named clean-HEAD triage-rule-edges capture, host Claude OAuth identity, pinned Sonnet parent/Opus child, approved destination and canonical directory. One capture log agrees with one start/end pair in issues/timings.jsonl and the implementation ledger: 1/3 launches, run 8771afa2-0f6b-4ef5-bab6-52f54ca87199, session 88c0df46-e719-4f9f-9111-233184895f5b, exit 0, source_revision 161c60f36fcd4800309cd9c879b4938bcbb33c0f, 254 seconds, cost null as recorded. No unexplained paid activity or overrun found. This review launched zero covered operations. Local read-back confirms the replay consumer directory and its Claude trust entries are absent. Host transcripts remain as the grant states.

## Test-Change audit

Exact trailers from base..HEAD follow. The src/test-files.ts rule includes test directories and fixture paths. Every changed existing matched path is covered. Fixture edits cite brief C2/plan D12, attribution and registry edits cite C4, and missing-link preflight cites C3. Capture trailers cite the approved whole-directory recapture under C5, including removed and replaced capture filenames. Both assertion corrections are justified by generated remediation-plan output and preserve the tested outcomes.

### 3efab635ba753b77992aee9aa85910d5cfa50573

- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/triage-rule-edges/raw/all_inlinks.csv plan D12: gains XML Sitemap destination rows (incl. duplicated-source orphan and out-of-crawl member) plus Hyperlink/HTML Canonical non-member rows for criterion 2
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/triage-rule-edges/raw/internal_all.csv plan D12: gains missing, missing-charset, noindex-nonmember, bad-member and asset.png rows for criterion 2
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/triage-rule-edges/raw/sitemaps_all.csv plan D12: gains the /bad-member/ row keeping the export a crawl-inventory, not membership evidence
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/triage-rule-edges/INDEX.md plan D12: documents the new membership/nonmember/non-indexable/non-HTML/charset/out-of-crawl edge rows
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/triage-rule-edges/manifest.json plan D12: row counts all_inlinks 15, internal_all 15, sitemaps_all 11 match the edited CSVs
- Test-Change: .claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts brief criteria 2/5: orphan sitemap-membership fact must cite all_inlinks.csv; every membership finding cites the link export
- Test-Change: .claude/skills/test-audit-technical-seo/test/seo-findings-ingest.test.ts brief criterion 3: full-tier bundle missing all_inlinks.csv must exit 1 naming the file (proved the Bulk-table parse gap, plan D10a)
- Test-Change: integrations/tests/seo-spider-subroutines.test.ts brief criterion 4: sitemaps row keeps orphan/Inlinks text and the subroutine names map-sitemap-membership.ts as producer
- Test-Change: new .claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts proves brief criteria 1-3 per plan.md

### 161c60f36fcd4800309cd9c879b4938bcbb33c0f

No Test-Change trailers. This commit changes no existing matched test path.

### c75d4e5b99ec22958bbe63d63ea12221ecbaab7a

- Test-Change: .claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts new recording output: the orphan item classifies under sitemap-membership while wording 'zero inlinks' as evidence, so the check tests for the inlinks category marker not the word; meta-description length item assertions scope to meta-description items so a page-title 'too short' heading quoting the same slugs no longer trips them
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/meta.json recording artifact: replaced wholesale by the generated capture (source_revision 161c60f36f, session 88c0df46-e719-4f9f-9111-233184895f5b)
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/log.md recording artifact: replaced wholesale by the generated capture log
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/01-ingest/session.json recording artifact: replaced wholesale by the generated capture
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/01-ingest/transcript-child.jsonl recording artifact: replaced wholesale by the generated capture
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/01-ingest/output/findings.json recording artifact: replaced wholesale by the generated capture
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/01-ingest/output/remediation-plan.md recording artifact: replaced wholesale by the generated capture
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/01-ingest/captures/posttool-toolu_01MehfiqA64aFiNgxEXuYV7j.json recording artifact: new capture file from the generated run
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/01-ingest/captures/pretool-toolu_01MehfiqA64aFiNgxEXuYV7j.json recording artifact: new capture file from the generated run
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/01-ingest/captures/subagentstop-ab4dac07acb822c3e.json recording artifact: new capture file from the generated run
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/01-ingest/captures/posttool-toolu_0199mbcBVVSvj3StW5SkKr17.json recording artifact: deleted by the wholesale directory replacement (old capture file)
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/01-ingest/captures/pretool-toolu_0199mbcBVVSvj3StW5SkKr17.json recording artifact: deleted by the wholesale directory replacement (old capture file)
- Test-Change: .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/01-ingest/captures/subagentstop-a4d4a52e3b6fcaaa3.json recording artifact: deleted by the wholesale directory replacement (old capture file)

## Reusable nits

N1 and N2 were recorded as judgment lessons in the registered checkout's learnings/ directory, left uncommitted. No issue was filed for either unsupported case.
