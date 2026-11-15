# Implementation report: photo-generate

Serial-solo run (every plan wave holds one unit; implement-issue's serial-solo rule applies — A implemented all units, no workers, no sub-briefs).

Base: `81ee7dd9203a1c1cb77481f9f3072b0585428012` (AKROGON_BASE; refresh at pass start: `git fetch origin` + `git rebase origin/main` → already up to date, no rebase).
Head: `362b2f88e` (`docs(photo-generate): gate instructions ...`).

## Changed files and reasons

- `3475126aa5` `test(photo-generate): criterion tests for the photo-generate CLI and gate half` (committed at plan.synthesis)
  - `.claude/skills/dev-render-satellite/test/photo-generate.test.ts` — new; criteria 1(CLI half)–5 proofs.
  - `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` — added the criterion-1 gate-half case (Test-Change trailer on the commit).
  - `.claude/skills/dev-render-satellite/test/fixtures/photo-generate/site-01-response.json`, `site-02-response.json` — byte-copies of the P3 captures.
- `5c5dfa1aa5` `feat(photo-generate): Images API producer CLI with per-run plan hash approval` (U1)
  - `.claude/skills/dev-render-satellite/scripts/photo-generate.ts` — the producer CLI (plan D1–D10).
  - `.claude/skills/dev-render-satellite/schemas/photo-generation-plan.schema.json` — plan boundary schema (ajv, photo-gate convention).
  - `package.json` — `skills:typecheck` gains the new script (plan D12).
- `362b2f88e7` `docs(photo-generate): gate instructions ...` (U2)
  - `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — Procedure step 3 gains the plan/print/approve-in-same-dispatch paragraph with coverage and landmark-skip rules; placement lane gains the generated-file face rule and the retained-entries rule (criterion 6, design D1/D4/C6).
  - `.env.example` — `OPENAI_API_KEY=` documented (design D9).

## Commands run

| Command | Commit | Result | Evidence |
|---|---|---|---|
| `bun test ./.claude/skills/dev-render-satellite/test/photo-generate.test.ts` (planned red) | `3475126aa5` | red: `Cannot find module '../scripts/photo-generate'` | check `pg-cli-tests-red2` (implementation/check-pg-cli-tests-red2-*.log) |
| `bun test -t "photo-generate gate half" .../photo-gate.test.ts` (planned red) | `3475126aa5` | red, scoped to the new case, 27 filtered | check `pg-gate-half-red` |
| `bun install --frozen-lockfile --backend=copyfile` (configured setup) | — | installed deps; first red run had failed on missing `js-yaml` | check `pg-cli-tests-red` |
| `bun test ./.claude/skills/dev-render-satellite/test/photo-generate.test.ts` | `5c5dfa1aa5` | 14 pass, 0 fail | check `pg-cli-tests` (third run; first two caught real bugs below) |
| `bunx tsc --noEmit --strict ... photo-generate.ts` | `5c5dfa1aa5` | exit 0 (plain `tsc` absent → `bunx tsc`, same binary/flags) | check `pg-typecheck` |
| `bun test -t "photo-generate gate half" .../photo-gate.test.ts` | `5c5dfa1aa5` | 1 pass | check `pg-gate-half` |
| `bun test ./.claude/skills/dev-render-satellite/test/photo-generate.test.ts` | `362b2f88e` | 14 pass, 0 fail | check `pg-cli-tests-final` |
| `bun test --timeout=60000 --parallel=1 ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` | `362b2f88e` | 28 pass, 0 fail (~10 s) | check `pg-gate-file-final` |
| `akrogon verify` | `362b2f88e` | green (all configured checks incl. skills:typecheck with the new script) | verify receipt `verify leaf 362b2f88e7d6b0f5d29c5fd2602dcbaccb5e1527: green` |

Criterion 6 proof: instruction text only — the `photo-gate.md` diff in `362b2f88e` carries the plan+hash+same-dispatch approval flow, the retained-entries rule and the generated-file face rule; no test by design ("shown by the diff").

## Bugs found and fixed inside the pass (planned tests caught them; no test edits)

1. Saved path pushed the provenance attempt twice (once inside the `saved` branch, once in the shared tail). Restructured to one `record()` helper.
2. Request body spread `SETTINGS` (incl. `timeout_ms`) into the API call. Replaced with the literal 6-key body `{model, prompt, size, quality, n, output_format}`.
3. `JSON.stringify(err, Object.getOwnPropertyNames(err))` drops object-valued properties on `Error` instances (verified on Bun and Node). Added scalar `params_text` carrying the JSON of `params` so the criterion-4 serialization assertions see the request params.
4. Error/provenance text could carry the API key when the provider echoes it; all recorded and raised error strings now pass through `redact()` (the key is `registerSecret`ed right after `getKey()`).

## Criterion → proof

1. Saves one JPEG per job unchanged + one provenance entry + gate accepts as `hero-image`: `pg-cli-tests-final` case "criterion 1" + `pg-gate-file-final` case "photo-generate gate half" — both green on `362b2f88e`.
2. No/mismatched approval makes no call, prints summary, mismatch exits non-zero naming both hashes: two "criterion 2" cases — green.
3. Resume: saved-match skip, drifted-bytes recall, `uncertain` skip + possibly-charged report, 2-request cap, unparseable provenance halts: five "criterion 3" cases — green.
4. 429/5xx/pre-send retried once with structured warning inside the bound; other 4xx not retried; last error carries params/status/body; key absent from output/argv/error/provenance: four "criterion 4" cases — green.
5. Fixed settings + recorded constraint block; `treatment_visible` toggles the treatment sentence: two "criterion 5" cases — green.
6. `photo-gate.md` text: diff in `362b2f88e` (retained entries, face rule, plan/approve flow, landmark skip, coverage).

## Known limitations / unverified

- The `treatment_visible: false` prompt variant was never sent to the model (design: unproven by construction; the constraint-block change rule in standing design applies to any future change).
- No live Images API call was made; all responses replay the two P3 recordings byte-for-byte plus hand-built negative inputs.
- Pre-send vs post-send fetch rejections are classified by error shape: `AbortError`/`TimeoutError` and any post-resolve read failure are `uncertain`; a rejected `fetch()` is treated as pre-send transient. A real socket drop mid-request would be misclassified pre-send (documented in the code comment; no API distinguishes them).
- Cost is recorded as returned `usage` tokens only; no dollar computation (standing dissent B7, rejected).

## check.fix round 1 (2026-11-13)

B's check.review verdict `fix` (review-A.md F1 + review-B.md F1–F3). B repaired F2 (summary before approval rejection, `b05898c4` repro + `530e8979` fix) and F3 (full redacted diagnostics at the CLI boundary + untruncated provenance bodies, `2ce7f7e1` repro + `e9efb1a7` fix) and handed F1 to A under the test-expectation exception.

Refresh at pass start: `git fetch origin` + `git rebase origin/main` → already up to date; base unchanged `81ee7dd9`.

A's F1 repair (handoff: ambiguous disconnects are uncertain; only established pre-send failures retry; the old test's bare `TypeError("fetch failed: ECONNREFUSED")` was not an established connection failure):

- Reproduction commit `1c8a275b04` — corrects the criterion-4 combined case into two real-transport cases: an established closed-port `ECONNREFUSED` (retried) and a socket destroyed after the POST body is read (records `uncertain`, not retried, reports possibly charged). Shown red on head `e9efb1a78d`: `check pg-fix-F1-red: 1` (outcome `failed`, no "possibly charged").
- Fix commit `7f6b9be9a4` — `sendOnce` classifies fetch rejections by transport code (`cause.code` → `error.code` → message token): connect-phase codes (`ECONNREFUSED`, `ENOTFOUND`, `EAI_AGAIN`, `EHOSTUNREACH`, `ENETUNREACH`, `UND_ERR_CONNECT_TIMEOUT`) → pre-send transient; everything else → `uncertain`, never retried.

Proof on committed head `7f6b9be9a`:

- `bun test ./.claude/skills/dev-render-satellite/test/photo-generate.test.ts` → 17 pass, 0 fail (`check pg-cli-tests-final2: 0`; also `check pg-fix-F1-green: 0`).
- `bun test -t "photo-generate gate half" ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` → 1 pass (`check pg-gate-half-final2: 0`).
- `bun test --timeout=60000 --parallel=1 ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` → 28 pass (`check pg-gate-file-final2: 0`).
- `bunx tsc --noEmit --strict ... photo-generate.ts` → exit 0 (`check pg-typecheck2: 0`).
- `akrogon verify` → `verify leaf 7f6b9be9a44e5cb0757e94de0d4749c81520c86e: green`.

## Grants / count lines / blockers

No paid launches, no grants used, no count lines. No operator blockers; `OPENAI_API_KEY` absent from `Missing:` lines and read lazily inside the consumer's process at run time.

Docs: plan-named docs (`photo-gate.md`, `.env.example`) updated; no AREA.md or other doc went stale.
