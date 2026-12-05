# Brief: research-worker-commands

## What

A fork skill can declare the exact commands its worker runs and the handoff input keys its worker writes under, in one framework-only frontmatter key read through `skill-registry.ts`. For a bound worker of a declaring skill:

- `pretool-bash-lease.ts`, now matched on `Bash|Monitor`, splits the command into words with POSIX quoting. It refuses any expansion, any second command, and any word list that does not match a declared entry slot for slot. It also refuses a cwd that is not the repo root.
- Its Write and Edit land only inside a declared write key's handoff value, its dispatch's `outputs.log_path`, or its own session folders.

`arch-discover-providers` declares its five scripts, the blepsis ops its Maps read runs, and `output_path`. Its five scripts refuse a path outside the repo and spec roots for every caller. `probe-source.ts` and `topic-facts.ts` refuse a non-http(s) URL. `build-pools.ts` refuses a `site_id` that is not one path segment. The read-scope helpers move from `pretool-read.ts` to one shared module. Skills that declare nothing are unchanged.

## Why

#856: a network-research worker built its pools from another client's network in a sibling folder, and every check passed. The landed read scope (b361cb7adb, 7751577f72) closed Read, Grep and Glob. Bash, Monitor, the worker's own scripts given a sibling path or a `file:` URL, and write-then-run (overwrite a script or add a `bunfig.toml` preload, then run it) stay open on main. This leaf closes every tool the worker holds, so #856 closes when it lands. The scope is the consumer repo. Another network of the same client stays readable, by design.

## Done-criteria

1. These are allowed on main and refused after the change, each naming the command or path, for a bound `arch-discover-providers` worker:
   - Bash: `cat <sibling>/pool-observations.json`; a chained command; `bun --preload x.ts <declared script>`; an undeclared blepsis op; `blepsis navigate t` with `file:///<abs>`, `FILE:///<abs>`, `file:/<abs>` or `f\ile:///<abs>`; `blepsis navigate {t,file:///<abs>} https://ok`; `blepsis navigate t<TAB>file:///<abs> https://ok`; `bun <declared script> \/<sibling>/x`; a cwd other than the repo root.
   - Monitor: the same `cat` through Monitor.
   - Write: `.claude/skills/arch-discover-providers/scripts/build-pools.ts`, `<root>/bunfig.toml`, `~/.bunfig.toml` and `<output_path>/../../../../bunfig.toml`.

   Proof: own tests on crafted hook input, failing before the change.
2. `build-pools.ts --observations <sibling path>`, `build-pools.ts --network-config <config with site_id ../../<sibling>>`, `probe-source.ts --url file:/<abs>` and `topic-facts.ts --capture --url file:/<abs>` exit non-zero naming the path or URL. Proof: own tests, failing before the change.
3. Every command line in `arch-discover-providers`'s SKILL.md and subroutines passes the hook, with each `<placeholder>` replaced by one plain word before it is judged (B). A Write to `<output_path>/pool-observations.json` and to the dispatch's `log_path` passes, also after the dispatch's output window would have expired. Proof: own tests that read the skill's files and reuse the skill's existing command extraction (B).
4. With two candidate dispatches, one declaring and one not, the declaring rule applies. A worker of a skill that declares nothing, the main session, and an unbound caller with no running dispatch behave as before. Proof: own tests. Every suite that runs the five scripts through their argument parsers passes in its own run after its inputs are staged inside its project root (B,C). That includes `bun run framework:verify:cheap` (C) and the hook and `arch-discover-providers` tests for the surfaces this leaf changes. Tests whose expectations this leaf makes false are named in the design and changed with it.
