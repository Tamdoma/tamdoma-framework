# Brief-1: halt codes, Access cf-rest calls, fake-client stubs

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-access-gate-u1 (spawn cwd; commit only this chunk there).

## 1. Goal

Land the foundation every later unit builds on. Plan D1, D2, N6 (stub colocation), N8 (failure-code mapping), N9 (schema enum plus quickref list).

## 2. Numbered acceptance criteria

1. `HALT_CODES` in `scripts/libraries/halt-codes.ts` contains `ACCESS_CREATE_FAILED`, `ACCESS_READBACK_MISMATCH`, `ACCESS_PROOF_FAILED`, `ACCESS_DELETE_UNPROVEN`, `ACCESS_GATE_ALREADY_OPEN`, `ACCESS_FREEZE_WORKERS_DEV_ENABLED`, and `halt("ACCESS_CREATE_FAILED", ...)` compiles.
2. `CfRestClient` gains exactly: `createAccessServiceToken(name: string, duration: string): Promise<AccessServiceTokenCreated>`, `deleteAccessServiceToken(id: string): Promise<void>`, `createAccessApp(input: AccessAppInput): Promise<{id: string}>`, `getAccessApp(id: string): Promise<AccessAppReadback>`, `deleteAccessApp(id: string): Promise<void>`, with the exported types in section 4.
3. Each new method goes through the existing `request<T>` helper with phase `"access-gate"`, hits the path and body in section 4, maps transport failure per N8, and returns the shaped result. Path ids use `encodeURIComponent`.
4. `listAccessApps` and `listAccessServiceTokens` signatures and behavior are unchanged.
5. Both existing suites pass with behavior unchanged: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and `emdash-profile.test.ts`.
6. `data/deploy-error.schema.json` `error_code.enum` contains the six codes (version stays `1.2.0`) and `kit/quickref.md`'s enumerated Halt Codes list contains them; the enum-equals-HALT_CODES test passes.

## 3. Read-first list

- Leaf plan.md D1, D2, N6, N8 (find under issues/open in the lane checkout if unsure)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (the `request<T>` helper plus one list method as the pattern to copy)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` (`baseClient`, throwing-stub shape)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (`createRollbackClient` near line 480; `emdashBringUpClient` inherits via spread, needs no edit)
- `.claude/skills/_shared/libraries/cf-transport/index.ts` (`CfTransportError` kinds only)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `halt-codes.ts` (append six codes), `cf-rest.ts` (types plus five methods plus `RestFailureCode` extension), stub lines in the two test files listed above, `data/deploy-error.schema.json` (enum only, no version bump), `kit/quickref.md` (Halt Codes list lines only). No prerequisites; lands first. Consumed by brief-3 (library) and brief-4 (CLI); no shared test resource.

```ts
type AccessDestination = { type: "worker"; worker_id: string } | { type: "public"; uri: string };
type AccessInlinePolicy =
  | { name: string; decision: "allow"; include: [{ email: { email: string } }] }
  | { name: string; decision: "non_identity"; include: [{ service_token: { token_id: string } }] }
  | { name: string; decision: "bypass"; include: [{ everyone: {} }] };
type AccessAppInput = { name: string; destinations: AccessDestination[]; policies: AccessInlinePolicy[]; session_duration: string };
type AccessServiceTokenCreated = { id: string; client_id: string; client_secret: string };
type AccessAppReadback = { id: string; destinations: AccessDestination[]; policies: Array<{ decision: string }> };
```

Calls (all relative to `accountBase`): `POST /access/service_tokens` body `{name, duration}` returns `result` as `AccessServiceTokenCreated`; `DELETE /access/service_tokens/{id}` returns void; `POST /access/apps` body `{name, destinations, policies, session_duration}` returns `{id: result.id ?? halt ACCESS_CREATE_FAILED}`; `GET /access/apps/{id}` returns `result` as `AccessAppReadback`; `DELETE /access/apps/{id}` returns void. Failure codes: creates and get use `ACCESS_CREATE_FAILED`, deletes use `ACCESS_DELETE_UNPROVEN`. Dry-run results: token `{id: "dry-run-token", client_id: "dry-run-id", client_secret: "dry-run-secret"}`, app `{id: "dry-run-app"}`, get `{id, destinations: [], policies: []}`, deletes `{}`.

## 5. Do-not, reasons and exceptions

- Do not create access-gate.ts, run-access-gate.ts, test/access-gate.test.ts, or touch SKILL.md or package.json. Later units own them and parallel edits break cherry-picks. Exception: none, return a mismatch with evidence instead.
- Do not change behavior of any existing method, only extend the type and add methods. Existing tests must pass unmodified in behavior. Exception: none.
- Do not add halt codes beyond the six. The set is locked. Exception: a revised brief from A.
- Restated: scope stays inside the owned files because parallel units share the tree, existing behavior stays fixed because the suite certifies it, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Codes (AC1): append the six codes to `HALT_CODES`.
2. Types (AC2): add the five exported types.
3. Methods (AC2, AC3): add the five methods plus the `RestFailureCode` extension, following the `request<T>` call shape of `listAccessServiceTokens`.
4. Stubs (AC5): add five throwing async stubs to `baseClient` and to `createRollbackClient`.
5. Schema plus quickref (AC6): append the six codes to the schema enum and to quickref's Halt Codes list.
6. Shape check: write a /tmp script that stubs global fetch, calls each new method, and asserts paths plus JSON bodies; run it green, then delete it.
7. Targeted runs: both skill test files in AC5, then `bun run skills:typecheck` asserting zero matches for `cf-rest|halt-codes` in its output (the 26 render-page.ts errors are pre-existing at base).
8. Run section 7, commit only this chunk.

Advisory size: about 6 files and under 18 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

This is the only suite. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, changed tests pass, and exactly the owned files are committed. Paste command results. No end-to-end artifact. Name limits and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
