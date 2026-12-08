/**
 * One-off criterion 2b driver for leaf technical-seo-spine (D8, D5: no
 * permanent negative case). Runs the same audit-side chain as the spine
 * test — real closeout preparation, real ingest, real verifier-plus-promotion
 * — with the recorded remediation-plan.md replay suppressed. Prints a JSON
 * verdict: verification must fail naming remediation-plan.md and no
 * promotion may run (shared root absent).
 *
 * Usage: bun missing-plan-driver.ts   (paths below pin the leaf worktree;
 * re-point repoRoot when re-running after the leaf merges)
 *
 * Evidence: check-spine-missing-plan-2-1796501821474-701607.log (exit 0).
 */
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { createTempProjectRoot } from "/home/ivan/.akrogon/worktrees/framework/technical-seo-spine/.claude/hooks/tests/harness/temp-project-root";
import { runDeliverableVerification } from "/home/ivan/.akrogon/worktrees/framework/technical-seo-spine/.claude/hooks/infrastructure/deliverable-verification";
import { invalidateCache } from "/home/ivan/.akrogon/worktrees/framework/technical-seo-spine/.claude/hooks/infrastructure/skill-registry";
import { setRepoRootOverride } from "/home/ivan/.akrogon/worktrees/framework/technical-seo-spine/.claude/skills/_shared/libraries/repo-paths";

const repoRoot = "/home/ivan/.akrogon/worktrees/framework/technical-seo-spine";
const skillRoot = join(repoRoot, ".claude", "skills", "test-audit-technical-seo");
const INGEST = join(skillRoot, "scripts", "ingest-spider-findings.ts");
const PREPARE = join(skillRoot, "scripts", "prepare-analysis-directory.ts");
const BUNDLE = join(skillRoot, "kit", "fixtures", "triage-rule-edges");
const NO_NETWORK = join(repoRoot, ".claude", "skills", "test-audit-backlink-portfolio", "test", "_helpers", "no-network.ts");

const SLUG = "triage-edges-ref-test";
const RUN_ID = "2026-10-21T00-00-00Z-triage-rule-edges";
const SKILL = "test-audit-technical-seo";
const DELIVERABLE_REL = `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/${SLUG}/`;
const HANDOFF_REL = ".spec/workspaces/seo/orchestrator/handoffs/analysis.json";
const LOG_REL = ".spec/workspaces/seo/logs/seo/test-audit-technical-seo/spine-analysis.md";

const fail = (msg: string): never => {
  console.error(`missing-plan driver: ${msg}`);
  process.exit(2);
};

const project = createTempProjectRoot("technical-seo-spine-missing-plan-");

const git = (args: string[]): void => {
  const result = spawnSync("git", args, { cwd: project.root, stdio: "ignore" });
  if (result.status !== 0) fail(`git ${args.join(" ")} failed`);
};

mkdirSync(join(project.root, ".claude", "workflow"), { recursive: true });
writeFileSync(join(project.root, ".claude", "workflow", "orchestrator.md"), "# orchestrator\n", "utf8");
cpSync(join(skillRoot, "SKILL.md"), join(project.root, ".claude", "skills", SKILL, "SKILL.md"));
cpSync(join(skillRoot, "subroutines"), join(project.root, ".claude", "skills", SKILL, "subroutines"), { recursive: true });
mkdirSync(join(project.root, ".spec", "orchestrator"), { recursive: true });
writeFileSync(join(project.root, ".spec", "orchestrator", "state.md"), "---\nworkspace: seo\n---\n", "utf8");
mkdirSync(join(project.root, ".spec", "workspaces", "seo", "orchestrator", "handoffs"), { recursive: true });
writeFileSync(
  join(project.root, ".spec", "workspaces", "seo", "orchestrator", "state.md"),
  "---\nmode: blueprint\nblueprint: technical-seo-audit\nphase: seo-analysis\n---\n",
  "utf8",
);
git(["init"]);
git(["config", "user.email", "spine@test"]);
git(["config", "user.name", "spine"]);
invalidateCache();

const crawlDir = join(project.root, "seo", SLUG, "crawls", RUN_ID);
mkdirSync(join(project.root, "seo", SLUG, "crawls"), { recursive: true });
cpSync(BUNDLE, crawlDir, { recursive: true });
const manifestAbs = join(crawlDir, "manifest.json");

const runScript = (args: string[]): { status: number; stderr: string } => {
  const result = spawnSync("bun", ["--preload", NO_NETWORK, ...args], {
    cwd: project.root,
    env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: join(project.root, ".spec") },
    encoding: "utf8",
  });
  return { status: result.status ?? 1, stderr: result.stderr };
};

const prepare = runScript([PREPARE, "--site-slug", SLUG]);
if (prepare.status !== 0) fail(`prepare failed: ${prepare.stderr}`);

const deliverableAbs = join(project.root, ".spec", "workspaces", "seo", "deliverables", "seo", "technical-seo-audit", SLUG);
const findingsAbs = join(deliverableAbs, "findings.json");
const ingest = runScript([INGEST, "--manifest-path", manifestAbs, "--findings-path", findingsAbs]);
if (ingest.status !== 0) fail(`ingest failed: ${ingest.stderr}`);
if (!existsSync(findingsAbs)) fail("ingest did not write findings.json");

// D8: the recorded remediation-plan.md replay is suppressed here — ingest
// green, findings present, the chain must stop the pack.

const handoff = {
  $schema: "handoff-v1",
  id: "technical-seo-spine-analysis-missing-plan",
  skill: SKILL,
  mode: "direct",
  route: "analysis",
  objective: "Run the analysis route for the staged crawl export.",
  inputs: {
    scope: "analysis",
    manifest_path: `seo/${SLUG}/crawls/${RUN_ID}/manifest.json`,
    site_slug: SLUG,
    deliverable_dir: DELIVERABLE_REL,
    findings_path: `${DELIVERABLE_REL}findings.json`,
  },
  verified_inputs: ["scope", "manifest_path", "site_slug", "deliverable_dir", "findings_path"],
  outputs: { deliverable_dir: DELIVERABLE_REL, log_path: LOG_REL },
  user_confirmation: { proceed: true },
};
writeFileSync(join(project.root, HANDOFF_REL), `${JSON.stringify(handoff, null, 2)}\n`, "utf8");
mkdirSync(join(project.root, ".spec", "workspaces", "seo", "logs", "seo", SKILL), { recursive: true });
writeFileSync(join(project.root, LOG_REL), [
  "---",
  `skill: ${SKILL}`,
  "result: DONE",
  "coverage: complete",
  "units: []",
  "inventory: []",
  "---",
  "",
  "# Analysis execution log",
  "",
  "## Summary",
  "",
  "Ingest completed on the staged crawl export.",
  "",
].join("\n"), "utf8");

setRepoRootOverride(project.root);
const verification = runDeliverableVerification(LOG_REL, handoff, SKILL);
const collapse = (p: string): string => p.replace(/\/+/g, "/").replace(/\/$/, "");
const planObligation = collapse(`${DELIVERABLE_REL}remediation-plan.md`);
const namesPlan = verification.failed.some((failure) => collapse(failure.path) === planObligation);
const sharedRootAbs = join(project.root, ".spec", "shared", "deliverables", "seo", "technical-seo-audit");
const verdict = {
  ingest_green: true,
  findings_present: existsSync(findingsAbs),
  verification_passed: verification.passed,
  verification_names_remediation_plan: namesPlan,
  failed_paths: verification.failed.map((failure) => failure.path),
  shared_root_absent: !existsSync(sharedRootAbs),
};
console.log(JSON.stringify(verdict, null, 2));
project.cleanup();
if (verdict.verification_passed || !verdict.verification_names_remediation_plan || !verdict.shared_root_absent) {
  fail("the chain did not stop the pack as the criterion requires");
}
console.log("missing-plan negative proof: chain stopped the pack naming remediation-plan.md, shared root absent");
