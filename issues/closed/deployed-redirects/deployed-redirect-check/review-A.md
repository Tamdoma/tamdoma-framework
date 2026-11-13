# Review A — deployed-redirect-check

Base `a6f4f7379a`, reviewed head `71cce0f5bc`. Verdict: **fix**.

## Evidence read

- `plan.md` (D1–D14, criterion map), `brief.md` done-criteria 1–7, `design.md` binding decisions, `implementation/report.md`.
- Full diff `origin/main...HEAD` (31 files) read for `verify-deployed-redirects.ts`, `domain-readiness.ts`, `contracts.ts`, `halt-codes.ts`, `deploy-core.ts`, the three `data/` schemas, `extension.yaml`/`.md`, `extension-verify-gates.test.ts` gate change, all doc edits, `package.json`.
- Kept run logs cited in report: `check-redirect-continuity-1794529904022-2182780.log` (61/0), `check-cf-workers-deploy-1794529974978-2191384.log` (426/0), `check-extension-verify-gates-1794529976770-2260631.log` (23/0), `check-hooks-typecheck-1794529981715-2260904.log`, `akrogon verify` receipt green on head.
- `.claude/skills/AREA.md`: no per-skill script enumeration covers `scripts/`; no claim changed by the diff contradicts the listing. No documented behavior changed in AREA.md (its claims stay true).

## Findings

### F1 — `declared_hosts` refusal in `createRouteProbe` rejects the canonical host, so every real map-carrying go-live halts (Fix)

`domain-readiness.ts` requests loop (~line 377, after U2):

```ts
if (declaredHosts !== undefined && !declaredHosts.has(normalizeReadinessTarget(requestHost))) break;
```

This refusal runs *before* the `input.hostname` match. `runGoLive` passes `declared_hosts = custom_domains − canonical` (deploy-core.ts U3 block), so a request or hop on the canonical host is refused at hop 0. Every row URL `buildDeployedRedirectRequests` emits is `https://<canonical><form>`, and every host-form ends on canonical — so all requests come back `{status:0, hops:[]}`, the verdict is FAIL ("not observed"), and `runGoLive` throws `OldUrlCheckHalt`.

- **Realistic source:** the production `runGoLive` path — `createGoLiveReadinessDependencies` uses the real `createRouteProbe` (`domain-readiness.ts:432`), which enforces the refusal. A real go-live with `approved_redirect_map_path` in the handoff (the leaf's entire feature) hits it on every launch, including single-domain sites where `declared_hosts` is `[]`.
- **Consequence today:** any confirmed go-live carrying a map halts `OLD_URL_CHECK_FAILED` naming every URL as not-observed, after readiness and after `persistLiveCommit` — a guaranteed false failure on the happy path, discovered at the worst point (post-cutover).
- **Criterion/gap:** done-criterion 6's real boundary; the green test hides it because the C6 stub `probe_routes` records and serves `requests` without enforcing `declared_hosts`, and C5 never requests a URL on `input.hostname` while `declared_hosts` is set.
- **Repair direction (not binding):** the refusal should exempt `input.hostname`, or go-live should pass `custom_domains` unfiltered to the probe while keeping the non-canonical list for `buildDeployedRedirectRequests`.

### F2 — no test covers the probe/caller `declared_hosts` contract that F1 breaks (Fix)

The C6 stub (`readinessDependencies.probeRoutes`, deploy-core.test.ts ~L310) maps `requests` to hops unconditionally — it ignores `declared_hosts` and `resolveVerifiedAddress` behavior, so it cannot catch a caller passing a host the real probe refuses. C5 exercises refusal only on `outside.example.test`. A case naming a request on `input.hostname` with `declared_hosts` set (or a stub honoring the refusal contract) would have caught F1 before integration. The repair of F1 needs a covering case at the real boundary (C5-style real probe, or the stub made faithful).

## Nits — none.

## Confirmations

- Verdict module semantics match criteria 1–4 (2-hop exact-301+200 rows, external hop0 literal Location, live-route single 200, excluded recorded, host-form 301/308 chain ending canonical 200, not-observed FAIL incl. excluded). Emitted-forms third copy is verbatim with `live-route` sources substituted.
- `route_paths` observations carry no `hops` — readiness evidence byte-identical.
- `writeGoLiveEvidence` states `run`/`not requested`/both skips correctly; `writeFailure` serializes `old_url_verdict`; `OLD_URL_CHECK_FAILED` correctly absent from `shouldRestoreAfter` (no DNS restore post-cutover).
- `parseHandoff` resolves both new inputs via `resolveDeployPathField`; handoff/log/error schemas carry the fields and code; join evidence records `not run (join mode)`.
- `contributionTargetFindings` now one finding only when no attaching blueprint holds the target; `extension.yaml` contribution paths match `redirect-map-review`/`redirect-inventory-crawl` outputs; `extension.md`, `go-live.md`, `SKILL.md`, `redirect-continuity.md`, `quickref.md` claims all true against the code.
- `.claude/docs/extensions.md` and `extension-composition.md` state no every-blueprint rule — report's record is accurate.
- `package.json` change is only the tsc-list addition; `verify-redirect-continuity.ts`/`emit-map.ts` untouched.
- No `grants[]`, no env names, no paid/live calls — nothing to count.
