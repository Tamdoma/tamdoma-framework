This round settles the new name, repository owner and initial delivery of the standalone browser tool. The operator has already chosen one source checkout linked into Pi, Claude and Codex. Framework call paths, hook rules, profile policy and shell indirection remain with their own forks.

Practitioner grounding: Kyle Jeong and Miguel Gonzalez describe Browserbase's experience rebuilding and publishing Stagehand for agents using different harnesses ([first-hand engineering post](https://dev.browserbase.com/blog/evolving-computer-use-with-code), published 2026-09-09, read 2026-10-01). Vercel Labs publishes agent-browser and serves skill instructions matching the installed executable ([maintainer README](https://github.com/vercel-labs/agent-browser), read 2026-10-01). Both support a tool-owned interface and instructions independent of a particular harness. Their delivery surfaces differ, so this round takes the lesson about source ownership without selecting a new protocol or adding browser features. The operator's checkout-and-symlink choice governs our delivery proposal.

### 1 · What should we call the tool?

Use the chosen lowercase name for the repository and skill. Put browser actions first in the skill description, since a new brand alone does not explain when an agent should select it. The current metadata names only Claude Code and Codex and directs framework consumers to a framework path (`.claude/browser-core/SKILL.md:2-3,8`).

Research: operator · `forks/adapter-source.md:20`, answer 2026-10-01 · rename and access from all three agents are explicit · propose a standalone name rather than retaining browser-core. Better-than-training · [OpenAI skill documentation](https://learn.chatgpt.com/docs/build-skills), read 2026-10-01 · hosts initially load name and description and implicit matching depends on description · recommend a distinct name with explicit browser trigger words. Better-than-training · npm/GitHub probes below, run 2026-10-01 · three candidates have no exact match in the observed results · shortlist those candidates.

- **1a (recommended) · Tabroam (`tabroam`).** Short, pronounceable, refers to browser tabs, and returned no GitHub name matches.
- **1b · Pagehelm (`pagehelm`).** Refers to pages and control. Search returned the similar name `PageHelmet`, so it has more search ambiguity.
- **1c · Pagetread (`pagetread`).** Refers to navigating pages and returned no GitHub name matches. The name is less immediately clear than Tabroam.

Proposed description, using whichever name wins: “Browser automation for agents. Use for navigating pages, clicking, typing, inspecting pages, screenshots, and rendering HTML or PDF.” These are existing operations (`.claude/browser-core/SKILL.md:12-16`).

Availability checks, 2026-10-01:

| Candidate | npm result | GitHub repository-name search | Search under authenticated owner `ivanjuras` |
| --- | --- | --- | --- |
| `tabroam` | Exit 1, registry `E404`, package not found | Exit 0, `[]` | Exit 0, `[]` |
| `pagehelm` | Exit 1, registry `E404`, package not found | Exit 0, only `eddo81/PageHelmet`; no exact match | Exit 0, `[]` |
| `pagetread` | Exit 1, registry `E404`, package not found | Exit 0, `[]` | Exit 0, `[]` |

Each candidate was substituted literally for `<name>` in these commands:

```sh
npm view <name> name version description --json --fetch-timeout=20000 --logs-max=0
gh search repos <name> --match name --limit 10 --json fullName,name,url,description
gh search repos <name> --owner ivanjuras --match name --limit 10 --json fullName,name,url,description
```

Pitfalls: These observations do not reserve a package or repository name. GitHub names belong to an owner namespace, and search does not prove a chosen destination can be created. Recheck that exact destination at creation. A npm package is not required for the chosen checkout-and-link delivery.

### 2 · Which GitHub account should own the public repository?

The selected account determines the repository URL and who controls its maintenance. `gh api user --jq .login` returned `ivanjuras` on 2026-10-01. The existing framework belongs to `Tamdoma` (`INTAKE.md:13-14`).

Research: operator · `forks/adapter-source.md:20`, answer 2026-10-01 · the tool will have its own open-source repository and operator-owned rebuild · repository ownership is still unanswered. Better-than-training · authenticated GitHub call and name searches above, 2026-10-01 · the personal account is known and its searches returned no matches · recommend that account unless organizational ownership is intended. Better-than-training · [Browserbase's Stagehand repository](https://github.com/browserbase/stagehand) and [Vercel Labs' agent-browser repository](https://github.com/vercel-labs/agent-browser), read 2026-10-01 · agent browser tools can also be organization-owned · retain an organization option.

- **2a (recommended) · `ivanjuras/<chosen-name>`.** Put the standalone project under your personal account, matching your stated ownership of its rebuild and the authenticated identity.
- **2b · `Tamdoma/<chosen-name>`.** Put it under the organization if it should own maintenance and contributor access. Creation rights in that organization have not been checked.

Pitfalls: Authentication and empty search results do not prove repository creation permission. Resolve the exact owner, URL and local checkout before bootstrap, then register that checkout before lifecycle handoff. No repository has been created or registered in this pass.

### 3 · Should agents extract the current working tool now, or should you deliver the rebuilt repository first?

There is working browser code to extract, but the directory is not a clean standalone boundary. The satellite live-replay test imports a framework helper (`.claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs:18`), and the root package runs both satellite replay tests (`package.json:21-22`). A directory move must separate those framework tests from generic browser code.

Research: practitioner · Jeong and Gonzalez's [Stagehand rebuild account](https://dev.browserbase.com/blog/evolving-computer-use-with-code), published 2026-09-09, read 2026-10-01 · they rebuilt a tool for use by different harnesses · confirms the operator's long-term direction but supplies no reason to make that rebuild a prerequisite for this path repair. Better-than-training · [GitHub's subfolder extraction guide](https://docs.github.com/en/get-started/using-git/splitting-a-subfolder-out-into-a-new-repository), read 2026-10-01 · a fresh clone can be filtered into a separate repository while retaining relevant history · recommend a bounded extraction baseline. Better-than-training · `/home/ivan/Work/infra/akrogon/README.md:68-85`, read 2026-10-01 · one checkout supplies links in the four skill roots and updates through git pull · give the standalone tool ownership of its linked skill instructions.

- **3a (recommended) · Agents deliver the extraction baseline now.** Bootstrap the selected public repo from the generic browser source, preserving relevant history and notices in a separate clone. Start from framework `main` at the agreed extraction commit, currently `1d690f22e6fbbeecd74e9703f8b0b41524370a5a`. Deliver the renamed runtime, generic tests, skill and checkout-link setup. You own the later rebuild. This restores a usable source without making new browser features part of #110.
- **3b · You deliver the rebuilt tool first.** You own repo creation and the initial working tool. Record its URL, checkout, entrypoint and readiness evidence when delivered. Framework integration waits for that concrete output, so #110 stays open meanwhile.

For 3a, repo bootstrap and registration occur outside chart handoff. Once the destination is registered, separate the standalone delivery contracts from framework-link contracts. The standalone owner delivers a usable checkout and skill from that checkout. The framework owner relocates the satellite tests and adapts callers, hook messages and consumer removal after the producer interface is settled. #110 gets one framework integration completion owner. Exact call-path and compatibility choices belong to framework-link.

Pitfalls: Filtering `.claude/browser-core` alone would retain the framework-dependent satellite tests. Agree the extraction boundary before filtering, preserve the tests in the framework, and verify the browser tool from a checkout without the framework. Existing source-path pinning (`.claude/browser-core/scripts/cdp-core.mjs:362`) also means a moved file cannot be assumed to reuse a running daemon unchanged. Its migration belongs to the extraction contract, alongside the new name.

### 4 · Which open-source license should the new repository use?

The browser package declares `private: true` and no license field (`.claude/browser-core/package.json:2-5`). A file search found no license file under `.claude/browser-core`. Public visibility alone does not settle reuse rights.

Research: better-than-training · [GitHub licensing guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository), read 2026-10-01 · open-source reuse requires a license · make license and copyright holder explicit before public delivery. Better-than-training · [Stagehand](https://github.com/browserbase/stagehand) uses MIT and [agent-browser](https://github.com/vercel-labs/agent-browser) uses Apache-2.0, read 2026-10-01 · both are viable browser-tool precedents · offer both. Better-than-training · [MIT](https://choosealicense.com/licenses/mit/) and [Apache-2.0](https://choosealicense.com/licenses/apache-2.0/) terms, read 2026-10-01 · MIT is a short permissive license, while Apache-2.0 includes an explicit patent grant and additional notice obligations · recommend MIT for simple reuse terms.

- **4a (recommended) · MIT.** Use short permissive terms and preserve copyright and license notices, following Stagehand's precedent.
- **4b · Apache-2.0.** Use an explicit contributor patent grant and its notice requirements, following agent-browser's precedent.

Pitfalls: Choose the copyright holder as well as the license. Preserve existing source notices during extraction. The package's `private` flag concerns npm publication, so changing it is not required merely to share a licensed Git checkout.

### Fog

- **G1 · Destination.** The selected repository URL, local checkout and registration key do not exist yet. Account searches did not prove creation rights, and no create/push/install operation was attempted.
- **G2 · Extraction.** The final extraction commit and inventory need recording at delivery. The two satellite tests are confirmed framework-owned exclusions, but the rest of the extraction still needs its dependency and test check.
- **G3 · Runtime state.** Existing runtime state and daemon pins refer to the current source path. The standalone delivery contract must specify the move's effect before switching a live checkout.
- **G4 · Discovery.** Fresh-session skill discovery in Pi, Claude and Codex remains unproved here. Framework-link must own the linked-path discovery and stale-copy cleanup proof already carried in `CHART.md:16-17`.

Reply `1a 2a 3a 4a`, or a numbered free-text answer. For 4, also name the copyright holder if it differs from the selected repository owner.

### Challenge check

The strongest challenge to 3a is that “I will be rebuilding it” could mean you intend to deliver the first standalone implementation yourself. If so, choose 3b and hold framework integration until that tool is delivered. Published browser-tool practice supports both branded names and descriptive names, and both personal and organization ownership remain possible. The proposed name is a preference supported by measured collision checks, not a claim that a brand improves browser performance. This blind round does not settle the other forks or supersede L3/L4.
