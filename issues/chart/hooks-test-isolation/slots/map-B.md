# Territory map B

Inspected 2026-09-18 at HEAD `16184d20a3270e274885073d013a48637d844a19`. Independent read-only review of seeds #16–#21, their framework surfaces, and all seven open leaf briefs. Consumer patches are report evidence, not the implementation inspected. No live submission, deployment, import, or potentially destructive hook suite was run.

Tiers: **R** = inspected repo code/docs, **D** = primary external docs/source (both better-than-training), **P** = attributed practitioner evidence, **O** = operator/report evidence, **M** = model judgment/inference, explicitly distinguished from measurement. Questions and recommendations are judgments grounded in the cited evidence. External sources were inspected on the date above.

## 1. hooks-test-isolation (#16)

**Finding [R]. The reported destructive site is already repaired at HEAD.** `.claude/hooks/tests/validate-handoff-schema.test.ts:3216–3222` creates/removes `tempRoot/website`; the affected test at `:5052–5060` uses that helper. Suite setup at `:3705–3713` uses the owned temporary project. `.claude/hooks/tests/harness/temp-project-root.ts:28–45` creates an OS temp directory, redirects both project and spec roots, restores the environment, and deletes only its owned root. The three related suites also use temp roots: `blueprint-pack-refs.test.ts:89–92,124–125`, `blueprint-call-refs.test.ts:104–105,141–142`, `phase-actor.test.ts:794–795,830–831` in the same tests directory.

**Existing destination [R].** This is covered by closed `issues/closed/selftest-spec-safety/fixture-isolation/brief.md` and its merged state, not any of the seven open leaves. History includes `95338dd3f` (destructive sites routed through suite temp root) and `1f6f24744` (fail-safe decoy planting). Do not create a duplicate repair based on the seed's obsolete line 4994.

**Q1. Is there a remaining reproducer at current HEAD?** Options: close intake as already implemented, or reopen a narrowly demonstrated residual isolation defect. **Recommend the first unless a current disposable-consumer reproduction fails.** The consumer's owned temporary root is the right class-level shape and already exists. Removing `force:true` or adding “does website exist?” guards would not establish ownership.

**Practitioner questions [M, grounded R].** Which framework revision actually ran in the damaged consumer? Does that consumer contain these commits? Does a failed test/cleanup preserve a pre-existing website and handoff tree byte-for-byte? These questions distinguish stale distribution from a remaining test defect.

**Pitfall [R/M].** The decoy test at `validate-handoff-schema.test.ts:4785–4839` still explicitly uses `repoRoot()`, with exclusive creation and ownership-aware cleanup. Root resolution is cached (`_shared/libraries/repo-paths/index.ts:35–41`), so merely setting an environment variable does not prove every previously imported resolver changes roots. Also, the deliberately caught assertion at `:4816–4820` does not simulate failure inside the destructive helper. Neither observation proves today's deletion persists. If stronger assurance is requested, run the real entry point in a disposable checkout containing sentinel consumer data and exercise exceptional cleanup. Avoid converting this intake into an unsupported whole-suite rewrite.

## 2. formspark-submission-mode (#17)

**Finding [R/D]. The mode already exists; submission ownership is insufficiently exclusive.** `.claude/skills/_shared/schemas/forms-config.md:42,45,74` defines `static | ajax` and Botpoison. `_shared/subroutines/forms/formspark.md:58–65` distinguishes modes, but `_shared/libraries/formspark/INDEX.md:93–110` presents declarative Botpoison binding and explicit AJAX challenge handling without a strong mutual-exclusion contract.

Botpoison browser SDK 1.0.0's `createAutoSubmit` uses a delegated submit handler, resolves a challenge, then calls `HTMLFormElement.prototype.submit.call(formElement)` [D1]. Another listener's `preventDefault()` does not cancel that later programmatic native submission. The report's “first listener wins” explanation is therefore too narrow. Two owners can cause both native navigation and AJAX work, including duplicate delivery/tracking.

**Q2. Preserve two modes or standardize every form on AJAX?** **Recommend preserving the existing two modes with exactly one owner.** Static uses declarative SDK binding. AJAX uses explicit challenge generation and `_botpoison`, with no SDK auto-submit activation attribute. The reporter's renamed attribute fixes the immediate collision. Upstream, the elegant shape is the mutually exclusive contract and validation, not a mandated replacement attribute or listener-order workaround. No new mode field is needed. [R, D1–D3, M]

**Q3. What does “validated” mean for a protected form?** Options: deterministic browser behavior tests plus delivery-unverified, or an explicitly authorized live end-to-end submission. **Recommend the first as the default, preserving the current no-live-probe rule.** `_shared/subroutines/validation/form-integration.md:78–108` expressly forbids a Botpoison live probe and yields WARN. Its PASS conditions at `:172–183` need alignment with the distinction between functioning UI and verified delivery. A separate decision is required to change that policy, including the permitted endpoint and recipient side effects. Do not quietly turn a test into a customer notification. [R/M]

**Pitfalls and negative tests [R/D/M].**

- Reject mixed declarative auto-submit and AJAX handling. Exercise success, challenge failure, HTTP failure, and repeated clicks. Verify one outbound submission and one eligible success event, no native navigation in AJAX mode, and restored UI after failure.
- `formspark/INDEX.md:117–133` treats `X-Formspark-Status` as delivery evidence. Browser JavaScript cannot depend on an unexposed custom response header [D4]. Missing `Access-Control-Expose-Headers` on OPTIONS alone does not establish what the actual POST response exposes. Direct server-side HTTP probes can read headers regardless of browser CORS. Define evidence separately for the two transports.
- The seed's claimed protected-form delivery PASS is not what the current validation contract authorizes. Keep this as report evidence until a run log establishes which code/path passed. A successful HTTP response also does not establish inbox arrival.

**Practitioner questions [M].** Is the intended UX an inline success state or provider redirect? Which event means accepted submission versus delivered mail? Can test fixtures use a stubbed SDK/network, and who can authorize the occasional real submission? Is a public key incorrectly being treated as a secret or vice versa?

**Whole-class ownership [M].** One forms leaf owns the shared provider recipe, integration validator, and mode-specific consumer requirements. The open forms-declaration-route leaf owns the location/single writer of `forms.yaml`, not these semantics. Keep its merge behavior intact and communicate the existing mode contract to that owner.

## 3. gtm-container-import (#18 + #20)

**Finding [R]. One incomplete export boundary produces both reports.** Under `.claude/skills/arch-create-analytics-config/scripts/`, `serialize-gtm-import.js:71–79` strips internal fields but does not convert API-style enums. `:152–163` resolves references only against user variables. `:166–189` emits arrays without a container descriptor or `builtInVariable`. `verify-gtm-import.js:130–153,238–260,365–378` accepts the same incomplete model, so serializer/verifier agreement is insufficient evidence of GTM importability.

Source contracts are independently wrong: `libraries/goal-event-mapping.md:64,81,98` puts the CSS selector in `arg0`, with no left-hand click variable/`arg1`; `kit/gtm-templates/ga4-config-tag.json:13` and `clarity-tag.json:17,19` use `oncePerPage` and `required`; `kit/contracts.md:339–340,398` repeats them. Google Tag API docs use `oncePerLoad` and `needed`, not those values [D5]. The export dialect is a separate boundary: an inspected GTM4WP export uses uppercase export enums, `builtInVariable`, and `{{_event}}` conditions [P1/source artifact].

**Q4. Derive built-ins or require a second manually maintained declaration?** **Recommend deriving the needed built-in declarations from supported references using one vetted symbol/type table.** Distinguish user-defined variables, supported built-ins, and intrinsic symbols such as `_event`; reject genuinely unresolved references. Optional explicitly requested extras need not be invented now. The reporter's metadata may work locally, but HEAD's `subroutines/planning/generate-desired-state.md:103–137` has no `builtin_variables_required` producer. Transplanting only its serializer consumer creates an incomplete contract. #18's `builtinVariable` spelling must not survive #20's correction to `builtInVariable`. [R, O, P1, M]

**Q5. Normalize all strings or serialize by schema?** **Recommend one schema-directed export boundary**, shared classification rules where useful, and independent known-good export fixtures. Normalize only enum positions for supported resource kinds. Do not uppercase tag/template identifiers, arbitrary parameter values, or every nested property named `type`. Repair invalid source API values at their source rather than inventing mappings for invalid inputs. Condition arity and operand checks must follow each supported condition kind, not a universal rule inferred from a sample. [R, D5, P1, M]

**Q6. Should naming conventions block imports or trigger a broad rename?** **Recommend advisory generation conventions and stable existing identities, not a naming-regex acceptance gate.** Naming helps operators [P2]; it is not evidence of valid GTM syntax. Merge conflict behavior depends on names [D6], so broad renaming can create duplicates instead of replacing intended resources. If a migration is required, make the old-to-new identity mapping and expected diff explicit. The consumer's strict naming gate is not the elegant compatibility fix. [D6, P2, M]

**One leaf or two? Recommend ONE compatibility leaf for #18+#20 [M grounded R].** Built-in resolution, correct conditions, export enums/envelope, independent fixtures, and import instructions jointly establish a usable artifact. A built-in-only leaf would still ship a rejected container. Keep a separate naming migration out unless the operator explicitly selects it. Implementation may use sequential work units without creating independently “done” unusable exports.

**Practitioner questions [M].** Is the input API desired state or an already-exported container? What supported resource subset must round-trip? Which real target public ID is known, and which IDs are placeholders? What should an operator see in the Merge preview on first import and re-import? Who can perform a disposable-workspace import and preview without publishing production?

**Pitfalls and acceptance [R/D/M].**

- `subroutines/output/write-deliverables.md:79–100` is already the single serialization boundary. Extend it rather than adding a second postprocessor.
- Teach Merge plus review of expected changes, not default Overwrite. Google's guide says Overwrite removes existing resources; Merge can still overwrite same-name conflicts [D6]. “Merge means no possible damage” would also be false. Guide generation at `write-deliverables.md:110–128` and `kit/templates/implementation-guide.md.j2` must accept ownership of instructions.
- Check container metadata against the selected target without pretending a JSON public ID forces the UI's destination. Test missing/unknown references, built-ins versus user variables, intrinsic `_event`, invalid enum positions, malformed click filters, and preserving literal parameter strings.
- A real maintainer export [P1] is stronger than two implementations agreeing, but not an exhaustive schema or proof our output imports. Require an actual disposable GTM import/preview as release evidence. The seed's successful consumer import is O, not independently reproduced here.

## 4. go-live-domain-probe (#19)

**Finding [R]. Public DNS checks and actual HTTPS probes use different resolution paths, and failures lose their cause.** `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts:54–58,72–80` queries public DoH for CNAMEs. `:96–122` turns failed lookups into empty targets, including the system resolver. `:127–164` connects TLS by hostname through normal resolution, disables certificate verification with `rejectUnauthorized:false`, and collapses errors into `covers_host:false`. `:166–169` also fetches routes by hostname and collapses failures to status 599. `:183–195` can then label a local DNS/network failure as an unready edge certificate.

**Q7. Is go-live gating public service readiness or the operator machine's resolver?** **Recommend public readiness as the gate, with local resolver health reported separately.** Resolve usable public A/AAAA answers explicitly, then use the selected addresses consistently for TLS and HTTP while preserving hostname/SNI/Host and normal trust verification [D7]. Keep public DNS propagation as a separate requirement. Connecting to a chosen edge address alone cannot prove that ordinary clients resolve correctly. Fixing just TLS leaves the route fetch dependent on the same broken system DNS. [R/D/M]

**Q8. What is enough evidence of public propagation?** Options: one designated public resolver, multiple independent public resolvers, or every returned edge address from every resolver. **Recommend a small explicit public-resolver policy with recorded per-resolver outcomes and bounded address attempts.** Retain meaningful independent observations already present; do not turn unknown/failed answers into agreement. Do not require every global anycast answer to pass from one workstation. The exact quorum/address-family requirement needs an operator answer because it changes when deployment proceeds. [R/M]

**Whole-class fix [M].** Model DNS lookup, connect/timeout, certificate trust/identity, and HTTP response as distinct outcomes. Feed one resolved connection target into the TLS and route transports. This removes the inconsistent hidden resolver path and false certificate diagnosis rather than retrying everything or flushing workstation caches.

**Pitfalls [R/D].** `scripts/deploy-core.ts:970–989` calls Cloudflare's DNS-record API for its “authoritative” observation. Record content is configuration, not necessarily a client-visible edge IP. Proxied records return Cloudflare addresses to public DNS clients [D8]. Never pin probes to the API record's origin/placeholder content. `domain-readiness.ts:48` includes placeholder addresses, reinforcing the distinction. A SAN match with `rejectUnauthorized:false` is not a certificate-readiness proof: expiration and trust-chain failures must fail too [D7]. Update readiness result contracts alongside classification rather than preserving synthetic 599 success-shaped data.

**Practitioner questions [M].** Was the consumer failure NXDOMAIN, stale A/AAAA, IPv6 reachability, or a connect timeout? Is the hostname proxied or flattened? Must IPv4 and IPv6 both work for the advertised DNS? Can the route probe follow redirects, and if so must each redirected hostname receive its own checked resolution? Fixtures should cover stale local DNS with healthy public DNS, failed public resolution, bad cert despite matching SAN, route failure after good TLS, and valid public success.

**Consumer shape [O/M].** The report's explicit-address diagnostic supports the diagnosis, but a one-off `curl --resolve`, hardcoded Cloudflare address, or hosts-file change is not the framework fix. No finished consumer patch was independently inspected.

## 5. astro-mpa-default (#21)

**Finding [R/D]. Client routing is the generated default, with dependent initialization and analytics contracts.** `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:19,45,108` imports/enables ViewTransitions except mockups; `:167,184` uses router transition directives; `:222–226` binds initialization to `astro:page-load` and teardown to `astro:before-swap`. The synthetic DOM-ready bridge at `:228–230` is mockup-only. `scripts/lib/architecture/motion-check.js:21–39,95` enforces router-related structure; `scripts/verify-mockup-prefix.js:211–213` expects the existing router/bridge pattern. Astro itself defaults to native page navigation and describes client routing as opt-in [D9].

**Q9. MPA-only generated marketing sites, or MPA default with maintained SPA opt-in?** **Recommend MPA-only for the current marketing-site generation contract; handle a genuine app-routing requirement explicitly rather than retaining a hidden toggle.** Supporting both requires two tested initialization and analytics lifecycles. Remove unconditional router requirements throughout templates, checks, and guides, not only one import. If the operator chooses an SPA opt-in, its owner must accept navigation/analytics acceptance criteria before it is usable. [R/D/M]

**Whole-class fix [R/M].** Native document navigation, document-ready component initialization, and route-model-aware analytics expectations must agree. Existing consumers of `astro:page-load` need either conversion to document readiness or one intentionally retained compatibility dispatch, not disappearance of the only init event. A mechanical ban on every `astro:transitions` import is too broad; distinguish the router from helpers. Native cross-document transitions are optional enhancement. Do not require decorative CSS to make a functioning MPA pass, or assume Astro router directives implement native CSS transitions unchanged.

**Cross-surface evidence [R].** `arch-create-analytics-config/subroutines/prep/analyze-requirements.md:172,248–253,364` defaults SPA behavior on. `dev-build-astro/subroutines/analytics/apply-config.md:156–172` infers SPA from imports but can disable it globally upon finding a layout with `enableViewTransitions=false`; that is unreliable for mixed layouts. These surfaces must accept the routing decision along with `libraries/view-transitions-guide.md:7–14,342–344`, not remain a second conflicting default.

**Consumer shape [O/M].** Removing the router is the right minimal direction for marketing MPAs, provided initialization and tracking expectations change with it. Retaining swap lifecycle requirements or adding a universal animation mandate is not. A deployed-consumer audit is a separate inventory/evidence task, not implied permission to rewrite every consumer or contact customers.

**Pitfalls [D/M].** GTM not firing a tag on every client navigation does not alone prove GA4 missed every pageview: enhanced measurement can observe browser-history changes [D10]. Conversely, native MPA navigation does not fix consent, missing containers, or duplicate pageview handlers. Historical missing data cannot be reconstructed merely by changing routing. Browser acceptance should observe new-document navigation, working menus/forms/motion, and exactly one eligible pageview per navigation under the intended consent configuration, including back/forward. Source regexes do not establish those behaviors.

**Practitioner questions [M].** Which generated layouts really need client-persistent state? Which deployed sites and framework revisions are in audit scope? Is GA4 history measurement enabled alongside custom navigation tracking? Are forms and analytics initialized on every document, and does back/forward cache restoration change the expected event count? Separate measured audit results from the seed's broad “every site” claim.

## Grouping, ownership, dependencies

**G1 [R/M].** #16: link to the existing closed fixture-isolation work and establish whether the reporter ran it. Open a residual leaf only with a HEAD reproducer. None of the seven open leaves duplicates that work.

**G2 [R/M].** #17: one forms submission-ownership leaf. Coordinate with `issues/open/forms-declaration-route/forms-declaration-route/brief.md:10–14`, which owns declaration dispatch and merge semantics. No new schema field and no intrinsic implementation dependency on that routing repair.

**G3 [R/M].** #18+#20: one GTM compatibility leaf, including generated import guidance and meaningful import validation. #21 owns route-model defaults in analytics requirements/apply-config; GTM compatibility owns export representation. Share an explicit fixture expectation for MPA versus SPA without making either serializer correctness or native routing wait for the other.

**G4 [R/M].** #19: one deploy-readiness leaf owning resolver/transport/result-contract changes and tests. The browser-runtime leaves do not fix Node TLS/DNS and are not dependencies.

**G5 [R/M].** #21: one framework MPA generation leaf across layout, init, architecture/motion checks, mockup expectations, documentation, and analytics routing assumptions. If a deployed-consumer audit is selected, give it a separate destination with an actual inventory and read-only evidence deliverable. Coordinate #17's form fixture on the resulting MPA lifecycle, not a mandatory serial merge order.

**G6 [R/M].** The remaining open leaves are `argument-kind/argument-kind-frontmatter`, `batch-slot-pool/{subagent-stop-completion,slot-pool-dispatch}`, and `browser-core-runtime/{in-repo-adapter,dedicated-profile,policy-segments}`. They own skill invocation/completion and browser execution, not these defects. They may be prerequisites for a particular live blueprint/browser acceptance run, but are not blanket blockers for isolated implementation or deterministic tests. Do not duplicate their adapter or hook changes in these destinations. Issue-path bookkeeping belongs to the chart/operator, not implementation surfaces.

## External research sources

All read 2026-09-18. Recommendations above distinguish source facts from inferred design choices. No claim of provider UI testing is made.

- **D1, primary source:** Botpoison browser SDK 1.0.0, `createAutoSubmit` and protected-form submit handler: https://unpkg.com/@botpoison/browser@1.0.0/dist/index.mjs . Inspected implementation establishes the native-submit mechanism, not merely documentation terminology.
- **D2, primary docs:** Formspark AJAX examples, explicit challenge and `_botpoison`: https://documentation.formspark.io/examples/ajax.html .
- **D3, primary docs:** Botpoison declarative HTML setup: https://botpoison.com/documentation/getting-started/html/ ; Formspark spam protection: https://documentation.formspark.io/setup/spam-protection.html .
- **D4, primary platform reference:** MDN, Access-Control-Expose-Headers: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Expose-Headers .
- **D5, primary docs:** Google Tag Manager API tag resource, firing and consent enums: https://developers.google.com/tag-platform/tag-manager/api/reference/rest/v2/accounts.containers.workspaces.tags . API schema is not an exported-container schema.
- **D6, primary docs:** Google, import/export containers and Merge/Overwrite behavior: https://support.google.com/tagmanager/answer/6106997 .
- **P1, practitioner-maintained source artifact:** GTM4WP maintainers' exported container, dated 2026-08-10 in filename: https://raw.githubusercontent.com/duracelltomi/gtm4wp/master/.gtm-container-template/gtm4wp-ga4-container-elements-20260810.json . Inspected export keys, built-in declarations, custom-event operands, and enum spellings. One observed valid export shape, not a complete grammar.
- **P2, named practitioner:** Julius Fedorovicius, Analytics Mania, naming conventions: https://www.analyticsmania.com/post/google-analytics-and-google-tag-manager-naming-conventions/ . Supports human naming advice, not mandatory GTM syntax.
- **D7, primary docs:** Node TLS connection options, SNI and certificate verification: https://nodejs.org/api/tls.html .
- **D8, primary docs:** Cloudflare DNS proxy status and public address behavior: https://developers.cloudflare.com/dns/proxy-status/ .
- **D9, primary docs:** Astro routing and view transitions: https://docs.astro.build/en/guides/view-transitions/ .
- **D10, primary docs:** Google GA4 pageviews and SPA measurement: https://developers.google.com/analytics/devguides/collection/ga4/views and https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications .

Research limits: searched local named surfaces, isolation history/closed work, open briefs, provider docs, Botpoison implementation, GTM import examples and naming practice, TLS/DNS documentation, and Astro/GA4 lifecycle docs. No independent practitioner incident evidence was established for #16 or #19. Their practitioner questions remain M grounded in R/D, not invented testimony. Reports' consumer outcomes remain O.
