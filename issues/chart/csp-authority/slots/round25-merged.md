# Round 25 merged (csp-owner, archetype, placeholder-rule)

HEAD 09f8b8047, 2026-10-06. Sources: slots/round25-A.md, slots/round25-B.md.

## Agreed facts (A,B)
- CSP: analytics security-hints renders the whole header from analytics only and always adds Lens and preview origins (security-hints.md:32-139, :90-105, csp-security-guide.md:160-162). Deploy copies it verbatim (emit-deploy-config.md:31-32,111). The SEO audit treats every hint as required, including review origins (security-audit.md:149-161). L11 (astro-assembly-and-seo/brief.md:12,14) set analytics as posture owner and deploy as copier, so moving authority revises L11 (B).
- Review mode already adds Lens at serve time (lens-review-worker.mjs:20,37-44, review-csp-contract.ts:12,125,262) (A,B). Go-live proof only checks widget absence (deploy-core.ts:2755,2819,2828) (B). No analytics means deploy warns and skips headers (deploy-core.ts:1883) (B). Static _headers do not cover Worker-generated responses (Cloudflare docs) (B).
- Status pages: finalize byte-copies kit thank-you/form-error (page-assembly-finalize.md:199-220) with English copy, BaseLayout props, main-content and a GTM-script transport guess (thank-you.astro:2-48). Shared success paths inherit the first form's key (:211) (B). The formKey DOM write has no reader (A). The lead fixture builds from the kit, not the generated page (run.js:98) (B).
- Placeholder: the Write/Edit hook scans every .spec file except schema.md for brackets, 15 wording regexes, HTML comments and deferral phrases (validate-placeholders.ts:74-104,134-141,166). Path families exist (validate-spec-path.ts:37-56,386), but framework-owned is broader than runtime records (browser recipes, shared business files) (B). L08 forbids exempting the control-plane family (design.md:18). A whole-file "user approved" phrase suppresses deferral detection (:179) (B). test-audit-deliverable already judges placeholder content (A).

## Q1 · Who builds the production CSP?
- 1a (recommended, A,B): deploy prep compiles the final CSP from typed contributions (source, request kind, production/review applicability) declared by each producer: analytics, forms and anti-bot, fonts, embeds. One pure compiler, also called by the SEO audit with the same inputs, so there is one policy implementation. Approved inline posture kept. Review origins only through the existing serve-time overlay. L11's copy ownership is revised. Function check: every external origin the built site actually requests is allowed, and no review-only grant ships. An analytics-free site still gets its other integrations' policy. Cost: producers declare contributions and the audit oracle changes.
- 1b: keep analytics as sole owner with a later finalization pass after forms. Cost: an analytics skill owns unrelated origins, needs re-dispatch, and every new integration repeats this (A,B).
- Botpoison delivery choice stays with form-uploads botpoison-csp. EmDash headers are included or explicitly excluded (A).

## Q2 · Status pages
- 2a (recommended, A,B): finalize generates success/error pages from the project's own layout, required props, locale, main landmark and existing status component, with copy from the page data file. One small shared lead script keeps behavior: lead once per form/session, query cleanup, no lead on direct visit, transport from resolved config even when consent defers loading. Attribution comes from the real submission, no first-form default on shared paths (B). A project-owned page is not overwritten, only checked and repaired through its owner (B). Look and wording go to the rendered review.
- 2b: every project implements a fixed status-layout adapter. Cost: a new interface and migration for every consumer (A,B).

## Q3 · Placeholder gate
- 3a (recommended): wording regexes, HTML-comment markers and deferral phrases stop blocking everywhere (A,B). The hook blocks only literal unfilled template slots in authored files (deliverables and business records stay scanned, keeping L08) (A). A narrow runtime-record list (state, logs, receipts, captured evidence, not the whole framework-owned set) is not scanned (B). The agent reports unfinished content as a finding, quoted client copy allowed. The "user approved" whole-file suppression goes (B). Required schema and binding checks stay with their owners (index.ts:85,89) (B).
- 3b: no runtime exemption, everything goes to agent judgment. Cost: runtime noise for the agent, less clear boundary (B).
- 3c: runtime exemption only. Cost: quoted copy in deliverables still blocks (A,B).

## Plain repairs (A,B)
- Remove unconditional Lens/staging origins from analytics hints and the guide.
- thank-you.astro:31 stays a #170.1 negative fixture.

## Pitfalls (A,B)
- Q1 tests: Formspark + Botpoison fixture passes, production header with a Lens origin fails, review mode still loads the widget, analytics on/off, built headers on real response paths after build (Round 23 dist_root).
- Q2 tests run generated output: extra required layout prop, different main id, localized copy, shared and distinct status paths, GTM, GA4 direct, no analytics, delayed consent.
- Q3 tests: quoted "Coming Soon" in a report writes, intended published text writes, `[Name]` in a deliverable blocks.

## Rebuttal applied
- F1: a bracket string is not proof of an unfilled slot. Q3 3a (A,B): all lexical blocking retires (brackets, wording, comments, deferral). Unresolved tokens are rejected only in declared required bindings, by their existing owners. The agent judges authored completion and quoted copy. Runtime records are outside that content review. L08's business/control-plane protection lives in those binding checks. Tests add a quoted `[Name]` positive and a missing required binding negative. 3b keeps a bracket-token blocker in deliverables (A's first view). Cost: quoted `[Name]` blocks. 3c (runtime exemption only) keeps functional checks too.
- F2: build order. SEO validation runs before deploy prep (local-business-website.md:199,206) and prep does not build (emit-deploy-config.md:110). Resolution (A, from F2): the build owner calls the one pure compiler with the typed contributions and writes the policy before the build, then publishes the completed-build identity (Round 23). The SEO audit and the go-live check read the built and served policy of that identity. Deploy ships the built headers without recompiling. A later contribution change invalidates the build evidence and returns to the build owner.
- F3: the function check evaluates the effective policy per request kind, with directive fallback chains and every enforced header and meta policy (review-csp-contract.ts:12-33,125-128). Negatives include a restrictive specific directive and multiple policies. No policy-text union.
