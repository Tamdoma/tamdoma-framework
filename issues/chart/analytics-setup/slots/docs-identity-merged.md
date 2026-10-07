# docs-identity merged (Round 20)

HEAD 09f8b8047, 2026-10-06. Sources: slots/docs-identity-A.md, slots/docs-identity-B.md.

## Agreed facts (A,B)
- context7.md:53 picks the first result (or first with a matching version). Search rank and trustScore do not prove identity. Live: tailwindcss -> /jamiebuilds/tailwindcss-animate, trustScore 8.7 (A,B).
- fetch-docs.md:85,124 records every non-DOCS_UNAVAILABLE response as a source (B).
- context7.md:59 falls back to the nearest lower or lowest version without proving compatibility (B). GA4 Admin API is declared as v1 but the connector calls v1beta (SKILL.md:158, ga4-admin-api.md:90) (B).
- Primary URL fallback only runs when the chosen result has empty versions (context7.md:60,215) (B).
- No ID table is needed (A,B).

## Q1 · Who decides the source is the right one
- 1a (recommended, A,B): the calling agent decides. It builds the subject identity from the consuming project (package.json name, exact installed version, repository, directory, homepage), or for GTM/GA4/Clarity the publisher, product and API surface. It reads candidates and records a short identity and topic rationale before anything counts as evidence. Prefer official sources linked by the package or publisher. Context7 stays when its candidate indexes that same source. Scripts check function only: subject facts present or explicitly unavailable, the fetched source is the chosen one, the content is nonempty with provenance, version labels do not contradict the source.
- A's owner-match gate is dropped (B): same GitHub owner can host another package, and correct docs can live in a separate repo or doc site (/websites/*).
- 1b: script accepts only exact repository/package matches. Rejects valid doc sites and monorepo docs, then grows into a rule table.
- 1c: official docs only, no Context7. Removes rank confusion, more discovery work, weaker version history.

## Q2 · Version when the exact release is not indexed
- 2a (recommended, A,B): version-specific evidence only when the source proves the exact installed/planned release or the actual API revision. Otherwise an accepted official page is "unversioned general reference", never compatibility proof. The "nearest lower" fallback is removed. Version questions go to installed code, release notes or a functional proof. GA4 request aligns with v1beta actually called.
- 2b: agent may accept another release with a recorded compatibility reason. Fewer unavailable outcomes, invites boilerplate claims.

## Q3 · What a wrong match produces
- 3a (recommended, A,B): rejected candidate goes to lookup diagnostics with a reason, never to evidence. Try a verified official source regardless of the candidate's versions. If nothing acceptable, DOCS_UNAVAILABLE with cause. Work continues under the existing nonblocking docs contract, but an open functional question goes back to its owner, not guessed. Evidence tables list only accepted, consulted content (subject, source identity, final URL, requested vs actual version, time, rationale). Applies to all callers: environment-check.md:50, plugin-dependency-setup.md:93, component-build.md:148, whole-skill-default.md:225, dev-cf-workers-deploy SKILL.md:238, dev-assemble-batch SKILL.md:84 (B).
- 3b: block work until accepted docs exist at every boundary. Rate limits and indexing gaps block work that code or a proof could support.

## Pitfalls (A,B)
- Identity read from the consuming project, not the framework's node_modules. Not-yet-installed deps recorded as planned (B).
- Restricted assembly workers get identity facts and accepted sources by parent injection (dev-assemble-batch SKILL.md:55,59) (B).
- Redirects: record the final URL and check its identity (context7.md:320,346) (B).
- The first-20-lines "sign in" rejection heuristic can drop real docs (context7.md:342). The agent judges content (B).
- Pending pre-handoff proof: search plus context/primary retrieval with the real auth mode. CONTEXT7_API_KEY holder named by the operator if authenticated access is chosen (B).

## Rebuttal applied
- B1: 1b restated as B wrote it. Script accepts exact package/repository matches (directory included, so monorepos can match) or a caller-declared official source. Rejected doc sites and rule growth are risks, not certainties.
- B2: 2a keeps served version. A page for a different release keeps its real version label and is marked insufficient for the requested release, or rejected for that question. Only a truly unversioned official page is labeled unversioned. requested_version vs evidence_version (context7.md:38-45,271-272) stays.
