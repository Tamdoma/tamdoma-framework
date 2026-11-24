# Brief: csp-embed-notes

## What

Port the walk's embed fix onto main: the shared discovery function from csp-finds-fonts-and-outputs also finds `<project>/csp-embed-*.json` (the walk's `findEmbedNotes`), and `--embed` is removed from both scripts and every caller. `setup.md` replaces its `--embed <note path>` line with the rule that each provider-embed note is written as `<project>/csp-embed-<provider>.json`. `verify-csp-freshness.ts` enters `dev-build-astro/verification-gates.json` on route `build-verify` only, with `${project_path}`, `${dist_root}`, `${analytics_config_path}`, `${forms_path}`, and joins `gate-route-binding-replay.test.ts`'s `deferred` set; its prose step in `post-build-gate.md` is deleted, with `setup.md`'s pointer to it and the `csp-build-materialization.test.ts` assertions on that prose.

## Why

The same build-verify compile dropped the embed sources because the caller left `--embed` out (Tamdoma/tamdoma-framework#810). The walk fixed it in local framework files; the operator's decision makes that fix canonical after verifying the walk. The freshness check today gets the same flags as the writer, so a narrowed policy passes.

## Done-criteria

1. A compile on a project copy holding `csp-embed-<name>.json` with no embed flag grants the embed's origins.
2. The runner on `build-verify` runs `csp-freshness`; a policy compiled without the forms or analytics contribution the handoff names fails `CSP_STALE`.
3. `post-build-gate.md` holds no CSP freshness command, `setup.md` names the note file pattern, and `rg -- '--embed'` finds no caller outside recorded transcripts.
4. The CSP tests pass.
