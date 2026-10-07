# Round 25 A view (csp-owner, archetype, placeholder-rule)

HEAD 09f8b8047, 2026-10-06. Written blind to round25-B.md.

## Facts
- CSP has one producer. arch-create-analytics-config security-hints renders the whole header from analytics providers only (security-hints.md:32-139). Deploy prep copies `security.headers` verbatim into public/_headers (emit-deploy-config.md:31-32,111). Forms, anti-bot, fonts and embeds never contribute. Analytics runs before forms exist (form-uploads/forks/botpoison-csp.md carries).
- Lens and staging origins are hardcoded for every environment (security-hints.md:92-105, also csp-security-guide.md:160-162). They are not needed in production: review mode already rewrites the CSP at serve time. lens-review-worker.mjs:37-39 calls reconcilePolicyList (integrations/lens/review-csp-contract.ts:125), which adds REVIEW_SCRIPT/STYLESHEET/API origins (:4-6, tested by dev-cf-workers-deploy/test/review-csp-cases.ts). So step 5 is dead weight that ships to production.
- The audit oracle forces those origins back in: every csp_hints origin missing from the CSP is a blocking High (security-audit.md:149-161).
- Status pages: Step 8 copies kit/thank-you.astro and kit/form-error.astro byte-identical (page-assembly-finalize.md:199-220). The kit hardcodes English copy (thank-you.astro:4-5,40-43), passes only title/description/noIndex to BaseLayout (:8), and writes `document.getElementById('main-content').dataset.formKey` (:48). No framework code reads formKey from the DOM (grep: only verify-offer-tracking.ts uses the query param, :110). Function to keep: the lead seed (:9-37), per-form BAKED_FORM_KEY pages (finalize :211-218), noIndex, project-override skip. Finalize already binds `src/data/pages/thank-you.json` as the page data file (:263).
- Placeholder gate: the Write/Edit hook scans the whole file of every `.spec/` path (validate-placeholders.ts:134-141, wired index.ts:74) for bracket tokens, 15 wording regexes (:74-90), HTML comments (:94-104) and deferral phrases. Only `.spec/schema.md` is exempt (:137). It therefore scans orchestrator state, logs, QA reports and handoffs, which legitimately quote client text or discuss placeholders. Families already exist: validate-spec-path.ts:37-56 (deliverables, qa, logs, context, user, orchestrator, control-plane, patches, browser-automation, runtime-pack, infrastructure) with specPathFamily (:386).
- The agent already judges placeholder content per deliverable: test-audit-deliverable universal.md:71, rules/writing.md:66, design.md:129, architecture.md:138, SKILL.md:235.

## Q1 · Who builds the production CSP?
- 1a (recommended): Deploy prep assembles it, because it is the first point where every producer has finished. Each producer declares the origins it needs in its own artifact: analytics-config `csp_hints` (analytics only, step 5 removed), forms.yaml per-form origins (provider plus anti-bot, per the form-uploads botpoison-csp answer), and build-declared font or embed origins. Prep unions them with the base policy (inline posture) and writes _headers. Function check: every external origin the built dist references (script, link, iframe, img, form action) and every declared runtime connect origin is allowed. No review or staging origin is in the production header. Review mode keeps adding Lens at serve time (existing reconcile). Audit oracle becomes "assembled contributions are present, review origins absent". Cost: emit-deploy-config gains inputs (forms.yaml, build origins), analytics stops rendering the final header.
- 1b: Analytics stays sole owner and gets a second pass after forms-declaration to absorb form origins. Cost: an analytics skill owns unrelated origins, needs reordering or re-dispatch, and the next contributor (maps, video embeds) repeats the problem.
- 1c: Feed the seo-validation audit's proposed CSP into prep. Cost: an auditor becomes a producer, it runs late, and a missed audit means a broken header.

## Q2 · How are the status pages made?
- 2a (recommended): Archetype generated per project. The kit keeps only the behavior as one shared piece (lead seed script and form-key handling). Finalize writes the page from the project's own layout props, language, main landmark and existing status component (Stopsol's FormStatus.astro), with copy from the page data file. The formKey DOM write is dropped (no reader) or targets documentElement. Function checks: astro check passes, lead seed fires once per form key, noIndex, override skip. Look and wording go to the rendered review.
- 2b: Fixed adapter. Every project layout must accept a fixed prop set and `id="main-content"`. Cost: dictates the project's layout shape, breaks localized landmarks, and every existing project needs migration.
- 2c: Keep the kit file, substitute strings. Cost: still breaks on any layout with required props.

## Q3 · Placeholder gate scope
- 3a (recommended): The hook enforces only on the `deliverables` family (via specPathFamily) and blocks only literal unfilled template slots (bracket tokens). Wording regexes, HTML-comment markers and deferral phrases stop blocking at write time. test-audit-deliverable already judges them per deliverable. Removes the bare schema.md exemption (control-plane is not scanned). Contradiction shown: L08 (derived-schema-placeholder design.md:7,18, 2026-09-16) foreclosed widening to the control-plane family. This option supersedes it under the later standing direction and needs the operator's explicit choice.
- 3b: Both narrow: exempt framework-owned families (FRAMEWORK_OWNED_FAMILIES :50-56) and make the wording check skip quoted or fenced text. Cost: quote and fence parsing is a new heuristic, unquoted agent prose in logs or QA that discusses a placeholder still blocks.
- 3c: Family exemption only. Cost: quoted client copy in deliverables, QA reports and logs still blocks.

## Plain repairs (no choice)
- Remove security-hints step 5 and the Lens/staging lines in csp-security-guide.md:160-162.
- thank-you.astro:31 stays a #170.1 negative fixture (verifier-boundaries Round 23).
- Placeholder tests: orchestrator state quoting "Coming Soon" writes. A deliverable with `[Name]` blocks.

## Pitfalls
- Botpoison origin choice (unpkg vs self-host) stays with form-uploads botpoison-csp. 1a only consumes whatever forms.yaml declares.
- EmDash builds carry their own security headers (kit/emdash/pattern-emdash-middleware.ts, dev-build-emdash). The leaf must include or explicitly exclude them.
- The rendered CSP has no default-src or font-src (security-hints.md:128-136). Adding them is form and stays out of scope unless contributions need them.
- Done criteria: a Formspark + Botpoison fixture passes the dist-origin check. A production header with lens.tamdoma.ai fails it. Review mode still loads the widget (existing review-csp-cases).
