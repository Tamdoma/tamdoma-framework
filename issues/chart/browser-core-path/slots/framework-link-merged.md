# framework-link: merged round (A from framework-link-A.md, B from framework-link-B.md)

Framework 14cd7b667, blepsis 90e325e, read 2026-10-03.

### 1 · How should framework code and agents call blepsis?
- **1a (recommended) (A,B)** Bare command `blepsis <op>` on PATH everywhere: connector, skills, spawned scripts, tests. Every framework caller already spawns a CLI (A: no module imports). `blepsis install` links `~/.local/bin/blepsis` (blepsis SKILL.md, install-contract.md:26-33).
- **1b (A,B)** Fixed file or `~/.local/bin/blepsis`. Avoids PATH dependence, binds 100+ files to one install layout.
- Pitfalls (A,B): spawned scripts inherit the harness PATH, and install only reports a missing PATH entry (`blepsis/scripts/install.mjs:223-226`). PATH shadowing is possible (B). The PR scripts' `--browser-core <path>` flag changes or goes (A).

### 2 · What should browser-path-policy allow and name?
- **2a (recommended) (A,B)** Allow the `blepsis` command word and skill name. Retire the checkout adapter allowance. Old direct browser-core script runs stay blocked (A: also direct `node …/blepsis.mjs`). The block message names `blepsis <op>` and `blepsis install` (A,B). Connector and browser packs stay as workflows that call blepsis (B).
- **2b (A,B)** Leave blepsis unrelated to policy (B) or also allow direct node script paths (A). Either keeps stale or multiple paths.
- Pitfalls (B): an approved `blepsis list_tabs` must not approve a chained raw engine segment (`browser-policy.ts:657-672`). (A) blepsis does not match `BROWSER_TOKEN_PATTERN`, so the skill allowance must name it.

### 3 · Should the framework check blepsis is present and compatible before use?
- Both: `--version` prints 0.1.0, self-check reports 0.4.0-phase-d (`cdp-core.mjs:39`), so a version pin is unreliable (A,B).
- **3a (recommended) (A)** No separate check. Missing blepsis gives `command not found`, an old one gives `unknown command: <op>` (`blepsis.mjs:450`). The hook message and connector name `blepsis install`.
- **3b (B recommended)** Run `blepsis --self-check` once before a browser workflow, require exit 0, `skill: blepsis`, `adapter: unified`, engines ok and the workflow's ops in `commands`. Report command, status and output on failure.
- **3c (A,B)** Exact or minimum version pin. Needs blepsis to report one version first.
- Pitfalls: self-check does not prove attachment or rendering, and render can report ok with `chrome: not_found` (B). 3b needs a framework-held op list per workflow (A).

### 4 · How does the folder leave consumers?
- **4a (recommended) (A,B)** Delete upstream, let the updater remove tracked files (`run-factory-update.ts:341-349`). Keep its local-edit stop. Untracked or markerless leftovers are reported, not force-deleted (B).
- **4b (B)** A special recursive cleanup in the updater. Crosses the ownership boundary.

### 5 · Do all references switch in one release?
- **5a (recommended) (A,B)** One release switches spawned callers, connector, docs, route validation and policy tests. The two satellite replay specs move to a framework test dir (carry F3). `browser-core:test*` scripts and `.gitignore:40-42` go. Negative fixtures for obsolete paths stay (B). Reference count: 106-108 files (A,B).
- **5b (A,B)** Allow both or keep a forwarding wrapper and migrate later. Two sanctioned paths and a second leaf.
- Pitfalls (A): a consumer that updates before `blepsis install` loses browser work until it installs. The operator cutover must happen before the leaf's tests can run blepsis.

## Challenge
- 3 is the only disagreement.
- Fog G2 (other machines with the old install) still open (A).
