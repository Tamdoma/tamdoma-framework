# CSP assembly owner

## Question
Q1: Keep one owner fed by all resolved integrations, or assemble the final CSP at deploy from typed contributions?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.
- L11: issues/closed/website-build-contracts/astro-assembly-and-seo/brief.md:12,14.
- issues/chart/form-uploads/forks/botpoison-csp.md.
- analytics-setup/forks/consent-inputs.md answer.

## Findings
- A: deploy-prep assembly with review-only hint set; B C24-Q1: single authoritative assembly point.
- Round 25 exchange (2026-10-06, batched with sibling forks): A view csp-authority/slots/round25-A.md, B blind round csp-authority/slots/round25-B.md, merged csp-authority/slots/round25-merged.md (rebuttal applied), rebuttal csp-authority/slots/round25-rebuttal-B.md. Recommend 1a one pure CSP compiler fed by typed contributions and materialized by the build owner, 2a project-bound status archetype with shared lead script, 3a lexical placeholder blocking retires with required-binding checks and agent review (A,B unless marked).

## Taken
Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 25 Q1: 1a.

Reason (operator, recommended option): each integration declares what it needs and one function builds the policy, so new services never go missing.

- Producers declare typed CSP contributions (source, request kind, production or review applicability): analytics config, forms and anti-bot (forms.yaml), fonts and embeds from the build. Analytics stops rendering the final header (security-hints.md:32-139) and drops the unconditional Lens and preview origins (:90-105, csp-security-guide.md:160-162).
- One pure compiler keeps the approved inline posture. The build owner calls it and writes the policy before the build, then publishes the completed-build identity (verifier-boundaries dist-root Taken). The SEO audit and the go-live check read the built and served policy of that identity. Deploy ships the built headers without recompiling (emit-deploy-config.md:31-32,111 changes). A later contribution change invalidates build evidence and returns to the build owner. L11 (astro-assembly-and-seo/brief.md:12,14) is revised.
- Review origins come only from the existing serve-time overlay (lens-review-worker.mjs:20-44, review-csp-contract.ts:12,125,262).
- Function check: the effective policy per request kind, with directive fallback chains and every enforced header and meta policy, allows every external request the built site makes. No review-only grant ships. No policy-text union. The audit oracle (security-audit.md:149-161) becomes this check.
- An analytics-free site still gets its other integrations' policy (deploy-core.ts:1883 skip goes). Botpoison delivery stays with form-uploads/forks/botpoison-csp.md. EmDash headers are included or explicitly excluded. Worker-generated responses get an explicit header path.
- Done criteria: Formspark + Botpoison fixture passes, production header with a Lens origin fails, review mode still loads the widget, analytics on and off, restrictive specific directive and multiple policies, built headers on real response paths.

Foreclosed: analytics as sole owner with a second pass (1b); auditor as producer; hostname-based mode detection.

## Door proofs (2026-10-06)
- cf-worker: passed, under grant G2 (approved by the operator 2026-10-06, "ok G1-G4").
  - Fixture: throwaway Worker `tamdoma-cspproof-20261006`, deployed with wrangler 4.148.0 installed in a scratch project. Identity: the operator's wrangler OAuth login on this machine (account 09568a6a845f2c11de5c8160ac5d83b8). The framework .env has no CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID (akrogon gaps reports both missing, 2026-10-07), so wrangler used OAuth. The account's workers.dev subdomain is withered-silence-050f.
  - Content: a static assets directory with index.html and a compiled `_headers` file (`/*`: CSP plus `X-Proof-Marker`). The Worker main has `run_worker_first = ["/dyn"]` and sets its own CSP.
  - `wrangler deploy` succeeded. The served headers were:
    - GET / returned 200 with the `_headers` CSP and marker.
    - /index.html returned 307 and also carried the `_headers` CSP.
    - /dyn returned 200 with the Worker-set CSP `default-src 'none'`.
  - Cleanup: `wrangler delete --name tamdoma-cspproof-20261006 --force` returned "Successfully deleted". The authenticated read-back `wrangler deployments list --name tamdoma-cspproof-20261006` returned code 10007, "This Worker does not exist on your account". The public URL still returned 200 right after the delete because of edge lag, and returned 404 on recheck.
  - Limits: workers.dev only, with no custom domain and no EmDash. This does not exercise the dev-cf-workers-deploy emit path.
