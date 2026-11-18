# Brief: final-shape check and one question, slot D

You are slot D on chart `ia-revamp`. You may challenge operator answers with a sourced argument.

## Read
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/forks/locations.md` (Taken, operator answer verbatim) and `slots/locations-merged.md`.
- `forks/page-selection.md` (Final shape S1-S18, then the P1 correction and K1-K3 lines at the end).
- Framework as needed: `.claude/skills/arch-create-ia/`, `integrations/dataforseo/commands/`, `.claude/workflow/skill-shape-contract.md`, blueprints under `.claude/workspaces/website/blueprints/`, `.claude/skills/_shared/libraries/ahrefs-client/index.ts`. Outside sources (DataForSEO docs for keyword ideas endpoints; local SEO practitioners for regional homepage targeting).

## Part 1. Proposed final shape (answer "agree" or a concrete defect)
K-a. A new smart-model skill (working name `arch-research-keywords`, `context: fork`, opus) runs before `arch-extract-competition-data`: a new thin DataForSEO keyword-ideas command at each office area (seeded with the records' services) plus the `search-volume` command; the model groups terms into one cluster per service page and picks each cluster's highest-volume term; writes the phrase file the Haiku skill reads. Haiku reads one Google page per cluster (its highest-volume term). IA then marks competitors and decides merges/pages.
K-b. Volume and keyword ideas leave the Haiku skill; it keeps phrase loading, located read, save/check, targeted.
L-a. Multi-location homepage targets "<main service> <one all-encompassing region>" (operator example "northwest new york"); offices in several states: "<main service> in <state1> and <state2>"; not expected to rank.
L-b. Hidden-address office targets the largest area or nearest metro city it belongs to; a hamlet base reads at the nearest bigger city or resident-known area ("north westchester", not "ardsley"); the operator confirms both.
L-c. Town reads get their own limit; town pages take section / feature data from their parent page's read (location or location-service page); the town read only decides whether the page exists.

## Part 2. Question
Q1. Is L-a a good idea? What region phrase do people actually search (e.g. "western new york" vs "northwest new york"; Ads volume), what does it cost if the homepage and the office pages compete, and what is the most elegant form for one-state and multi-state clients? Cite sources.
Q2. Which DataForSEO endpoint fits K-a (keywords_for_keywords, Labs keyword_ideas / related_keywords / keyword_suggestions), at what location granularity and cost, and which existing command pattern it follows.

## Rules
- No paid API calls, no browser calls. Never open any env file other than `.env.example`. Do not read files inside ~/.config/google-chrome.
- Under 600 words, numbered.

## Report
1. Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/kl-check-D.md`.
2. Then run once: `hc send t1tm "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/kl-check-D.md"`
