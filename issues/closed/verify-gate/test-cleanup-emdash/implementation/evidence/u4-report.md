# conversion-a report — verdict pass on dev-build-emdash conversion entry tests

Commit: `8a0d9a69b` (detached HEAD on `3fc2f0ef0`, 4 files changed)

## Verdict table

| file | check | verdict | evidence | proof |
|---|---|---|---|---|
| write-profile.test.ts | happy path converts the fixture | keep | conversion produces correct config/routes/components; secrets never printed (security) | `bun test` green, 11 tests |
| write-profile.test.ts | env names come from the registry, never the label | keep | deploy.yaml `account_label` selects the registry account | seed break C red/green below |
| write-profile.test.ts | ↳ `accounts[0].label === "tamdoma-primary"` pin inside that test | merge | fixture identity pin; label-driven resolution is the real guarantee (exit-0 + F2 tests + fixture-structure C3 consistency) | break C red proves the guard |
| write-profile.test.ts | offer slug writes offer routes | keep | offer conversion correctness | green |
| write-profile.test.ts | ENV_MISSING / BRAND_FILE_MISSING / DATA_IMPORT_REMAINS / MIDDLEWARE_EXISTS (4 negative tests) | keep | coded failure + no secret leak; guards against clobbering hand-written files | green |
| write-profile.test.ts | shared .spec registry without --registry; explicit --registry wins (F2, 2 tests) | keep | deploy-config-driven registry resolution contract | green |
| write-profile.test.ts | rerunning on converted output succeeds (F9) | keep | idempotency: no data/config loss on second run | green |
| write-profile.test.ts | kit layout ships no tracking; converted layout preserves approved markup (F4) | keep | deny-first consent + approved GTM preserved verbatim (privacy) | green |
| write-profile.test.ts | simple_banner build keeps banner controls (F4-remainder) | merge | banner carry guarantee covered strictly better by simple-banner.test.ts (same markers + rendered HTML + real consent gate) | survivor red on break A, green after revert |
| import.test.ts | local-to-local import verifies and resolves every entry | keep | data: verified receipt, digest, resolved entries, no token leak (security) | `bun test` green, 9 tests |
| import.test.ts | media-less package skips mapping with principals [] | keep | skip-path correctness in receipt | green |
| import.test.ts | authored entry mapping path + =none fails PRINCIPAL_UNMAPPED | keep | principal mapping correctness + negative code | green |
| import.test.ts | TARGET_NOT_EMPTY ×2, IMPORT_BLOCKED, ENTRY_ID_MISSING | keep | refuse-to-clobber / bogus-input data guards | green |
| import.test.ts | CLI success writes import-receipt; CLI reads EMDASH_TOKEN, fails coded, never prints it | keep | receipt contract + no secret leak (security) | green |
| import.test.ts | IMPORT_NOT_VERIFIED/IMPORT_BLOCKED validators + header parsing | merge | same assertions moved verbatim to `import-validators.test.ts` (pure-function grouping; needs none of the server setup) | new file green |
| build-seed.test.ts | happy path builds setup and fill seeds | keep | seed/menu/redirect/SEO/registry data correctness; round-trip vs fixture navigation.json (source of truth) | `bun test` green, 15 tests |
| build-seed.test.ts | offer collection; existing registry kept; blog only with template; no redirect map → no seed redirects (4 tests) | keep | data correctness + no-clobber | green |
| build-seed.test.ts | 10 negative-code tests (SEED_OPTION…ROLE_UNMAPPED) | keep | each guards a coded failure on bad data | green |
| fixture-structure.test.ts | all 9 tests (C1–U10) | keep | fixture contract the kit consumes; catches fixture drift that would silently void conversion tests | green, 9 tests |
| simple-banner.test.ts | simple_banner converts with banner preserved and all gates green | keep | end-to-end consent + all blocking gates (security/compliance) | green after wiring repair |
| simple-banner.test.ts | ↳ `toContain("16 pass, 0 fail")` | replace | exact-output pin, no named consumer → parsed summary, counts derived from `verification-gates.json` | break B red/green below |

## Mapping table

| old check | new proof | proof lands | old removed |
|---|---|---|---|
| `accounts[0].label === "tamdoma-primary"` pin | exit-0 + INVALID_CONFIG on seeded label break (label resolution is the guard) | same commit | yes |
| write-profile "simple_banner build keeps banner controls" | simple-banner.test.ts banner markers + rendered HTML + consent-lifecycle gate | same commit | yes |
| `toContain("16 pass, 0 fail")` | regex-parsed pass/fail counts vs `verification-gates.json` blocking count | same commit | yes |
| validators test inside import.test.ts | `import-validators.test.ts` (moved verbatim) | same commit | yes (split) |

## Seeded breaks (red → revert → green)

- **Break A** (`write-profile.ts`: `extractConsentBanner` → `return null`): `simple-banner.test.ts` red — `COMPARE_MISMATCH: route "/" aspect "text": prose missing from EmDash: "We use cookies for analytics."` → revert → green (48.6s pass).
- **Break B** (`run-gates.ts`: `pass=3, fail=0, return 0`): `simple-banner.test.ts` red at the new check — `Expected: 16, Received: 3` → revert → green.
- **Break C** (`write-profile.ts`: `account_label + "-bogus"`): `write-profile.test.ts -t "env names come from the registry"` red — `Expected: 0, Received: 1` → revert → green.

## Wiring repair found during the pass

`BROWSER_CORE_RUNTIME_DIR` under the sandbox TMPDIR pushed per-tab daemon socket paths to ~143 chars (unix socket limit is 107) → `daemon_start_failed` on every `bun test` run, while short-path manual runs passed. Shortened the dir name; added the same retry shape `route-fidelity` already uses for `browser_launch_failed`/`daemon_start_failed`. This is the "repair brittle wiring at the cheapest level" clause of `keep`.

## Report fields

Changed files and reasons:
- `test/write-profile.test.ts` — merged 2 rows (label pin, banner test)
- `test/import.test.ts` — moved validator test out (split)
- `test/import-validators.test.ts` — new file receiving the split
- `test/simple-banner.test.ts` — derived gates summary, socket-path wiring fix, transient Chrome retry

Tests run: `bun test` per file — write-profile 11 pass, import 9 pass, build-seed 15 pass, fixture-structure 9 pass, simple-banner 1 pass, import-validators 1 pass. `bun run hooks:parity` + `bun run contracts:verify` clean (pre-existing unrelated warnings). Baselines + red/green logs: `.temp/base-*.log`, `.temp/green-*.log`, `.temp/red-break*.log` in the worktree.

Known limitations: none — every row carries a concrete verdict; no `open` rows.

Unverified criteria: none.
