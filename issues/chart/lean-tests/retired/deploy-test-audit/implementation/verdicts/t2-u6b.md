# T2-U6b verdict table — integrations portal family, runner, seo-spider-shared, slug-escape, verify, _internal/ssh

Worktree head c690412e7d (deploy-test-audit-u29). Scratch: /home/ivan/.akrogon/scratch-deploy-audit-t2-u6b (rsync of the worktree, node_modules symlink, git init + base commit). Every run launched from the worktree as `akrogon run-check -- env -C <scratch> -u NODE_ENV AKROGON_BASE=HEAD bun test --isolate ./<path>`. Plants applied one at a time and reverted with `git checkout -- .`; scratch status clean after each.
Plant evidence order per row: (a) candidate file red under the plant (whole-file run) + (b) catcher red under the same plant (`-t` on the catcher title) + (c) candidate green on the reverted base (`-t` on the candidate title, pass count = candidates selected, 0 fail).
Plants: p1 assertKeyKind always throws; p2 buildPortalExchangePayload adds an extra field; p3 exchangePartnerSession missing-key error drops the env var name; p4 exchangePartnerSession skips assertKeyKind(partner); p5 portalRequestJson ignores the envelope error code (always HTTP_<status>); p6 create-info-request removed from portal writeCommands; p7 assertWriteAcknowledgement never throws; p8 validateIntegrationConfig drops auth.exchange_path and auth.token_field; p9 registry rejects every valid credentialTolerantCommands entry; p11 resolveRemoteSfConfigDir returns the dir without replacing <ssh-user>.
Baseline green on the scratch base, one run per file: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-base-portal-pull-1796455170656-450722.log, /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-base-portal-push-1796455170899-450895.log, /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-base-portal-1796455171028-451038.log, /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-base-runner-1796455171271-451232.log, /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-base-seo-spider-shared-1796455171471-451520.log, /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-base-slug-escape-1796455171654-451646.log, /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-base-verify-1796455171775-451829.log, /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-base-ssh-1796455171933-451988.log.
Duplicate titles inside portal-pull.test.ts are written with their describe name prefixed (the `bun -t` form): `surfaces the portal error envelope code as PortalApiError` (4 describes) and `names the missing partner env var before any request` (2 describes). The two portal-push `for` loops build titles with template literals evaluated at definition time, so each variant has a fully rendered title; those rendered titles are the case lines (bun prints them filled).
No runner is assigned to this unit (D13: `integrations/_runner.ts` and `integrations/verify.ts` are product scripts; their coverage is runner.test.ts, verify.test.ts and slug-escape.test.ts). All catchers sit in this unit's own files and carry KEEP verdicts (D14 b/d). No live lane exists in these files: every portal fetch is stubbed and ssh spawn is injected.

## file: integrations/tests/portal-pull.test.ts inventory: 22 | resources: none (fetch stubbed, mkdtemp dirs; one runIntegrationCli call against the checkout) | scriptline: test:integrations

- case: GETs the info-request with the exchanged client bearer token and returns the body verbatim
- case: rejects a partner-kind exchange before any info-request request
- case: pull-request-responses surfaces the portal error envelope code as PortalApiError
- case: requires --request-id
- case: GETs the vault at the session clientId path with the exchanged bearer token
- case: throws PortalClientIdMissingError before any vault request when clientId is null
- case: reveals each --credential-id and merges value onto the matching listed entry only
- case: ignores empty --credential-id tokens
- case: pull-client-credentials surfaces the portal error envelope code as PortalApiError
- case: POSTs the input file body verbatim with the exchanged partner bearer token
- case: refuses without --agent-acknowledged-write true before any request
- case: create-info-request surfaces the portal error envelope code as PortalApiError
- case: requires --input before any request
- case: rejects an invalid JSON --input file before any request
- case: create-info-request names the missing partner env var before any request
- case: rejects a client-kind exchange before the info-request POST
- case: GETs the module catalog with the exchanged partner bearer token and omits findings
- case: reports each unmatched --expected-refs entry as a WARN finding with ok true
- case: list-modules surfaces the portal error envelope code as PortalApiError
- case: rejects a non-string-array --expected-refs file
- case: list-modules names the missing partner env var before any request
- case: rejects a client-kind exchange before the modules GET
- verdict: GETs the info-request with the exchanged client bearer token and returns the body verbatim | code: KEEP | reason: only case for the pull-request-responses route, client bearer token and verbatim body passthrough; also the catcher for p1 | risk: yes
- verdict: rejects a partner-kind exchange before any info-request request | code: KEEP | reason: only guard that pull-request-responses calls assertKeyKind(client) before the GET; the kind check is per call site, so no other case covers this command | risk: yes
- verdict: pull-request-responses surfaces the portal error envelope code as PortalApiError | code: DUP | reason: envelope code parsing lives in shared portalRequestJson; dropping it is caught by the push-report runner 400 case, which asserts code, status and message | catcher: push-report surfaces a portal 400 envelope as PortalApiError through the runner | risk: yes | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p5-cand-1796455220737-484603.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p5-catch-1796455221098-484922.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p5-ctrl-1796455221351-485143.log
- verdict: requires --request-id | code: KEEP | reason: only case for requireArg (PORTAL_ARG_REQUIRED) and that no request goes out without --request-id
- verdict: GETs the vault at the session clientId path with the exchanged bearer token | code: KEEP | reason: only case for the vault list route built from the session clientId and the client bearer token | risk: yes
- verdict: throws PortalClientIdMissingError before any vault request when clientId is null | code: KEEP | reason: only case for the null-clientId guard that stops a /clients/null/vault request | risk: yes
- verdict: reveals each --credential-id and merges value onto the matching listed entry only | code: KEEP | reason: only case for vault reveal POSTs, the value merge onto the listed entry and that no secret is written to the artifact dir | risk: yes
- verdict: ignores empty --credential-id tokens | code: KEEP | reason: only case for empty-token filtering that would otherwise POST /vault//reveal | risk: yes
- verdict: pull-client-credentials surfaces the portal error envelope code as PortalApiError | code: DUP | reason: same shared portalRequestJson envelope path as the catcher; p5 turns both red | catcher: push-report surfaces a portal 400 envelope as PortalApiError through the runner | risk: yes | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p5-cand-1796455220737-484603.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p5-catch-1796455221098-484922.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p5-ctrl-1796455221351-485143.log
- verdict: POSTs the input file body verbatim with the exchanged partner bearer token | code: KEEP | reason: only case for the create-info-request POST: partner-key exchange body, partner bearer token and verbatim input body; also covers exchangePartnerSession wiring | risk: yes
- verdict: refuses without --agent-acknowledged-write true before any request | code: DUP | reason: the write guard only fires if create-info-request is listed in writeCommands; removing it (p6) is caught by the module registration case asserting the exact writeCommands list; runner wiring of the guard stays covered by the portal-push write-guard loop | catcher: registers all eight commands with the right guards | risk: yes | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p6-cand-1796455221695-485308.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p6-catch-1796455221937-485532.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p6-ctrl-1796455222244-485680.log
- verdict: create-info-request surfaces the portal error envelope code as PortalApiError | code: DUP | reason: same shared portalRequestJson envelope path as the catcher; p5 turns both red | catcher: push-report surfaces a portal 400 envelope as PortalApiError through the runner | risk: yes | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p5-cand-1796455220737-484603.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p5-catch-1796455221098-484922.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p5-ctrl-1796455221351-485143.log
- verdict: requires --input before any request | code: KEEP | reason: only case for readJsonInput PORTAL_INPUT_REQUIRED (input.ts, separate from push-input.ts)
- verdict: rejects an invalid JSON --input file before any request | code: KEEP | reason: only case for readJsonInput PORTAL_INPUT_INVALID_JSON and that no request goes out
- verdict: create-info-request names the missing partner env var before any request | code: KEEP | reason: kept catcher for the exchangePartnerSession missing-partner-key error naming the env var, with zero requests sent | risk: yes
- verdict: rejects a client-kind exchange before the info-request POST | code: DUP | reason: the partner kind check lives inside exchangePartnerSession; dropping it (p4) is caught by the list-modules client-kind case, which goes through the same helper | catcher: rejects a client-kind exchange before the modules GET | risk: yes | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p4b-cand-1796455214823-481904.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p4-catch-1796455215082-482071.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p4b-ctrl-1796455215594-482360.log
- verdict: GETs the module catalog with the exchanged partner bearer token and omits findings | code: KEEP | reason: only case for the list-modules route, partner bearer token and the no-findings shape without --expected-refs | risk: yes
- verdict: reports each unmatched --expected-refs entry as a WARN finding with ok true | code: KEEP | reason: only case for MODULE_REF_UNMATCHED WARN findings
- verdict: list-modules surfaces the portal error envelope code as PortalApiError | code: DUP | reason: same shared portalRequestJson envelope path as the catcher; p5 turns both red | catcher: push-report surfaces a portal 400 envelope as PortalApiError through the runner | risk: yes | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p5-cand-1796455220737-484603.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p5-catch-1796455221098-484922.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p5-ctrl-1796455221351-485143.log
- verdict: rejects a non-string-array --expected-refs file | code: KEEP | reason: only case for the expected-refs array-of-strings check
- verdict: list-modules names the missing partner env var before any request | code: DUP | reason: same exchangePartnerSession missing-key branch as the catcher (both assert the env name and zero requests); p3 turns both red | catcher: create-info-request names the missing partner env var before any request | risk: yes | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p3-cand2-1796455209274-477445.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p3-catch-1796455209571-477861.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p3b-ctrl-1796455214232-481578.log
- verdict: rejects a client-kind exchange before the modules GET | code: KEEP | reason: kept catcher for the exchangePartnerSession partner kind check (wrong-key-kind access protection) | risk: yes

## file: integrations/tests/portal-push.test.ts inventory: 13 | resources: none (fetch stubbed, mkdtemp dirs; runIntegrationCli against the checkout) | scriptline: test:integrations

- case: push-report refuses dispatch without --agent-acknowledged-write true
- case: push-update refuses dispatch without --agent-acknowledged-write true
- case: push-resource refuses dispatch without --agent-acknowledged-write true
- case: push-report POSTs the parsed --input payload to /v1/reports and returns the 201 body verbatim
- case: push-update POSTs the parsed --input payload to /v1/updates and returns the 201 body verbatim
- case: push-resource POSTs the parsed --input payload to /v1/resources and returns the 201 body verbatim
- case: push-report surfaces a portal 400 envelope as PortalApiError through the runner
- case: push-resource rejects a non-link kind before any request
- case: push-resource rejects a JSON null payload with the same typed error
- case: push-report rejects a partner-kind exchange before the POST
- case: rejects a missing --input flag
- case: rejects an unreadable --input file
- case: rejects an --input file that is not valid JSON
- verdict: push-report refuses dispatch without --agent-acknowledged-write true | code: KEEP | reason: end-to-end write guard through runIntegrationCli for push-report; catcher for p7 | risk: yes
- verdict: push-update refuses dispatch without --agent-acknowledged-write true | code: KEEP | reason: end-to-end write guard for push-update; the only runner-level proof that this outside-service write is gated | risk: yes
- verdict: push-resource refuses dispatch without --agent-acknowledged-write true | code: KEEP | reason: end-to-end write guard for push-resource; the only runner-level proof that this outside-service write is gated | risk: yes
- verdict: push-report POSTs the parsed --input payload to /v1/reports and returns the 201 body verbatim | code: KEEP | reason: only case for the /v1/reports route, exact exchange body and verbatim payload; catcher for p2 | risk: yes
- verdict: push-update POSTs the parsed --input payload to /v1/updates and returns the 201 body verbatim | code: KEEP | reason: only case for the /v1/updates route and payload | risk: yes
- verdict: push-resource POSTs the parsed --input payload to /v1/resources and returns the 201 body verbatim | code: KEEP | reason: only case for the /v1/resources route and link payload | risk: yes
- verdict: push-report surfaces a portal 400 envelope as PortalApiError through the runner | code: KEEP | reason: kept catcher for portal envelope parsing (code, status, message) and the runner plus command double exchange count | risk: yes
- verdict: push-resource rejects a non-link kind before any request | code: KEEP | reason: only case for PORTAL_RESOURCE_KIND_UNSUPPORTED on a non-link kind
- verdict: push-resource rejects a JSON null payload with the same typed error | code: KEEP | reason: only case for the null payload branch (optional chaining) staying a typed error instead of a TypeError
- verdict: push-report rejects a partner-kind exchange before the POST | code: KEEP | reason: only guard that push-report calls assertKeyKind(client) before the POST; per call site | risk: yes
- verdict: rejects a missing --input flag | code: KEEP | reason: only case for resolvePushInput PORTAL_INPUT_REQUIRED
- verdict: rejects an unreadable --input file | code: KEEP | reason: only case for PORTAL_INPUT_UNREADABLE in push-input and in the portal family
- verdict: rejects an --input file that is not valid JSON | code: KEEP | reason: only case for resolvePushInput PORTAL_INPUT_INVALID_JSON

## file: integrations/tests/portal.test.ts inventory: 10 | resources: none (fetch stubbed; hygiene case reads integrations/portal source) | scriptline: test:integrations

- case: registers all eight commands with the right guards
- case: returns exactly apiKey and requestedScopes
- case: reads partner_api_key_env and POSTs the exchange payload to /v1/auth/token
- case: throws naming the env var when the partner key is absent
- case: rejects a non-partner exchange kind
- case: passes when the kind matches
- case: throws PortalKeyKindError naming expected and received kind
- case: reports both env vars missing and both sessions skipped when envValues is empty
- case: probes both session kinds when credentials exist
- case: no product-name strings outside the base_urls host line
- verdict: registers all eight commands with the right guards | code: KEEP | reason: only guard on the exact portal command set, writeCommands and credentialTolerantCommands lists; catcher for p6 | risk: yes
- verdict: returns exactly apiKey and requestedScopes | code: DUP | reason: an altered exchange payload is caught by the push-report POST case, which asserts the exact exchange body built through buildPortalExchangePayload | catcher: push-report POSTs the parsed --input payload to /v1/reports and returns the 201 body verbatim | risk: yes | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p2-cand-1796455208103-475799.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p2-catch-1796455208365-476442.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p2-ctrl-1796455208615-476696.log
- verdict: reads partner_api_key_env and POSTs the exchange payload to /v1/auth/token | code: KEEP | reason: only case asserting the parsed exchange fields (partnerId, clientId, expiresAt, grantedScopes) returned by exchangePartnerSession | risk: yes
- verdict: throws naming the env var when the partner key is absent | code: DUP | reason: same missing-partner-key branch as the catcher; p3 turns both red | catcher: create-info-request names the missing partner env var before any request | risk: yes | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p3-cand-1796455208883-477115.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p3-catch-1796455209571-477861.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p3-ctrl-1796455209821-478311.log
- verdict: rejects a non-partner exchange kind | code: DUP | reason: the partner kind check inside exchangePartnerSession is caught by the list-modules client-kind case through the same helper; p4 turns both red | catcher: rejects a client-kind exchange before the modules GET | risk: yes | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p4-cand-1796455214491-481711.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p4-catch-1796455215082-482071.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p4-ctrl-1796455215337-482214.log
- verdict: passes when the kind matches | code: DUP | reason: an assertKeyKind that rejects matching kinds breaks every client command; the pull-request-responses happy path turns red under p1 | catcher: GETs the info-request with the exchanged client bearer token and returns the body verbatim | risk: yes | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p1-cand-1796455202297-466011.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p1-catch-1796455202555-466449.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p1-ctrl-1796455202805-466943.log
- verdict: throws PortalKeyKindError naming expected and received kind | code: KEEP | reason: only case asserting the PortalKeyKindError code, expected and received fields (swapping them stays green elsewhere) | risk: yes
- verdict: reports both env vars missing and both sessions skipped when envValues is empty | code: KEEP | reason: only case for doctor env reporting of both credential names and skipped sessions | risk: yes
- verdict: probes both session kinds when credentials exist | code: KEEP | reason: only case for doctor running both client and partner exchanges | risk: yes
- verdict: no product-name strings outside the base_urls host line | code: TEXT | reason: scans integrations/portal source text for product-name strings; asserts nothing about behavior

## file: integrations/tests/runner.test.ts inventory: 41 | resources: none (mkdtemp repos, fetch stubbed; one case spawns bun subprocesses of integrations/_runner.ts) | scriptline: test:integrations

- case: names missing integration field
- case: rejects unknown root fields including the deleted kind taxonomy
- case: names invalid status field
- case: rejects auth without declared profiles
- case: rejects auth base_urls keys that are not declared profiles
- case: rejects declared profiles without an auth base URL
- case: requires doctor whenever commands are declared
- case: rejects an empty auth.exchange_path
- case: rejects an auth.exchange_path without a leading slash
- case: rejects an empty auth.token_field
- case: preserves configured auth.exchange_path and auth.token_field
- case: rejects a non-object settings bucket
- case: prefers CLI profile over env profile over default local
- case: defaults to the sole declared profile when neither flag nor env selects one
- case: rejects integrations that do not declare profiles
- case: blocks write commands without explicit confirmation
- case: normalizes pull artifact directory under .temp/integrations/<app>/<artifact-id>
- case: keeps base artifact directory for commands that are not artifact-scoped
- case: rejects unknown commands before running the integration
- case: runs doctor credential-tolerant when the credential env is missing
- case: requires credentials for every non-doctor command on profile-declaring integrations
- case: skips session exchange for integrations without auth even when credentials exist
- case: runs session exchange for auth-declaring integrations on non-doctor commands
- case: uses configured exchange_path and token_field for session exchange
- case: names the configured token field when the exchange response omits it
- case: never runs session exchange for doctor even on auth-declaring integrations with credentials
- case: runs declared credential-tolerant commands when the credential env is missing
- case: skips the runner-managed exchange for credential-tolerant commands on auth-declaring integrations
- case: still requires credentials for commands outside credentialTolerantCommands
- case: rejects config-only integrations before command lookup
- case: exits 1 when a command result is ok false and 0 when ok true
- case: accepts valid artifactScopedCommands entries
- case: rejects artifactScopedCommands entries that are not declared commands
- case: accepts valid credentialTolerantCommands entries
- case: rejects credentialTolerantCommands entries that are not declared commands
- case: rejects modules whose commands do not exactly match the declared config commands
- case: rejects modules exporting commands the config does not declare
- case: registers config-only integrations with a null module
- case: requires buildExchangePayload for auth-declaring integrations
- case: rejects buildExchangePayload stubs on integrations without auth
- case: preserves existing writeCommands validation behavior
- verdict: names missing integration field | code: KEEP | reason: only case for the missing integration field error
- verdict: rejects unknown root fields including the deleted kind taxonomy | code: KEEP | reason: only case for unknown root field rejection
- verdict: names invalid status field | code: KEEP | reason: only case for invalid status
- verdict: rejects auth without declared profiles | code: KEEP | reason: only case for auth requiring profiles | risk: yes
- verdict: rejects auth base_urls keys that are not declared profiles | code: KEEP | reason: only case for undeclared base_urls keys | risk: yes
- verdict: rejects declared profiles without an auth base URL | code: KEEP | reason: only case for a profile lacking a base URL | risk: yes
- verdict: requires doctor whenever commands are declared | code: KEEP | reason: only case for the doctor-required rule
- verdict: rejects an empty auth.exchange_path | code: KEEP | reason: only case for empty exchange_path | risk: yes
- verdict: rejects an auth.exchange_path without a leading slash | code: KEEP | reason: only case for the leading-slash rule | risk: yes
- verdict: rejects an empty auth.token_field | code: KEEP | reason: only case for empty token_field | risk: yes
- verdict: preserves configured auth.exchange_path and auth.token_field | code: DUP | reason: dropped fields send the exchange to the default path; caught by the runner exchange_path case (p8 also reds the token-field case) | catcher: uses configured exchange_path and token_field for session exchange | risk: yes | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p8-cand-1796455227887-487247.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p8-catch-1796455228145-487406.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p8-ctrl-1796455228371-487534.log
- verdict: rejects a non-object settings bucket | code: KEEP | reason: only case for settings shape
- verdict: prefers CLI profile over env profile over default local | code: KEEP | reason: only case for profile precedence (flag, TAMDOMA_PROFILE, local) | risk: yes
- verdict: defaults to the sole declared profile when neither flag nor env selects one | code: KEEP | reason: only case for sole-profile default | risk: yes
- verdict: rejects integrations that do not declare profiles | code: KEEP | reason: only case for resolveIntegrationProfile without profiles
- verdict: blocks write commands without explicit confirmation | code: DUP | reason: a no-op write guard is caught end to end by the portal-push write-guard loop through runIntegrationCli | catcher: push-report refuses dispatch without --agent-acknowledged-write true | risk: yes | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p7-cand-1796455227027-486667.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p7-catch-1796455227346-486855.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p7-ctrl-1796455227585-487120.log
- verdict: normalizes pull artifact directory under .temp/integrations/<app>/<artifact-id> | code: KEEP | reason: only case for artifact-scoped directory resolution
- verdict: keeps base artifact directory for commands that are not artifact-scoped | code: KEEP | reason: only direct case for the non-scoped branch when a resolver exists
- verdict: rejects unknown commands before running the integration | code: KEEP | reason: only case for unknown command rejection
- verdict: runs doctor credential-tolerant when the credential env is missing | code: KEEP | reason: only case for implicit doctor credential tolerance | risk: yes
- verdict: requires credentials for every non-doctor command on profile-declaring integrations | code: KEEP | reason: only guard for the no-tolerant-list path: a `?? true` default on credentialTolerantCommands would leave the other credential case green | risk: yes
- verdict: skips session exchange for integrations without auth even when credentials exist | code: KEEP | reason: only case for no-auth integrations skipping the exchange | risk: yes
- verdict: runs session exchange for auth-declaring integrations on non-doctor commands | code: KEEP | reason: only case for the default exchange path and agentToken field | risk: yes
- verdict: uses configured exchange_path and token_field for session exchange | code: KEEP | reason: kept catcher for configured exchange path and token field | risk: yes
- verdict: names the configured token field when the exchange response omits it | code: KEEP | reason: only case for the missing-token error naming the configured field | risk: yes
- verdict: never runs session exchange for doctor even on auth-declaring integrations with credentials | code: KEEP | reason: only case for doctor skipping the exchange | risk: yes
- verdict: runs declared credential-tolerant commands when the credential env is missing | code: KEEP | reason: kept catcher for declared credential-tolerant commands end to end | risk: yes
- verdict: skips the runner-managed exchange for credential-tolerant commands on auth-declaring integrations | code: KEEP | reason: only case for tolerant commands skipping the runner exchange | risk: yes
- verdict: still requires credentials for commands outside credentialTolerantCommands | code: KEEP | reason: only case for the membership check of the tolerant list | risk: yes
- verdict: rejects config-only integrations before command lookup | code: KEEP | reason: only case for config-only integrations at the CLI
- verdict: exits 1 when a command result is ok false and 0 when ok true | code: KEEP | reason: only case for the CLI exit-code mapping in the import.meta.main block (real subprocess)
- verdict: accepts valid artifactScopedCommands entries | code: KEEP | reason: only case that a valid artifactScopedCommands list loads; no runIntegrationCli case in this unit uses artifact scoping
- verdict: rejects artifactScopedCommands entries that are not declared commands | code: KEEP | reason: only case for undeclared artifactScopedCommands
- verdict: accepts valid credentialTolerantCommands entries | code: DUP | reason: a registry that rejects or drops a valid tolerant list fails the end-to-end tolerant run | catcher: runs declared credential-tolerant commands when the credential env is missing | risk: yes | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p9-cand-1796455233569-488241.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p9-catch-1796455233807-488407.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p9-ctrl-1796455234053-488533.log
- verdict: rejects credentialTolerantCommands entries that are not declared commands | code: KEEP | reason: only case for undeclared credentialTolerantCommands
- verdict: rejects modules whose commands do not exactly match the declared config commands | code: KEEP | reason: only case for a module missing a declared command
- verdict: rejects modules exporting commands the config does not declare | code: KEEP | reason: only case for a module exporting an undeclared command (the other direction of the match)
- verdict: registers config-only integrations with a null module | code: KEEP | reason: only case for config-only registry entries
- verdict: requires buildExchangePayload for auth-declaring integrations | code: KEEP | reason: only case for the required exchange payload builder | risk: yes
- verdict: rejects buildExchangePayload stubs on integrations without auth | code: KEEP | reason: only case for a builder without auth
- verdict: preserves existing writeCommands validation behavior | code: KEEP | reason: only case for writeCommands shape validation, which the write guard relies on | risk: yes

## file: integrations/tests/seo-spider-shared.test.ts inventory: 18 | resources: none (mkdtemp dirs, reads integrations/tests/fixtures/seo-spider) | scriptline: test:integrations

- case: normalizes site slugs from urls
- case: extracts ssh params from settings env mapping
- case: counts csv rows without loading the whole file
- case: writes manifest and latest pointer from raw crawl files
- case: writes manifest provenance fields as null when the run used no config or auth
- case: writeManifest derives a failed status when no export row carries an HTTP status
- case: writeManifest derives a complete status without failure_reason when one export row carries an HTTP status
- case: parseRunProvenance returns the ten fields and rejects malformed input
- case: preserves the recorded crawl_list basename verbatim into the manifest
- case: reads the typed seo-spider settings
- case: reads approved_profiles digests and rejects malformed entries
- case: resolves the remote Screaming Frog config dir from the SSH user placeholder
- case: resolves the workspace artifact root from the seo workspace manifest
- case: builds a crawl command that targets the run crawl folder without timestamped output
- case: uses the run profile path verbatim for an approved uploaded profile
- case: keeps core and extended export tiers stable while extending full
- case: extends the full tier with the nine 24.3-verified export tabs
- case: keeps the contains-structured-data bulk export out of core and extended tiers
- verdict: normalizes site slugs from urls | code: KEEP | reason: only case for www, case, path, query and fragment handling in site slugs
- verdict: extracts ssh params from settings env mapping | code: KEEP | reason: only case for ssh host/user/key mapping from settings env names
- verdict: counts csv rows without loading the whole file | code: KEEP | reason: only case for countCsvRows including the empty-file zero
- verdict: writes manifest and latest pointer from raw crawl files | code: KEEP | reason: only case for manifest counts, provenance fields and latest.json
- verdict: writes manifest provenance fields as null when the run used no config or auth | code: KEEP | reason: only case for null provenance passthrough
- verdict: writeManifest derives a failed status when no export row carries an HTTP status | code: KEEP | reason: only case for failed status with a failure_reason
- verdict: writeManifest derives a complete status without failure_reason when one export row carries an HTTP status | code: KEEP | reason: only case for complete status without failure_reason
- verdict: parseRunProvenance returns the ten fields and rejects malformed input | code: KEEP | reason: only case for provenance parsing and crawl_list validation
- verdict: preserves the recorded crawl_list basename verbatim into the manifest | code: KEEP | reason: only case that crawl_list is not trimmed
- verdict: reads the typed seo-spider settings | code: KEEP | reason: only case for default tier, output dir and empty approved profiles
- verdict: reads approved_profiles digests and rejects malformed entries | code: KEEP | reason: only case for approved_profiles validation
- verdict: resolves the remote Screaming Frog config dir from the SSH user placeholder | code: DUP | reason: the crawl command builds its config paths through resolveRemoteSfConfigDir and asserts the resolved C:\Users\crawlbot paths | catcher: builds a crawl command that targets the run crawl folder without timestamped output | plant: /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p11-cand-1796455234301-488660.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p11-catch-1796455234556-488842.log + /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/check-t2-u6b-p11-ctrl-1796455234793-488991.log
- verdict: resolves the workspace artifact root from the seo workspace manifest | code: KEEP | reason: only case for the seo workspace artifact root
- verdict: builds a crawl command that targets the run crawl folder without timestamped output | code: KEEP | reason: only case for the crawl command paths and flags; catcher for p11
- verdict: uses the run profile path verbatim for an approved uploaded profile | code: KEEP | reason: only case for an explicit configPath
- verdict: keeps core and extended export tiers stable while extending full | code: KEEP | reason: only case for core and extended tab selections
- verdict: extends the full tier with the nine 24.3-verified export tabs | code: KEEP | reason: only case for the full tier tab list
- verdict: keeps the contains-structured-data bulk export out of core and extended tiers | code: KEEP | reason: only case that extended carries no Contains Structured Data bulk export

## file: integrations/tests/slug-escape.test.ts inventory: 3 | resources: none (spawns bun integrations/verify.ts in mkdtemp repos) | scriptline: test:integrations

- case: index import allowed
- case: lookalike not matched
- case: internal rejected
- verdict: index import allowed | code: KEEP | reason: only case that a slug with a dot allows its index import
- verdict: lookalike not matched | code: KEEP | reason: only case that the dot in a.b is escaped (axb not matched)
- verdict: internal rejected | code: KEEP | reason: only case that a deep import into a dotted slug is rejected and named

## file: integrations/tests/verify.test.ts inventory: 1 | resources: none (spawns bun integrations/verify.ts in a mkdtemp repo) | scriptline: test:integrations

- case: two independently failing cases are both named and the run exits non-zero
- verdict: two independently failing cases are both named and the run exits non-zero | code: KEEP | reason: only case for verify collect-all: both failures named and non-zero exit

## file: integrations/_internal/ssh.test.ts inventory: 6 | resources: none (spawn and delay injected) | scriptline: test:integrations

- case: retries retryable transport exits and returns the recovered remote exit
- case: returns transport-error after persistent retryable failures
- case: does not retry non-retryable auth failures
- case: classifies timeout before retryable stderr signatures
- case: bypasses retry and streams remote output to stderr while keeping it
- case: clears each attempt timer independently
- verdict: retries retryable transport exits and returns the recovered remote exit | code: KEEP | reason: only case for retry with backoff and recovery | risk: yes
- verdict: returns transport-error after persistent retryable failures | code: KEEP | reason: only case for the exhausted-retry transport-error result | risk: yes
- verdict: does not retry non-retryable auth failures | code: KEEP | reason: only case that auth failures are not retried | risk: yes
- verdict: classifies timeout before retryable stderr signatures | code: KEEP | reason: only case for timeout classification and kill | risk: yes
- verdict: bypasses retry and streams remote output to stderr while keeping it | code: KEEP | reason: only case for stream mode | risk: yes
- verdict: clears each attempt timer independently | code: KEEP | reason: only case that a finished attempt timer does not kill a later attempt | risk: yes
