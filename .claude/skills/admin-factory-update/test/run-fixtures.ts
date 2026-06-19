#!/usr/bin/env bun

import { classifyDelta, classifyPath } from "../scripts/run-delta-scan";

let passed = 0;
const assert = (condition: boolean, message: string): void => {
  if (!condition) throw new Error(`FAIL: ${message}`);
  passed += 1;
};

// No structural delta: runtime state and source-tree changes only.
const noop = classifyDelta([".spec/workspaces/seo/orchestrator/state.md", "src/index.ts", "README.md"]);
assert(noop.structural === false, "non-structural change set is not structural");
assert(noop.schema_changed === false, "non-structural change set has no schema change");
assert(noop.classified.length === 0, "non-structural change set classifies nothing");

// Skill change is structural.
const skill = classifyDelta([".claude/skills/admin-fetchmerge/SKILL.md"]);
assert(skill.structural === true, "skill change is structural");
assert(skill.classified[0].category === "skill", "skill change classified as skill");

// Blueprint change is structural; a non-blueprint workspaces file is not.
const blueprint = classifyDelta([".claude/workspaces/website/blueprints/local-business-website.md"]);
assert(blueprint.classified[0].category === "blueprint", "blueprint change classified as blueprint");
assert(classifyPath(".claude/workspaces/seo/notes.md") === null, "non-blueprint workspaces file is not structural");

// Schema change flips schema_changed.
const schema = classifyDelta([".claude/schemas/state-workspace.schema.yaml"]);
assert(schema.structural === true, "schema change is structural");
assert(schema.schema_changed === true, "schema change sets schema_changed");

// Orchestrator file and directory both classify.
assert(classifyPath(".claude/workflow/orchestrator.md") === "orchestrator", "orchestrator.md classifies");
assert(classifyPath(".claude/workflow/orchestrator/startup.md") === "orchestrator", "orchestrator dir classifies");

// Dependency map classifies.
assert(classifyPath(".claude/workflow/skill-dependencies.yaml") === "dependency-map", "dependency map classifies");

// Windows backslash paths normalize.
const win = classifyDelta([".claude\\skills\\admin-schema-sync\\SKILL.md"]);
assert(win.classified[0].category === "skill", "backslash path normalizes and classifies");

// Mixed set: multiple categories, merge_range threaded through.
const mixed = classifyDelta(
  [".claude/skills/x/SKILL.md", ".claude/schemas/s.yaml", "docs/readme.md"],
  "aaa..bbb",
);
assert(mixed.structural === true, "mixed set is structural");
assert(mixed.schema_changed === true, "mixed set detects schema change");
assert(mixed.classified.length === 2, "mixed set classifies exactly the structural paths");
assert(mixed.merge_range === "aaa..bbb", "merge_range threaded through");

console.log(`admin-factory-update delta-scan fixtures: ${passed} assertions passed`);
