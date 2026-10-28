# Implementation report: responsive-photos

Serial-solo run (every wave holds one unit): A implemented U1 and U2 itself, no workers.

Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`. Committed head: `7fa08a5e5` (empty trailer commit on `fb4699599`; verify green on `fb4699599`'s identical tree). Branch `responsive-photos` was already on current `origin/main` (4d6c1ff) at the opening refresh — no rebase moved.

## Commits and changed files

1. `3ffbb736f` test commit (from plan.synthesis): `test/site-dist-photos.test.ts` (three `responsive photo srcset` cases), `test/package-freeze.test.ts` + `test/render-pinned-runtime.test.ts` + `workspaces/.../site-design-chain.test.ts` (repins + resolve assertion), `test/fixtures/photos/` (decodable 1599×1066 and 500×333 fixtures). `Test-Change` trailers on all four edited test files.
2. `1283ed421` U1: `site-dist.ts` (`SRCSET_WIDTHS`, every-placement derivatives, proportional-height resize, `srcset` only when a real derivative exists), `render-page.ts` (`photoImg` emits srcset+sizes, `fetchpriority="high"` on eager), `templates/context.ts` (srcset comment).
3. `fb4699599` U2: `render-sites.ts` `RENDERER_VERSION = "1.12.1"`, new `renderers/1.12.1/` bundle (render.js, assets, closure.json, runtimes.json), `test/fixtures/renderer-expectations/1.12.1.json`, `site-package-render.ts` banner comment, docs (`SKILL.md`, `kit/quickref.md`, `AREA.md`).
4. `7fa08a5e5` empty trailer commit: `Test-Change` citation for `test/fixtures/renderer-expectations/1.12.1.json` (the phase guard treats the recorded expectations file as a test path).

Reasons match plan D1-D5. The synthesis-pass verified diff was reverted before the phase move and recreated verbatim here; nothing changed between the verified greens and the committed implementation.

## Commands and results

| Command | Check line | Result |
|---|---|---|
| `bun test --timeout=120000 test/site-dist-photos.test.ts` (U1 head) | `check u1-srcset: 0 check-u1-srcset-1793132544523-1004222.log` | 12 pass |
| `bun scripts/freeze-renderer.ts` | `check freeze-1-12-1: 0 check-freeze-1-12-1-1793132559335-1004789.log` | `froze renderer 1.12.1 (5 closure files, bun 1.4.4)` + expectations recorded |
| `node_modules/.bin/bun test/record-expectations.ts` (pinned Bun 1.4.3, full sweep) | `check expectations-pinned-bun: 0 check-expectations-pinned-bun-1793132580024-1005337.log` | every frozen version incl. 1.12.1 reproduces; source drift check passes; both scenarios pass; 1.12.1 `runtimes.json` registers 1.4.3 |
| C1/C2 final: `bun test --timeout=120000 site-dist-photos.test.ts` | `check c1c2-final: 0 check-c1c2-final-1793132589437-1009283.log` | 12 pass |
| C3a final: `bun test --timeout=120000 package-freeze.test.ts render-pinned-runtime.test.ts` | `check c3a-final: 0 check-c3a-final-1793132592637-1009629.log` | 3 pass |
| C3a chain: `bun test --timeout=900000 site-design-chain.test.ts` | `check c3a-chain: 0 check-c3a-chain-1793132751326-1009942.log` | 4 pass, audited chain render 154s, build records carry `RENDERER_VERSION` |
| C3b: `bun test --timeout=30000 --parallel=4 test/` | `check c3b-suite: 0 check-c3b-suite-1793132777285-1141148.log` | 194 pass, 0 fail |
| `akrogon verify` on fb4699599 | `verify leaf fb46995999508e19428343aac515a5a515912e0f: green` (receipt `05b10cd1-c7ed-419b-8b57-139ce47fa0d9`) | green |

Wall times: freeze ~12s, pinned-bun expectations sweep ~3min, chain test 154s (live audit tools), suite 22.5s, verify ~9min.

## Criterion → evidence

- C1: `responsive photo srcset > 1600px hero-image and inline photos...` — both `<img>`s carry `640w, 1024w, <source> 1599w` srcsets, hero `sizes="100vw"` + `fetchpriority="high"`, inline `sizes="auto, 100vw"` lazy no fetchpriority; emitted `-640w`/`-1024w` files decode at exactly 640/1024 px.
- C2: `a photo narrower than 640px emits only its source` — one asset, no `srcset`/`sizes`, no `-*w.` files.
- C3a: `package-freeze` resolve+render test (recordless site → `RENDERER_VERSION` → frozen `renderers/1.12.1/render.js`), `render-pinned-runtime`, `site-design-chain` build records.
- C3b: `run-render-sites` pin tests + `renderer-pair-release` committed-blob check (in `c3b-suite`), full expectations sweep reproducing all ≤1.12.0 bundles byte-identically (`expectations-pinned-bun`).

## Known limitations

- No browser/Lighthouse claim: `srcset`/`sizes` selection is the browser's; the audit-side floor change is outside this leaf.
- Decode-fail warning asserts the message text, not a log-destination contract.

All done-criteria verified. No unverified criteria, no operator blockers.

## 2026-10-27 check.fix: merge-red F2 repair

Rejected run `8dd2d629-2f7c-41f4-9672-2dd96378b4f0` on rebased head `110f76ef5` (base `1fc2ba49`, prior reviewed head `04c5de4b4`): configured `bun run framework:verify` red, exit 1 — `design-prep.test.ts` 2 fails, `chrome-gate.test.ts` 2 fails, all asserting literal `1.12.0` where main's `renderer-target-chrome` leaf now emits `RENDERER_VERSION`. Failing output excerpt recorded in `review-B.md` F2. Reproducing command (narrowest, B's suggested pair): `node_modules/.bin/bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts` — red on rejected head (`check fix-design-prep-red: 1`, `check fix-chrome-gate-red: 1`).

A's repair (test-expectation correction, the exception reserved to A): `49b2ba5a1` — the four `to_version`/`renderer=` literals become `RENDERER_VERSION`, citing criterion 3 and review-B F2; explicit 1.12.0 upgrade-intent fixture, build-record and below-floor literals untouched. `Test-Change` trailers on both files.

Green rerun on committed head `49b2ba5a1`: `check fix-both-green-final: 0` (37 pass, 0 fail). `verify leaf 49b2ba5a1751b04cb6060fd77fe6db5353c48b59: green`. No done-criterion proof inputs changed; prior greens stand. Prior reviewed base `4d6c1ff7f`, prior reviewed head `7fa08a5e5` (B repaired on `04c5de4b4`, rebased to `110f76ef5`); handed-off base `1fc2ba49`, head `49b2ba5a1`.
