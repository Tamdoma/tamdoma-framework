# 1. Goal
D1–D5: reject required facts the prep gate cannot pass to every planned page.

# 2. Numbered acceptance criteria
1. C1: The actual CLI returns 1 with one DIRECTION_INVALID refusal per fact index and missing noun, identifying the affected site, and returns 0 after the fact is removed. Reject partial sitemap coverage, a miss limited to a live pending article, and names sourced nowhere. Neither briefs nor batches get written.
2. C2: Client, effective city, configured service-area regions, and nouns supported by each page's own sources pass. Do not share page-only sources with another page. Excluded choices and rejected articles do not impose restrictions.

# 3. Read-first list
Read /home/ivan/.pi/agent/skills/implement-issue/ponytail.md. Under .claude/skills/write-satellite-content/ read scripts/check-editorial-direction.ts, scripts/content-weaver-contract.ts's detector and dossier loader, the shared inputs added in scripts/page-brief.ts and scripts/prepare-briefs.ts, and test/direction-gate.test.ts. Mirror prep's readers and the gate's existing typed artifact failure handling.

# 4. Change list and needed interfaces
Wave 2 U3, requires U1 landed. Own .claude/skills/write-satellite-content/scripts/check-editorial-direction.ts and only the noun scan in scripts/content-weaver-contract.ts. Fresh temporary repos only. Worktree /home/ivan/.akrogon/worktrees/framework/refuse-unlandable-facts-u3, creation commit c1a0516e82ef63339eb015b4fb5eac77b46ea422.
- Existing three CLI arguments and direction, sitemap, intent coverage and collision behavior stay. Carry the loaded sitemap forward; preserve affectedSites(ledger, config) and openCycleSite.
- For valid directions with nonempty facts, read 00-network/providers.json once with loadProvidersDossier; if present read citations.json with readPlanCitations and topic-facts.json with loadTopicFacts, keyed by site/slug. Present invalid files still fail. Load persona and required site dilutors via existing loaders. Read supplied facts with normalizeSuppliedFacts. Use the site's effective target city (effectiveSiteGeography) and siteRegionNames. Preserve existing loader context on errors.
- Use U1's buildSiteProperNounAllowlist, plannedDirectionPages and pageBriefAllowlist. No link-plan requirement, no planRun or apply.
- D1 implementation correction: replacing the first result via the allowlist re-masks the original, unnormalized text. With Tucson allowed, North Tucson Fulton produces North   Fulton, which cannot be masked before Tucson is removed and repeats forever. Also re-masking a short run like Acme Corp could hide a longer distinct run like Acme Corp Clinic. Move the existing normalization and exact regex into a shared lazy iterator unknownProperNouns, using matchAll with the global form of the current regex. Keep unknownProperNoun as the first result of that same scan with the same return type, options and semantics, including skipping headings by default. No new detector or matcher. The gate iterates the same results once per fact/page and deduplicates across pages at the fact index. No allowlist or text mutation beyond existing detector normalization. Emit DIRECTION_INVALID with code=DIRECTION_UNLANDABLE_FACT, site, direction file, field=required_facts/<zero-based index>, noun and the operator action for a real service-area region (edit geography.service_area in network config).

# 5. Do-not, reasons and exceptions
Do not change/add tests, docs, phase state, or other code. Return a mismatch with evidence and proposed smallest brief correction if the shared interfaces or planned tests conflict; only a revised brief may expand scope. No unrelated fallback, competing detector, config edit, migration, rewriting facts, or verify presence check. Never run git stash because all worktrees share it. For base comparison use a separate worktree. If work must be set aside, use a WIP commit, then soft reset to creation commit to return one unit commit.

# 6. Ordered steps
1. Keep existing checks, share the validated sitemap, and read only the noun sources (C1/C2).
2. Scan within each planned page scope, accumulate and format issues, retain nonzero refusal (C1/C2).
3. Run targeted tests, review and commit only owned paths. Advisory: two files, about 15 turns.

# 7. Commands
First run: flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
Targeted worker check: akrogon run-check --name required-facts-u3 -- bun test --isolate ./.claude/skills/write-satellite-content/test/direction-gate.test.ts ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts
Do not run checks or merge suites.

# 8. Done-when, evidence and report
Return one commit, scoped gate diff and kept check line. Read the cited log with akrogon log. Report any limitation (scanner does not recognize single-token names; no live writing or test changes) and any unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands/results and kept check line>
Known limitations: <limitations or none>
Unverified criteria: <criterion/reason or none>
