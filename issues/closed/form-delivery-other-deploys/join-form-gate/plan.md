# Plan: join-form-gate

Slot A plan.synthesis, 2026-11-13. Brief: `./brief.md`. Design: `./design.md` (binding). Scope: the shared `verifyFormDelivery` check runs inside `runJoinPrep` over the candidate build, halting `FORM_DELIVERY_FAILED` with per-finding offer ownership, gated to static runtime and non-dry-run.

## Decisions

- **D1 (seam).** `runPrep(handoffPath, dependencies: PrepDependencies = {})` with `PrepDependencies = { verifyFormDelivery?: VerifyFormDelivery }`; `dependencies` is forwarded to `runJoinPrep` only; the create-mode path ignores it. `runJoinPrep(runId, handoff, offerSlug, join, dependencies)` gains the fifth parameter. One-argument callers `run-prep.ts`, `launch-core.ts:667`, `end-offer.ts:519`, and all existing tests keep working through the default value.
- **D2 (gate conditions).** The check runs only when `handoff.inputs.dry_run !== true` and `(join.config.worker.runtime ?? "static") === "static"`. `VerifyFormDelivery` at `deploy-core.ts:446` is already `type`-only and reused.
- **D3 (call site).** Inside the existing `try`, after `gate = compareSites(...)` and before `finally`, on the branch decided in D2: `formReport = await (dependencies.verifyFormDelivery ?? defaultVerify)(candidateDist)` where `defaultVerify` is the same dynamic `import("../../_shared/libraries/form-delivery/verify-form-delivery").verifyFormDelivery` used at `deploy-core.ts:467`. `formReport` is declared `FormDeliveryReport | null` beside `live`/`candidate`, `null` whenever the check does not run (one assignment per branch, no mutation). `candidateDist` is narrowed `!== null` at that point.
- **D4 (halt).** After the `UNCHANGED_OUTPUT_NOT_COMPARED` and `UNCHANGED_OUTPUT_FAILED` halts and before the `writeJsonAtomic(evidencePath, ...)` call: `if (formReport !== null && formReport.findings.length > 0) halt("FORM_DELIVERY_FAILED", "form delivery check reported N finding(s)", "validation/join-prep", { offer_slug: offerSlug, candidate_sha: candidateSha, policy_status: formReport.policy_status, findings: JSON.stringify(formReport.findings.map((f) => ({ ...f, owner: formFindingOwner(normalizeRoute(f.page), offers.offers) }))) })`. No `dist_root` in context (the tree is gone once the `finally` runs).
- **D5 (owner naming).** Exported pure `formFindingOwner(page: string, entries: OfferEntry[]): string`. The caller passes `normalizeRoute(f.page)`; inside, every entry's `routes` and `optional_routes` are normalized before comparison. Tiers: (a) first entry with an exact normalized route equal to the page; (b) entry owning the longest normalized route `r` such that `page.startsWith(r === "/" ? "/" : r + "/")`, ties resolved by `offers.yaml` order (`reduce` keeping the earlier index); (c) first entry whose `folders` map through the newly exported `folderUrlPrefixes` contains the page; (d) `"hub"`. Implemented as `flatMap` + `reduce` single expressions, no mutation.
- **D6 (evidence).** `JoinPrepEvidence` gains `form_delivery?: { policy_status: "headers" | "no_headers"; pages: number }`; set only when `formReport !== null`, as one object-literal spread `...(formReport === null ? {} : { form_delivery: { policy_status: formReport.policy_status, pages: formReport.pages.length } })`. `data/deploy-log.schema.json` prep branch (`_schema_version` const `3.0.0`, `deploy_action: "prep"`, join shape at lines ~216-232) gains optional `form_delivery` (`required: ["policy_status","pages"]`, `policy_status` enum `["headers","no_headers"]`, `pages` `{"type":"integer","minimum":0}`, `additionalProperties: false`). Not added to `required`; `_schema_version` stays `3.0.0`.
- **D7 (doc).** Blueprint `advertising-landing-page.md` Phase 6-prep "Actions (join mode)": insert a new step between current steps 2 and 3 stating join prep checks every form in the candidate build and halts `FORM_DELIVERY_FAILED` naming the owning offer. SKILL.md: one sentence appended to the "Join Mode" section.
- **D8 (Open-for-plan Q1).** Whether two offers can own one route. Answer: `offersFileSchema` forbids nothing (no `uniqueItems`), but `dev-build-astro/scripts/reserve-offer.ts:130-135` halts `OFFER_ROUTE_COLLISION` on any exact duplicate across `routes`/`optional_routes` at the only writer, and folders collide exactly (`OFFER_FOLDER_COLLISION`). Two offers can still own nested prefixes (`/offer-a` vs `/offer-a/sub` — longest-prefix is unambiguous). Therefore exact-route duplicates never occur through the real writer; D5's first-in-order tiebreak stands as the documented default for hand-edited files.
- **D9 (Open-for-plan Q2).** `test:schema-version-bumps` = `bun .claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`; the gate diffs only `".claude/schemas/"` paths. `deploy-log.schema.json` lives under the skill's `data/` directory, so it is outside the gate and `3.0.0` stays. No version-reader changes (`readJoinPrepEvidence` reads three fields only).
- **D10 (no real-check rerun).** The real Chromium `verifyFormDelivery` is already proven (readiness.yaml: Buffalo proof, 96-pass join/gate run at 8fcfb0dfcf). Tests inject the seam or use the module-level `mock.module` fake; no second browser run is planned.
- **D11 (test placement).** All new cases go in the existing `deploy-core.test.ts`, using the existing `createFixture`/`materializeJoinRepo`/`writeJoinFixture`/`installJoinFetch` helpers and the injected spy pattern from `runFormDeliveryGate` cases. The commit carries a `Test-Change` trailer.

## Read-first paths

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runPrep` :2380, `runJoinPrep` :2067, `JoinPrepEvidence` :1685, `OfferEntry`/`offersFileSchema` :1724-1760, `runFormDeliveryGate` :451, `VerifyFormDelivery` :446.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `normalizeRoute` :125, `folderUrlPrefixes` :1084, `buildAtCommit`/`discardBuildTree` :1241/:1250.
- `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts` — `FormDeliveryReport`/`FormFinding` :40-61.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — module fake :77-88, join fixtures :7584-7860, join cases :8133-8400, form-delivery-gate describe :13141.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — prep oneOf branch :216-232.
- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` — collision guards :119-147 (D8).
- `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` — scopes the bump gate (D9).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — Phase 6-prep join actions :955-962.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — Join Mode section :228.

## Needed interfaces

- `export formFindingOwner(page: string, entries: OfferEntry[]): string` in `deploy-core.ts`.
- `export folderUrlPrefixes` in `unchanged-output.ts` (no other change).
- `type PrepDependencies` in `deploy-core.ts`; `runPrep` second optional parameter.
- `JoinPrepEvidence.form_delivery` + schema property (D6).

## Waves and units

| Wave | Unit | Owned paths | Prereq |
|------|------|-------------|--------|
| W1 | U1 product+schema | `deploy-core.ts`, `libraries/unchanged-output.ts`, `data/deploy-log.schema.json` | tests committed by plan.synthesis |
| W1 | U2 docs | `blueprints/advertising-landing-page.md`, `dev-cf-workers-deploy/SKILL.md` | none |
| (pre) | tests | `test/deploy-core.test.ts` | written and committed by this pass before product code |

U1 and U2 share a wave: disjoint paths, no shared test resource, no dependency. Two units, under the 3-unit cap.

## Checklist

- [ ] `deploy-core.ts`: PrepDependencies, runPrep forwarding, formReport declaration + gated call, FORM_DELIVERY_FAILED halt after unchanged-output halts, `formFindingOwner`, `form_delivery` in evidence — D1-D6.
- [ ] `unchanged-output.ts`: `export` on `folderUrlPrefixes` — D5.
- [ ] `deploy-log.schema.json`: optional `form_delivery` on the join prep branch — D6.
- [ ] `test/deploy-core.test.ts`: cases T1-T11 — this pass.
- [ ] `advertising-landing-page.md`: new join-mode step after step 2 — D7. Doc line: affected.
- [ ] `SKILL.md`: one sentence in Join Mode — D7. Doc line: affected.
- [ ] `kit/quickref.md`: no change (already lists `FORM_DELIVERY_FAILED`, verified :131).
- [ ] No change: `verify-form-delivery.ts`, `runFormDeliveryGate`, create-route gate, `runJoinBringUp`, `runJoinGoLive`, `end-offer.ts`, EmDash publish compare.

## Criteria → proof

### C1 — finding halts FORM_DELIVERY_FAILED, owners named, gate file kept, evidence/marker absent

- **T1** `join prep halts FORM_DELIVERY_FAILED with owning offers and keeps the gate result` (new, `deploy-core.test.ts`): `materializeJoinRepo` + `writeJoinFixture({live_commit_sha: liveSha})`, injected verifier returns a fake report `{policy_status:"no_headers", pages:["/","/offer-b"], findings:[{page:"/offer-b",form_index:0,form_action:"https://submit-form.com/x",reason:"csp_refused",detail:"d",violations:[]},{page:"/",...}]}`. Assert: `runPrep(handoff,{verifyFormDelivery:spy})` rejects `{code:"FORM_DELIVERY_FAILED"}`; `context.offer_slug==="offer-b"`; `context.candidate_sha===candidateSha`; `context.policy_status==="no_headers"`; `JSON.parse(context.findings)` carries `owner:"offer-b"` for `/offer-b` and `owner:"hub"` for `/`; `unchanged-output.json` exists with `pass:true`; `workers-prep.json` and `prep.log` absent; spy called once.
- **T2** `formFindingOwner resolves exact, longest-prefix, folder and hub ownership` (new, same file, pure): cases — optional-route exact (`/offer-b/privacy`→`offer-b`); exact vs prefix overlap (entry `/x` and entry `/x/y`, page `/x/y`→`/x/y` owner); longest-prefix (`/a` and `/a/sub`, page `/a/sub/deep`→`/a/sub` owner); folder-prefix only (`/offers/offer-a/x`→folder owner via `public/offers/offer-a/`); tie (two entries both listing `/tie`, first wins); unmatched (`/nowhere`→`"hub"`); `""` normalized to `/` behaves as unmatched-or-`/`-owner, whichever fixture states.
- **T3** `join prep keeps the gate result file and skips evidence on form halt` is folded into T1's assertions (same run; no extra case).
- Red at planning: spy assertion `expect(calls.length).toBe(1)` fails (no seam) — D2/D3 violation. Owner cases fail because `formFindingOwner` does not exist — D5. Evidence/gate-file absence assertions fail where they assume the new halt — D4.
- Observation: `expect(runPrep(...)).rejects.toMatchObject({code:"FORM_DELIVERY_FAILED"})` plus context fields and file-existence assertions in the same process the halt ran in. Size: minutes (buildAtCommit×2 + browser). Rerun trigger: any change to `runJoinPrep` order, `formFindingOwner`, or evidence writes.

### C2 — unchanged-output halts win over the form halt

- **T4** `unchanged-output failure wins over a form-delivery halt` (new): fixture with a dropped live route (`about` dir removed pre-candidate, mirroring :8205) and injected verifier returning findings. Assert rejects `UNCHANGED_OUTPUT_FAILED` and not `FORM_DELIVERY_FAILED`; `unchanged-output.json` `pass:false`; evidence absent; spy called (verifier ran before the halt, proving the ordering, not skipped).
- `UNCHANGED_OUTPUT_NOT_COMPARED` is emdash-only and the check never runs there (C5), so that half of the criterion is proven by T9 not-called assertion plus the D4 placement after both halt sites (violation case V-C2).
- Violation red (temporary edit, discarded): move the form halt above the `!gate.pass` halt → T4 red (`FORM_DELIVERY_FAILED` thrown instead of `UNCHANGED_OUTPUT_FAILED`). Condition proven by construction; edit discarded before the test commit.
- Observation: same-process reject matchObject on the code, gate file content read back. Size: minutes. Rerun: reorder or condition changes in `runJoinPrep`.

### C3 — live candidate dist received, discarded on success and failure

- **T5** `join prep hands the live candidate dist to the check and discards it after failure` (new): injected spy captures `distRoot`, reads a file inside it during the call (`existsSync(path.join(captured,"index.html"))` true at call time), `runPrep` rejects `FORM_DELIVERY_FAILED`, after rejection `existsSync(captured)` is false.
- **T6** `join prep discards the candidate dist after a passing check` (new): injected verifier returns `{policy_status:"no_headers", pages:["/","/offer-b"], findings:[]}`; captured path exists during the call and `existsSync(captured)` false after `runPrep` resolves.
- Observation: a spy that reads the directory at call time is the real boundary (same process as the check). Size: minutes. Rerun: changes to the try/finally or the call site.

### C4 — evidence records form_delivery and validates

- **T7** `join prep records form_delivery in valid prep evidence and evidence without it still validates` (new): injected verifier `{policy_status:"no_headers", pages:["/","/offer-b"], findings:[]}`; assert `evidence.form_delivery` equals `{policy_status:"no_headers", pages:2}`; `validateWithSchema(deployLogSchema, joinEvidence)` true; `validateWithSchema(deployLogSchema, withoutFormDelivery)` true where `withoutFormDelivery` is the evidence copy with the field deleted (mirrors the pre-change shape and covers readers).
- Violation red (temporary edit, discarded): write evidence omitting `form_delivery` → T7 red on the field assertion.
- Observation: the returned evidence object plus the same `validateWithSchema` call the passing case at :8161 uses. Size: minutes. Rerun: schema or evidence-shape changes.

### C5 — dry-run and emdash skip; receipt halts and create gate unchanged

- **T8** `dry-run join prep never invokes the form-delivery check` (new): `writeJoinFixture` + handoff `inputs.dry_run=true`, injected spy; `runPrep` resolves; spy `calls===0`; `evidence.form_delivery` undefined; evidence validates.
- **T9** `emdash join prep never invokes the form-delivery check` (new): `writeJoinFixture({live_commit_sha:liveSha, liveness_routes:["/emdash-hub"], runtime:"emdash"})` (all-protected-compared mirror of :8281) + injected spy; resolves; `calls===0`; `form_delivery` undefined.
- **T10** `join prep receipt halts fire before the form check` (new): fixture with `forms_source_ref` receipt removed (mirror of :8367) + injected spy returning findings; rejects `FORM_RECEIPT_MISSING`; `calls===0`.
- Create-route gate + `runFormDeliveryGate` untouched: proven by the unchanged existing "form delivery gate" describe cases (:13141-13414) running under the same module fake — no new machinery.
- Violation red (temporary edit, discarded): drop the D2 condition → T8/T9 red on `calls===0`. Natural red at planning: spy positive assertions in T1 fail.

### C6 — blueprint join-mode step states the check and halt

- **T11** doc check (command, not a test): `bun -e` or awk slicing `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` between `### Phase 6-prep` join-mode `**Actions (join mode):**` block and the next `**` marker, asserting `FORM_DELIVERY_FAILED` and `owning offer` appear — `awk '/Actions \(join mode\)/{f=1} f&&/FORM_DELIVERY_FAILED/{print; exit}'` plus a grep for `owning offer` in the same slice. Red now: no match. SKILL.md sentence is verified by the same style grep on the Join Mode section.
- Observation: the written file itself, in-place. Size: seconds. Rerun: blueprint or SKILL.md edits.

## Size and rerun summary

| Proof | Size | Trigger |
|-------|------|---------|
| `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t <case>` per new case | minutes each (each spawns two real builds + Chromium capture) | any `runJoinPrep`, `formFindingOwner`, evidence, schema edit |
| blueprint/SKILL.md greps | seconds | doc edits |
| `checks.cheap` (`framework:verify:cheap`) — final pass hygiene | minutes | whole leaf |

## Existing-proof coverage

- C4's "without `form_delivery` still read by bring-up/go-live": existing cases :8472, :8565 hand-write `workers-prep.json` without the field and exercise `readJoinPrepEvidence`; readers read three fields only — no change needed there.
- Receipt halt coverage beyond ordering: :8363, :8386 unchanged.
- Real shared check over real dists: readiness.yaml Buffalo proof + 96-pass run at 8fcfb0dfcf (D10).

## Blockers

None. `grants[]` empty, `env_names` empty, no `Missing:` lines in `akrogon status`. The injected seam removes any live or paid operation; `mock.module` fake covers the default path.

## Red-at-planning record

`akrogon run-check` kept logs under `implementation/`; run `akrogon log <path>` to read. Tests committed as c861a489d8 before any product code. "Natural" = base product code; "violation" = one temporary `runJoinPrep`/`runPrep` edit (unconditional verifier call at the top with the wrong dist path, halt before receipt checks and the gate write, no owner, no form_delivery) reverted before the commit.

- T1: natural red — prep resolved, no halt (`DeployHalt` undefined). Violation red — `candidate_sha` context undefined. check-T1-form-delivery-failed-1794604490028-603752.log; check-TV-violation-all-1794604813007-725158.log.
- T2: natural red — `formFindingOwner is not a function` (export absent). check-T2-formFindingOwner-1794604469675-596417.log; same fail under the violation run.
- T4: natural red — `calls` 0 (verifier not reached); violation red — `FORM_DELIVERY_FAILED` replaced `UNCHANGED_OUTPUT_FAILED`, proving precedence. check-T4-gate-beats-form-1794604513152-617337.log; TV-violation-all log.
- T5: natural red — resolved instead of rejecting; violation red — `candidatePageDuringCall` false (wrong/absent dist arg). check-T5-dist-discard-fail-1794604614684-618213.log; check-TV-violation-T5T6-1794604830850-744363.log.
- T6: natural red — `captured` "" (verifier never called); violation red — `candidatePageDuringCall` false. check-T6-dist-discard-pass-1794604618654-672219.log; TV-violation-T5T6 log.
- T7: natural red — `form_delivery` undefined vs `{policy_status:"no_headers",pages:2}`; violation red — same field assertion under the temp implementation (no evidence field). check-T7-form-delivery-evidence-1794604628574-672992.log; TV-violation-all log.
- T8: vacuous green natural (skip path holds trivially); violation red — `FORM_DELIVERY_FAILED` thrown on `dry_run`, proving the D2 guard. check-TV-violation-all-1794604813007-725158.log.
- T9: vacuous green natural; violation red — `FORM_DELIVERY_FAILED` thrown on the emdash runtime, proving the runtime guard. check-TV-violation-all-1794604813007-725158.log.
- T10: vacuous green natural (`FORM_RECEIPT_MISSING` already halts); violation red — `FORM_DELIVERY_FAILED` replaced `FORM_RECEIPT_MISSING`, proving receipt precedence. check-TV-violation-all-1794604813007-725158.log.
- T11: natural red — no `FORM_DELIVERY_FAILED` / `owning offer` in the Phase 6-prep join-mode block. check-T11-blueprint-join-form-step-1794604843653-766836.log.

## Design notes for review

- Design's Correction-1 seam is implemented exactly (runPrep dependencies). Owner naming uses the leaf-review tier list including the route-prefix tier; the "two offers one route" open question resolves to `reserve-offer.ts` collision guards (D8), so first-in-order only covers hand-edited files.
- `runPrep`'s second parameter is additive; `run-prep.ts`, `launch-core.ts`, `end-offer.ts` need no change (D1).
- `writeJsonAtomic(evidencePath, evidence, deployLogSchema)` already validates the join prep evidence, so the schema addition is a precondition for the field, not a separate proof step.
