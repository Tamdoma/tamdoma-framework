# Plan: dilutor-probe-identity

Direct synthesis (`debate: no`) from brief and locked design. Source: Tamdoma/tamdoma-framework#313 — the audit's dilutor liveness probe sends a fabricated Chrome user agent, and Cloudflare/Akamai hosts answer it with 403 challenges while the sourcing probe's runtime default identity gets 200.

## Decisions

- D1: Remove `DILUTOR_USER_AGENT` and the `headers` option from `fetchDilutorOnce` in `audit-core.ts`. The probe sends Bun's default request identity, identical to `probe-source.ts`. Redirect handling, hop limit, timeout, retry, verdicts and evidence rows are untouched (locked design Q1).
- D2: Header identity is proven by observation, not by a shared constant: one loopback `Bun.serve` records the full header set each real client sends — `probe-source.ts` run as a subprocess and `runNamedCheck('check-dilutor-liveness')` in-process — and the test asserts the two recorded sets are equal and neither user agent contains `Mozilla/` (locked design Q2).
- D3: The identity tests live in a new file `test/dilutor-probe-identity.test.ts` that never imports `dilutor-liveness-stub.ts`. The stub's global `fetch` patch passes loopback through unmodified, but the observed requests must ride the unpatched transport; a stub-free file makes that structural rather than order-dependent. This answers the design's open question — the stub must be kept out, and the file boundary is the mechanism.
- D4: The test reaches the dilutor check the same way `dilutor-liveness.test.ts` does: temp `site/` + `control/` roots, a `dilutors.json` built by the real `parseDilutors`, then `runNamedCheck`. This answers the design's other open question — existing manifest helpers apply; no new machinery.
- D5: The Cloudflare-shaped host is one path on the same loopback server: `user-agent` containing `Mozilla/` gets 403 + `cf-mitigated: challenge`, anything else gets 200. Red before the change (Chrome UA → `DILUTOR_LIVENESS_UNVERIFIED`), green after.
- D6: `unverified` and `challenge` stay terminal halts (locked design Q4). No title parity (Q3), no browser path, no retry changes.
- D7: `Bun.spawn`, never `spawnSync`, for the `probe-source.ts` child — the fixture server answers on this thread's event loop and a sync spawn deadlocks it (lesson 2026-09-26, confirmed empirically during the red run).
- D8: No doc is affected. `SKILL.md` and `subroutines/validation/check-dilutor-liveness.md` describe transport as "direct HTTP", which stays true; no doc names the removed user agent. `check-dilutor-liveness.ts` header comment lists halt codes only.

## Read first

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` lines 1120–1278 (`DILUTOR_USER_AGENT`, `fetchDilutorOnce`, `probeDilutorUrl`, `checkDilutorLiveness`)
- `.claude/skills/arch-discover-providers/scripts/probe-source.ts` — the reference identity: bare `fetch(url, { signal })`
- `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` — `siteRoot`/`handoff`/manifest helpers to mirror
- `.claude/skills/test-audit-satellite-network/test/dilutor-liveness-stub.ts` — what must stay out of the new file
- `.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts` — the committed criterion tests

## Interfaces

- `runNamedCheck('check-dilutor-liveness', handoff)` — existing, unchanged signature.
- `parseDilutors`, `DilutorsFile` from `arch-plan-satellite-network` — existing, unchanged.
- `probe-source.ts --url <url>` — existing CLI, unchanged. Read only.

## Checklist

### Wave 1 — serial-solo (single unit, A implements)

- U1 `fix-dilutor-identity`
  - Owns: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (delete `DILUTOR_USER_AGENT` const and the `headers` init option in `fetchDilutorOnce`)
  - Shared test resource: none (loopback only)
  - Depends on: the committed test `dilutor-probe-identity.test.ts` (a2fffc91d, this branch)
  - Doc impact: none — no agent or human doc names the removed constant or asserts browser identity

One unit total, so the run is serial-solo: A implements directly, no workers.

## Acceptance criteria and verification

### C1 — identical request identity

Brief criterion: `probe-source.ts --url <loopback>` and the audit's dilutor liveness check for a dilutor citing that URL send identical request header sets (names and values), neither carrying a browser-style user agent.

- Observation: loopback `Bun.serve` records `Object.fromEntries(req.headers.entries())` per request; the test compares the set the spawned probe sent with the set the in-process audit check sent to the same path, and asserts the probe user agent lacks `Mozilla/`. State before: audit set carries `Chrome/126.0.0.0 Safari/537.36` where the probe carries `Bun/1.4.3` (all other headers already identical). After: sets equal, both `Bun/x`. Product failure caught: any future drift in either client's default header construction, not only UA.
- Test: `dilutor-probe-identity.test.ts` › "probe-source.ts and the audit dilutor check send identical header sets, neither browser-styled"
- Proof command: `bun test --test-name-pattern 'identical header sets' ./.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts`
- Size: seconds. Rerun trigger: any change to `fetchDilutorOnce`, `probe-source.ts`, or Bun runtime upgrade.

Red run (commit a2fffc91d, check `c1-identity`): fails at `expect(auditHeaders).toEqual(probeHeaders)` — received UA `Mozilla/5.0 ... Chrome/126.0.0.0 ...`, expected `Bun/1.4.3`; every other header already identical.

### C2 — challenged host reported live

Brief criterion: a loopback host answering 403 + `cf-mitigated: challenge` to a Chrome-style user agent and 200 otherwise is reported `live` by the audit's dilutor liveness check.

- Observation: the server's `/gated` route branches on `user-agent.includes('Mozilla/')`; the check result's evidence row must be `outcome: 'live'`, `status: 200`, `attempts: 1`, check `status: 'pass'`. Before: `CheckResultHalt DILUTOR_LIVENESS_UNVERIFIED` with `outcome: 'challenge'` — the exact #313 failure shape. After: pass with live row. Product failure caught: regression to any UA a bot wall rejects.
- Test: same file › "a host answering Chrome user agents with a cf-mitigated 403 challenge is reported live"
- Proof command: `bun test --test-name-pattern 'cf-mitigated 403 challenge' ./.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts`
- Size: seconds. Rerun trigger: same as C1.

Red run (check `c2-challenge`): `runNamedCheck` throws `CheckResultHalt` code `DILUTOR_LIVENESS_UNVERIFIED`, evidence row `outcome: "challenge"`, `status: 403` — reproduces #313.

### Regression surface

- `bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` must stay green — verdicts, retry, redirect and evidence shapes are unchanged (standing design: existing verdict tests keep passing).
- No env credentials are required; `env_names: []`, nothing missing.
