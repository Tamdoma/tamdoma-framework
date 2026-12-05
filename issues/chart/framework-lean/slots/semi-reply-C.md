# Semi-autopilot signposts reply — Slot C

Base checked: `origin/main` (`49106eb475`) and `~/.claude/settings.json`. Read-only; no paid calls.

## 1. Q2 (delegated zero-run parts)

- **Agree** with A's rule: anything a consumer can call stays and is trimmed inside; only statically unreached code goes under a git tag; N1 closes.
- **Checkable by code:** Yes — zero framework callers AND not a consumer-callable surface (blueprint under `.claude/workspaces/*/blueprints/`, extension under `.claude/extensions/`, workspace, or skill without `user-invocable: false`).
- **`meta-create-*` stay:** `.claude/skills/meta-{create-blueprint,create-extension,create-skill,update-skill-subroutines}/SKILL.md:1-14` omit `user-invocable: false` and are absent from `.claude/skills/admin-factory-update/scripts/release-build.ts:16` (`RELEASE_DROPS`), so consumers receive and can invoke them. By contrast, `.claude/workspaces/global/blueprints/fixture-extension-proof.md` + `.claude/extensions/fixture-extension-proof/` (test fixture) and `.claude/workspaces/apps/manifest.yaml` (zero blueprints) are unreached.

## 2. Q3 (context loader verification & `3a`)

- **Loader verified:** `.claude/skills/_shared/scripts/context-pages.ts:7-8` (`PAGE_SIZE = 28000`, `PAGE_COUNT = 10`); `context-build.ts:251-330` pastes principles, `kit.quickref`, `kit.contracts`, `context_loading.always.libraries`, route-subroutine mapped libraries, and the route's subroutines up front; nothing fetches later.
- **Independent rerun on `origin/main` (`dev-build-astro`, Python over `git show origin/main:...`):**
  - `SKILL.md`: **39.0 KB** (`39,960 B`); fixed part on every route: **37.7 KB** (`38,615 B` = `principles-dev.md` 2.5 KB + `kit/quickref.md` 7.9 KB + `kit/contracts.md` 19.8 KB + `libraries/astro-syntax-quickref.md` 7.5 KB).
  - Route payloads (subroutines + mapped libs, excluding fixed): `rebuild` **1.8 KB** (39.5 KB injected, 78.5 KB w/ SKILL), `finalize/forms-declaration` **4.7 KB**, `apply-change` **57.1 KB**, `page-assembly-prep` **161.9 KB** (199.6 KB injected), `default` **187.6 KB** (subs 62.3 KB + 12 whole libs 125.2 KB).
  - **What "226 KB per astro dispatch" was:** `fixed (37.7 KB) + default route (187.6 KB) = 225.3 KB` (~226 KB with headers) — the worst-case `default` injected payload alone (`264.3 KB` with `SKILL.md`), not every route (`rebuild` is 39.5 KB).
- **Pick on `3a`:** **Agree `3a` beats `3b`** (keeps route loader, prevents skipped contracts), with one refinement: keep concise rules/contracts pasted up front, but move deep reference examples out of large libraries (`default` pastes 125.2 KB of 12 whole files) to explicit on-demand paths.

## 3. Q6 (two walks at once in one repo)

- **Agree** with re-asking Q6 (`6a` rec: key new walk-control records by workspace now, still one walk at a time).
- **Where single active workspace lives:** `.spec/orchestrator/state.md` YAML frontmatter (`workspace:`), read and cached as one string in `.claude/hooks/infrastructure/paths.ts:160-185` (`rootSpecPath('orchestrator', 'state.md')` at `:166`).
- **Concrete break today:** Opening an `seo` walk overwrites `workspace: website` in `.spec/orchestrator/state.md`; the `website` agent's next Write/Edit under `.spec/workspaces/website/...` hits `.claude/hooks/validation/validate-spec-path.ts:495-502` (`workspaceNamespaceViolation`) and hard-blocks with `spec-path-cross-workspace`.

## 4. N12 (`additionalDirectories` & `#856`)

- **Verified:** `~/.claude/settings.json:75-83` lists `"/home/ivan/Work"` at `:82`.
- **Does `research-worker-commands` (`dca3cc764d`..`a68771f027`) stop cross-client reads alone? Partially:** `.claude/hooks/pretool/pretool-read.ts:77-94` (`file-read-scope-outside`) blocks `Read`/`Grep`/`Glob` outside repo root for **every** bound forked worker (note: `.claude/settings.json:129-135` omits `onFailure: block`, so crashes fail open). For `Bash`/`Monitor`, `.claude/hooks/pretool/pretool-bash-lease.ts:161-190` (`worker-command-undeclared`) applies **only** when a skill declares `worker_contract` — currently **1 skill** (`git grep worker_contract origin/main -- .claude/skills/*/SKILL.md` -> `.claude/skills/arch-discover-providers/SKILL.md:15`).
- **Does `additionalDirectories` matter when Bash can read `/home/ivan/Work`? No:** `additionalDirectories` only controls Claude Code's built-in file-tool prompts, not OS-level `Bash`.
- **Agree to drop N12:** Removing `/home/ivan/Work` does not stop non-contract Bash reads and adds friction to door sessions; broader Bash isolation requires `worker_contract` or OS sandboxing, not `~/.claude/settings.json:82`.

## 5. Open Ns (`N3`, `N6`–`N11`) — when each blocks

- **Agree** with A's framing: each N blocks only its named step when next (`issues/chart/framework-lean/forks/signposts.md` `## Needs`).
- **N3** (protection floor): blocks **immediately before `lean-check-classes` Wave 2** mixed-file cuts and **`lean-walk-control`** — the only N blocking near-term work.
- **N6** (live-effect grants + Google OAuth / Cloudflare tokens): blocks **only if a deploy/DNS/analytics/forms/DataForSEO leaf needs a live run beyond fixtures** (fixture-only proofs stay unblocked).
- **N7** (operator Chrome session): blocks **only if an IA/competition-read lane is cut**.
- **N8** (new portal API contract): blocks **only the future portal-push chart** (does not block `lean-deliverable-record` local outbox).
- **N9** (`local-landing-services/forks/mobile-reads.md`, Chrome `chrome://inspect` allow-debugging click): blocks **only resuming `local-landing-services`** (already queued after `lean-website-blueprint`).
- **N10** (`report-owner-sweep/CHART.md`, operator `/learn-issues` run): blocks **only closing `#650`** (zero leaves).
- **N11** (akrogon smaller-leaves merge + `akrogon unpause`): blocks **dispatching `lean-tests` and `lean-check-classes` handoffs** *(note: `blepsis-browser-owner`'s cookie choice already finished `2026-12-02` in `blepsis-browser-owner/forks/signposts.md` `## Needs` `N10`, so `blepsis-browser-owner` waits on zero operator Ns — only A's headless Maps read)*.

## Research (Q3: up-front vs on-demand context)

- **D. Duke Harewood**, *"Writing Skills That Load Context on Demand, Not by Default"*, AI Skill Market Blog, **2026-11-19**, `https://aiskill.market/blog/writing-skills-that-load-context-on-demand-not-by-default`:
  > "a model pays a real cost for every skill description sitting in its context window whether or not that skill gets used this turn."
  - Supports `3a` + trimming `dev-build-astro`'s 37.7 KB always-on fixed bundle and 125.2 KB whole-library pastes so unused rules stop taxing every route.
