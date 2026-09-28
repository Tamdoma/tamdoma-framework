# B: operator-supplied Sonnet 5.5 article

Source: Addy Osmani, [Building with Claude Sonnet 5.5](https://claude.dev/blog/building-with-claude-sonnet-5-5/), published and personally read **2026-09-28**. The web reader failed; direct HTTP retrieval succeeded and the article HTML was read. This is Anthropic developer guidance, not a local evaluation. No model trials performed.

## Article findings

Short exact excerpts below total 22 quoted words. Comparison tags distinguish workload-selection advice from measured comparisons. All refer to the linked article, read today.

| Code | Exact excerpt | Compares against | Finding |
|---|---|---|---|
| F-B1 | “30% faster” | Sonnet 5 | Not an Opus speed measurement. |
| F-B2 | “strong eye for design” | Nothing | Design capability claim, not parity evidence. |
| F-B3 | “investigation, review, drafting” | Opus 5.5 | Workload-selection table recommends Sonnet for defined, repeated tasks. Not a benchmark. |
| F-B4 | “medium” | Nothing | Claude Code default and suggested start for specified agentic work. API defaults high. |
| F-B5 | “Same as Sonnet 5” | Sonnet 5 | Tokenizer unchanged from that predecessor. |
| F-B6 | “v2.1.284” | Nothing | Claude API alias support begins at this Claude Code version. Thinking cannot be disabled there. |
| F-B7 | “refusal” | Nothing | HTTP success can contain a decline. Optional server fallback can run Sonnet 5. |
| F-B8 | “between_tools” | Sonnet 5 | API migration replaces disabled thinking; not a Claude Code thinking-off option. |
| F-B9 | “512 tokens” | Sonnet 5 | Minimum cacheable prefix falls from 1,024. |
| F-B10 | “real checks” | Nothing | Low-effort completion needs executable verification. |
| F-B11 | “append-only” | Nothing | Thinking history has model/conversation binding constraints. |

## Changes to the merged map

These are B's proposed changes. They do not create new A/C agreement tags. Earlier rebuttal issues remain unresolved unless explicitly addressed here.

### Research and live surface

| Map item | Change or explicit no change | Reason and implication |
|---|---|---|
| M1 | **No change to rates. Correct the unconditional under-50% task-saving claim.** | F-B9 adds another reason to capture actual cache behavior. The cost ceiling was already disputed by B; this article does not validate it. |
| M2 | **No change.** | F-B1 confirms the comparison baseline. No new quantified Opus-versus-Sonnet latency result. |
| M3 | **No change to quality evidence.** | F-B2 supports design trials, not guaranteed equality. It does not resolve the system-card retrieval gap or establish copy-quality parity. |
| M4 | **Add the named developer guidance as a separate source.** | F-B3 is relevant to scoped review candidates. Do not relabel vendor guidance as independent practitioner validation. |
| M5 | **Correct the default by surface; remove the double-effort-reduction inference.** | F-B4 directly contradicts an unqualified high default for this Claude Code workflow. Default differences do not establish equivalent reasoning amounts. |
| M6 | **Correct the tokenizer baseline.** | F-B5 rules out a tokenizer change from Sonnet 5. A difference from Opus 5.5 remains unestablished by this article. |
| M7 | **Narrow the unknown.** | F-B6 provides a concrete version to record during probing. Alias support does not establish auto-mode pin acceptance. That remains a real-host question. |
| M8–M15 | **No change from this article.** | It supplies no evidence about this repository's enforcement, inline lanes, pools, evidence-record checks, counts, prior locks or template scope. In particular, advertised API migration helpers do not solve our skill dispatch mechanism. |

### Classification rows

All settings below are **Sonnet trial settings**, restricted to low/medium/high. No production pin becomes approved by reading this article.

| Rows | Change or explicit no change | B recommendation and reason |
|---|---|---|
| `test-check-batch` | **Change B's keep-only classification to conditional medium trial.** | F-B3 weakens exclusion based merely on being a reviewer. Test its actual check categories against known defects and clean artifacts. Keep Opus until false-pass and false-alarm performance holds. Pool coupling still applies. |
| `test-verify` | **No effort change; stronger trial priority.** | Medium remains the proposal. Narrow cross-reference work is a better initial audit experiment than open-ended visual or strategic judgment. |
| `dev-assemble-batch`, `dev-build-astro` | **No change to B's medium trial. Reframe the disputed exclusion.** | A page-sized approved assembly task should not inherit an assumption of long-horizon complexity from the parent build. The whole parent still needs all-route evidence. |
| `design-create-design-system`, `design-create-compositions`, `design-compose-batch`, `design-shape-extraction-batch` | **No change: medium trials.** | The source strengthens eligibility, but supplies no reason to bypass provenance, coverage or rendered-quality checks. |
| `design-create-components`, `design-create-mockup`, `design-variant-batch` | **No change: high trials.** | F-B2 does not justify excluding all creative work, nor does it prove a lower effort will preserve fidelity, distinctness and polish. Keep the per-route and whole-variant-set checks. |
| `design-bootstrap-image-slots` | **No change: low trial.** | Its deterministic artifact contract, not generic design praise, supports this effort. |
| `arch-create-wireframe`, `arch-design-landing-wireframe`; `arch-template-build-batch` | **No change: high, high; medium trials respectively.** | Separate strategy and scoped template execution. The article does not settle their comparative quality. |
| `test-audit-design-impeccable`, `test-rendered-satellite-batch` | **No change: high shadow trials, Opus retained pending evidence.** | F-B3 supports testing reviewers, but their peer-relative visual judgments need seeded defects plus blind domain review. |
| `cast-draft-changelog`, `write-draft-pitch-copy`, `write-batch`, `write-satellite-batch`, `write-content` | **No change: medium trials.** | F-B4 supports a scoped agentic starting point. There is no new evidence resolving the medium/high writing split for our corpus. |
| `write-draft-landing-copy` | **No change: keep Opus/high pending a Sonnet/high comparison.** | Conversion judgment and source fidelity remain untested. |
| `write-satellite-content`, read-only satellite commands, `dev-index-urls`, `dev-render-satellite`, deterministic architecture wrappers | **No change to B's low trial preference where a model request actually occurs.** | F-B10 adds emphasis to functional verification. Inline script-only invocations cannot demonstrate model-switch savings. |
| Lifecycle/integration commands, deployment/purchase, `dev-cf-workers-setup`, `dev-lens-connector`, `cast-satellite-status-report`, `arch-discover-page-schema`, `dev-extract-batch`, `test-meta-tag-batch`, `test-schema-batch` | **No change: B's medium trials.** | The article does not establish that preserving state, identity and approval boundaries can be reduced to low effort. |
| `admin-create-resume-state`, `write-network-link-plan`, `dev-create-pitch`, and the merged “Agreed keep Opus” list | **No change: retain current production assignments.** | This source does not demonstrate parity for their complete workload. Eligibility for a future bounded trial is separate from production promotion. |

### Forks G1–G7

- **G1 — No change:** explicit per-skill model/effort/basis with Opus default. Workload-specific guidance strengthens this destination.
- **G2 — No change to zero-loss gate; strengthen evaluation coverage:** include executable completion, refusal handling, source fidelity and clean versus defective review inputs. Run the unchanged intended harness first. Do not bundle speculative prompt cleanup into the model comparison.
- **G3 — No change:** retain the existing pool for the first pilot; a second model/effort pool remains an explicit operator decision. The article cannot change frontmatter stripping or slot equality.
- **G4 — Clarify:** medium is a supported starting hypothesis for bounded agent work, not a mandatory downgrade. Keep low for proven prescribed work and high for harder candidates. The operator's high ceiling remains binding.
- **G5 — Add version/provider and actual execution coverage:** record the host version against F-B6. Probe direct forks and selected slot pairs, including auto mode. Check actual model and effort through completion. Test refusal and model substitution evidence where observable. One success establishes a smoke test, not all-path proof.
- **G6 — No change:** retain Opus template defaults. This source does not authorize agent-template cleanup.
- **G7 — No change to gated pin promotion; clarify ordering:** the required real-host operation probe belongs before handoff. Paired quality trials can then run in implementation leaves after policy decisions are settled. Compatibility/enforcement work may precede production pin changes. No broad API migration is implied.

### Risks

- **K1 — Expand:** runtime evidence must distinguish a requested Sonnet 5.5 run from any provider substitution. F-B7 does not establish whether this consumer enables such fallback; do not assume it does.
- **K2 — No change:** worker/slot routing remains a repository issue.
- **K3 — Expand:** a transport-level success is not proof of task completion. Include declines, missing executable checks and incomplete outputs in outcome classification.
- **K4 — No change:** script-backed work still needs correct arguments and boundary behavior.
- **K5 — Add measurement controls:** record cache usage, image inputs, repairs and actual runtime configuration. Do not infer relative Opus image cost from the article's comparisons with older models. Compare fixed configurations so effort changes do not confound economics.
- **K6 — No change:** coordinated enforcement and test changes remain necessary.
- **K7 — New integration risk:** F-B8/F-B11 make raw API assumptions unsafe to transfer blindly into Claude Code. Validate only interfaces the consumer actually uses. Do not add advisor tooling, thinking-mode changes, fallback or prompt rewrites solely because the article discusses them.

## Recommended answers: destination-and-gate Q1–Q5

1. **Q1 — Per-skill `{ model, effort, basis }`, Opus 5.5 default.** Reason: scoped execution and sustained judgment have different candidate boundaries.
2. **Q2 — Every moved skill and every route it runs.** Reason: a passing extraction task cannot establish preservation of a sibling creative, repair or approval route. Repeated trials need a declared corpus; one class representative is only screening.
3. **Q3 — Operator blind read for copy/design, supported by blind agent review and mechanical gates.** Reason: the operator owns the aesthetic and editorial quality bar; agent scores alone can miss a consistent loss. For non-subjective contracts, thinking-agent review plus functional evidence is appropriate.
4. **Q4 — Paired trials inside implementation leaves, before each pin is promoted.** Reason: that keeps the evidence attached to the executable change. Complete the runtime operation probe before chart handoff as required by the runtime-proof Carries; the leaf-trial choice is not a waiver.
5. **Q5 — No quality loss plus lower measured cost or time per accepted result.** Reason: a switch with equal quality but no practical benefit adds policy and routing complexity without meeting the stated motivation. Report both metrics and disclose any tradeoff; API-equivalent dollars are not automatically subscription savings.
