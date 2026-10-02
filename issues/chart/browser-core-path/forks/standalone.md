# Standalone browser tool

## Question
Q1: What is the browser tool's new name, how is the standalone repo created from `.claude/browser-core`, and who delivers that repo?

### Carries
- adapter-source Taken (operator 2026-10-01): leave the framework, standalone open-source repo, renamed in this chart, linked into Pi, Claude and Codex skills folders from one source. Reverses L1.
- Precedent: akrogon `install` links one checkout into `~/.claude/skills`, `~/.agents/skills`, `~/.codex/skills`, `~/.pi/agent/skills`, updated with `git pull` (/home/ivan/Work/infra/akrogon/README.md:59-86).
- Handoff needs a registered destination repo (akrogon config). A new repo is not registered yet.

## Findings
Round 1: slots/standalone-A.md, slots/standalone-B.md, slots/standalone-merged.md, slots/standalone-rebuttal-B.md, slots/reshape-check-B.md.
- better-than-training · npm view and gh search repos, 2026-10-01 · surfhand, webreins, steerweb (A) and tabroam, pagetread (B) free on npm and GitHub · name shortlist.
- better-than-training · platform.claude.com skill best practices and learn.chatgpt.com build-skills, 2026-10-01 · the description drives skill selection · the name can be a brand.
- practitioner · Browserbase Stagehand rebuild post (dev.browserbase.com/blog/evolving-computer-use-with-code, 2026-09-09) and vercel-labs/agent-browser README (B) · agent browser tools own their interface and skill text independent of one harness · supports the standalone direction.
- better-than-training · repo inspection · 29 commits since a 2026-04-20 compaction, framework coupling limited to the runtime dir name and two satellite specs · extraction is small.
- Rebuttal (B): who creates the GitHub repo stays a choice. The runtime dir (`~/.tamdoma/browser-core/runtime`, holds the dedicated profile) is not settled by the rename (moved to Fog).

## Operator answers 2026-10-01 (round 1)
Verbatim: "1 - it needs to be something greek. Look at akrogon and what it means. Something that fits for the browser. Short, easy to remember, the brand must not exist. Do more research | 2b | 3 - I don't understand, please explain. elid | 4a | 5a"
- Owner: `Tamdoma` org (2b). History: fresh single first commit (4a). License: MIT (5a).
- Name: open. Greek, in akrogon's spirit, fits a browser, short, memorable, brand must not exist.
- Who builds the first version: open, explanation requested.

## Findings (name round 2)
Round: slots/name-A.md, slots/name-B.md, slots/name-merged.md, slots/name-rebuttal-B.md.
- better-than-training · Strong's G204 and Middle Liddell (Tufts), 2026-10-01 · akrogon is from ἀκρογωνιαῖος, cornerstone, inferred (the repo does not record it) · pattern: short Greek word.
- better-than-training · npm, GitHub, PyPI, crates.io, DNS and web search, 2026-10-01 · hodegon, odoplo, periegon and dromikon have no exact brand found. thyris collides with Thyris.AI · shortlist.
- better-than-training · en.wikipedia.org/wiki/Hodegon_Monastery · Hodegon "of the guides", monks who led the blind to a spring that restored sight · A recommends hodegon. B recommends odoplo.

## Operator answers 2026-10-01 (round 2)
Verbatim: "1b | 3 - isn't the global version of the skill more new and better?"
- Name: `odoplo` (ὁδός way + πλοηγός pilot). Repo `Tamdoma/odoplo`, skill name `odoplo`.
- Q3 still open (question, not a choice). Check run: the global `cdp-core.mjs` is byte-identical to the repo at 88ffd25fe (2026-09-09). The repo has 9 later commits to `.claude/browser-core/scripts` (dd6670f2d port discovery through 15e2c8d16 wheel gesture), 4 more operations (launch, emulate_media, set_script_enabled, wheel) and the dedicated profile. The global `browser-core.mjs`, `render.mjs` and SKILL.md are from 2026-07-22. The repo copy is newer.

## Operator answers 2026-10-01 (round 3)
Verbatim: "3a | let's rethink the name, I don't like it. Find something better, consult slot B as well. Soemthing that has more meaning."
- First version: agents copy the current framework version into the new repo, rename it, add an install command that links it into Claude, Codex and Pi. Operator approves creating the empty Tamdoma repo and registers it with akrogon first. The old global copies are deleted after.
- Name reopened. odoplo rejected. Wanted: Greek, more meaning, short, memorable, brand must not exist.
- Operator additions (verbatim, same day): "and is short and rememberable. It can still be greek." and "something that gives eyes to the agent. That theme"

## Findings (name round 3)
Round: slots/name2-A.md, slots/name2-B.md, slots/name2-merged.md, slots/name2-rebuttal-B.md (no disagreement).
- better-than-training · npm, GitHub repos and accounts, PyPI, crates.io, web search, 2026-10-01 · blepsis ("sight"), autoptes ("eyewitness"), oxyopes (lynx spider) have no brand found. anablepo (attendance app), ommata (Ommata Games), lynkeus (Lynkeus AI) and blepo collide · recommendation blepsis (A,B).

## Taken
Operator 2026-10-01 (verbatim): "blepsis is great, let's do it."
- Name `blepsis` (βλέψις, sight). Repo `Tamdoma/blepsis`, skill and command `blepsis`. MIT, fresh first commit.
- Agents build the first version from the current framework copy (not the older global copy). Operator prerequisites: approve creating the empty repo, register its checkout with akrogon.
- The standalone repo is its own destination: chart `blepsis-repo` (reshape-check F1, B).
