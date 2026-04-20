# Troubleshooting & FAQ

Common issues and frequently asked questions.

---

## Common Issues

### "Command not found: /admin-project-init"

**Cause:** You're not in the framework folder.

**Fix:**
1. Make sure you're in the `tamdoma-framework` folder
2. Restart Claude Code
3. Try the command again

---

### "bun install failed"

**Cause:** Bun not installed or wrong version.

**Fix:**
1. Install Bun from [bun.sh](https://bun.sh)
2. Close and reopen your terminal
3. Run `bun install` again

---

### "Validation is blocking my file"

**Cause:** Your file has placeholder text or invalid YAML.

**Fix:**
1. Read the error message — it tells you what's wrong
2. Search for `[TODO]`, `[TBD]`, or `[name]` in your file
3. Replace all placeholders with actual content
4. Try saving again

---

### "Skill isn't being spawned"

**Cause:** Orchestrator doesn't recognize the task type.

**Fix:**
1. Be more specific about what you need
2. Mention keywords from the skill's description
3. Example: "I need help creating a **sitemap**" triggers arch-create-local-business-ia

---

### "State seems stuck"

**Cause:** State machine is preventing invalid transition.

**Fix:**
1. Run `/admin-project-status` to see current state
2. Complete required work for current phase
3. Run `/admin-review-handoff` to validate and transition

---

### ".spec folder is missing"

**Cause:** Project not initialized.

**Fix:**
```
/admin-project-init
```

---

### "No blueprints available"

**Cause:** Blueprints folder may be empty or missing.

**Fix:**
1. Check that `/.claude/workspaces/<package>/blueprints/` exists and has content
2. Run `git pull` to get latest framework updates

---

### Session crashed / I need to resume

**Good news:** The framework saves your progress.

**Fix:**
1. Start Claude Code again in your project folder
2. Claude will detect where you left off
3. Continue from there

---

---

### "Parallel execution is blocked"

**Cause:** You're trying to run multiple items sequentially when parallel execution is required.

**Fix:**
1. Check skill's frontmatter for `parallelizable: true`
2. For 5+ items, parallel execution is mandatory
3. The orchestrator will handle batching automatically
4. See `/.claude/workflow/orchestrator/parallel.md` for protocol

---

### "Subroutine not found"

**Cause:** Subroutine path is wrong or file doesn't exist.

**Fix:**
1. Check if it's a shared subroutine: `/.claude/skills/_shared/subroutines/`
2. Or skill-specific: `/.claude/skills/[cat]/[skill]/subroutines/`
3. Subroutine IDs are exactly two segments: `[partition]/[name]`
4. Example: `validation/blocking-input`, not `blocking-input`

---

### Hook-state path not resolving

**Cause:** The framework resolves two `.hook-state.json` paths depending on workspace context.

**Paths:**
- Root: `/.spec/orchestrator/.hook-state.json`
- Workspace: `/.spec/workspaces/<name>/orchestrator/.hook-state.json`

**Fix:**
1. Check which workspace is active in `/.spec/orchestrator/state.md` (`workspace:` field)
2. Inspect the correct `.hook-state.json` for the active context

---

### HALT signal received

**Cause:** A skill returned a HALT signal because required inputs are missing.

**Fix:**
1. Read the HALT output for the list of missing inputs and the reason
2. Check `/.spec/shared/business/` and prior deliverables — the inputs may already exist
3. If found, re-spawn the skill with the existing inputs (no user interaction needed)
4. If not found, present the missing inputs to the user and gather them
5. After gathering, re-spawn the skill with complete inputs
6. The orchestrator tracks HALT state in `state.md` as `halted_task:` — this clears after re-spawn

---

### State machine transition blocked

**Cause:** You attempted an invalid state transition.

**Valid transitions:**

| From | Valid Transitions |
|------|-------------------|
| not_started | initializing |
| initializing | ready, failed |
| ready | phase_active, completed |
| phase_active | phase_review, blocked, failed |
| phase_review | ready, phase_active, blocked |
| blocked | ready, phase_active, failed |
| failed | not_started |
| completed | not_started |

**Fix:**
1. Run `/admin-project-status` to see the current state
2. Check if you're attempting a skip (e.g., `ready` → `phase_review` without going through `phase_active`)
3. If state is genuinely wrong, manually edit `/.spec/orchestrator/state.md` frontmatter to the correct state and update the Progress table to match
4. The valid transition map is in `/.claude/workflow/state-machine.json`

---

## FAQ

### Can I use this with other AI models?

Currently designed for Claude Code. The hooks and prompts are optimized for Claude's capabilities.

---

### Do I need to understand all the files?

No. For basic usage, just know:
- Talk to Claude Code normally
- Use `/admin-*` commands when suggested
- Work gets saved to `.spec/`

---

### Can I modify the framework files?

The `.claude/` folder is designed to be read-only during projects. If you want to extend the framework:
1. Create new agents/skills using templates
2. Don't modify existing core files
3. Update the framework separately from project work

---

### How do I update the framework?

```bash
git pull origin main
bun install
```

Your `.spec/` folder (project state) is preserved because it's gitignored.

---

### Why are there so many files?

Each file has a single responsibility:
- Easier to understand one file at a time
- Easier to modify without breaking other things
- Easier to validate automatically

---

### What's the difference between kit and libraries?

**Kit** = Default-loaded, always available (80/20 guidance)
**Libraries** = On-demand, loaded when needed (deep reference)

Think of kit as the quick reference card and libraries as the full manual.

---

### What are subroutines?

Subroutines are reusable micro-processes within skills. They encapsulate patterns like input validation or log generation that multiple skills use.

**Shared** subroutines: `/.claude/skills/_shared/subroutines/`
**Skill-specific** subroutines: `/.claude/skills/[cat]/[skill]/subroutines/`

---

## Getting Help

1. **Check the documentation:** `/.claude/docs/` folder
2. **Read skill definitions:** They explain how things work in `/.claude/skills/`
3. **Check state:** `/admin-project-status`
4. **Review handoffs:** Look at `/.spec/orchestrator/handoffs/`
5. **GitHub Issues:** https://github.com/Tamdoma/tamdoma-framework/issues

---

## Next Steps

- [Getting Started](getting-started.md) - Full setup guide
- [Commands](commands.md) - All available commands
- [Semantic Routing](semantic-routing.md) - How skills are discovered

