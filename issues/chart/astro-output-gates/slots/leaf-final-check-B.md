# Focused leaf-correction check B

2026-11-08. Checked only the changed contract parts and the code supporting their new claims.

R16 and R17: none. The revised EmDash criteria separate captured-file validation from runtime refusal. The static deliberate break now removes equality while both image files remain valid.

**R18 remains: the claimed full-verify linkage does not exist.**

- Files: both social leaves' design.md, new `## Spine` paragraph, under the scratchpad draft root named in leaf-review-brief-B.md.
- Defect: the paragraph says the destination's full verify runs spine.test.ts through test:emdash-conversion. That script exists, but it is not invoked by the current framework:verify command tree. The stage table, criteria and static spine-step ownership are now present, but this required connection is still missing.
- Evidence: read package.json's framework:verify, cheap/core/rest-a through rest-d and test:emdash-conversion definitions. Traversing their script references reaches neither test:emdash-conversion nor spine:emdash. hooks:selftest runs .claude/hooks/tests, a different directory. Searching that hook code found no invocation of the conversion suite/spine test. The separately invoked EmDash kit suite is also a different directory.
- Fix: assign ownership for connecting the existing consumer spine test to full verify and require that connection, or name and demonstrate an actual existing invocation path. Update both Spine paragraphs accordingly. Do not create a new runner or treat a standalone package script as full-verify linkage.

**R19 remains in part: the flag is fixed, but the recorded runtime is wrong.**

- File: social-card-static/readiness.yaml, second proofs entry, command.
- Defect: the revised entry labels my four-case probe “bun runtime.” My executed probe used `node`, and spawned the real verifier with Node's process.execPath and the now-recorded --dist-root arguments.
- Evidence: the actual four-case tool invocation retained in this session used `node -` and `spawnSync(process.execPath, [verifier, root, '--dist-root', ...])`. The measured four exit-zero results are unchanged.
- Fix: record `node .claude/skills/dev-build-astro/scripts/verify-sitemap.js <fixture-project-root> --dist-root <fixture-project-root>/dist` and identify Node as the runtime used. No new run is required to correct this historical command.
