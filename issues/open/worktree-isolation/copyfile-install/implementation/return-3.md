# U3 return report: Playwright e2e specs conversion

Commit: 3a851d25f (detached HEAD of copyfile-install-u3, on top of 4f102aa3f)

## Changed files and reasons

- `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` — SITE rebound to createFixtureRoot(SOURCE).fixtureDir in beforeAll; WRANGLER_JSONC/LOCAL_WRANGLER recomputed after rebind; skip-if-node_modules install block and installedNodeModules cleanup deleted (AC4); recorded entry IDs now write into the copy at path.join(SITE, "src/emdash/entry-ids.json"); committed-tree checks keep pointing at SOURCE (ENTRY_IDS_PATH read/check, .wrangler leftover guard, git status now runs cwd: HERE since cwd: SITE is outside the repo); afterAll calls fixtureRoot.dispose().
- `.claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts` — HERE split into COMMITTED_DIR (keeps REPO_ROOT/MEASURE_SCRIPT on the repo) and let WORK rebound to fixtureRoot.fixtureDir; all generated paths (DIST_DECLARED, DIST_DECOY, TOKENS_SEEDED, REPORT_PATH, run() cwd, measure() project/composition-maps, provenance.json, .build-published.json, surfaces.css) resolve under WORK; install block deleted (AC4); afterAll disposes the root. process.env.SEED_RECORDINGS_DIR set for the copied seed.
- `.claude/skills/dev-build-astro/test/declared-surfaces/seed.ts` — new SEED_RECORDINGS_DIR env override, defaulting to the original here + ../../../../hooks/... resolution. Required: the brief did not anticipate that seed.ts locates its recordings relative to import.meta.url; from a /tmp copy that path resolves to /hooks/tests/fixtures/... and fails SEED_MISSING_OUTPUT on every record. Without this edit AC2/AC4 cannot both hold.
- `.claude/skills/dev-build-emdash/test/e2e.spec.ts` — not modified (AC5 flag present; see below).

## Tests run

- `bun run test:e2e:emdash-kit` — **15 passed (49.4s), EXIT=0** (AC1).
- `bun run test:e2e:declared-surfaces` — **5 passed (3.7s), EXIT=0** (AC2).
- `bun run test:e2e:emdash-conversion` — **1 failed / 2 passed (1.7m), EXIT=1** (AC5 red — see mismatch).
- AC3 cleanliness after both converted runs:
  `find .claude/skills/dev-build-astro/test/{emdash-kit,declared-surfaces} -name node_modules` → no output.
  `git status --porcelain` on both dirs → only M on the two edited spec files and seed.ts (now committed). .e2e-evidence/ output dirs are gitignored.
- AC6 cleanliness: `git status --porcelain .claude/skills/dev-build-emdash/test/` → ?? .claude/skills/dev-build-emdash/test/.e2e-evidence/ (Playwright output kept by the failing run; not gitignored in that dir; the run failed so AC6 cannot be green anyway).
- Section 7 changed-test command — green:
  flock ... bun install --frozen-lockfile → checked 630 installs, no changes.
  bun run hooks:parity → 23 pass / 0 fail.
  bun run contracts:verify → contracts: ok (pre-existing malformed-outputs warnings only).

## Mismatch: AC5/AC6 — emdash-conversion fails at base, independent of this unit

Failure: test "admin shows branding; logo meets the contrast check", e2e.spec.ts:228 —
expect(adminHtml.headers()["content-security-policy"]).toBeUndefined() receives
"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'".

Evidence it predates and excludes this diff:

1. .claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts:42-66 wraps **every** worker response (withCsp) with the compiled csp-policy.json header — including /_emdash/*. Added by a7ae4099e "feat(csp): bind compiled policy into build identity and emdash worker responses (U3)" (2026-10-08), ancestor of HEAD.
2. git merge-base --is-ancestor 2d1e1ba6e a7ae4099e → true: the spec asserting "EmDash-owned admin/API responses carry none of it" was written before the worker CSP wrap landed and was never updated.
3. local-dev.ts runs astro dev whose cloudflare adapter routes through src/worker.ts, so /_emdash/admin responses carry the CSP by current design. The spec comment's contract ("strict site CSP must not apply") conflicts with the newer committed worker contract.
4. My diff touches only dev-build-astro/test/{emdash-kit,declared-surfaces}/; nothing in the write-profile → build-seed → fill-local → worker chain.

Fixing it means editing dev-build-emdash/test/e2e.spec.ts (out of unit ownership; AC5 authorizes edits only for a missing --backend=copyfile flag, which is present at write-profile.ts:649) or reverting a7ae4099e behavior (out of scope). The spec/worker contract owner should decide whether the assertion becomes toBe(cspPolicyJson.header) or the worker regains an /_emdash exemption.

## Known limitations

- seed.ts's SEED_RECORDINGS_DIR override is scoped to this env var; standalone runs keep the original self-relative resolution.
- The failed emdash-conversion run left test/.e2e-evidence/ untracked (kept as failure evidence; trace at .claude/skills/dev-build-emdash/test/.e2e-evidence/.../trace.zip).

## Unverified criteria

- AC5: spec run red — base-tree conflict documented above, not caused by this diff.
- AC6: not green because the AC5 run failed (left .e2e-evidence/); no committed file was modified by the run.
