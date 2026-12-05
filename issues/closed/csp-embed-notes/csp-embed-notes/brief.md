# Brief: csp-embed-notes

## What

Port the walk's embed fix onto main. `.claude/skills/_shared/libraries/csp/discovery.ts` gains embed-note discovery: every `<project>/csp-embed-*.json` directly in the project root, sorted. `write-policy.ts` and `verify-csp-freshness.ts` both use it, and `verify-csp-freshness.ts` counts the notes as inputs.

- `--embed` joins the removed flags of both scripts, which exit 2 naming it. `dev-build-astro/scripts/build-entry.ts` refuses it by name with `halt('INVALID_INPUT', ...)` (A,B,C). It leaves every caller: `phases/setup.md`, `phases/build-verify.md`, `phases/post-build-gate.md` (including its build-entry sample block and that block's comment, B), `phases/whole-skill-default.md`, `libraries/csp-security-guide.md`, `csp-compiler.test.ts`, `csp-spine.test.ts` and `fixtures/csp-spine/scripts/live-worker-proof.ts`.
- `setup.md` replaces its `--embed <note path>` line with the rule that each provider-embed note is written as `<project>/csp-embed-<provider>.json`, and `csp-security-guide.md` states the same rule. No step writes notes by script, so the builder writes them from this rule. (B)
- An embed note with source `data:` and kind `font` contributes `data:` to `font-src`. `data:` with any other kind fails naming the file.
- `verify-csp-freshness.ts` enters `dev-build-astro/verification-gates.json` on route `build-verify` with `${project_path}`, `${dist_root}`, `${analytics_config_path}` and `${forms_path}`. It joins `gate-route-binding-replay.test.ts` `deferred`. The CSP evidence pre-check leaves `post-build-gate.md`, along with `setup.md`'s pointer to it if one exists. The `csp-freshness` checklist lines in `post-build-gate.md` and `whole-skill-default.md` stay only where the gate runs (B). The setup.md removed-flag assertion in `csp-build-materialization.test.ts` gains `--embed` (C). In `one-gate-path.test.ts` criterion 6, this leaf removes its freshness assertion and corrects the test title. If that was the last assertion, it deletes the test. (B,C)

## Why

A build-verify CSP compile on a mini-blueprint walk dropped the embed sources and still exited 0, because the caller left `--embed` out while two docs disagreed on passing it (Tamdoma/tamdoma-framework#810). Its font half landed in a0b0d4ef78, which discovers font notes by name. The walk fixed the embed half in local framework files. The operator's decision makes that fix canonical, and the operator verified the walk on 2026-12-03 (N6). Today the freshness check takes the writer's own caller-chosen flags, so a compile that dropped the analytics or forms input passes. Buffalo's own `csp-embed-elfsight-fonts.json` is `{"source": "data:", "kind": "font"}`. Without the `data:` rule, discovery would fail every compile of that site.

## Done-criteria

1. A compile of a project holding `csp-embed-<name>.json`, run with no embed flag, grants that note's source in its directive. A JSON file with another name contributes nothing.
2. Passing `--embed` to `write-policy.ts`, `verify-csp-freshness.ts` or `build-entry.ts` exits non-zero naming the flag. No doc, script or live test passes `--embed` to these commands. Only the refusal code, its refusal tests and recorded transcripts under `.claude/hooks/tests/fixtures/*/recordings/` name it. (C)
3. A note `{"source": "data:", "kind": "font"}` compiles to a `font-src` holding `data:`. `data:` with kind `image` fails naming the file. A malformed note fails naming the file.
4. The gate runner on route `build-verify` runs `csp-freshness`. It passes after a fresh build-entry compile, and fails `CSP_STALE` when the compile left out a forms or analytics input named in the handoff that contributes at least one source. (B)
5. `post-build-gate.md` holds no CSP freshness command, `setup.md` and `csp-security-guide.md` name the note file pattern, and the CSP and gate-binding suites pass. (B)
