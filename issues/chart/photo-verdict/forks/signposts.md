<!-- Verbatim copy of the session's signposts record; the original is held by issues/chart/form-delivery/forks/signposts.md -->
# Signposts: form-delivery

Original for the 2026-11-12 door session (door t3k, full autopilot, consultants B, C, D). Copies in pinned-toolchain, review-records, domain-lane, dispatch-contract, deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords and client-offboarding name this chart as the original's holder. Proposed answers carried over from the 2026-11-09 record in issues/chart/framework-systemic-wins/forks/signposts.md where a question maps. The questions below are the final set after the consultants' missed-angles exchange (slots/signposts-B.md, slots/signposts-C.md, slots/signposts-D.md).

## Question

1. What counts as a win first?
   - 1a (recommended) Remove a whole class of failures first, ranked by harm: silent production loss (forms, billable records), then failures that stop a run late, then run time, then tokens. Tie-break one: a fix other fixes depend on goes first (a red test on main, the update path that carries fixes to consumers). Tie-break two, the operator's 2026-11-12 words: of two fixes, the one that leaves fewer parts wins.
   - 1b Rank by report count and leave harm out.
   - Steers: the chart order and which option wins inside every fork.
2. How far does the session reach?
   - 2a (recommended) This repo only; a finding that needs akrogon or the chart door is filed there as a seed. Feature requests (#598, #601 parts, #604) are charted to the smallest version that delivers the reported outcome with existing skills and libraries, and each chart names the outcomes it defers. Domain purchase is treated as a supported lane: five networks bought real domains through it between 2026-11-03 and 2026-11-11, although #506 and #508 were closed as "not tested for now".
   - 2b Also chart akrogon changes, and chart features at full requested scope.
   - 2c This repo only, feature requests and the domain lane recorded only.
   - Steers: dispatch-contract, redirect-continuity, client-offboarding, domain-lane.
3. How large may one change be, and what may be removed?
   - 3a (recommended) Replace a fragile or duplicated part with one simpler part that does the same job, even when that rewrites a subsystem. "The same job" is the reported expected behavior and the live outside behavior; a doc, test or check that encodes the defect is changed with the fix, not kept as a proof. A fix that already exists in a sibling copy is merged into one shared part, not ported a second time. A part no blueprint, extension or skill in this repo routes to may be deleted by a leaf; removing an entry an operator types (a user-invocable skill name or route) goes to the needs sheet first. Guards that existed only for a removed part go with it, and the leaf names what still catches the failure.
   - 3b Only point fixes at the reported line.
   - Steers: the size of every leaf, and whether "two places derive the same fact" becomes one derivation.
4. When a defect can be fixed at the producer or caught by a check, which comes first?
   - 4a (recommended) Fix the producer so the bad output cannot be made. Where an existing check masks a defect (it normalizes it away or accepts it by design), removing the mask counts as a change to what blocks. A new blocking check is added only where no producer can guarantee the property and the failure would reach production silently; it attaches to the changed artifact, so every route that changes that artifact (full build, targeted edit, operator patch) passes it. Judgments of intent and relevance stay with the producing agent's instructions, not with word lists or fixed thresholds. Every change to what blocks stays the operator's decision (2026-10-16, issues/chart/agent-latitude/forks/check-retirement.md Taken 2a) and goes to the needs sheet.
   - 4b Add a check for every reported escape.
   - Steers: every chart where an escape was reported (#587, #593, #599, #600, #603, #609, #612).
5. What proves behavior that depends on an outside system, and what may it cost?
   - 5a (recommended) A real reply or real platform behavior, recorded once and kept as a fixture at the parse or emit boundary; documented shapes alone never count. Real artifacts already on this machine (consumer repo records) are used first, then one free live call, then a paid call inside the operator's paid budget row, each named before it runs. Every paid or model-judged proof names its run limit, and an inconclusive proof leaves that criterion cut and recorded, never retried past the limit.
   - 5b Free proofs only.
   - Steers: domain-lane, form-delivery, deploy-lane, review-records (#616 verdicts), redirect-continuity.
6. Networks and sites already built or live?
   - 6a (recommended) Fix forward: a network still being built receives fixes, and no leaf migrates live networks or sites. Each leaf names the existing path that carries its fix to an already built network (`framework:update`, a renderer pin bump with republish, a rebuild) and proves that path on a fixture of a built network; no path found is a finding, not a silent skip. Known live harm is listed for the operator as a human step on the needs sheet.
   - 6b A fix must also repair live networks and sites.
   - Steers: form-delivery (live forms submit nowhere), domain-lane, deploy-lane, review-records.
7. When should outside prerequisites be checked, and which record wins when records disagree?
   - 7a (recommended) Every outside prerequisite (tokens, domain availability, pinned tools, form ids) is checked at the first cheap point by the same code the late step uses, and every billable or live step has a way forward from a halt in the same leaf. For an outside fact, live outside state wins; for an internal fact, one named record wins and every other place derives from it.
   - 7b Move checks early only and chart recovery separately.
   - 7c Keep phase order and fix inside the phase.
   - Steers: domain-lane (#602, #606, #613), deploy-lane (#588), dispatch-contract (#594, #580), review-records (#610, #614, #615).

## Findings

Consultant additions, 2026-11-12, merged by A with slot tags:

- Order: #611 is red on main (verified 19 pass, 23 fail at HEAD by A and D) and #605 breaks the update path that carries every fix to consumers; both justify a dependency tie-break in 1 (C,D).
- 3a needed a definition of "the same job" and of "redundant" (B,C,D). D found a sibling fix: `dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` already queries public DNS-over-HTTPS resolvers while `cf-transport/transport.ts` uses the OS resolver (#608); the same pattern in #607 after #87 and #593 after #193.
- 4a needed masks in existing checks (#593 audit strips the slash, #600 href-gate follows redirects) and judgment kept with the producer (B,C,D). D proposed producer versions with no new block for #581/#609 (the renderer writes the whole form tag), #594/#589 (the resolver fills paths from the registry), #603 (intent per page type, exact duplicates only).
- 5 needed a proof standard (C, M1) and a stop rule per proof (C).
- 6a needed a path to built networks and a list of live harm (B,C,D).
- 7 is new (C, M2 and M3; D, S2 folded into 4a).
- Domain purchase supported or not (D, S1) folded into 2.
- Grouping: #615 to review-records (C,D); #593 with #600 in one chart (B,C,D); #580 to dispatch-contract (B,C; D would split it, A moved it whole because one report has one completion owner); #616 to review-records (B); #590 with #605 as one pinned-toolchain mechanism (C; B would keep them apart with a coordinated decision). All applied.
- All three slots said every report was filed from vendored consumer copies, so each opening map re-checks its reports at HEAD (D).

## Taken

A's picks, 2026-11-12, under full autopilot (operator's words in INTAKE.md, Source: operator 2026-11-12). These are A's answers, not operator words.

- 1: 1a. Reason: the operator asked to fix underlying issues and to do more with less; harm ranking puts live lead loss first, and the two tie-breaks keep blockers of other fixes and fewer parts ahead. Rejected 1b: report count ignores four months of silent lead loss (#587).
- 2: 2a. Reason: the earlier session's operator answer kept the work in this repo; the domain lane is in real use, so leaving it unsupported keeps money paths on local patches (#582) and throwaway scripts (#613). Rejected 2b: akrogon changes were seeded, not charted, by the operator's 2026-11-10 answer; 2c leaves the billable path untested.
- 3: 3a. Reason: the operator's 2026-11-12 words ("removing redundant and overcomplicated part ... functionality shouldn't be sacrificed, only if it's redundant"). Rejected 3b: point fixes keep the duplicate derivations that caused #589, #608 and #615.
- 4: 4a. Reason: the operator's 2026-11-11 words against checks that block everything, and the 2026-10-16 decision that the operator decides every change to what blocks. Rejected 4b: it adds parts and blocks.
- 5: 5a. Reason: #506 was closed with no live proof and the defect came back as #582; recorded real replies are cheap to keep. Rejected 5b: some model-facing changes could not be handed off.
- 6: 6a. Reason: carries the earlier session's answer and adds the path to built networks the consultants asked for. Rejected 6b: migrating live networks widens every leaf and was refused before.
- 7: 7a. Reason: #602 and #606 stop runs at phase 16 of 17, and #588 has no way forward; one record per internal fact removes the #610/#614/#615 class. Rejected 7b: splitting recovery from the move leaves a billable step without a way forward; 7c keeps the late halts.

Chart order for the session (A, by 1a): form-delivery, pinned-toolchain, review-records, domain-lane, dispatch-contract, deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords, client-offboarding. Dropped: none.

Account: the session removes whole failure classes first, live lead loss and money paths before late halts, then run time and tokens, and prefers the fix that leaves fewer parts. It stays in this repo, treats domain purchase as supported, charts features at their smallest useful size, fixes producers before adding checks, proves outside behavior with recorded real replies, checks outside prerequisites early, and keeps one record per internal fact. It gives up migrating live sites, full-scope features and akrogon changes.

## Needs

Operator-only rows, asked once with this round. Pending rows block no charting; only the proofs and handoffs that consume them wait.

- N1 pending: paid proof budget. A proposes a USD 15 cap for this session's charting proofs and leaf grants, each paid call named before it runs, each with its run limit. Foreseen consumers: review-records (#616, if verdict reuse changes a model-facing input), ecommerce-keywords (#603, if the IA writer text needs a recording). Destination: each consuming leaf's `grants` in readiness.yaml.
- N2 pending: Cloudflare Registrar read access for free `domain-check` calls. Which file holds one account's `CF_<acct8>_API_TOKEN` and account id with Registrar access (for example `~/.config/pbn/cloudflare.env`, named in #602, or a consumer repo `.env`), and approval of read-only availability checks only: no purchase, no registration. The registration-status reply (#582 `result.state`) is taken from a reply already recorded in a consumer repo's `08-domain/` records where one exists; if none exists that proof stays pending, not cut, and the operator may approve one purchase (about USD 11). Consumers: domain-lane leaves. Destination: their `inputs` and `grants`.
- N3 pending: Formspark and Botpoison test setup. One throwaway Formspark form id on the agency account, its Botpoison key pair (public key in the page, secret set in the Formspark dashboard by the operator), approval of at most 6 test submissions (urlencoded against multipart, with and without Botpoison) during charting and in the form-delivery leaf proof, how receipt is confirmed (the operator reads the dashboard, or a Formspark API read with a named key), and whether the test submissions may stay in the account. Consumers: form-delivery leaves. Destination: their `inputs`, `grants` and `retained`.
- N4 pending: changes to what blocks (the operator's 2026-10-16 decision). Foreseen, with A's direction under 4a; reply per item or "all as recommended":
  - form-delivery: the satellite renderer writes the whole form tag (action, `method="post"`, `_redirect`, `_error`, `_append`, `page_url`) from an optional per-site `contact.form_id`, and a site without one renders no form; the package check keeps exactly one form with no action, and the method rule moves to the renderer (#581, #609). Website builds get one closing step on the full build and on the targeted route: the provenance check of form-integration Step 4, CSP compile where the site has CSP inputs, the canonical build, `csp-freshness`, then one offline browser run of every built page under the shipped `_headers` that fails on any CSP violation, on an in-scope form (absolute https `action`, POST, no file input, not an EmDash project) whose submit does not produce exactly one POST to its own `action`, and on an in-scope form it could not fill and submit, reported apart (#587).
  - domain-lane: setup stops when an assigned account's token is missing or a planned domain is taken, using the purchase lane's own checks (#602, #606).
  - link-final-url: the producers write the exact final route; the masks in the satellite audit normalizer (#593) and the website href-gate redirect acceptance (#600) are removed.
  - redirect-continuity: a redirect row needs a reason; the freeze shows the share of old URLs per target for the reviewing agent to judge, with no fixed threshold (#599).
  - ecommerce-keywords: IA refuses two indexable URLs with the exact same normalized primary keyword (#603); intent overlap stays with the IA writer's instructions.
  - dispatch-contract: the handoff resolver fills `outputs.log_path` from the registry, so the write hook's refusal is never reached (#594); typed entry stops refusing user-invocable skills (#585). Not consumed (A, 2026-11-12, dispatch-contract/forks/typed-entry.md Taken a): the refusal stays and a short positional entry is added, so this item needs no operator answer.
  - review-records: an unchanged photo under unchanged judgment inputs keeps its earlier verdict (#616), which removes a source of blocks.
- N9 pending: Formspark allowance watch over the lifetime of live forms. A workspace out of submissions answers 402 and drops every lead, and the account has a form cap; no build sees either. Owner the operator: name who watches the allowance and the form count (dashboard alert, billing email, or a scheduled read with a named key). Recorded with the form-delivery chart; blocks no chart.
- N5 pending: human step, owner the operator: tell the affected clients now. Known live loss: yalepest.com lead forms (#587, already fixed in that consumer), contact forms on the live networks soris-tinley-park-2026-q4 and ankle-foot-elk-grove-il-2026-11 submit nowhere (#581), and site-2 of ankle-foot-elk-grove submits by GET (#609). The soris network's purchase records are still uncommitted (#580): commit them by hand. Blocks no chart.
- N6 pending: client data in framework fixtures. A will anonymize client names and domains when real consumer artifacts become framework fixtures; approve only if real names may be committed. Consumers: review-records, domain-lane, review-capture. Destination: each leaf design.
- N7 pending: Cloudflare Workers test target, only if deploy-lane cannot prove its reconcile path with recorded replies: an account token holder and a throwaway Worker name, with approval of one deploy and its deletion. A expects recorded replies to suffice. Consumer: deploy-lane.
- N8 pending: redirect recrawl after go-live (#601). A recommends recording the old-URL sitemap submission in Search Console as an operator step in the extension's launch notes, which needs no access; automating it needs the property and access named here. Consumer: redirect-continuity.

- N4 correction, 2026-11-12 (A, review-records opening map): the N4 review-records item (an unchanged photo under unchanged judgment inputs keeps its earlier verdict, #616) moved with #616 to the split chart photo-verdict; its consumer is now photo-verdict.
- N4 late item, 2026-11-12, pending (A, review-records fork review-facts Q4): add `.claude/skills/_shared/libraries/satellite-review-records.test.ts` and the other `*.test.ts` files directly under `.claude/skills/_shared/libraries/` that no `package.json` script runs (11 of 16 on 2026-11-12) to the existing `test:audit-satellite-network` script, which `framework:verify:core` runs at merge. A change to what blocks. Holds no chart; a yes becomes new intake.

Recorded, no row: free unauthenticated reads (public DNS-over-HTTPS, the Wayback CDX API, GET requests to public live sites); a scratch copy of a consumer repo on this machine for update-path proofs, which changes no original; the client-offboarding flow's per-run choices, which its own operator gate asks at run time, proven on a synthetic export.
- N2 late, 2026-11-12, pending (A, domain-lane leaf drafts): domain-lane's charting proofs need read-only Cloudflare reads wider than N2's "read-only availability checks only": on the account holding a domain bought through the API on 2026-11-07, `GET /accounts/{id}/registrar/registrations/{domain}` and `.../registration-status` for that domain and one unowned name, and `GET /zones?account.id={id}&name={domain}`; plus two domain-checks (one known premium name, one unsupported extension) inside N2's existing scope. At most 2 passes; no POST other than domain-check, no write, no sandbox call. Approval goes to the purchase-command leaf grant. Notice: /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.608d04b7-aba1-45e8-8a7d-16834cd14d68.json. Record: issues/chart/domain-lane/CHART.md.
- N4 late item, 2026-11-12, pending (A, log-path-rule fork log-path-owner Q1 and Q5): dispatch (`validateOutputPaths`, run by the Skill PreToolUse hook and by the resolver draft) runs the write lane's own `validateSpecPath` on a handoff's `.spec/` `outputs.log_path` ending in `.md` and refuses before the worker runs, naming the expected path. It refuses the paths a worker's log Write would refuse, plus any script handed a malformed `.md` log path (none known); `.json` logs and `.temp/` paths are not judged; no folder-ownership rule is added. Consumer: log-path-rule leaf resolver-log-path criteria 3 and 4; a no cuts them and the resolver fill (the dispatch-contract item, also pending) ships alone. Notice: /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.e8542add-da3c-4ff3-81d2-c485fa365f5d.json. Record: issues/chart/log-path-rule/CHART.md.
