# Website form proof

## Question

1. Which browser submit transports does the website lane support?
2. What proves a website form submits before production, and where is that proof attached?
3. What happens to the library's `no-raw-formdata` rule (multipart discarded) before the vendor behavior is re-observed?

### Carries

- Signposts (forks/signposts.md Taken): 3a, 4a (a check attaches to the changed artifact whatever route changed it), 5a, 6a.
- Merged decision `issues/closed/formspark-static-lead/ajax-mode-retirement`: Formspark wiring has one mode, static.
- `issues/chart/csp-authority`: typed contributions and one compiler (`csp/scripts/write-policy.ts`).
- N3 row (Formspark test form), N4 row.

## Findings

Fork notes are the blind map returns (slots/map-A.md, map-B.md, map-C.md, map-D.md); merged in slots/website-proof-merged.md; rebuttals in slots/merged-rebuttal-{B,C,D}.md.

## Taken

Autopilot round 1, 2026-11-12, A's picks (full autopilot). Merged notes slots/website-proof-merged.md, rebuttals slots/merged-rebuttal-{B,C,D}.md, proposed final shape slots/final-shape.md, focused checks slots/final-check-{B,C,D}.md. Corrections from the checks are marked **[check]**.

1. Transport (A,B,C,D). Static POST, with the Botpoison SDK as sole submitter, as today. No AJAX branch (B withdrew it in rebuttal R5). Merged decision `ajax-mode-retirement` stands.
2. One closing step for built website output, run in this order by both the full-build post-build gate and the targeted `apply-change` route **[check: B R10, B R11, D D3]**:
   1. The provenance check of `validation/form-integration.md` Step 4 (declared action matches the receipt entry). It catches a changed form id on the same CSP origin, which the browser run cannot.
   2. CSP compile with `csp/scripts/write-policy.ts`, only on a site that has CSP inputs or a recorded `csp` block **[check: D D4]**. A site whose `_headers` was hand-written keeps it, and the browser run checks what it ships.
   3. The canonical build, so `dist/_headers` and `dist/.build-origin.json` carry the new policy.
   4. `csp-freshness`.
   5. One headless Chromium run over the built `dist`, served with the shipped `_headers`. It visits every built page once **[check: D D4]** and fails on any `securitypolicyviolation` event. On every in-scope form it fills fields by input `type` and `required` and submits, and fails when the submit does not produce exactly one POST to that form's own `action`. A form it could not fill and submit is a separate failure with its own reason **[check: C D5, D D6]**. In scope: forms with an absolute `https` `action` and method POST. Out of scope, named in the report: GET forms, forms with a file input, and EmDash projects **[check: C D4, D D5]**. External hosts (unpkg SDK, `api.botpoison.com`, `submit-form.com`) are intercepted and served recorded replies, so the run needs no network and spends no quota.
   Not attached at deploy preflight: Workers Builds deploys on a git push with no preflight (D W1). Rejected: teaching `write-policy.ts` about every transport (the same blind spot for the next unmodeled call), CSP steps on the targeted route only (misses hand patches made before a later edit), a targeted route that refuses form edits (needs a classifier that will miss cases).
3. No live submit (A,C,D). The run never submits live. Provider-side acceptance (spam filter, allowed domains, Botpoison secret pairing) is outside its claim, and its report says so.
4. `no-raw-formdata` (A,B,C,D). Unchanged by this chart's leaves, and nothing new asserts encoding. Re-observing multipart against today's Formspark waits for N3 and is under Off route.
5. Baseline `form-action 'self'` (A,B,D). Not added. CSP's `form-action` does not fall back to `default-src` (CSP Level 3, form-action directive), so a policy without it leaves form posts unrestricted, and with a declaration the browser run catches a form the compiled policy blocks. Dissent: C (provenance of every form action).
6. Lifetime (D S6). The 402 allowance and form-cap watch is the operator's needs row N9. The unpinned Botpoison loader (`https://unpkg.com/@botpoison/browser` with no version) means the run proves the recorded SDK, not tomorrow's. It is under Off route as its own follow-up **[check: D D7]**.
7. Block changes **[check: C D6]**. N4's form-delivery item now lists every failure this step adds. The leaf ships behind the operator's N4 reply.
