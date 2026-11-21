# Slot B review · 2026-11-20

Base `3e5b444c8e3efbac58c4b44c57e7fbdaea6b8889`. Reviewed head `e9b6e10f00b08e80a9976d73efcb7a07fdd83771`. Verdict **ready**. No Fixes or Nits.

## C1 · Writer instructions

`page-kind-about.md:19–20,39–40` and `page-kind-home.md:19–20,39` require the writer to give the reason in its own words from either the identity field or a quoting direction intent. The identity statement rule still covers topic focus, research method and voice. The direction precedence in `write-satellite-content/kit/quickref.md:34` still governs what the page says. Both targeted subroutine paths resolve from `write-satellite-content/SKILL.md:82,85`.

`check c1-direction-instructions-final: 0 implementation/check-c1-direction-instructions-final-1795166234075-2029049.log` ran both planned files after the last instruction edit (37 pass). The planned phrase break failed at the existing identity-bound assertion in `check c1-phrase-break-red: 1 implementation/check-c1-phrase-break-red-1795164262701-1497692.log`.

## C2 · Recorded pages

I read the body and frontmatter for each page below against its brief's `editorial_identity.site_reason` and `direction.section_intents`. The briefs carry the field both directly and inside the first section intent. The writer restates the meaning in its own words in all eight.

| Unit | Where the reason comes through |
| --- | --- |
| site-1/home | Lines 7 and 14 frame the practical questions a reader faces at first signs and at later plumbing decisions. |
| site-1/awards-and-recognition | Lines 7, 14 and 22 explain how the first question changes and how the site helps a reader plan the handoff between stages. |
| site-2/home | Lines 7 and 14–18 show why overlapping plumbing problems make the textbook checklist insufficient. |
| site-2/licensed-bonded-and-insured | Lines 7 and 14–18 ground the reason in demands that pull against each other and cases where published guidance stops applying. |
| site-3/home | Lines 7 and 14–20 ground the reason in fees, parts, permits and time that a homeowner should budget up front. The meta description reuses the short “costs quotes tend to leave out” phrase inside its own description. |
| site-3/our-story | Lines 7 and 14–20 connect omitted fees to the homeowner's budget and explain how the site reconstructs a usable total. |
| site-4/home | Lines 7 and 14–22 explain how a reader can judge a figure before a written quote and what to compare against published prices. |
| site-4/licenses-certifications-and-insurance | Lines 7 and 14–18 explain when a price can be checked and how the reader can weigh a ballpark figure and its sources. |

`check u2-record-l1: 0 implementation/check-u2-record-l1-1795165623416-1525583.log` records verify acceptance after four rounds. The timings ledger and paid log show one invocation. The four metadata files agree on the cycle, the already committed `f0a3bf9c6` source and consumer revisions, the twelve unique sessions (ten batch and two copy judgments), and the $4.48 total. The grant bounds were two invocations and sixteen sessions per invocation. The log reports the scratch root absent and zero matching trust keys. The per-site units match the approval, the individual manifest changes are confined to the named units, and the catalog reasons are identical to base. Future recordings were outside this observation.

## C3 · Deterministic refresh

- `check cheap: 0 implementation/check-cheap-1795166263492-2029279.log` is the configured verify result. Receipt `450a37bc` ran on `778d853e4`, whose tree `5d36c204423679fe62828eb8e52f1424867868a9` is identical to the reviewed head. The amend added the README's trailer.
- `check c3-fixture-network: 0 implementation/check-c3-fixture-network-1795166233858-2026109.log` ran the planned replay. `check u3-expectations-post: 0 implementation/check-u3-expectations-post-1795166188959-2019786.log` ran the planned expectations command after the last fixture expectation write. All 51 frozen-version checks, source drift and both scenarios passed. The same command rejected all 34 moved expectation files before re-recording. The commit changes only the dist hashes in those files. The runner, test cases and package scripts are identical to base.
- The D6 substitution uses the existing staging route in site-2's `07-build/RERECORD.md:50–57` and the same pinned `runFrozenBundle` used by `renderSites`. The primary entry point requires a configured network and ledger, while the raw fixture tree contains replay inputs for creating those. The current coverage helper adds site IDs to the generated “Site pages” block. That accounts for the old-content home-page drift reported by the implementation. The refreshed build records preserve the four URLs, renderer `1.11.3`, time `2026-05-10T12:00:00.000Z` and chrome hashes.
- The replay's audit writes a new build record before checking it, so I ran the saved `implementation/proofs/refresh-07-build.ts` in `check` mode against the final tree and against the real stale-build checkpoint `bf893b1c2` (new content with the previous build). `check b-c3-final-render: 0 implementation/check-b-c3-final-render-1795166490668-2277336.log` reproduced all four dists and input hashes. `check b-c3-stale-render: 1 implementation/check-b-c3-stale-render-1795166495813-2279367.log` rejected both affected HTML files and the dist, content and weave-manifest hashes on every site. Both used the same saved proof, fixture producers and renderer. The temporary checkout and staged run roots were removed after the checks. This establishes the refresh and its negative case alongside the configured and planned commands.

## Docs and scope

`docs/reference-index.md:10` resolves to the fixture README. The README's recorder and refresh description matches the eight units and deterministic pin/time/chrome route. Checked the routed instructions and the existing site-2 refresh note. The source change is limited to the two targeted rules. The fixture changes are the named content and shared records, the matching build outputs, the renderer expectations and the README. There are no changed `AREA.md` paths. `git diff --check` passed.

## Test-Change trailers

Each listed path matched the installed test-file rule and its own commit's changed-path set. The 32 C2 trailers cite the accepted L1 output that supersedes the old recordings. The 12 C3 build trailers cite that new content, with the same renderer and inputs as documented above. The 34 C3 expectation trailers cite the new recording and are supported by the red/green expectation runs. The README trailer cites the same recorder and refresh history now documented there. The two instruction files require no trailers.

<details>
<summary>79 trailers from base through reviewed head</summary>

```text
f0a3bf9c6 feat(about-reason-own-words): tell About and home writers to give site_reason in their own words

bf893b1c2 test(about-reason-own-words): re-record About and home units through the real lane
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/awards-and-recognition.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/home.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/evidence/awards-and-recognition.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/evidence/home.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/pages/awards-and-recognition.md re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/pages/home.md re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/recording-meta.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/weave-manifest.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/home.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/licensed-bonded-and-insured.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/home.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/licensed-bonded-and-insured.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/home.md re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/licensed-bonded-and-insured.md re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/recording-meta.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/weave-manifest.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/home.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/our-story.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/home.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/our-story.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/home.md re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/our-story.md re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/recording-meta.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/weave-manifest.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/home.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/licenses-certifications-and-insurance.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/home.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/licenses-certifications-and-insurance.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/home.md re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/licenses-certifications-and-insurance.md re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/recording-meta.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/weave-manifest.json re-recorded by record-fixture-weave.ts L1 (verify accepted) per brief criterion 2

0a0f707c2 test(about-reason-own-words): re-render fixture 07-build over the re-recorded About and home content
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/build-record.json re-rendered from the bf893b1c2 re-recorded content per brief criterion 3
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/awards-and-recognition/index.html re-rendered from the bf893b1c2 re-recorded content per brief criterion 3
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/index.html re-rendered from the bf893b1c2 re-recorded content per brief criterion 3
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/build-record.json re-rendered from the bf893b1c2 re-recorded content per brief criterion 3
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/index.html re-rendered from the bf893b1c2 re-recorded content per brief criterion 3
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/licensed-bonded-and-insured/index.html re-rendered from the bf893b1c2 re-recorded content per brief criterion 3
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/build-record.json re-rendered from the bf893b1c2 re-recorded content per brief criterion 3
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/index.html re-rendered from the bf893b1c2 re-recorded content per brief criterion 3
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/our-story/index.html re-rendered from the bf893b1c2 re-recorded content per brief criterion 3
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/build-record.json re-rendered from the bf893b1c2 re-recorded content per brief criterion 3
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/index.html re-rendered from the bf893b1c2 re-recorded content per brief criterion 3
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/licenses-certifications-and-insurance/index.html re-rendered from the bf893b1c2 re-recorded content per brief criterion 3

e47b06f9e test(about-reason-own-words): re-record renderer expectations moved by the re-recorded content
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.0.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.1.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.0.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.1.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.0.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.1.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.2.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.3.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.0.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.1.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.2.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.3.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.2.0.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.3.0.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.4.0.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.5.0.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.0.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.1.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.2.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.3.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.0.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.1.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.2.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.3.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.0.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.1.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.2.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.3.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.4.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.7.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.8.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.0.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.1.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.2.json re-recorded by record-expectations.ts --record over the bf893b1c2 fixture content per brief criterion 3

e9b6e10f0 docs(about-reason-own-words): name the About and home re-record in the fixture README
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/README.md last re-record set line updated to this leaf's eight units (plan D9); no expectation changed

```

</details>
