# Implementation report: about-reason-own-words

Base `3e5b444c8`. Run mode: serial-solo (A inline).

## Refresh

2026-11-20: fetched origin and rebased onto origin/main. The base `3e5b444c8` did not move, so the branch did not move.

## Paid launch ledger, grants[0]

- **L1.** grants[0]. Bound: at most 2 recorder invocations, at most 16 sessions each. Count before: 0 of 2 invocations (no prior launch in the leaf's artifacts, and the charting proofs launched none). Unit: invocations, with sessions bounded by `--max-sessions 16`. Head `f0a3bf9c6` (U1 committed, worktree clean). Launched 2026-11-20T08:45:40Z.
  - Outcome: **pass**, exit 0 after 1280 s (`check u2-record-l1: 0 implementation/check-u2-record-l1-1795165623416-1525583.log`): "verify accepted after 4 gate round(s), 12 session(s)", recording written for site-1..site-4. Cycle `fixture-weave-rerecord-2026-11-20T08-45-46-666Z`. Model `claude-sonnet-5-5`, effort high. Sessions: 12 (10 batch, 2 copy judgment): `e8081205`, `4dd01941`, `49f19ac7`, `845f367b`, `d4f7f5dd`, `a18ff64b`, `b2358cab` (judgment), `36b9c9ec`, `4cb47af6`, `0d8b0afd`, `f352a494`, `3f519830` (judgment). Cost $4.48 (`total_cost_usd`). Cleanup: scratch root absent, 0 trust keys. Count after: **1 of 2** invocations. L2 was not needed.

## Commits (base `3e5b444c8`, head `e9b6e10f0`)

| commit | unit | what |
| --- | --- | --- |
| `f0a3bf9c6` | U1 | page-kind-about.md and page-kind-home.md own-words rule (Duties and Validation) |
| `bf893b1c2` | U2 | L1 recording: 32 files, all under `sites/site-{1..4}/04-content/` for the eight units plus each site's `weave-manifest.json` and `recording-meta.json`. One `Test-Change` trailer per file. |
| `0a0f707c2` | U3 | 07-build re-render: 4 `build-record.json` plus each site's home and About-kind `index.html` (12 files, with trailers) |
| `e47b06f9e` | U3 | 34 renderer expectation files, 1.0.0..1.11.3 (with trailers) |
| `e9b6e10f0` | U3 | fixture-network/README.md "last re-record set" line (D9), amended from `778d853e4` to add its `Test-Change` trailer (same tree; verify reused receipt `450a37bc` tree `5d36c204`) |

## Criterion proofs

- **C1** (head `e9b6e10f0`): the reviewing seat reads the two files. Supporting check `check c1-direction-instructions-final: 0 implementation/check-c1-direction-instructions-final-1795166234075-2029049.log` (37 pass, direction-instructions and reader-focused-copy). The kept phrase guard was shown red at planning (`check c1-phrase-break-red`).
- **C2** (L1 at `f0a3bf9c6`): the recorder's verify accepted (above). The diff is confined to the eight units (commit table). Model-choice reading, recorded here and in plan.md Implementation notes:
  - Exact-substring count of each brief's `site_reason` in its page: 0 on all eight (base: 0,1,1,0,1,1,2,1).
  - A's reading: each page states its reason in new sentences. For example, site-4/home: "A price is easier to judge when you can see how it is built. You do not need a written quote in hand to start asking whether a figure holds up", for "Fair pricing can be judged before a real quote is on the table." Also site-1/awards-and-recognition: "what to expect at a stage, the warning signs that the situation is changing", for "Situations evolve, and each stage carries its own concerns."
  - For B: site-3/home line 20 and its `meta_description` reuse the clause "the costs quotes tend to leave out" inside reworded sentences. Neither copies the reason sentence ("Honest budgeting counts the costs quotes tend to leave out."). A judged this as not restating the field, so no L2.
  - Unproven: the paraphrase on any network beyond these eight recordings.
- **C3** (head `e9b6e10f0`): `akrogon verify` → `verify leaf 778d853e4f00b255310f06d94ec36c1c405e9ec8: green` (wall 30 s). `check c3-fixture-network: 0 implementation/check-c3-fixture-network-1795166233858-2026109.log`. `check u3-expectations-post: 0 implementation/check-u3-expectations-post-1795166188959-2019786.log` (wall 31 s). Before the refresh: `check u3-expectations-pre: 1 …-1795165840743-1958480.log` (34 versions mismatched on site-1). The fixture run was already green before the refresh (`check u3-fixture-pre: 0`), because it replays 07-build as a recorded output.

### C3 refresh route correction (plan D6)

- Old command (D6 primary): `renderSites` / `run-sites.ts --network fixture-network-2026-q1 --sites … --frozen-time 2026-05-10T12:00:00.000Z`. Not run. It needs a network root with config and ledger, which the fixture tree does not carry, and no earlier leaf recorded a runnable form of it.
- New command (D6's named substitute, the 2026-11-11 RERECORD.md route): `bun implementation/proofs/refresh-07-build.ts <repo> write <runRoot>`. It stages the fixture tree with `buildFixtureSites` and `coverSiteLinkGraph`, keeps each site's committed chrome input (canned for site-2..4 and recorded for site-1, matched by the committed `input_hashes.chrome`), renders through `runFrozenBundle` at each site's recorded pin 1.11.3, and writes `build-record.json` through `writeBuildRecord` with `renderer_version`, `site_url` and `built_at` unchanged. Not committed to the repo.
- Guard evidence:
  - On the base checkout `f0a3bf9c6` (old content), `check` mode reproduces every committed dist file and every input hash except each home `index.html` and its `content`/`weave_manifest` hashes (`check u3-route-guard-base-3: 1 …-1795166058995-1986975.log`). The only difference is the "Site pages" coverage block: `fixture-ctx.ts` `appendSitePagesCoverage` adds the site id to its heading and anchors since `9db919131` (2026-11-11, network-text gate), after the committed home pages were rendered (2026-11-06).
  - The same route rejected wrong inputs as differences: canned chrome on site-1 (`check u3-route-guard-base: 1`), and recorded chrome on site-2..4 (`check u3-route-guard-base-2: 1`).
  - On head, a second `check` run reproduces the written 07-build byte for byte with all input hashes equal (`check u3-refresh-recheck: 0 …-1795166070162-1988383.log`).
- Effect: each site's re-rendered home `index.html` carries the current helper's suffixed "Site pages <site-id>" block. Only the home and About-kind pages changed in each dist.

## Proof order and refresh

- Cheap first: `check cheap: 0 implementation/check-cheap-1795164335501-1513352.log` at `f0a3bf9c6` before L1 (wall 24 s).
- Refreshes: 2026-11-20, before U1 and after U3. origin/main is still `3e5b444c8`, so the branch did not move.
- Slow run: L1 only. No in-branch fixes, no reused stages, no blocked checks.

## Docs

- `page-kind-about.md` and `page-kind-home.md` (U1).
- `fixture-network/README.md` line 66 (U3).
- No other doc is stale.

## Known limitations

- The reason paraphrase is proven only on these eight recordings.
- site-3/home reuses one clause of its reason (above).
- `refresh-07-build.ts` lives only in the leaf folder. The fixture has no committed re-render runner.
