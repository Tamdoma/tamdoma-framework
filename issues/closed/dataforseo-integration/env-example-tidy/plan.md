# Plan: env-example-tidy

Slot A plan.synthesis, 2026-11-14. Rewrites root `.env.example` comments and layout only.
Base `AKROGON_BASE` = 41db52824a; worktree HEAD is on main (`git diff origin/main...HEAD` empty).
The base already holds the verbatim DataForSEO block (prerequisite `dataforseo-commands` landed),
so design item 3(b) reads "sorted key list equals the base's" per the design's own exclusion note.

## Decisions

- D1: Single rewrite of `.env.example` in one commit. Owned surface is comments, blank lines,
  and layout only: 28 keys stay, all values stay empty, no code or config elsewhere touched.
- D2: EmDash section = one heading, two comment-labelled groups. Label lines `# Agency values:`
  and `# Per client site:` are labels, not scope lines; only Formspark carries a scope line
  ("filled per client") under its heading because all three keys share it. The `<LABEL>_` note
  is kept once, under `# Agency values:` (the first section it covers). The optional-extension
  fact ("needed only when a client site accepts the EmDash extension") stays as a comment.
- D3: Comment shape is `<What it is>: <where to get it>.` as first sentence; warnings and rules
  as following sentences. For OpenAI and PageSpeed the base comment has no where-to-get fact;
  the where is completed factually (Google Cloud console, platform.openai.com) rather than
  fabricating a click-path, and the ledger row records this as a completed where.
- D4: Scope phrases stay on the key that states them: "one app per client site" on the GitHub
  OAuth comment; "one per agency" stays in each agency comment. "PROD" lives in the key names
  (Lens, Portal); no "prod profile" wording anywhere.
- D5: Removal list applied verbatim to the base text: `integrations/*/config.yaml` headings,
  "prod profile", "secret-env literals", "framework-default secrets", `settings.project_id_env`
  and `settings.*_env` tags, "consumed command-locally", "via session exchange", and
  `photo-generate.ts`. Every other fact stays.
- D6: One-off proof script `envtidy-proof.ts` (already written at `/tmp/envtidy-proof.ts`,
  kept outside the worktree; it is never committed and is deleted before the leaf ends).
  It does two jobs: `structure` = every scriptable C1/C2 condition + verbatim DataForSEO
  block; `literals` = C4 extraction from both files (backticked spans, bare domains,
  path/filename tokens, digits, `<WORD>_` and `X_...` prefixes; punctuation and arrows
  skipped). Both modes ran red at planning (below).
- D7: The DataForSEO block is copied byte-for-byte from design item 6; the script asserts
  verbatim equality so no drift can be introduced.
- D8: Report ledger granularity = one row per fact-bearing comment line or heading, plus
  split rows where one line mixes a kept fact and a removed fragment (L48 project id,
  L50-52 partner key, L98-99 ElevenLabs). Rows cite base line number, fact, new line or
  "removed" + removal-list reason.

## Read-first paths

- `.env.example` (worktree base) — the file rewritten.
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`
  lines 59-80, 207-212 — `KEY=` parsing rules and drift check.
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
  lines 60-71 — declared-name coverage expectations.
- `.claude/skills/admin-factory-update/test/replay-consumer.ts` lines 290-292 —
  `.env.example` ships in the release; no code reads comments.
- `.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts` lines 9-12 —
  verified: claim writes `EMDASH_TOKEN` (and `EMDASH_ADMIN_PASSKEY`) to the client env file.
- `.claude/docs/secret-env-operator-setup.md` — the setup guide the top note points at.
- `integrations/lens/README.md`, `integrations/seo-spider/docs/vps-setup.md` — kept pointers.

## Interfaces

- `bun run validators:verify-secret-env-index` — existing checker, already green on base
  (run envtidy-validator-base, exit 0). Re-ran green on the new file.
- `envtidy-proof.ts structure <file>` and `envtidy-proof.ts literals <base> <new>` —
  one-off, `/tmp`, uncommitted.

## Waves

Serial-solo: the leaf is one unit — rewrite `.env.example` — and every wave holds one unit.
A implements the plan itself; no workers.

- U1: Rewrite `.env.example` (sections, comments, blanks, EMDASH_TOKEN comment, removal
  list, DataForSEO slot). Proof: validator + structure + literals + key-equality below.
  Docs affected: none (`.env.example` is the file itself; no agent or human doc reads it).

## Criterion proofs and red demonstrations

Red shown at planning, per skill rule; `plan.synthesis` runs no green compare (new file does
not exist yet). Kept logs: `akrogon log` the `check <name>` paths below.

- C1 (layout/comment rules) — proof: `bun /tmp/envtidy-proof.ts structure .env.example`
  after rewrite. Red evidence: run `envtidy-structure-base` (exit 1, 57 failures) shows the
  checker fires on base for: top note missing, heading shape, section order, double blanks,
  comment-shape, `>` joiner, removal list, ≥100 cols, EMDASH_TOKEN comment, DataForSEO
  block. Mutation reds: key with no comment (m1, "key must have a comment"), ` -> ` spacing
  (m6), valued key (m3), trailing comment on `KEY=` (m4, malformed line; the validator would
  silently accept `KEY= # comment` by stripping `= ` — script flags it). Size: seconds.
  Rerun trigger: `.env.example` diff.
- C2 (EMDASH_TOKEN comment) — same structure run; base red shown above ("must be
  '# Site admin API token: written by the launch setup claim.'"). Verified against
  setup-claim.playwright.ts:9-12.
- C3 (key set + validator) — proofs: `bun run validators:verify-secret-env-index` (green on
  base, must stay green) and `diff <(grep -oE '^[A-Z][A-Z0-9_]*=' .env.example | sort)
  <(same on a copy of base)`. Red evidence: `envtidy-keys-red` (exit 1, MONKEY_INDEXER
  missing). The validator's drift check independently proves declared-name equality.
  Size: seconds. Rerun: `.env.example` diff.
- C4 (literal compare) — proof: `bun /tmp/envtidy-proof.ts literals <base-copy> .env.example`
  listing MISSING/ADDED; every MISSING either absent or a removal-list item named in the
  report. Red evidence: `envtidy-literals-red` (exit 1, MISSING `30` after mutating
  "30-day"). Size: seconds. Rerun: `.env.example` diff. Script deleted before leaf end.
- C5 (per-fact ledger) — report artifact in `implementation/report.md`; no command.
  Traced: covered by D8 + B's row-by-row read.

## Condition trace (decisions vs done-criterion conditions)

- C1 conditions the rewrite can break: 13-section order (D1/D5 heading writes — case: order
  assert, red on base); heading name purity (D5 — case: name regex, red on base); comment
  directly above key (D1 — case: m1); ` -> ` spaced only (D1/D3 — case: m2 `>`, m6 unspaced);
  single blank lines, none inside entry (D1 — case: base double-blanks + comment-above rule);
  <100 cols (D3 wraps — case: base L11/L53); removal items (D5 — case: base removals); comment
  shape first sentence (D3 — case: base first-sentence failures); no blank inside entry —
  traced to comment-above rule; no config paths/source names in comments (D5 — removal
  patterns incl. `.claude/` allowlist and `*.ts`, red on base); DataForSEO verbatim (D7 —
  verbatim assert, red on base); EmDash two groups + `<LABEL>_` once + Formspark scope line
  only (D2 — traced: label lines are the only non-key comment blocks; ledger covers the
  `<LABEL>_` note placement; not scriptable, B reads it).
- C2: D1 must write the exact line — case: verbatim assert, red on base.
- C3: D1 must keep all 28 `KEY=` empty — case: key-diff (m5), malformed-line rule (m3/m4),
  validator re-run.
- C4: D1/D5 must preserve every kept literal — case: literals compare (envtidy-literals-red).
- C5: report completeness — traced, not scriptable.

## Grants and count lines

`akrogon status` lists no grants, no env_names, no `Missing:` lines; this leaf uses no paid
or live operation, no env file is read. No count lines required (zero launches).

## Notes for review

- Design vs brief: none in conflict; design's exclusion notes applied (3(b) reads against
  base; item 8 already filed #636-#639).
- D3 completes two missing "where" facts (OpenAI, PageSpeed) rather than leaving the comment
  shape unachievable; both are factual console locations, recorded in the ledger.
- `# Per client site:` group label is a label, not a scope line; the design allows labelled
  groups inside the EmDash section.
