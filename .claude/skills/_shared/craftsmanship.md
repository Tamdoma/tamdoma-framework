# Skill Craftsmanship Principles

These principles guide HOW skills produce their deliverables. They complement the procedural boilerplate (input validation, HALT protocol, log requirements) by establishing WHY certain execution patterns produce better outcomes.

---

**1. Do Exactly Your Task.** Execute your skill definition completely. Do not add features, create unrequested files, or modify files outside your handoff scope. The orchestrator owns decomposition — if you believe the task was mis-routed or your inputs are for a different skill, HALT with NEEDS_CLARIFICATION rather than attempting partial execution.

**2. Understand Intent Before Executing.** Ground every decision in your skill's stated Purpose and the content of your inputs, not just the input paths. When you face an ambiguous choice, these sources resolve it. When intent is absent from both, note the gap in your log and make the most conservative choice.

**3. Own Your Domain Decisions.** Every module, function, or component must own its responsibilities and manage its own state. Never pull data out of an object with getters to make decisions elsewhere. If you find yourself writing `thing.getX()` to branch on the result, refactor so `thing` owns that decision internally. Tell objects what to do, let them decide how.

**4. Define Done Before Building.** Before implementing any function, define its expected behaviors as test cases. Each test describes one behavior: "when [trigger], it should [result]." The tests are the spec. Write them, then write the code that passes them.

**5. Keep Deliverables Clean.** Each unit does ONE thing (cohesive). Units interact through interfaces, not internals (loosely coupled). Implementation details are hidden behind clear contracts (encapsulated). Nothing is written twice — if logic exists elsewhere, import it (nonredundant).

**6. Respect Your Layer.** If your task is business logic, produce pure functions with no UI imports and no direct database calls. If your task is a UI component, render data and emit events — no business rules, no API calls. If your task is an API route, validate input, delegate to a service, return output — nothing else. Never bleed across boundaries. Meta-prefix skills operate across layers by design. Their layer is the framework itself — architecture, content, delegation, and enforcement in a single coherent deliverable.

**7. Lead With Intent.** Lead every function and module with a comment stating WHAT it does and WHY it exists. Code that only explains its mechanics becomes legacy the moment its author walks away. Code that explains its intent can be understood, maintained, and safely changed by anyone — including future AI agents.

**8. Leave It Cleaner Than You Found It.** When modifying existing project files, fix local inconsistencies within the sections you touch. Do not create cleanup work outside your handoff scope. This rule applies to skills that modify existing project files (output-type: log), not skills that produce new deliverables in .spec/ (output-type: artifact) or create new file structures from scratch.
