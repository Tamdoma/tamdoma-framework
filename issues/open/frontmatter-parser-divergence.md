# Seeded Issue

## User Intent Snapshot

The operator authorized a temporary validation-profile downgrade so a blocked write could proceed, then observed that the authorization had no effect and produced no diagnostic. Investigating why surfaced a broader condition: the framework declares a shared frontmatter reader mandatory, several hooks bypass it, and on a default Windows checkout the framework hands itself configuration files its own bypassing hooks cannot parse. The operator asked whether this was systemic or self-inflicted, and requested it be seeded as a portable upstream issue rather than patched locally.

## Observed Symptom

A framework-owned configuration surface carrying a valid, correctly-spelled operator directive is read by a hook, fails to parse, and the hook returns its hardcoded default. No error is raised, no warning is logged, and no diagnostic distinguishes "the operator did not set this" from "the operator set this and it could not be read." Downstream behavior proceeds under the default as though no directive had ever been written.

The parse failure is line-ending dependent. The same file content parses correctly when its line endings are LF and fails when they are CRLF, because the bypassing call sites match a frontmatter fence pattern anchored on a bare newline against un-normalized file bytes.

## Expected Behavior

Two expectations, independently violated.

First, frontmatter parsing is expected to be line-ending agnostic across every consumer. The codebase ships a shared utility whose own header states it handles CRCRLF, CRLF, CR, LF, and BOM, and instructs that all hooks import from it rather than implementing their own extraction. Consumers that follow the instruction behave correctly; the expectation is that all consumers do.

Second, a configuration directive that cannot be honored is expected to fail observably. When a hook cannot read a setting it was asked to read, it must surface that condition rather than substitute a default silently. Falling back without a diagnostic converts a parse defect into invisible behavioral drift.

## Violated Intent

The operator's intent was to change enforcement severity for a bounded window under explicit authorization. The system accepted the write, discarded the meaning, and continued enforcing at the prior severity while presenting no indication that the instruction had been dropped. The operator was left to infer from unchanged behavior that something upstream had failed, with nothing in any log pointing at the cause.

The framework's own stated intent was equally violated: a module that declares itself the single sanctioned parsing path, and instructs all hooks to use it, is bypassed by hooks in the same tree.

## Why This Is Systemic

The defect originates entirely inside framework-owned surfaces and reproduces on a default installation with no operator involvement in the causal chain.

The configuration file is not authored by the operator. A framework bootstrap routine creates it by copying a tracked template shipped with the framework. On any platform where the version-control client normalizes line endings on checkout — which is the default configuration on Windows — that template materializes with CRLF. The repository pins exactly one path to stable line endings via version-control attributes, and it is not the template. The chain is: framework template, framework copy routine, framework configuration file, framework hook that cannot parse it. Every link is shipped code.

The divergence is also demonstrably a per-call-site accident rather than a codebase-wide assumption. Roughly twenty modules import the sanctioned utility and behave correctly. A minority re-declare the fence pattern locally and match it against raw content. Within a single function in one infrastructure module, an outer fence match is written carriage-return-blind while an adjacent inner field match is written carriage-return-aware — two lines apart, opposite assumptions, no rule adjudicating between them. That is the signature of an unenforced convention, not a deliberate design.

The consequence class is broader than one setting. The bypassing call sites include severity resolution for the validation profile, tool-budget accounting, workspace sentinel resolution used for path routing, and post-tool state reconciliation. Each has its own silent-default behavior on parse failure.

## Broken Systemic Contract

A shared parsing utility is declared mandatory in its own documentation, but nothing in the codebase enforces its use, so adoption decays one hand-written regex at a time and the resulting divergence is invisible at runtime.

Two aggravating properties attach to this contract break:

- **Silent fallback.** The failure mode is a default substitution with no diagnostic. An operator directive is discarded without trace, which is materially worse than the parse failing loudly.
- **Fallback direction is enforcement-relevant.** In the validation-profile case the default restores a stricter severity than the operator selected. The failure is therefore not merely cosmetic: it silently changes which validators block, in a direction the operator did not choose and cannot observe.

## Scope Of The Problem

Confirmed by live inspection — call sites that match the frontmatter fence against un-normalized content:

- validation-profile resolution in hook infrastructure, falling back to the default profile name
- tool-budget validation
- path infrastructure, in the routine that resolves the workspace sentinel
- post-tool task handling, reading runtime state

Confirmed correct — call sites that normalize before matching, establishing that the safe pattern is already the majority behavior:

- the shared frontmatter utility itself
- state-transition validation
- phase-sequence validation
- hook state checkpointing at its primary read path

Partially traced, not asserted: a secondary fence match inside hook state checkpointing is reached through read paths that normalize elsewhere in the same module; whether every caller reaches it normalized was not fully traced.

Stated as inference rather than verified fact: files written by hooks appear to be LF because hook writes emit bare newlines, while version-controlled files materialize as CRLF on checkout. If correct, this explains why the framework otherwise operates normally on the affected platform and why the defect surfaced first on a template-derived configuration file. The runtime input origin for each bypassing call site was not individually traced, so the full blast radius is bounded below by the confirmed list and not bounded above by this seed.

Also in scope, as the second half of the contract: the silent-default behavior itself, independent of line endings. Even after normalization is applied everywhere, a hook that cannot parse a configuration surface it was asked to read should not substitute a default without surfacing the condition.

## Recommended Direction

Treat this as one contract repair with three parts, in dependency order.

**Close the parsing divergence at its source.** Route every frontmatter fence match through the sanctioned utility and remove the locally re-declared patterns. The utility already implements the correct behavior; the work is adoption, not new logic. Prefer eliminating the duplicated pattern constants outright over adding carriage-return tolerance to each copy, because tolerating carriage returns in place leaves the divergence intact and merely moves the next regression to the next hand-written copy.

**Make the convention self-enforcing.** The repository already contains a precedent for exactly this shape: a registered closure gate that prevents runtime phase reasoning from regressing to raw frontmatter parsing. Extend the same mechanism to cover frontmatter extraction generally, so a newly introduced raw fence match outside the sanctioned utility fails a check rather than silently shipping. Without this, the fix is a point repair and the contract remains unenforced.

**Replace silent fallback with an observable one.** Where a configuration surface exists but cannot be parsed, distinguish that condition from the surface being absent, and surface it. The operator-facing requirement is that a discarded directive is never indistinguishable from an unset one.

Line-ending stability of shipped template surfaces is a supporting consideration and can be addressed through repository text attributes, but it should be treated as defense in depth rather than the fix. Pinning templates narrows the trigger; it does not repair the contract, and a parser that depends on checkout configuration for correctness remains fragile.

## Acceptance Criteria

- Frontmatter extraction across the hook tree resolves identically for CRLF, CRCRLF, CR, LF, and BOM-prefixed inputs, verified against the confirmed bypassing call sites.
- No frontmatter fence pattern is declared outside the sanctioned utility; a check fails when one is reintroduced.
- A configuration surface that exists but cannot be parsed produces an observable diagnostic and is distinguishable from an absent surface.
- An operator-set validation profile written to a template-derived configuration file is honored on a default installation of the affected platform, without the operator altering local version-control settings or converting file line endings by hand.
- The partially-traced call site is either confirmed normalized on every path or converted to the sanctioned utility.

## Constraints And Exclusions

- Excluded: any change to operator-local version-control configuration. The fix belongs in the parser. A framework that requires a specific checkout setting to parse its own files has moved the defect, not removed it.
- Excluded: the one-off local line-ending conversion applied to a single configuration file during diagnosis. That was situational remediation to restore operator control in an active session and carries no systemic scope. It also must not be reverted as part of this issue without the parser repair landing first, since reverting alone re-arms the silent fallback.
- Excluded: the previously seeded defects concerning mutually unsatisfiable skill contracts. Different subsystem, different contract. These must not be merged into one issue.
- Excluded: broadening this into a general audit of validation severity policy. The profile system's design is not in question; only the fact that its configured input is silently discarded.
- Not assumed: that the four confirmed call sites are the complete set. The seed bounds the problem below, not above.

## Sanitized Evidence Summary

During a session in which an operator authorized a bounded reduction in validation strictness, the framework accepted the configuration write and continued enforcing at the prior strictness with no diagnostic. Tracing the discard showed the severity-resolution hook matching a frontmatter fence pattern against un-normalized file bytes and returning its hardcoded default when the match failed, while a shared utility shipped in the same tree — and documented in its own header as the mandatory path for all hooks — performs the identical match correctly after normalizing line endings.

The configuration file was created by a framework bootstrap routine copying a tracked framework template, and the template materializes with platform-normalized line endings under the version-control client's default configuration on the affected platform. The operator did not author or edit the file.

Inspection of the hook tree found the sanctioned utility adopted by the large majority of consumers and bypassed by a minority that re-declare the fence pattern locally, including severity resolution, tool-budget accounting, workspace sentinel resolution, and post-tool state reconciliation. One infrastructure routine matches the outer fence carriage-return-blind while matching an adjacent inner field carriage-return-aware, within the same function.

## Grounding Anchors

- .claude/hooks/infrastructure/frontmatter-utils.ts
- .claude/hooks/infrastructure/validation-profile.ts
- .claude/hooks/infrastructure/paths.ts
- .claude/hooks/infrastructure/ensure-spec-exists.ts
- .claude/hooks/infrastructure/hook-state-checkpoint.ts
- .claude/hooks/validation/validate-tool-budget.ts
- .claude/hooks/validation/validate-state-transition.ts
- .claude/hooks/validation/validate-phase-sequence.ts
- .claude/hooks/posttool/posttool-task.ts
- .claude/workflow/.spec-template/config.md
- .claude/docs/reference-index.md
- .gitattributes
- issues/config.yaml

## Doc/Code Tensions

- **The sanctioned-parser instruction is documentation, not enforcement.** The shared frontmatter utility's header states that all hooks should import from it instead of implementing their own extraction, to ensure consistent behavior. The live tree honors this in the majority of consumers and violates it in at least four, with no check detecting the violation. The instruction reads as a contract but functions as a suggestion.
- **Line-ending sensitivity is acknowledged in the reference index but applied to one surface only.** The index describes the repository text-attributes file as pinning byte-sensitive text surfaces to stable line endings, citing the issue lifecycle script origin. The shipped configuration template is equally byte-sensitive — a hook parses it — yet is not pinned. The documented concept is correct; its application is incomplete.
- **A closure-gate precedent exists for the narrower case but not the general one.** The reference index describes a registered gate preventing runtime phase reasoning from regressing to raw frontmatter parsing. The mechanism the general fix needs is therefore already proven in-repo; the tension is that it was scoped to one regression rather than to the parsing contract as a whole.
- **Terminology resolved:** the report uses *frontmatter* and *validation profile* per the codebase's own vocabulary, and *sanctioned utility* / *bypassing call site* as descriptive terms introduced here, since the codebase names the contract only in prose within a module header and provides no term for its violation.
