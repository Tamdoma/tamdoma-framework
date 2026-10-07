# Brief: docs-source-identity

## What
A documentation lookup picks its source by recorded identity:
- The calling agent builds subject identity from the consuming project (package name, exact installed or planned version, repository and directory, homepage) or, for GTM, GA4 and Clarity, from publisher, product and API revision.
- It picks among Context7 candidates and records a one-line identity and topic reason.
- Content for another release keeps its real label. Whenever the version or API revision is not established, or a candidate is rejected, the agent runs a normal web search.
- Rejected candidates go to lookup diagnostics, never into evidence.
- Evidence tables hold accepted, consulted content only.

It consumes from lookup-tools-webfetch the WebSearch and WebFetch declarations on the lookup skills and batch slots, and the subject identity facts in the batch handoff. The web-search step and worker lookups need both.

## Why
#150: the first-result rule, the nearest-lower version fallback and a sign-in heuristic picked wrong libraries and versions. Wrong matches entered evidence tables as if they were proof.

## Done-criteria
1. A lookup for the consumer's installed Astro records subject facts, the picked Context7 library and the reason. The fetched library is the picked one, and the content is nonempty. whole-skill-default.md resolves the consumer's installed Astro, and uses the planned baseline only when Astro is not installed.
2. Content for another release keeps its real version label and is marked not proof for the requested version. Unversioned content keeps an unversioned label.
3. When the requested version is not established, the agent runs a web search and records the final URL and served version. Nothing exact leaves the honest label.
4. A rejected candidate appears in lookup diagnostics with a reason and never in an evidence table. When nothing acceptable is found, the lookup returns DOCS_UNAVAILABLE with a cause, and work continues.
5. Every caller's evidence table lists only accepted, consulted content with subject, source identity, final URL, requested and served version, fetch time and reason. Excerpts stay out of deliverables and logs.
6. The first-result rule, nearest-lower fallback, first-20-lines sign-in heuristic and primary-URL-only path are gone from context7.md.
7. One real anonymous Context7 search and context retrieval for a real installed library runs through the lookup and its checks, and the report records the command and result. The door proof covered anonymous search and context fetch for unversioned `/withastro/docs` only. (B)
8. The real run includes one Context7 library that lists versions. The lookup records the requested version, the picked library and version label, and the served label, and other-release content keeps its real label. The door proof did not cover this because `/withastro/docs` returned versions []. (B)
9. The lookup runs inside a real calling skill session through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5), not only as direct HTTP calls. (B)
