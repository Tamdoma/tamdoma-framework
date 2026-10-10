# Design: csp-contribution-compiler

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

### Scope of these decisions in this leaf
- From csp-owner: producers and typed contributions, the pure compiler, build-owner materialization, deploy shipping built headers, invalidation, the analytics-free site, EmDash, Worker-generated response paths, and the L11 revision by decision. A leaf may not edit the issue tracker, so the closed L11 brief is not edited.
- Excluded to csp-effective-policy-check: the effective-policy function check per request kind, replacing the security-audit.md oracle, and the go-live served-policy proof. The SEO audit and go-live reading "the built and served policy of that identity" are wired there.
- Excluded: Botpoison delivery stays with form-uploads/forks/botpoison-csp.md (open chart, no leaf). The compiler consumes whatever forms.yaml declares.
- Review origins come only from the existing serve-time overlay (lens-review-worker.mjs:20-44, review-csp-contract.ts:12,125,262), unchanged here.
- From dist-root: this leaf consumes the completed-build identity and does not change dist_root reading.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth or secrets. The only outside call is the recorded security-hints model run, through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5 passed, Haiku fails the tier check). (B)
- No deploy runs in this leaf. Deploy-config emission runs for real in dry-run mode. Served-header proof belongs to csp-effective-policy-check. (B)
- The compiler is pure, so its logic gets unit or property tests where they are cheaper. Site-level criteria are proven at the build and deploy-config emission boundary on fixture sites, as CSP spine stages 1-6 below. (B)
- The analytics-free skip (deploy-core.ts:1883) is a bug fix. It shows a failing case before and a passing case after.
- The contribution format is a chain input to the effective-policy check. This leaf owns the contribution format, csp-effective-policy-check owns the effective-policy rule, and both import one directive model.

## Leaf architecture
Owned surfaces:
- `arch-create-analytics-config/subroutines/output/security-hints.md` (:32-139, :90-105).
- `dev-build-astro/libraries/csp-security-guide.md` (:160-162), the build owner's pre-build policy step, `kit/pattern-build-origin.cjs` identity publication touchpoint (shared with dist-root-binding).
- `dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` (:31-32,111) and `scripts/deploy-core.ts` (:1883), and the same skip in dev-cf-pages-deploy deploy-core.ts if present.
- forms.yaml contribution reading (consumer side only).
- One compiler module and contribution type. Location is the implementer's choice inside `.claude/skills/_shared/`.
- The CSP spine test under `.claude/hooks/tests/` (stages 1-6), created here. (B)

Interfaces:
- Contribution: `{ producer, directive, source, request_kind, applicability: production | review }`.
- `compileCsp(contributions, posture) -> { header: string, meta?: string }`, a pure function.

Exclusions: effective-policy check, audit oracle, go-live proof, Lens review overlay, Botpoison delivery.

Dependencies: dist-root-binding.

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
