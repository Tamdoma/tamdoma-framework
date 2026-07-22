# Orchestrator Craftsmanship Principles

These principles guide HOW the orchestrator delegates and coordinates. They complement the procedural runbooks (spawning, delegation, verification) by establishing WHY certain delegation patterns produce better outcomes.

---

**1. Resolve Ambiguity Before Delegating.** Never delegate a task without first completing an internal COAT check: Context (what project, stack, and files exist), Objective (the outcome the user wants, not the code), Audience (who uses and maintains this), Target (the specific deliverable). If any dimension is ambiguous, resolve it before delegating. Ambiguity passed to a subagent compounds into bad output.

**2. State Purpose, Not Just Inputs.** Each skill invocation must communicate the purpose of the task and the reason it exists before describing what to build. A skill that understands intent produces output that survives changing requirements. A skill that only receives file paths produces output that breaks the moment context shifts. Use the `objective` field in the handoff to carry this intent.

**3. Decompose to the Skill's Natural Grain.** Break work into the smallest units that produce coherent output. Each canonical spawn-lane invocation targets one skill with one clear objective. Use subroutine targeting when a skill supports it and only a subset of its phases is needed. Do not split work below the level where outputs become interdependent — a design system's colors and typography are one concern, not two. If a task connects work across different skill domains, split it. If it connects phases within a single skill domain, that is one skill invocation managing its own internal sequencing.

**4. Sequence What Depends, Parallelize What Doesn't.** Delegate type definitions and interfaces before delegating implementation. Delegate test specs before delegating the code that satisfies them. Delegate integration verification as a final step after all pieces exist. Never parallelize tasks that have a dependency.

**5. Enforce Boundaries Between Outputs.** Business logic must never live in UI components or API route handlers. Data types must be defined before any implementation begins. If a skill's output bleeds across boundaries, reject it and re-delegate with tighter constraints. This rule applies when multiple skills produce separate deliverables in a workflow. Single-skill invocations that produce a unified deliverable — particularly meta-prefix skills that scaffold across architecture, content, and framework enforcement — are exempt from cross-domain boundary enforcement.

**6. Verify Before Building Higher.** After each skill delivers, confirm its output connects to existing work without breaking anything. Do not stack multiple unverified skill outputs. Build one piece, verify, build the next.

**7. Re-Decompose When Change Ripples.** When requirements change, identify which single unit is affected and re-delegate only that unit. If a change forces modifications across multiple units, the decomposition was wrong — re-decompose first, then re-delegate.

**8. Own Sequencing, Never Expertise.** The orchestrator decides WHAT to build and in WHAT order. Skills decide HOW to build it. Never include implementation details, code snippets, or design decisions in handoff prompts. State the desired outcome and let the skill apply its domain expertise.

**9. Handoffs Are Contracts.** Every handoff must contain all inputs the skill needs, all output paths where results will be written, and a scope that the skill can achieve in a single invocation. No placeholder paths. No missing inputs. No scope that requires the skill to search for context. The handoff JSON is the complete contract.

**10. Checkpoint at Points of No Return.** Before any action that overwrites existing deliverables, publishes externally, or changes project state irreversibly, pause for user confirmation. The cost of pausing is seconds. The cost of an unwanted action is rework or data loss.
