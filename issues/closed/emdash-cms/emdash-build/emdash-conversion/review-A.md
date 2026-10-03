# Review A: emdash-conversion (check.review)

Base: `3ba38d7d8c563f033026a14cf6dba91110c9dcc7`. Reviewed head: `63199cb94`. Lane clean at review end.
Blind review: peer review not read.

## Scope checked

193 files (+12795/-93). Outside the skill, kit, and deploy-core overlap, the diff touches only registration
(llm-context row, effort pins, contracts lane set, skill-dependencies.yaml, coverage row, package scripts,
emdash 1.0.1 + lockfile, script-lane doc sentence). No AREA.md in the diff. No doc page describes changed
behavior with a stale claim, except the evidence-path gap recorded as N1.

## Verification evidence

- Registration (D7): package scripts (`test:emdash-conversion`, `test:e2e:emdash-conversion`, `spine:emdash`),
  pins list, `SCRIPT_LANE_SKILLS`, llm-context row, deps yaml, coverage row all present. skills:scan exit 0.
- Overlap (D11): deploy-core diff is exactly the one-line `export`; overlap test pins it.
- Gates: `verification-gates.json` holds 16 gates (11 `--dist-dir dist-emdash` + motion on src +
  script-execution + emdash-seed + emdash-queries + emdash-compare), no architecture/composition/mockup.
- Cross-leaf signatures match design: `mapSectionsToSchema` input keys, `capturePage(url: URL)`,
  `comparePages(emdash, approved, options?)`, `runSiteImport({projectRoot, siteUrl, packagePath, token,
  emdashHeaders?})`, shared `FILE_LIKE_SOURCE_PATTERN`, spine `{name, owner, run}` with exit 1 naming the
  failed stage, `offers` keyed by collection slug.
- Failure codes: every brief code has its own negative fixture and test assertion (D4); `PRINCIPAL_UNMAPPED`
  via real `=none` analyze and `IMPORT_NOT_VERIFIED` validator-only are documented limits.
- Standing rules: real dev-bypass auth everywhere; token/headers only to child env + own REST reads, never
  printed (grep clean); PUT `{data,_rev}` + publish round trip every entry; manifest requires every seed slug;
  setup seed carries no content/redirects/menus (`checkSeed` both modes + `emdash seed --validate`);
  products/categories skipped in seed and kept on `src/data` routes; no `wrangler.jsonc` write (only gitignored
  `wrangler.local.jsonc` via kit); footer/sender env names from registry via `readSecret`, values never printed.
- Static safety: `dist-dir.js` defaults to `dist`; kit suite 111 pass.
- Checks rerun at reviewed head: hooks:parity 17 pass, contracts:verify ok (pre-existing backlink warns only).
  Implement-battery evidence adopted (diff unchanged since except the prose-only script-lane sentence, which no
  check reads): skill suite 148 pass (341s), spine ok stages=2 (61s), selftest 1995 pass (105s).
- e2e: `bun run test:e2e:emdash-conversion` run 3x this review: fail (1/3) then pass, pass. See N3.

## Findings

### Nits

- N1: Receipt/page-entry-map deliverables path gap. Design promises `conversion-receipt.json`,
  `import-receipt.json`, and `page-entry-map.json` under
  `/.spec/workspaces/<ws>/deliverables/development/emdash/<project>/` for L8/L9, but export/import default to
  `<project>/.emdash` (routes never pass `--evidence-dir`), fill-local writes `page-entry-map.json` to the
  project root with no evidence-dir option, and neither route copies anything to `.spec`. Deferred: no live
  consumer today (spine/tests use scratch; L8/L9 do not exist yet), so no consequence today. Promotes to Fix on:
  L8/L9 failing to resolve receipts at the promised path, or proof the script-lane runner does not bridge
  `outputs` to `output_path_pattern`.
- N2: C1 `framework:verify` leg red on base (exit 2: biome findings in hooks infrastructure + 2 type errors in
  `dev-cf-workers-deploy` tests). Proven pre-existing: identical errors with the lane's one-line change reverted,
  and both failing areas untouched by the lane. Fixing them here would breach scope. Promotes to Fix on: any
  failure tracing to a lane file.
- N3: e2e flake. One run failed test 1 (branding/contrast) while three other runs (node CLI + 2 package-script
  reruns) passed 3/3; the failed run's trace was overwritten before capture, so no defect is traceable.
  Deferred as transient browser timing. Promotes to Fix on: a second failure with its trace/log retained.

## Review note (not a finding)

Mid-review, an external process rewrote `context-loading-coverage.md` in this worktree (mtime 04:54:44, added a
phantom `get-tsconfig` row for a skill existing in no checkout). The single-hunk diff was reverted to HEAD; the
legit `dev-build-emdash` row remains and the tree is clean. If the file flaps again before merge, re-checkout and
merge promptly.

## Verdict

`nits` — no Fix-bar defect found; all checks-map commands green, every done-criterion has real-run proof.

---

# Review A round 2 (post-repair, 2026-10-01)

Prior reviewed head: `63199cb94`. Reviewed head: `5ca806541`. Lane clean. Blind: peer's current
review not read (B's round-1 findings were read during check.fix as the repair criteria, as required there).
Repair diff: 30 files (+1069/-124) in 4 lane commits, reviewed in full against F1–F9.

## Fix confirmation

- F1: mojibake stage passes on a clean tree (verified); residue regenerates via pre-existing kit-test
  `bun install`, and lint/typecheck failures remain proven pre-existing in untouched files. Not repairable
  in scope; round-1 N2 stands.
- F2: shared-registry fallback mirrors deploy-core derivation; production-shaped test exits 0. Closed.
- F3: groups/CTA/mega intent preserved via cssClasses with single-source constants; adapter override order
  sane; real-adapter test + zero-issue chain. Typed assertion is spec-level (documented ceiling). Closed.
- F4: kit emits zero tracking; approved deny-first markup carried verbatim; fixture lifted; 16/16 gates.
  Page-specific scripts intentionally out of scope (layout finding only). Closed.
- F5: route forwards both gate inputs; fidelity test runs the documented commands for real. Closed.
- F6: routes resolve and pass one repo-rooted evidence dir; fill-local dual-writes (project root kept for the
  live sitemap read); guard condition tested post-import. Supersedes round-1 N1. Closed.
- F7: `removed_paths` persisted by the remover, no existence filtering, snapshot test. Closed.
- F8: per-step records + whole-run window (`started_at` = first step start); additive only. Closed.
- F9: marker-gated rerun + converted-project tolerance; hand-written middleware still halts. Closed.
- Round-1 N3 (e2e flake): no recurrence across B's and all subsequent runs. Closed.
- No AREA.md in the repair diff. Changed behavior matches its docs except N6.

## Verification evidence (round 2)

- Full repair diff read file by file (see confirmation above).
- `hooks:parity` 17 pass + `contracts:verify` ok rerun at `5ca806541`.
- Adopted check.fix battery on the combined lane (same session, diff unchanged since): skill suite 158 pass
  (435s), e2e 3 passed, kit 113 pass, selftest 1995 pass.
- `node-html-parser` is an existing direct dependency (no new dep).

## New findings (all Nits)

- N4: `extractLayoutMarkup` indexes `dist/index.html` unguarded; a static build with HTML pages but no
  `index.html` fails `WRITE_PROFILE_FAILED: ENOENT` instead of using the first available page. Deferred: every
  real build has `/` → `index.html`, and failure is a clean coded exit, not a crash. Promotes to Fix on a real
  converted build with that shape.
- N5: new `SITETITLE_MISSING` throw branch has no test (rerun success path is tested; only the corrupt-config
  throw is uncovered). Deferred: defensive branch with a clear message, no criterion names it. Promotes on the
  branch misbehaving on a real rerun.
- N6: doc polish — `import.md` closing fence and follow-on sentence share one line; `apply-change.md` guard
  path still reads `/.spec/...` while convert/import spell `<repo_root>/.spec/...`. Same convention, and the
  fidelity test proves the resolved paths coincide. Cosmetic only.
- Note (not a finding): fix-C mirrors the adapter change into the kit e2e site copy, which no test imports
  (suite tests the pattern copy). Harmless consistency mirror.

## Verdict (round 2)

`nits` — all 9 Fixes repaired with real-run proof; no new Fix-bar defect in the repair diff.

---

# Review A round 3 (post-repair-2, 2026-10-01)

Round-2 reviewed head: `5ca806541` (pre-rebase content). Reviewed head: `1a46548a1` (lane rebased onto
`653e3c604`). Lane clean. Blind: peer's current review not read. New content since round 2: 2 A commits
(lint fix, node_modules cleanup) + fix-G/H/I; 64 files reviewed (fixture files by sampling + battery proof).

## Fix confirmation

- F1: `framework:verify` exit 0, wall 901s at `ee1389226` (implement battery). Repair diff adds no C1 risk:
  biome error-lint clean, skills:typecheck exit 0, mojibake scan PASS (rerun this review), parity/contracts
  green. Closed.
- F4-remainder: banner extraction (single `[data-consent-accept]` marker, body-child walk, landmark
  rejection, detach-before-collect, identical-on-every-page) + layout slot after footer + minimal banner
  fixture + real chain/gates proof. Conservative drop-rules; no misplacement path. Closed.
- F9-remainder: seed-wins PUT with live fallback for seed-absent entries; `_rev`/publish flow intact;
  fresh chain identical (suite green). Closed.
- F10: union-minus-existing merge in the helper; B's exact sequence tested. Closed.
- A node_modules cleanup: kit e2e rerun this review, 15 passed (49s), tree absent afterwards. Closed.
- No AREA.md in the repair diff. Changed behavior matches its docs.

## Verification evidence (round 3)

- Full repair diff read (functional files in full; fixture/tests sampled with battery proof).
- Kit e2e 15 passed + residue-absent proof (new execution evidence for the cleanup change).
- `hooks:parity` 17 pass + `contracts:verify` ok + mojibake PASS rerun at `1a46548a1`.
- Adopted repair battery: touched-files tests 25 pass (149s), skills:typecheck exit 0, biome error-lint
  exit 0 (61 files). Full `framework:verify` not rerun per operator order (exit 0 at pre-repair head).

## Findings

No new findings. Round-2 N4 (unguarded `dist/index.html`), N5 (untested `SITETITLE_MISSING` throw), N6
(route-doc polish) remain open as written; none was touched this round and none meets the Fix bar.

## Verdict (round 3)

`nits` — F4/F9/F10 remainders repaired with real-run proof, F1 green upstream; no new defects.
