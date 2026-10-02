# Install contract · independent round B

This round settles how the selected Blepsis checkout becomes available to agents, how the old copies are retired, and what happens to the existing dedicated browser profile. The name, `Tamdoma/blepsis`, MIT, fresh history, agents building from the current framework copy, and the four skill-folder links are already taken. Framework call spelling, hook rules, and consumer compatibility checks stay in `browser-core-path/forks/framework-link.md`.

Practitioner synthesis: Mario Zechner's [pi-skills collection](https://github.com/badlogic/pi-skills#installation), shipped for Pi, Claude Code and Codex, demonstrates linking individual skill directories from a checkout. Vercel Labs' [multi-agent skills installer](https://github.com/vercel-labs/skills#installation-methods) also recommends a canonical source with links, but its [implementation](https://github.com/vercel-labs/skills/blob/main/src/installer.ts#L388-L431) copies the source into that canonical location and can fall back to another copy. Direct checkout links fit this operator's requirement better. Copy distribution would change the recommendation only if independent installed versions were wanted. All sources read 2026-10-01.

### 1 · Should the checkout install its own command link or use npm's command-link machinery?

The proposed skill layout is one `SKILL.md` with `name: blepsis` at the checkout root, alongside the runtime scripts. All four skill entries resolve directly to that root. The installer supplies the already-selected `blepsis` command. It does not select how the framework will invoke it.

Research: practitioner · Mario Zechner, [pi-skills installation](https://github.com/badlogic/pi-skills#installation), and Vercel Labs, [skills installation methods](https://github.com/vercel-labs/skills#installation-methods), read 2026-10-01 · skill-directory links are an established multi-harness distribution mechanism · chose direct links to the live checkout rather than copied installs. better-than-training · `/home/ivan/Work/infra/akrogon/src/install.ts:11-22,35-49`, [Node symlinkSync documentation](https://nodejs.org/api/fs.html#fssymlinksynctarget-path-type), [Claude Code skill locations](https://code.claude.com/docs/en/skills#choose-where-skills-load), [OpenAI Docs: local skill discovery](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills), and [Pi skills](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md), read 2026-10-01 · Akrogon supplies absolute checkout links, Claude and Codex explicitly support symlinked skill folders, and Codex's documented user root is `~/.agents/skills` · retain all four requested entries, with `~/.agents` carrying current Codex discovery rather than relying solely on its legacy folder. [npm link documentation](https://docs.npmjs.com/cli/v11/commands/npm-link/), read 2026-10-01, confirms that package and executable links use npm's global prefix, which makes 1b depend on npm bin placement.

- **1a (recommended)** A dependency-free Node installer, proposed command `node /absolute/path/to/blepsis/scripts/install.mjs`, creates the five links below. Repeating it with the same checkout is a no-op for correct links. Moving the checkout requires explicit relinking. This uses the tool's existing Node requirement and keeps the source and command under one installer.
- **1b** One npm installation script combines `npm link` for the CLI with the four skill links. It still points at the checkout, but adds npm's global prefix, bin placement, and package registration to the contract.

| Installed entry | Link target under the selected checkout |
| --- | --- |
| `~/.local/bin/blepsis` | `scripts/blepsis.mjs` |
| `~/.claude/skills/blepsis` | checkout root |
| `~/.agents/skills/blepsis` | checkout root |
| `~/.codex/skills/blepsis` | checkout root |
| `~/.pi/agent/skills/blepsis` | checkout root |

Pitfalls: A filesystem link is not proof that the executable runs. The current direct-run guard at `.claude/browser-core/scripts/browser-core.mjs:437-439` compares the module URL with `argv[1]`, then accepts the old `.mjs` suffix. [Node resolves module symlinks](https://nodejs.org/api/esm.html#importmetafilename), so a command named `blepsis` needs a symlink-safe entrypoint. Internal imports must resolve from the checkout. Check `~/.local/bin` on PATH and report a missing PATH entry without editing shell configuration. Multiple links to the same skill must not create duplicate discovery entries. Pi's [loader](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/src/core/skills.ts#L235-L259) follows directory symlinks and [deduplicates canonical file paths](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/src/core/skills.ts#L421-L448), but installed harnesses still need fresh-session verification.

### 2 · Should old-copy retirement be a separate cutover or part of the routine installer?

The recorded decision deletes old global copies after the new tool is established (`issues/chart/browser-core-path/forks/standalone.md:38`). Today's Claude and Codex `browser-core` entries are real directories. Their names alone do not prove every file is disposable. New `blepsis` entries are absent in all four roots.

Research: operator · `issues/chart/browser-core-path/forks/standalone.md:38,48-49`, read 2026-10-01 · old copies are retired after building the new checkout · asks who owns that retirement, not whether to retain old copies indefinitely. better-than-training · `/home/ivan/Work/infra/akrogon/src/install.ts:24-49`, [Node lstatSync documentation](https://nodejs.org/api/fs.html#fslstatsyncpath-options), and read-only local path inventory on 2026-10-01 · Akrogon distinguishes symlinks from directories, refuses mismatched destinations, but prunes some owned dangling links before conflict preflight; the two installed legacy entries here are directories · recommend a complete preflight before mutation and explicit retirement instead of deleting by name.

- **2a (recommended)** Routine installation creates only missing Blepsis links and stops on any conflicting new destination. It reports old `browser-core` entries. The first cutover verifies the new CLI and link targets, compares and retires an explicit list of legacy paths, then verifies fresh harness sessions. Unexpected local additions stop that retirement with the affected paths named. This avoids making an ordinary install a directory-deletion command.
- **2b** The installer also performs first-time legacy retirement, with a reviewed fingerprint of expected old content and refusal on any difference. That automates the cutover but requires ownership and content-comparison logic for installations that were never managed by this installer.

Pitfalls: Treat a broken symlink and a link to another checkout as conflicts too. Preflight all five destinations before creating or removing anything. Akrogon's printed `rm -r` advice at `src/install.ts:43` is not an ownership check and should not be copied blindly. Blepsis's cutover owns enumerated global skill copies. The framework fork owns checkout copies, downstream updater behavior, and the two framework satellite replay tests. Keep browser-profile data outside skill-copy retirement.

### 3 · Should runtime state move to a Blepsis directory or keep its existing location?

The current default is `~/.tamdoma/browser-core/runtime` (`.claude/browser-core/scripts/cdp-core.mjs:67-72`), with the profile beneath it (`:246-247`). The inspected directory has persistent profile data as well as disposable discovery records. Renaming the executable alone does not migrate either.

Research: operator · `issues/closed/browser-core-runtime/dedicated-profile/design.md:6,10,12,23,25`, read 2026-10-01 · the dedicated profile is binding, a locked or unusable profile must error, and an empty-profile fallback is foreclosed · both options retain that behavior and preserve the existing profile. better-than-training · `.claude/browser-core/scripts/cdp-core.mjs:359-390,543-560,2485-2522`, [Chromium user-data-directory documentation](https://chromium.googlesource.com/chromium/src/+/main/docs/user_data_dir.md), [Chrome remote-debugging changes](https://developer.chrome.com/blog/remote-debugging-port), and read-only runtime inventory on 2026-10-01 · pins bind to the adapter's absolute path, Chrome instances cannot share a live user-data directory, and `stop` stops tab daemons rather than Chrome · any cutover requires proven quiescence and fresh ownership metadata, even if the directory stays.

- **3a (recommended)** Fresh installs use `~/.blepsis/runtime`, with `browser-profile` beneath it. This machine gets an explicit one-time adoption of its existing runtime after the owning browser, daemons, and renders are stopped. Move the existing profile data unchanged, retain render artifacts, and regenerate transient pins, page caches, and IPC records. Refuse an occupied destination rather than merging two profiles. Keep `CDP_PROFILE_DIR` as an explicit override. The standalone tool then owns a directory matching its name without discarding existing profile data.
- **3b** Keep `~/.tamdoma/browser-core/runtime` as Blepsis's default for existing and fresh installs. This avoids moving profile data, but keeps the legacy namespace and permits old and new code to contend for the same runtime. The adapter-path change still requires a clean ownership transition.

Pitfalls: Do not copy or move a live profile, transplant an old `browser-pin.json`, rewrite its owner path to pretend adoption succeeded, or launch an empty profile if adoption fails. Socket absence does not prove Chrome stopped. Do not infer valid logins from a `Default` directory, or promise that moving profile files preserves every site's session without a same-machine probe. Preserve the loopback-only, non-default dedicated profile and the existing error behavior.

Read-only evidence, 2026-10-01: a `python3` inventory using `Path.iterdir()`, `lstat()`, and only the `profile_dir` and `adapter_path` fields from `browser-pin.json` observed 123 top-level entries: 119 `render-*` directories, `browser-profile/`, `DevToolsActivePort`, `browser-pin.json`, and `pages.json`. Runtime mode is `0700`. There are zero socket files and zero daemon-owner files. The profile contains `Default/` and entries named `SingletonLock`, `SingletonCookie`, and `SingletonSocket`. These names do not establish whether their owner is still running. The pin names:

```text
profile_dir: /home/ivan/.tamdoma/browser-core/runtime/browser-profile
adapter_path: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-content-fixes/.claude/browser-core/scripts/cdp-core.mjs
```

No cookie stores, profile contents, page URLs, debugger endpoints, or secret values were printed. No runtime commands were executed. Even the current adapter's meta commands import the engine, whose import creates the runtime directory (`browser-core.mjs:33-38`, `cdp-core.mjs:71`).

Reply `1a 2a 3a`, or numbered free-text answers.

Challenge check

The strongest objection to 3a is that a directory rename alone provides little functional value compared with leaving profile data in place. Its benefit is a standalone default and isolation from legacy installations. If preserving the existing path matters more, 3b is defensible. Vercel's copied canonical install is established practice, but would not maintain this operator's live-checkout contract. No peer draft was read.

## Fog

- **G1 · Harness discovery:** Documentation and Pi source establish support, not the outcome on these installed harnesses. Before handoff, prove fresh Claude, Codex and Pi sessions discover one Blepsis skill from the selected checkout, resolve its supporting scripts, and no longer advertise the retired global `browser-core` skill. Pi's installed `0.99.1` documentation at `/home/ivan/.local/share/mise/installs/pi/0.99.1/pi/docs/skills.md:43,59-63,85-89` documents startup discovery and reload. The inspected upstream loader may differ from that binary.
- **G2 · Other machines and local edits:** Only this machine's four global roots were inventoried. The consumer chart already owns discovering other old installations. Before deleting these two real directories, compare their contents and record any local additions. Do not expand Blepsis's installer into a scan of unrelated repositories or skill folders.
- **G3 · Runtime ownership and adoption:** Lock entries and the pin's worktree path do not prove a live owner or successful profile migration. Before handoff, establish how the old dedicated browser and any renders are stopped, then probe the selected location/ownership transition on a disposable dedicated profile. A same-machine adoption check must separately establish that the real profile remains usable. Never treat an empty replacement profile as a successful adoption.
- **G4 · Install proof:** The proposed installer and renamed executable do not exist yet. Required operation proof remains outstanding: executable-link invocation, repeat installation, conflicting directory and dangling-link refusal before mutation, and correct discovery through the four links. Use a throwaway target and record cleanup before handoff. Node `v26.8.1` is present here, but that does not verify the advertised Node 22 minimum or untested operating systems. This read-only round did not install links, alter runtime state, or launch harnesses.
