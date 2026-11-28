# 1. Goal
D2–D4: share the site allowlist and page-input preparation used by prep and its upcoming direction gate, without changing consumers.

# 2. Numbered acceptance criteria
1. C3: prep, verify and home display import one builder, preserving existing names, ordering and no-geography/active branch behavior.
2. Prerequisite for C1–C2: export the same read-only allowlist inputs and page inventory to the gate. All sitemap pages plus live pending new articles via effective slug. Existing resolveSiteIdeas handles collisions/evidence; no choices, no writes.

# 3. Read-first list
Read /home/ivan/.pi/agent/skills/implement-issue/ponytail.md. Under .claude/skills/write-satellite-content/scripts read siteInputs/resolveSiteIdeas/planRun in prepare-briefs.ts, pageBrief in page-brief.ts, noun builders in content-weaver-contract.ts, loadSite in verify-network.ts and loadDisplayCheckCtx in home-display.ts. Mirror the existing calls and reuse ideaSlug via resolveSiteIdeas.

# 4. Change list and needed interfaces
Wave 1 U1, no prerequisites. Creation e1b2c6171721f481ccb5a77bd5f87e34e4898feb, detached worktree /home/ivan/.akrogon/worktrees/framework/refuse-unlandable-facts-u1. Own only the five named scripts. C3's preexisting fixed-path content-run test is protected by its flock; no other unit uses it.
- content-weaver-contract.ts: export buildSiteProperNounAllowlist(clientName: string, city: string, geography: DossierGeography | null, persona: Persona or existing builder's accepted type, suppliedFacts?: SuppliedFacts): string[]. Move exact ternary/trim and ordering. Swap prep, verify and display callers to it only.
- prepare-briefs.ts: narrow resolveSiteIdeas to Sitemap instead of SiteInputs. Export plannedDirectionPages(artifactRoot: string, siteId: string, sitemap: Sitemap, cycle: ReturnType<typeof openCycleSite>): BriefFields[]. Start with all sitemap pages and overlay fields from the exact non-dilutor update idea resolution. Do not rerun whole prep. Keep apply and normal prep reads unchanged. Use actual update brief title when present.
- page-brief.ts: export pageBriefAllowlist(siteId, inputs, fields, topicFacts): string[] where inputs is the existing PageBriefInputs pick for sitemap, allowlist, dilutorsBySlug, citations and regions; fields pick slug, title; topicFacts a readonly map keyed by site/slug. Caller and gate both run the one page builder with those exact inputs. Preserve output bytes.

# 5. Do-not, reasons and exceptions
Never use git stash: all worktrees share it. For base comparison use another worktree. To set work aside commit WIP, then soft-reset to the creation commit and return one final unit commit. Do not change/add tests, phase state, external artifacts or unrelated code. If an interface, scope or planned test is wrong, return a mismatch with evidence and the smallest brief correction, not an unauthorized fix. Do not alter assembler or verify's page checks. No new migration/fallback; exact input resolver source preserves parity.

# 6. Ordered steps
1. Extract site builder and switch three callers (C3).
2. Extract read-only inventory and shared page projection (C1/C2 prerequisites).
3. Run targeted existing cases and commit only owned paths. Advisory: five files, about 24 turns.

# 7. Commands
First run: flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
Targeted worker check:
akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/required-facts-landable/refuse-unlandable-facts --name required-facts-u1 -- bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts ./.claude/skills/write-satellite-content/test/home-display.test.ts -t 'page-brief byte baseline|supplied author_name passes verification|check-home-display gate'
Do not run checks or merge suites.

# 8. Done-when, evidence and report
Return one commit, scoped diff and check line. Read back the cited log with akrogon log. Report C1–C2 end-to-end as unverified until U3, no test edits.
Changed files and reasons: <paths and why>
Tests run: <commands/results, kept check lines>
Known limitations: <limitations or none>
Unverified criteria: <criterion/reason or none>
