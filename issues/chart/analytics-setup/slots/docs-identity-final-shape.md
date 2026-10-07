# docs-identity final shape (after Round 20)

Operator 2026-10-06 verbatim: "1a | 2 - label honestly  then do a normal web search instead | 3a |"

## Shape
1. Identity (1a): the calling agent builds subject identity from the consuming project (package name, exact installed or planned version, repository + directory, homepage) or, for GTM/GA4/Clarity, publisher + product + API revision. It picks among Context7 candidates and records a one-line identity and topic reason. Scripts check function only: subject facts present or explicitly unavailable, fetched source = picked source, nonempty content, provenance, version label not contradicting the source. No ID table. context7.md:53 first-result rule and :59 nearest-lower fallback removed.
2. Version (2): any Context7 docs for another release keep their real version label and are marked "not proof for <requested version>". Then the agent runs a normal web search for docs of the exact version (versioned docs page, release notes, changelog, API reference for the revision actually called, e.g. GA4 Admin v1beta). A web result is accepted under the same identity rule as 1a: agent judges, official/publisher source preferred, served version and final URL recorded. If the web search finds nothing exact, the honest label stands and version questions go to installed code or a functional proof.
3. Wrong match (3a): rejected candidates go to lookup diagnostics with a reason, never evidence. Then the same web search step runs (replacing the "primary URL only when versions are empty" path at context7.md:60,215). Nothing acceptable gives DOCS_UNAVAILABLE with cause, work continues under the nonblocking docs contract, unresolved functional questions return to their owner.
4. Tools: WebSearch and WebFetch added to tools/allowed-tools of the skills that run lookups (arch-create-analytics-config, dev-build-astro, dev-cf-workers-deploy). dev-assemble-batch stays without web tools; its parent resolves and injects accepted docs (SKILL.md:55,59).
5. Evidence tables: accepted, consulted content only, with subject, source identity, final URL, requested vs served version (or unversioned), fetch time, reason. Across all callers listed in the merged file.

## Ask B
Check against HEAD 09f8b8047 and write disagreements with evidence (or 'none') to issues/chart/analytics-setup/slots/docs-identity-final-check-B.md:
- Q1: Is one web-search step for both cases (missing exact version, no right candidate) correct, or does the operator's answer limit web search to the version case?
- Q2: Which skills/agents actually run lookups and need WebSearch/WebFetch declared? Any other caller (whole-skill-default.md, plugin-dependency-setup.md, component-build.md) running under a different agent or tool list?
- Q3: Does anything at HEAD (hooks, pretool validation, worker restrictions) block WebSearch/WebFetch in those skills?

## B check applied
- F1 open for operator (Round 20b Q1): WebFetch is forbidden for framework work (.claude/workflow/orchestrator.md:67-73) and flagged by default-browser-policy.ts:114,176,263,268. Shape 4 no longer adds WebFetch. Recommended: WebSearch finds, existing sanctioned paths fetch (plain HTTP with honest identity, escalate to connectors/browser-automation).
- F2 open for operator (Round 20b Q2): assembly worker questions found mid-run (dev-assemble-batch SKILL.md:57-61) need a return path. Parent injects identity facts and accepted docs, not just docs declarations (context-build.ts:240,248).
- F3 accepted: web search triggers whenever the requested version is not established, including unversioned Context7 content (context7.md:60-67,315). Unversioned label kept while searching.
- F4 accepted: whole-skill-default.md:225,228 resolves the consumer's installed Astro (planned baseline only when not installed), same as environment-check.md:50.
- Q1 answer: one shared web-search step for both the version case and the no-right-candidate case (A,B).
- Q2/Q3 answers: WebSearch added to arch-create-analytics-config, dev-build-astro, dev-cf-workers-deploy. Workers and meta-batch slots get no web tools. No runtime hook blocks WebSearch (settings.json:8, PreToolUse covers Write/Edit/Skill/Read/Bash only).
