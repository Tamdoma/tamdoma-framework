# Brief: provider-path-resolve

## What

`build-providers.ts` and `build-pools.ts`, and every script in `arch-discover-providers` taking the same path flags, resolve each path argument once at parse through `resolveRepoPathField`, so repo-relative, `.spec/...` and absolute paths give the same result from any working directory. A relative input with a leading `..` segment is refused. `build-providers.ts --check` reads and validates `--network-config` before its observations verdict. An unreadable config and an escaping path both end exit 1 with a `HALT` line naming the argument. The skill's docs run the scripts from the repo root.

## Why

#1005: `--check` tested for `provider-observations.json` before reading the config, so `--network-config /nonexistent/x.json` printed `MISSING provider-observations.json`, exit 3, and SKILL.md step 2 routes exit 3 to a full WebSearch and Maps research session. The scripts used raw cwd-relative paths while the docs said "Run from the skill directory" and handoffs carry repo-relative paths. A `../../../seo/...` argument resolved above the repo.

## Done-criteria

1. `build-providers.ts --check` with an unreadable `--network-config` exits 1 with a `HALT` line naming that path and never prints `MISSING`.
2. With a readable config and no observations file, `--check` still prints `MISSING provider-observations.json` and exits 3, including when `--output-dir` does not exist yet.
3. Run with repo-relative arguments from the repo root and from the skill directory, each script gives the same result and reads the same files. Absolute paths outside the repo pass through unchanged.
4. A relative path argument with a leading `..` segment exits 1 with a `HALT` line naming the argument, in each of `build-providers.ts`, `build-pools.ts`, `dilutor-fit.ts` and `topic-facts.ts`. (A,C)
5. No file under `.claude/skills/arch-discover-providers/` tells the reader to run a script from the skill directory, and each documented command runs from the repo root.
