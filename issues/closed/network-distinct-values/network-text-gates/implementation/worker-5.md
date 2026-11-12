# Worker 5 — U5: de-duplicate the satellite fixture-network seed

## Changed files and reasons

Seed text (one side varied per repeat group, all under `fixture-network/homepage-chain/seed/`):

- `sites/site-2/04-content/pages/home.md` + `bodies/home.body.md` — `## About this site` → `## About County Keystone Answers Ratings` (site-2's persona name), `## Footer` → `## Sign-off`. Breaks the "About this site" and "Footer" cross-site groups.
- `sites/site-2/04-content/pages/{cottonwood-plumbing-drain,copper-state-rooter,sonoran-flow-works,desert-line-plumbing,catalina-pipe-services,old-pueblo-drain-co,saguaro-mechanical,mission-district-plumbing}.md` + matching `bodies/*.body.md` — shared `## Next step` → per-page `## Calling <company name>`. Breaks the "Next step" group (16 carriers) without introducing any intra-site or cross-site repeats; bodies stay byte-identical to each page's post-frontmatter content.
- `sites/site-2/04-content/chrome.json` — `nav_labels["/contact"]` "Contact" → "Talk to us"; `not_found.body` → "The address may have changed."; `not_found.return_link` → "Back to the Tucson pages". Breaks the nav-label and not_found groups. `not_found.heading` ("Page not found") and `menu_label` ("Menu") are identical on both sites but the gate does not collect them — left untouched.
- `sites/site-1/04-content/chrome.json` — `nav_labels["/"]` "Home" → "Start here" (per the brief: site-1's label is the writer carrier vs site-2's plan-carried `title: Home`).
- `sites/site-2/03-ia/sitemap.json` — `display_title` "Contact" → "Talk to us". Surfaced after the nav-label change as a second "Contact" pair (site-1 nav label vs site-2 display_title); now consistent with the new label.
- `sites/site-2/04-content/weave-manifest.json` — 9 `generation.body_sha256` entries rebased via the runner's own `rebuildSessionBodies` (fixes `SATELLITE_BODY_BINDING_STALE` after the body edits).
- `audit-evidence/manifest.json` + `v{1,2}/site-{1,2}/contrast.json` — re-captured via `bun run chain-evidence:capture`. Justified under §5's re-derive clause: `assertChainEvidence` re-reads live content and the key binds `pages/`, `bodies/`, `chrome.json`, `sitemap.json` and `weave-manifest.json` hashes, all of which moved. Lighthouse/exiftool recordings came out byte-identical; only contrast output (real font rendering of changed text) and manifest keys/timestamps changed.

No runner, gate, collector, review-fixture or harness files touched. No gate suppression. The review legs re-bind committed findings to fresh hashes only — the findings carry no repeated-string assertions, so nothing under `review/` needed edits.

## Tests run

- `timeout --signal=KILL 120s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — iteration runs: failed `SATELLITE_BODY_BINDING_STALE` → fixed via rebuildSessionBodies; failed residual `repeat "Contact"` (nav vs sitemap title) → fixed via sitemap display_title; failed `CHAIN_EVIDENCE_MISMATCH` → fixed via re-capture; then green.
- `bun run chain-evidence:capture` — needed `CLAUDE_PROJECT_DIR=<worktree>` and `TAMDOMA_TEST_SPEC_ROOT=<pre-seeded copy of seed/control>` in the shell env: Bun's spawnSync does not propagate `process.env` mutations, so `check-site-design --network` resolved the spec root from cwd (worktree) instead of the capture's temp project root. Two transient blepsis CDP timeouts (`Runtime.enable`, `Target.getTargets`); succeeded on retry: live=[site-1,site-2,site-2-repair].
- Acceptance: `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-gates --name u5-chain -- timeout --signal=KILL 120s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
  - `check u5-chain: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-gates/implementation/check-u5-chain-1794418918275-3581826.log`
  - Both runs pass all steps incl. `chain-per-site-site-render` (the gated step) and `chain-network-variety-review`; determinism 351 files, 0 mismatches; all tail checks PASS.

## Known limitations

- The capture's env workaround is invocation-level; nothing in the committed tree changed. The capture script's spawned design check only resolves the temp root when the caller chdirs or exports the env — that is pre-existing harness behavior, out of scope.
- blepsis CDP calls to system Chrome flaked twice (15 s `Runtime.enable`/`Target.getTargets` timeouts); retried capture passed with no code changes.

## Unverified criteria

None.
