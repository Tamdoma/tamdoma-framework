# Review A: design-render-path

Base: `2fea01057` · Reviewed head: `9ff4d046f` (post-rebase; product head `e9d224a73` + 2 trailer commits)
Verdict: **fix** (1 Fix, 4 Nits)

Evidence reviewed: full diff 2fea01057..HEAD (111 files; ~30k lines of it is the frozen 1.11.0 bundle), homepage-design-render.ts end to end, homepage-design.ts, the site-dist/render-sites/render-page/verify-rendered-review diffs, SKILL.md + run.md + README + rendered-review-verify.md claims vs. shipped codes, all proof logs.

## Fixes

### F1 — stale `binding-repair.json` is never cleared on a successful build

- **What**: `writeBindingRepair` (homepage-design-render.ts:143) is the only writer of `binding-repair.json`; nothing removes it. A build that halts on a broken binding leaves the request file; after the missing input is repaired and the same site renders green, the file still sits in `05-design-system/homepage-design/` describing a defect that no longer exists.
- **Realistic source**: a real render run — build halts on `DESIGN_BINDING_UNRESOLVED`, design-step prep repairs the missing input per locked D13, the next render succeeds. The stale file is still there.
- **Consequence today**: the request file is this leaf's owned contract surface (design D13: "the design phase's prep reads the requests"). A stale request misrepresents the site state: prep will consume it and either burn the site's bounded repair budget (cost-budget D24: one repair round) on a healthy site or send it before the human gate with a phantom defect. It also misleads any operator reading the folder — README now documents this file's meaning.
- **Criterion/gap**: done-criterion 3 + design D13's request lifecycle; the file must reflect the last build's outcome, not the last failure's.
- **Repair**: on a successful `resolveHomepageDesign` (pipeline validation pass is enough — it runs before any write), delete `binding-repair.json` if present. One `existsSync`/`rmSync` guarded by the same "designed site" branch. A unit case can extend `design-render.test.ts` or the hash test (repair file absent after a clean resolve following a halt) — per the exceptions, A may add this case.

## Nits (deferred, with promotion evidence)

- **N1** — `font.family`/`fallback` are interpolated raw into `@font-face` and `--design-font-*` (designStylesheet, :773-795); `licence_path`/`file.path` are joined without confining to the design dir. Realistic attacker input doesn't reach the manifest (written by homepage-design-route in a later leaf). Promotes to a Fix if the route is shown to pass untrusted strings verbatim.
- **N2** — `expectedDesignProfile` re-reads and re-parses the manifest for every captured page of a designed site (verify-rendered-review.ts:372). Trivial I/O; promotes if profile checks show up in capture timing.
- **N3** — `resolveHomepageDesign` runs up to three times per designed build (render-sites pre-pass, pipeline validation, final href pass). parse5 parse × 3 is cheap; noted only.
- **N4** — e2e asserts inner pages keep the hero and no `home.*` asset but does not assert profile faces are still delivered on inner pages of a designed site. Shared code path (`copyProfileFonts` unconditional on profileFaces) makes the break contrived; promotes if the inner-page font delivery path gains a designed-site branch.

## Judged and rejected as findings

- The `Test-Change` trailers (8 paths) each match a real change: schema-driven fixture update, steering-collision repair (verified base-green/head-red→green under the 1.11.0 rotation), two seat-A e2e bugs fixed mid-pass, re-recorded expectations after the site-hero revert.
- `homepageDesignHash` lenient read (no version gate) is deliberate — an unknown `manifest_version` must still move the hash; `parseHomepageDesignManifest` is the strict boundary.
- `binding-repair.json` written during validation-only resolves uses identical deterministic content — harmless; the render-fixture-run pre-seed reproduces it for the tree-identity snapshot.
- Palette that fails the contrast stamp halts `TOKEN_VERIFY_FAILED` after tokens.yaml write — same behavior as persona-derived tokens today; a routing gap for homepage-design-route, not this leaf's halt list.
- Doc claims checked against shipped codes: SKILL.md halt codes and binding kinds match `BINDING_RULE` and `DesignRenderHalt` uses; rendered-review-verify.md matches `expectedDesignProfile` semantics.

## Verification cited

- `check proof-render-suite2: 0` — 1115/1115 render tests on e9d224a73
- `check proof-e2e2: 0` — 4/4 e2e incl. binding halt + byte-identity + mixed-version
- `check proof-expect2: 0` — expectation sweep, earlier frozen folders byte-identical
- `verify cheap: 0` — akrogon verify green on committed head
