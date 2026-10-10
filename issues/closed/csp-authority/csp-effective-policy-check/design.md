# Design: csp-effective-policy-check

## Binding decisions, verbatim

### Standing lens, from composition-contract chart fork shape-acceptance Taken (3a)

Operator 2026-10-06: Round 13 "... I want the content to be as dynamic as possible ... I'm good with having price lists, photo galleries, feature rows, etc. ... the later phases do not reject this, But rather build around that? | 1a? | 2a | 3a | ... maybe we can simplify the whole thing and still make it work somehow ... see if we can actually remove some some deterministic machinery that makes these things stop and not go on.", Round 13b "1a | 2a | 3a |".

Reason (operator): content should be as varied as it needs to be, and current models no longer need rigid guardrails built for weaker ones.

- Standing rule (3a, lens for every remaining fork in all charts, each fork still asked): scripts check function (inputs exist and parse, nothing written is dropped, data fits the component Props, nothing the approved design shows is blank, links/assets/paths resolve, safety and legal rules, collisions). The agent judges form (structure choice, block choice, mapping, position, surfaces). A form problem is a finding the owning agent fixes or asks about, never a HALT. Removing a form gate never removes the function it protected.

### From csp-authority chart fork csp-owner (CSP assembly owner), Taken

Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 25 Q1: 1a.

Reason (operator, recommended option): each integration declares what it needs and one function builds the policy, so new services never go missing.

- Producers declare typed CSP contributions (source, request kind, production or review applicability): analytics config, forms and anti-bot (forms.yaml), fonts and embeds from the build. Analytics stops rendering the final header (security-hints.md:32-139) and drops the unconditional Lens and preview origins (:90-105, csp-security-guide.md:160-162).
- One pure compiler keeps the approved inline posture. The build owner calls it and writes the policy before the build, then publishes the completed-build identity (verifier-boundaries dist-root Taken). The SEO audit and the go-live check read the built and served policy of that identity. Deploy ships the built headers without recompiling (emit-deploy-config.md:31-32,111 changes). A later contribution change invalidates build evidence and returns to the build owner. L11 (astro-assembly-and-seo/brief.md:12,14) is revised.
- Review origins come only from the existing serve-time overlay (lens-review-worker.mjs:20-44, review-csp-contract.ts:12,125,262).
- Function check: the effective policy per request kind, with directive fallback chains and every enforced header and meta policy, allows every external request the built site makes. No review-only grant ships. No policy-text union. The audit oracle (security-audit.md:149-161) becomes this check.
- An analytics-free site still gets its other integrations' policy (deploy-core.ts:1883 skip goes). Botpoison delivery stays with form-uploads/forks/botpoison-csp.md. EmDash headers are included or explicitly excluded. Worker-generated responses get an explicit header path.
- Done criteria: Formspark + Botpoison fixture passes, production header with a Lens origin fails, review mode still loads the widget, analytics on and off, restrictive specific directive and multiple policies, built headers on real response paths.

Foreclosed: analytics as sole owner with a second pass (1b); auditor as producer; hostname-based mode detection.

### From verifier-boundaries chart fork dist-root (Canonical dist root), Taken

Operator 2026-10-06: Round 23 "1a | 2a".

Reason (operator, recommended option): one input names the built site, tied to the build that produced it, and a missing or wrong folder is a named error instead of a guess.

- inputs.dist_root everywhere built output is read. project_path stays for source and config reads.
- The build owner publishes the actual built root with a completed-build identity and expected route inventory after the build finishes (pattern-build-origin.cjs:15-21 saves only site/base today). The parent passes that exact path.
- dist-dir.js stops joining under the project (:13-15). Gate calls pass it (post-build-gate.md:178,193,196). Paragraph coverage (handoff.ts:48-58), image coverage (:151,207-227) and consent (verify-consent-lifecycle.js:37-38,207-229) read only dist_root.
- Missing, nonexistent, wrong type, empty, or a populated folder that is not the published build is a named input or build error. No fallback to project root, deliverable_dir or a previous phase, and no silent rebuild (css-output-coverage.md:42 included).
- Old direct CLI calls and fixtures migrate together. No alias.
- Negative cases: missing folder, empty folder, project root with unrelated HTML, two populated builds.

Foreclosed: dist_path name (2b); permanent alias; directory fallback; verifier-triggered rebuild.

### From the operator's 2026-10-06 handoff answer

Operator 2026-10-06 verbatim: "O1a O2a O3a O4a, ok G1-G4 | a1 - no testing on GTM, we'll test it live later | A2 - they are | none of that for now, just do the lifecycle."

- G2 approved: a throwaway Cloudflare Worker deploy, read headers, delete.
- A2 as recorded on 2026-10-06 named Cloudflare values in the framework .env. The framework .env holds no Cloudflare token, and the operator decision of 2026-10-07 replaced them with the operator's wrangler OAuth login for account 09568a6a845f2c11de5c8160ac5d83b8 (A,B).

### Scope of these decisions in this leaf
- From csp-owner: the function check, the audit oracle replacement, and the SEO audit and go-live check reading the built and served policy of the build identity. Excluded to csp-contribution-compiler: contributions, compiler, build materialization, deploy shipping, analytics-free, EmDash and Worker header path.
- Excluded: custom-domain go-live is not exercised by the proof (Cloudflare grant G2 covers a throwaway Worker only).
- From dist-root: this leaf reads built output only from `inputs.dist_root`.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Secrets: the wrangler OAuth login in `/home/ivan/.config/.wrangler/config/default.toml` for account 09568a6a845f2c11de5c8160ac5d83b8 (A,B). wrangler reads it itself. Its contents are never printed or committed.
- Effective-policy logic is proven on built fixture sites at the check's CLI boundary, with unit or property tests for fallback-chain logic where cheaper.
- Criterion 6 is a live run, because served headers on Cloudflare's runtime are under test and no smaller test proves them. It runs under grant G2 with fixture cleanup and absence read-back. The live run is not a merge requirement of the blocking checks. Its raw served-header capture is replayed as CSP spine stage 8. (A,B)
- What the cf-worker door proof showed (workers.dev only): static responses carry the `_headers` CSP, a 307 for /index.html carries it too, and a `run_worker_first` route carries only what the Worker sets. Deploy-emitter wiring, the compiled policy on Worker responses and the account Worker list read-back remain this leaf's criteria. (B)
- Live-run repair scope: a bug found in csp-contribution-compiler's code is fixed here only when no locked decision changes, no feature is added and no acceptance rule changes, with a fail-first test in the compiler's tests. The final proof must be valid at the final commit.
- Rule owner: this leaf owns the effective-policy rule. The compiler and this check import one directive model.

## Leaf architecture
Owned surfaces:
- `test-audit-technical-seo/subroutines/validation/security-audit.md` (:149-161).
- The effective-policy check module and its request collector on built pages.
- The go-live check in `dev-cf-workers-deploy`, extended to read the served policy of the published build identity.
- CSP spine stages 7 and 8 in the test under `.claude/hooks/tests/`. (B)

Interfaces:
- `effectivePolicy(policies[], requestKind) -> allowed sources`.
- Finding: `{ route, request_url, request_kind, directive, policy_source: header | meta, verdict }`.

Exclusions: compiling the policy, Lens overlay changes, custom-domain cutover.

Dependencies: csp-contribution-compiler.

## CSP chain spine (B)

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). The CSP spine test lives under `.claude/hooks/tests/`. csp-contribution-compiler creates it with stages 1-6. csp-effective-policy-check adds stages 7-8. (B)

Model stages replay recorded real runs made once with `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`) with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort. Sonnet 5.5 passed the tier check and Haiku fails it (record: the 2.1.292 launcher proof (verifier-boundaries chart)). Each recording carries source, revision, date and capture command, and is re-recorded, never hand-patched. (B)

| Stage | Owner leaf | Runs as |
|---|---|---|
| 1. Analytics security hints (security-hints.md) emit typed contributions, with no final header and no Lens or preview origin (B) | csp-contribution-compiler (B) | Replay of a recorded real arch-create-analytics-config security-hints run on the fixture site (B) |
| 2. Forms, fonts and embeds contributions: forms.yaml (Formspark plus Botpoison) and the build's font and embed sources (B) | csp-contribution-compiler (B) | real (B) |
| 3. Compilation: `compileCsp(contributions, posture)` (B) | csp-contribution-compiler (B) | real (B) |
| 4. Fixture Astro build: the build owner writes the compiled policy before the build. The built headers belong to the published build identity read through `inputs.dist_root`. (B) | csp-contribution-compiler (B) | real build (B) |
| 5. Deploy-config emission: dev-cf-workers-deploy emit-deploy-config (`scripts/run-prep.ts`, `dry_run`) ships the built headers byte-equal without recompiling, with analytics on and off (B) | csp-contribution-compiler (B) | real, dry run, no external mutation (B) |
| 6. Worker-generated response header path: every Worker-generated response the emitted config can serve carries the compiled policy through the explicit path (B) | csp-contribution-compiler (B) | real, the emitted Worker code called in process with a request (B) |
| 7. Effective-policy check on built output: every external request the built pages make is allowed for its request kind, and no review-only grant ships (B) | csp-effective-policy-check (B) | real (B) |
| 8. Served-policy check: the same checker on served response headers (B) | csp-effective-policy-check (B) | Replay of the raw served-response capture (status line and headers per route) saved by the leaf's live Worker run of the stage 5 emitted config, with source, date and command. Until that run, the stage holds hand-written cases labelled hand-written, shaped on the cf-worker door proof's three response kinds: `/` 200 with the `_headers` CSP, `/index.html` 307 with the `_headers` CSP, and a Worker-first route with its own CSP. (B) |

Red cases (B):
- A contribution that compiles but is missing from the emitted deploy headers turns stage 5 red. (B)
- A Worker-generated response whose CSP differs from the compiled policy turns stage 6 red. (B)
- A served response whose effective policy blocks a request the built check allowed turns stage 8 red. (B)

Rule owners (B):
- csp-contribution-compiler owns the contribution format, the compiler, build materialization, deploy-config shipping and the Worker header path. security-hints.md states the contribution format the compiler reads. (B)
- csp-effective-policy-check owns the effective-policy rule. The compiler and the check import one directive model. (A,B)

The live Worker run is not a merge requirement. Its capture enters blocking checks only through stage 8's replay. (A,B)
