# Map A: 28 new framework seeds

Written blind before reading map-B or map-C. Main at 176e96f2d. Evidence comes from four read-only code checks on main plus spot-checks by A.

## 1. Per report

| # | On main | Evidence | Simplest fix | Size |
|---|---|---|---|---|
| 232 | partly (topology yes, runtime effects unrun) | launch-core.ts:384 LAUNCH_WORKER_NOT_FOUND; deploy-core.ts:2470 `name: config.worker.name`, :2480 `routes: []` | Second-worker launch path for live sites, then domain move at go-live | large |
| 233 | yes | block-mapping.ts:148 ROLE_UNMAPPED; build-seed.ts:263 reads only kit block-map.json | Project-owned rows file merged after kit rows at the two read sites (build-seed.ts:263, add-offer.ts:250) | medium |
| 234 | yes | deploy-core.ts:2351 `buildEmdashProject` spawns with no env | Pass `SITE: emdash.site_url` in the spawn env | one-line |
| 235 | yes | launch-core.ts:804-810 `safe = !hasBringup \|\| hasClaim \|\| hasVerifiedImport`; startedAt written before runBringUp (:634) | Record an upload marker after the worker upload; recovery is safe when no upload happened | small |
| 236 | yes | deploy-core.ts:2523 repo_connection_uuid halt, :2384 production trigger halt; static path creates both (:2632, :2638) | EmDash bring-up calls the same lookup-or-create step static bring-up uses | small |
| 237 | yes | deploy-core.ts:2549-2551 liveness `?? ["/"]`; claim (:692) and import (:758) come after | EmDash first launch probes `/_emdash/admin/setup` by default | one-line |
| 238 | yes | provision-run.ts:208-216 recipient diff info-only; :110 drift into problems; only doctor/provision commands | One `update` command that PATCHes changed fields and rewrites `applied` | medium |
| 239 | yes | deploy-core.ts:2293 and run-restore-drill.ts:213 `d1 create` with no `--location` | Required `d1_location` in EmdashConfig, passed as `--location` | small |
| 240 | yes (4 parts) | phase-actor.ts:470-475 index taken raw; recheck-completion.ts:122-139; dist-dir.js:43 `path.resolve(projectPath)`; clearGateFindings only on passing rerun | S1 derive index from phase name; S3 treat leading `/` as repo root for gate inputs; S2/S4 needs a reproduction first | large |
| 241 | likely | dispatch window opened only from pretool (declared-output-window.ts:27); validate-log-route.ts:91 | Refuse a typed `/<skill> <handoff>` up front, or register it from UserPromptSubmit | small/medium |
| 242 | yes | data-extractor.ts:158 TYPED_SKIP_KEYS lacks image metadata keys | Skip image metadata keys (not `caption`); label/body match needs a look | small |
| 243 | yes | meta-mapping.js:8 `splitMarkdownRow` splits every `\|`; parse reads whole file | Split on unescaped pipes; stop at the end of the summary table | small |
| 244 | partly | no blepsis install in package.json or update; page-measure.mjs:505 names install on one path only | Every BROWSER_UNAVAILABLE halt names the install step; doctor checks blepsis | small |
| 245 | likely | forms-declaration.md:55 "write nothing"; outputs_written still lists forms.yaml, offers.yaml; validate-handoff-schema.ts:379 parity | Mark both outputs conditional so a no-entries run owes nothing | small |
| 246 | yes | write-policy.ts:48 BOTPOISON_ORIGIN unpkg only; form-action from `entry.action` only (:136) | Add `https://api.botpoison.com` to connect-src and `'self'` to form-action for forms entries | one-line |
| 247 | yes | generate-status-pages.mjs:330 INLINE_SECTION; no producer for src/data/pages/<stem>.json | Generator always emits a StatusPanel component and writes its own page data | small |
| 248 | yes | candidate-binding.js:105 ACTION_PROP always checked; `'formspark'` resolves bad (:586); marker exists only in a proof fixture | One form-key binding both forms-provision and Gate 12 accept; drop the bare literal | small/medium |
| 249 | no as reported | integrations/lens/commands has no pull-asset.ts; 76b36b75f is not a framework commit | Not a framework defect: the command is consumer-local. Upstream it only with its source | n/a |
| 250 | yes | release-branch.yml:39 removes only `issues` | Also `git rm` `.github` from the release tree; marker-based updates then retire it | one-line |
| 251 | yes | contracts.ts:101,219,232,269 `zone_id: string`; schemas require it | `zone_id: string \| null` at prep; go-live refuses null | small |
| 252 | yes | extract-template-family.ts:389 faq sets only items; :301 split on `:`/`—` only | Set faq heading; read a leading `**…**` as title | small |
| 253 | yes | schema-structured-data-guide.md:202 MedicalSpa | Replace with valid types | one-line |
| 254 | partly | write-policy.ts:380 overwrites `_headers` with CSP only; Phase A config has no `main` | write-policy keeps non-CSP rules; prep emits preview noindex for non-canonical hosts | medium |
| 255 | yes, by design D4 | run-factory-update.ts:368-370 markerless skips removals; plan.md:12 D4 | Markerless run uses the last merged framework commit as installed tree | medium |
| 256 | yes, duplicate | effort-guard.ts:98; same as #192 owned by chart script-lane-effort | Close as duplicate of #192 or add to that chart's intake | none new |
| 257 | yes | seo-spider/shared.ts:158-176 full tier lacks Images:All, Content, Pagination, JavaScript | Add the tabs the handlers read | small (needs a real crawl proof) |
| 258 | likely | project-init `manual`, `system`, no checkpoint (advertising-landing-page.md:364); no completion event | enter-blueprint completes a system manual phase at entry, or advance-phase allows it | small |
| 259 | yes | write-draft-landing-copy SKILL.md:21 wireframe_path required; blueprint :1355 says copy prep replaces wireframing | wireframe_path optional on the landing route; copy-prep supplies section order | small |

## 2. Grouping

Fold into existing open charts:
- #256 into script-lane-effort (#192). Full match. Simplest: close #256 as duplicate of #192.
- #233 into emdash-convert-fit (#186). Its destination is "convert succeeds or refuses up front"; a project block-map extension is a convert outcome.
- #251 and #254 into workers-deploy-run. Its destination is "prep to client review without hand edit"; both are prep hand edits. Cost: adds forks to a chart that is near handoff review.

New charts, one per outcome:
1. emdash-launch (#234, #235, #236, #237, #239, #232): a first EmDash launch on a fresh worker runs without hand edits, recovers cleanly, and puts D1 in the audience region. #232 is the large part and depends on #236.
2. blueprint-walk-stalls (#258, #259, #245, #241): a fresh blueprint walk reaches every phase without hand edits. All small.
3. update-resume (#240): a project resumed after framework:update can close its phase. Large, needs a reproduction.
4. framework-update-clean (#250, #255, #249): framework:update installs only consumer files and retires dead ones. #249 is likely Off route or close.
5. forms-wiring (#238, #246, #247, #248): a form goes from composition to working submission and status pages with no residue acceptance.
6. check-accuracy (#242, #243, #252, #253, #244, #257): checks and extractors report only real defects. Six independent small leaves.

## 3. Material forks

F1 Grouping and fold-ins (first, reshapes all). Options: a) six new charts plus three fold-ins; b) one chart per report (28 charts, slow); c) one big chart (couples unrelated work). Pick a: groups share a destination, small ones can be parallel leaves.

F2 Route per chart. Direct route (door codes, B reviews, lands) fits small single-outcome charts with no live run: check-accuracy items, #250, #253. It costs serial landing, one chart at a time. Lifecycle fits charts with live proofs (emdash-launch, forms-wiring).

F3 #232 scope: a) defer #232 to its own later chart once #234-#239 land; b) include as a dependent leaf. Pick a: it is a new deploy topology with DNS and live-site risk; bundling delays the one-line fixes.

F4 #255 first-adoption removal: a) markerless run finds the last merged framework commit and treats its tree as installed; b) ship a retired-paths list in each release; c) keep D4 and add a documented cleanup command. a removes the class for every merge-era consumer without new release metadata. Risk: a consumer with a squashed history has no merge commit; then fall back to c's refusal message.

F5 #239 D1 region: a) required `d1_location` field, no default; b) default from the business country. a is explicit and cannot pick wrong silently; costs one intake field.

F6 #241: a) refuse a typed `/<forked-skill> <handoff>` with a message; b) register it. a is smaller and cannot double-register. b keeps the operator's workaround working.

F7 #238: a) new `update` command; b) provision re-applies on diff. a keeps D1 1a (create-plus-verify) intact.

F8 #240 S2/S4: reproduce first. A fork only after the reproduction names the cause.

F9 #249: close as not a framework defect, or ask the consumer for the file.

## 4. Pitfalls

- Fixes against reported line numbers: several moved (234, 236, 257, 259). Removed by citing functions, not lines.
- #235 recovery: a liveness failure after upload leaves a deployed, unclaimed worker. The upload marker must be written after upload, so recovery stays unsafe there.
- #237 default route: after claim the setup route may redirect. Probe it only on first launch, and keep `/` for later launches.
- #246 CSP: csp-authority lock says production CSP holds only live origins. `'self'` and api.botpoison.com are live origins for a Botpoison form, so no conflict. Probe with a real browser submit.
- #250: removing `.github` from release must not remove it from main. The `git rm --cached` runs on a temp index only.
- #255: generated-file lessons (checksums) apply; removal must not touch project-owned files. A test fixture with a project file under `.claude/` proves it.
- #257: Screaming Frog tab names are an outside CLI contract. Needs one real crawl proof before handoff.
- #239: `wrangler d1 create --location` is an outside call. Needs a create/delete proof on a throwaway database.
- Lifetime: every consumer-local patch named in these reports (#233, #251, #252, #254) shows as a local edit on update until the fix ships. Shipping removes the recurring update stop.

## 5. Order

1. check-accuracy and blueprint-walk-stalls first: small, unblock real runs today (#258, #259 block every landing-page walk).
2. emdash-launch next: every first EmDash launch fails today.
3. forms-wiring, framework-update-clean.
4. update-resume after a reproduction.
5. #232 last, after #236 lands.

## 6. Flags

- #249: premise false on framework main (low confidence the consumer file is upstream elsewhere; lens repo has no match).
- #255 is by design (D4). Changing it reverses a locked decision of a closed leaf.
- #243 cites meta-plan-summary.js; the defect is in its import meta-mapping.js:8.
- #247: form-status-archetypes was handed off 2026-10-07 (issues/closed/form-status-pages); its decisions bind the status-page fix.
- #240 side notes (node_modules/.bin/bun, verify-csp-freshness cwd) are separate small defects. Low confidence.
