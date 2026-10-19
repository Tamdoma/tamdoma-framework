# Design: dilutor-liveness

## Binding decisions, verbatim

### Dilutor audit
Verbatim from [dilutor-audit](../../../../chart/satellite-deploy-truth/forks/dilutor-audit.md) `## Taken`:

2026-10-18, A's pick in autopilot (not an operator answer).

The audit reads `04-content/dilutors.json` through the landed `loadDilutors`, covering what network-plan writes and what the finalize-network swap rewrites. It probes every distinct `pages[].dilutors[].url` with one direct GET, redirects followed within a limit, an explicit timeout, bounded concurrency and one retry before a halt. Each URL keeps its original URL, final URL, status and the pages that cite it. Coverage must equal the expected distinct URLs. A missing or invalid file halts. Verdicts: 2xx pass, a redirect ending in 2xx passes with both URLs kept, 403, 429 or a challenge halts as "liveness unverified" with response evidence, 404, 410, persistent 5xx, timeout or transport failure halts as dead. The skill's "browser-backed" claim is reworded to direct HTTP. (A,B)

Reason: the gate's target becomes "every expected URL observed", not "no recorded failures". Direct GET is the one existing path that reports status and final URL.

Rejected: warn-and-pass on 403 (A's first view; it waives a gate whose SKILL forbids soft failures, and a 403 does not show the page is live, B R1), browser navigation (no status today, new code, still challenged, B R2), HEAD or a fallback sequence, a second schema or a legacy `urls` reader.

Proof: Bun 1.4.3 `fetch` with `redirect: "follow"`, a browser user agent and a 20 s timeout, 2026-10-17T22:42Z, no identity: `https://www.njcu.edu/` answered 200 at `https://www.kean.edu/jersey-city` with `redirected: true`, and a missing developers.cloudflare.com page answered 404. Read-only, nothing to clean up. Limits: it does not show a challenge response, and third-party answers change over time.

### Other satellite-deploy-truth decisions
Excluded: owned by the sibling leaves account-access, pages-replay, url-serving.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real producers: network-plan and the finalize-network swap run on a temporary site root to write the manifests (criterion 1).
- Outside stage: third-party sites. Tests serve the cases from a local HTTP server inside the test (200, 200 cited on two pages, 302 to 200, 200 with `cf-mitigated: challenge`, 403, 429, 404, 500 twice, a redirect loop, a hang past the timeout, a closed port). Those are hand-written negatives at the real HTTP boundary. A live third-party run is not needed at merge.
- Proof record: the 2026-10-17 Bun fetch of a redirecting and a missing public page (`proofs`).
- Deliberate break: restore `|| []` (criterion 5 red), treat 403 as pass (criterion 3 red).

## Leaf architecture
Owned surfaces: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`DilutorManifest`, `checkDilutorLiveness`, its dispatch at `:385` and result evidence), `.claude/skills/test-audit-satellite-network/scripts/check-dilutor-liveness.ts`, `.claude/skills/test-audit-satellite-network/SKILL.md` description, `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` dilutor fixture (`:579` writes the dead `urls` shape) and the check's tests.

Literal interfaces: `loadDilutors` (`.claude/skills/arch-plan-satellite-network/scripts/link-plan-contract.ts:20`), schema `.claude/skills/write-network-link-plan/dilutors.schema.json`, writers `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:1161` and `.claude/skills/write-satellite-content/scripts/finalize-network.ts:401,430`, the check-result status vocabulary (`audit-core.ts:119`, unchanged: "unverified" is a halt reason, not a new state).

States and their consumers: per-URL evidence in the check result, carried by a `CheckResultHalt` on failure (`audit-core.ts:523`). Consumer: the audit report and deploy-readiness.

Failure path: `loadDilutors` throws `ArtifactLoadStop` (`.claude/skills/_shared/libraries/artifact-contract.ts:35,39,45`), and the audit catches only `AuditHalt` (`audit-core.ts:411`). A narrow adapter inside the check maps `ArtifactLoadStop` to the audit's halt, keeping code, file and field. The shared loader is unchanged and no catch-all is added. (A,B F5)

Exclusions: the producer, dilutor selection, replacing bot-walled dilutors, a browser probe.

Dependencies: none (new-rules-pilot is closed and `loadDilutors` is on main).

Open for the plan: the timeout, redirect limit and concurrency values, and the user agent string.
