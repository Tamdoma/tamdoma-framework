# Proof request: settings permission path (34b)

2026-10-04, HEAD 89714d0ae. Operator: "34b, I don't want to do it on a per skill basis, that's just crazy. They all need to be able to do it all the time." Context: slots/proof-C.md (your P2 limit L1 and finding F1).

Goal: prove that the framework's settings let every skill's ten page lines run, in a trusted workspace, with the skill's `allowed-tools` NOT listing Bash (`allowed-tools: [Read]`).

- Place the scratch consumer under `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/` (gitignored, under a trusted parent, same practice as `.temp/satellite-live-replay/*/consumer`). Do not edit `~/.claude.json`. First confirm the "Ignoring N permissions.allow entries ... not trusted" warning is absent; if it is present, stop and report.
- Same P2 build (framework `.claude`, settings byte-identical, real hooks, stand-in pager at the injector path, page line shape with `$(git rev-parse --show-toplevel)`). No `--dangerously-skip-permissions`, no `--allowedTools Bash`.
- Your F1 runs show a session `--allowedTools Bash` did not cover the page line ("contains multiple operations ... requires approval"). So the blanket settings `"Bash"` allow may also fail. If it fails: find the smallest settings-level change that makes every page line run (examples to try: a specific allow rule for the page command, or a page line without `$(...)`), and prove it. Report which settings or page-line shape works, with the exact rule text. No per-skill change.
- Also run once with 2.1.280 if the result depends on a settings rule.
- Record per run: command, inputs, version, date, result, transcript path, `permission_denials`, cleanup, limits. Remove the scratch consumer afterwards and say so.
