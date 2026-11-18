# Systems analysis — slot C

## 1. Stocks

Measured at `HEAD` (`ec13eefd10`) vs 30 days prior (`edf36f8068`, `git log -n 1 --before='2026-10-18T00:00:00'`):

- **Verification & gate stock**: `218` `package.json` scripts (`189` `test:`/`validators:`/`hooks:`, `jq '.scripts | length' package.json`), running `22` `framework:verify:cheap` checks plus `17` parallel `framework:verify:core` lanes spanning `122` `rest-a..d` scripts. `.claude/` holds `92` `verify-*.{js,ts}` scripts (`find .claude -type f \( -name 'verify-*.js' -o -name 'verify-*.ts' \) | wc -l`) and `50` gate bindings across `8` `verification-gates.json` files (`18` in `dev-build-astro`, `17` in `dev-build-emdash`).
- **Untyped / hollow test stock**: `828` tracked `*.test.{ts,js}` files (`git ls-files | grep -E '\.test\.(ts|js)$' | wc -l`); **`352` (`42.5%`)** in `.claude/hooks/tests/*.test.ts` run under zero typecheck script (#665).
- **Shadow-copy & snapshot stock**: `99` `SKILL.md` files over `564` `subroutines/*.md` files, carrying **`45` hand-kept `Key Inputs` prose tables** (`grep -l -i "key inputs" .claude/skills/*/SKILL.md | wc -l`, #667), dead `variants[].when` blocks (#666), copied role arrays (#642), parallel env templates/notes (#636–#639), and **`49` frozen satellite renderers** in `.claude/skills/dev-render-satellite/renderers/` (up from `13` thirty days ago).
- **Version-skewed consumer stock**: `28` of `43` seeds (`65%`, `grep -h "Origin repo:" issues/chart/*/INTAKE.md`) come from `9` client repos holding pre-contract state (no `build-origin.cjs` #677, no `_navigation-spec.json` #646, hand-built Astro #676, existing `public/_redirects` #675, pre-record `.spec/shared/` #684, live 15-site link plans #631, pinned renderer `1.17.3` #632).
- **Lesson & seed backlog**: `192` active bullets in `learnings/LESSONS.md` (`grep -c '^- ' learnings/LESSONS.md`, up from `159`), `209` `learnings/history/*.md` files, `881` closed leaves across `317` charts (`find issues/closed -mindepth 2 -maxdepth 2 -type d | wc -l`), and `44` newly pulled seeds (`issues/seeds/`).

## 2. Flows

- **Code & check inflow**: `3,493` commits in 30 days (`1,096` in 7 days, ~156/day; `git log --since='2026-11-10' --oneline | wc -l`). Over 30 days, `package.json` grew `209 -> 218` scripts and frozen renderers grew `+36` (~1.2 snapshots/day).
- **Lesson net inflow**: `45` new `learnings/history/*.md` files in 30 days vs `~12` retirements (`159 -> 192` active bullets; inflow is `3.7x` outflow).
- **Seed inflow vs. gate pruning**: `44` seeds arrived in ~4 days (#631–#684, ~11/day). Gate deletion happens only in episodic cleanup charts (`aef9445676` deleting Checks 10/11/12/13/24).

## 3. Reinforcing loops

- **R1 — Accreting Gate Ratchet**: Escape -> leaf adds a syntax gate or rigid test pin -> gate blocks valid builds (#642, #647, #654, #655, #660, #662, #676, #677) or **locks the bug in** (#657 Check 23 rejects switching `pageshow` from `document` to `window`; #633 `run-with-root-state-guard.test.ts` pins `--parallel`) -> operators invoke residue/workarounds -> workaround paths break (#680, #677, #651) -> more seeds -> more gates/scripts, pushing `framework:verify:core` past 22 GB RAM (#633).
- **R2 — Closed-World Brownfield Lockout**: Guards/emitters assume 100% genesis ownership -> `framework:update` ships stricter `.claude/` rules into older/hand-built client repos -> walks deadlock (#661, #676, #677, #678, #680, #684) or overwrite live files (#675 `_redirects`, #681 `_headers`) -> operators ship out-of-band (inference: leaving more state outside framework records for the next run to hit).
- **R3 — Shadow-Copy Patch Cascade**: One truth lives in multiple mirrors -> mirror drifts -> point fix patches one path (#458 `'src/data/analytics.public.json'`; #230 single run-root check) -> sibling paths fail next (#651 `_approved/` and `ui/`; #652 `seo-analysis` `manifest_path`).

## 4. Balancing loops (and failure modes)

- **B1 — Pre-merge `framework:verify`**: Blind to `352` untyped hook test files (#665), silent 0-test `bun test .claude/...` runs (#669), unrun `process.on('exit')` cleanup (#671), and leaked replay tests (#670), while exhausting client RAM when called from `write-satellite-content/SKILL.md` (`Verification` section, #633).
- **B2 — `framework:update`**: Updates `.claude/` and `.env.example` instantly while leaving consumer `astro.config.mjs`, `.spec/shared/`, and `_redirects` untouched, widening version skew (#646, #675, #676, #677, #684).
- **B3 — `LESSONS.md` -> `/learn-issues`**: Weeks-delayed; adding sync validators instead of deleting redundant mirrors (#663–#667) feeds **R1**.
- **B4 — Post-launch SEO/PSI audits**: Delayed until production and drops diagnostic signal (#679 drops LCP element/breakdown; #682 misses `[Email]` placeholders and foreign hosts; #683 misses self-linking orphans).

## 5. Root mechanisms (all 43 seeds)

1. **M1 — Split/shadow truths & dual ledgers (18 seeds)**: Duplicate prose/lists/templates (#636–#639, #642, #653, #663, #664, #666, #667, #672) and unnormalized dual state/keys (#631 double-subtracted peer anchors; #634 `_content-manifest.yaml` vs `unit-outcomes.json` hashes; #651 `_approved/` mirror; #652 overloaded `manifest_path`; #655 `fileRoute` vs `fileUrl`; #660 prose vs route tokens; #673 `/`-prefixed repo path vs POSIX path).
2. **M2 — Day-zero closed-world assumptions & missing escapes (12 seeds)**: Brownfield hostility and whole-file overwrites (#646, #662, #675, #676, #677, #681, #684) plus rigid guards/schemas lacking legal transitions (#648, #649, #661, #678, #680).
3. **M3 — Surface-syntax proxies & dropped runtime signals (7 seeds)**: Naïve source/fence/event checks (#647, #654, #657) and lossy render/audit rules (#632, #679, #682, #683).
4. **M4 — Unbounded, self-unverified test machinery (6 seeds)**: #633, #665, #668, #669, #670, #671.

## 6. Cuts and simplifications

1. **Delete `Key Inputs` prose tables (`45` `SKILL.md` files), dead `variants[].when`, and standalone `emdash-env.template` placeholder blocks (#636, #638, #639, #653, #666, #667)**. *Harder*: readers inspect subroutine frontmatter or `handoff-resolver.ts draft`/`--help`. *Catches failures*: `validate-handoff-schema.ts` and `contracts:verify`.
2. **Delete `framework:verify`/`skills:scan`/`hooks:typecheck` from all `6` consumer `SKILL.md` files (`write-satellite-content` `Verification` + `5` migration notes), drop the `--parallel` test pin, cap `framework:verify:core` concurrency, and strip tests in `createReplayConsumer` (#633, #670)**. *Harder*: consumer runs stop re-testing `.claude/` internals. *Catches failures*: `akrogon` merge runs `framework:verify`; consumer runs run `run-verification-gates.ts`.
3. **Merge `verify-nav-closure.js` reachability onto `verify-href-gate.js`'s built-HTML `<a href>` + `fileUrl` graph and cut `.navigation-closure-intent.json` catalog lists (#646, #654, #655, #662, #683)**. *Harder*: intentionally unlinked indexable pages need explicit entrypoint/`noindex` marking. *Catches failures*: BFS from `/` over non-self built links catches spec-less orphans (#646) while passing grid-linked products (#662).
4. **Split `dev-build-astro` `build-verify` into universal `dist` checks vs greenfield deliverable checks; preserve existing `_redirects` in `emit-map.ts`; emit asset `Cache-Control` in `write-policy.ts` (#675, #676, #677, #681)**. *Harder*: greenfield blueprints keep the 4 deliverables required at blueprint level. *Catches failures*: website blueprint schemas, `verify-redirect-continuity.ts`, and `verify-href-gate.js`.
5. **Cut `pre-page-gate` to component-only checks (#647)**. *Harder*: page-file checks wait until `page-assembly-finalize`. *Catches failures*: `post-build-gate` after assembly.
6. **Unify orchestrator windows & transitions (#652, #661, #678, #680, #684)**: honor open windows/`manual` deliverables for `caller=main`; trigger `unit-outcomes` only on `parallelizable` phases; advance non-parallel phases in `record-residue-acceptance.ts`; add one `reset-phase.ts` CLI. *Catches failures*: `validate-orchestrator-work.ts` window path matching.

## 7. Effect on this session

Re-cut the 9 symptom charts into **6 mechanism charts**, machinery first:
1. **`verify-and-test-bounds`**: #633, #665, #668, #669, #670, #671, #672.
2. **`orchestrator-state-and-guards`**: #652, #653, #661, #673, #678, #680, #684.
3. **`single-source-contracts`**: #636–#639, #642, #663, #664, #666, #667.
4. **`astro-dist-and-brownfield-gates`**: #646, #654, #655, #660, #662, #676, #677.
5. **`astro-assembly-and-headers`**: #647 (Checks 16/18/19 + `.page-bindings.json` only), #648, #649, #651, #657, #681.
6. **`satellite-and-seo-lanes`** (after `satellite-proxies` merges): `satellite-run-defects` (#631, #632, #634) and `technical-seo-lane` (#675, #679, #682, #683).

**Signposts questions raised**:
- **Subtraction vs. sync-checking**: When a prose/template mirror drifts (#636, #639, #662, #666, #667), delete the mirror or add another validator? *(Pick: delete the mirror wherever frontmatter/dist already holds truth.)*
- **Greenfield vs. brownfield gate split**: Split universal `dist` checks from greenfield deliverable checks (#646, #675, #676, #677, #684), or require retrofitting greenfield artifacts onto legacy/hand-built sites? *(Pick: split them.)*
