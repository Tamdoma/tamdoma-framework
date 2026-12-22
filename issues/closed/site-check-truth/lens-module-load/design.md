# Design: lens-module-load

## Binding decisions, verbatim

### Signposts (issues/chart/site-check-truth/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-17, not operator words: 1a 2a 3a 4a 5a.

1a by the operator's word "consolidate". 2a by the evidence. 3a and 4a by the operator's words quoted in Q3. 5a by the operator's words quoted in Q5. Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a a full process for a half-fixed report; 2a evidence lost while small work lands; 3a one more exception per token; 4a a second path kept in step forever; 5a leftovers at an outside service.

Nothing dropped.

What they mean here: 3a, remove the cause with what the repo has and prefer deleting over adding. 5a, new runs only and free local proofs. 1a, 2a and 4a order or close other work and do not bind this leaf.

### lens-module (issues/chart/site-check-truth/forks/lens-module.md `## Taken`)

A's pick under Full autopilot, 2026-12-17, not operator words: 1a, by signpost 3a. The load hook and its comment in `verify-first-paint.js` are deleted.

Rejected: 1b, 1c, 1d, 1e for the costs above.

### Standing design

/home/ivan/.akrogon/releases/e4a87d1efc3fc89763cbde21d5485540f4d1f4c8/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: recorded runs prove criteria 1 to 4. No test is added: the fixed cause is one file, and the gates themselves stop with a clear message if it goes missing. Criterion 4 uses the offline check only: `bun run test:mockup-types-release` calls GitHub and is not part of this proof. Criterion 5 is shown by the release file selection, with no release made.

## Leaf architecture

Owned surfaces:
- `integrations/lens/package.json`, new, exactly `{ "type": "module" }`. No name, no version and no dependencies.
- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js`: the comment and block that call `registerHooks`, and the `node:module` import they need.

Checked: nothing under `integrations/lens` uses `require`, `module.exports` or `__dirname`. The repo declares no workspaces. Copies of the table in test sandboxes run under Bun, which ignores the setting.

Consumers of the changed state:
- Every importer of `integrations/lens/mockup-types.ts` keeps its path. Fingerprints that list the file stay as they are.
- `.claude/skills/admin-factory-update/scripts/release-build.ts` and `root-files.ts` treat the root `package.json` by its full path. Open for the plan: confirm that a nested `package.json` ships as an ordinary file.

Exclusions:
- The root `"type"` setting.
- Lighthouse thresholds and what the gate measures.
- Node versions that cannot strip types.
