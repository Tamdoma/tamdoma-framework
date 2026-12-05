/**
 * technical-seo-spine test (leaf technical-seo-spine).
 *
 * Audit-side end-to-end spine for the technical-SEO audit: one recorded
 * crawl input (kit/fixtures/triage-rule-edges) runs through the real ingest
 * script (ingest-spider-findings.ts), the recorded session's triage output
 * (recordings/triage-rule-edges/01-ingest/output/remediation-plan.md) is
 * replayed beside the fresh findings, and the deterministic handoff chain —
 * runDeliverableVerification, then promoteSharedDeliverableForHandoff in
 * posttool-core.ts ordering — moves the canonical pack to
 * .spec/shared/deliverables/seo/technical-seo-audit/<slug>/ inside a temp
 * project root.
 *
 * The binding invariant between replayed plan and fresh pack: the fresh
 * findings.json carries the triage facts the recorded plan cites (the
 * /orphan/ sitemap-membership orphan fact and the desc161/desc170/desc69
 * length facts), which is what a deliberate break in crawl-finding
 * extraction turns red.
 *
 * Pure replay: no model spawn, no network (script spawns carry the
 * no-network preload), writes only under os.tmpdir.
 */
import { afterEach, describe, expect, test } from "bun:test";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { createTempProjectRoot, type TempProjectRoot } from "../../../hooks/tests/harness/temp-project-root";
import { runDeliverableVerification } from "../../../hooks/infrastructure/deliverable-verification";
import { promoteSharedDeliverableForHandoff } from "../../../hooks/infrastructure/shared-promotion";
import { invalidateCache } from "../../../hooks/infrastructure/skill-registry";
import { resetRepoRootCache, setRepoRootOverride } from "../../_shared/libraries/repo-paths";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const skillRoot = join(repoRoot, ".claude", "skills", "test-audit-technical-seo");
const INGEST = join(skillRoot, "scripts", "ingest-spider-findings.ts");
const PREPARE = join(skillRoot, "scripts", "prepare-analysis-directory.ts");
const BUNDLE = join(skillRoot, "kit", "fixtures", "triage-rule-edges");
const RECORDING = join(skillRoot, "kit", "fixtures", "recordings", "triage-rule-edges");
const NO_NETWORK = join(
  repoRoot, ".claude", "skills", "test-audit-backlink-portfolio", "test", "_helpers", "no-network.ts",
);

const SLUG = "triage-edges-ref-test";
const RUN_ID = "2026-10-21T00-00-00Z-triage-rule-edges";
const SKILL = "test-audit-technical-seo";
const DELIVERABLE_REL = `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/${SLUG}/`;
const HANDOFF_REL = ".spec/workspaces/seo/orchestrator/handoffs/analysis.json";
const LOG_REL = ".spec/workspaces/seo/logs/seo/test-audit-technical-seo/spine-analysis.md";

interface SpawnResult {
  status: number;
  stdout: string;
  stderr: string;
  wallMs: number;
}

interface RecordingMeta {
  case: string;
  capture_command: string;
  source_revision: string;
  recorded_at: string;
  launch: { model: string };
  child_pin: { model: string };
}

const projects: TempProjectRoot[] = [];
afterEach(() => {
  while (projects.length > 0) projects.pop()!.cleanup();
  // Drop the in-process root binding after the env restore: the cached root
  // must re-detect against the real checkout, not the removed temp root.
  resetRepoRootCache();
});

const makeProject = (): TempProjectRoot => {
  const project = createTempProjectRoot("technical-seo-spine-");
  projects.push(project);
  return project;
};

const runScript = (project: TempProjectRoot, args: string[]): SpawnResult => {
  const started = performance.now();
  const result = spawnSync("bun", ["--preload", NO_NETWORK, ...args], {
    cwd: project.root,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: project.root,
      TAMDOMA_TEST_SPEC_ROOT: join(project.root, ".spec"),
    },
    encoding: "utf8",
  });
  return {
    status: result.status ?? 1,
    stdout: result.stdout,
    stderr: result.stderr,
    wallMs: performance.now() - started,
  };
};

const git = (root: string, args: string[]): void => {
  const result = spawnSync("git", args, { cwd: root, stdio: "ignore" });
  if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed in ${root}`);
};

/** Stage the temp project root the hook machinery needs: git identity, the
 *  orchestrator marker, the seo workspace selection, and the real skill
 *  surface (SKILL.md + subroutine frontmatter) the route and ownership
 *  resolution read. */
const stageProject = (project: TempProjectRoot): void => {
  mkdirSync(join(project.root, ".claude", "workflow"), { recursive: true });
  writeFileSync(join(project.root, ".claude", "workflow", "orchestrator.md"), "# orchestrator\n", { encoding: "utf8" });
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
  git(project.root, ["init"]);
  git(project.root, ["config", "user.email", "spine@test"]);
  git(project.root, ["config", "user.name", "spine"]);
  invalidateCache();
};

/** Copy the recorded crawl bundle into the workspace crawl tree, the shape
 *  `seo/<site>/crawls/<run>/` the crawl phase produces. Returns the staged
 *  manifest path. */
const stageCrawl = (project: TempProjectRoot): string => {
  const crawlDir = join(project.root, "seo", SLUG, "crawls", RUN_ID);
  mkdirSync(join(project.root, "seo", SLUG, "crawls"), { recursive: true });
  cpSync(BUNDLE, crawlDir, { recursive: true });
  return join(crawlDir, "manifest.json");
};

const writeHandoffAndLog = (project: TempProjectRoot, manifestRel: string): void => {
  const handoff = {
    $schema: "handoff-v1",
    id: "technical-seo-spine-analysis",
    skill: SKILL,
    mode: "direct",
    route: "analysis",
    objective: "Run the analysis route for the staged crawl export: ingest into findings.json and triage into remediation-plan.md.",
    inputs: {
      scope: "analysis",
      manifest_path: manifestRel,
      site_slug: SLUG,
      deliverable_dir: DELIVERABLE_REL,
      findings_path: `${DELIVERABLE_REL}findings.json`,
    },
    verified_inputs: ["scope", "manifest_path", "site_slug", "deliverable_dir", "findings_path"],
    outputs: {
      deliverable_dir: DELIVERABLE_REL,
      log_path: LOG_REL,
    },
    user_confirmation: { proceed: true },
  };
  writeFileSync(join(project.root, HANDOFF_REL), `${JSON.stringify(handoff, null, 2)}\n`, "utf8");
  const logAbs = join(project.root, LOG_REL);
  mkdirSync(dirname(logAbs), { recursive: true });
  writeFileSync(logAbs, [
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
    "Ingest completed on the staged crawl export; findings and the remediation plan are written to the canonical deliverable directory.",
    "",
    "## Deliverables",
    "",
    `- ${DELIVERABLE_REL}findings.json`,
    `- ${DELIVERABLE_REL}remediation-plan.md`,
    "",
  ].join("\n"), "utf8");
};

interface SpineRun {
  ingest: SpawnResult;
  sharedRootAbs: string;
  verification: ReturnType<typeof runDeliverableVerification>;
  promotion: ReturnType<typeof promoteSharedDeliverableForHandoff>;
}

/**
 * The audit-side chain: real closeout preparation, real ingest over the
 * staged bundle, the recorded session's triage plan replayed beside the
 * fresh findings, then the real verifier-plus-promotion chain. The
 * missing-plan negative shape lives in a one-off driver (run artifact);
 * a permanent re-implementation would shadow the verifier with the test.
 */
const runSpine = (): SpineRun => {
  const project = makeProject();
  stageProject(project);
  const manifestAbs = stageCrawl(project);

  const prepare = runScript(project, [PREPARE, "--site-slug", SLUG]);
  expect(prepare.status, `prepare-analysis-directory failed: ${prepare.stderr}`).toBe(0);

  const deliverableAbs = join(project.root, ".spec", "workspaces", "seo", "deliverables", "seo", "technical-seo-audit", SLUG);
  const findingsAbs = join(deliverableAbs, "findings.json");
  const ingest = runScript(project, [INGEST, "--manifest-path", manifestAbs, "--findings-path", findingsAbs]);
  expect(ingest.status, `ingest failed: ${ingest.stderr}`).toBe(0);
  expect(existsSync(findingsAbs), "ingest writes findings.json").toBe(true);

  writeFileSync(
    join(deliverableAbs, "remediation-plan.md"),
    readFileSync(join(RECORDING, "01-ingest", "output", "remediation-plan.md"), "utf8"),
    "utf8",
  );

  writeHandoffAndLog(project, `seo/${SLUG}/crawls/${RUN_ID}/manifest.json`);

  // The verifier and promotion run in-process against the temp root. Bind
  // it explicitly: the env/cwd checkout guard treats ambient CLAUDE_PROJECT_DIR
  // pointing at one git checkout while cwd sits in another as suspect, and
  // phase-actor's own read override is the sanctioned in-process binding.
  setRepoRootOverride(project.root);

  const handoff = JSON.parse(readFileSync(join(project.root, HANDOFF_REL), "utf8")) as Record<string, unknown>;
  const verification = runDeliverableVerification(LOG_REL, handoff, SKILL);
  const promotion = verification.passed
    ? promoteSharedDeliverableForHandoff(HANDOFF_REL, LOG_REL)
    : { attempted: false, promoted: false, alreadyPromoted: false } as ReturnType<typeof promoteSharedDeliverableForHandoff>;

  return {
    ingest,
    sharedRootAbs: join(project.root, ".spec", "shared", "deliverables", "seo", "technical-seo-audit"),
    verification,
    promotion,
  };
};

describe("technical-seo spine recording provenance", () => {
  // Prevents the replay from standing on a recording nobody can trace to its
  // capture command, revision, model and date. A stamp lacking a fact fails
  // here rather than being patched.
  test("meta.json stamps model, date, commit and capture command", () => {
    const meta = JSON.parse(readFileSync(join(RECORDING, "meta.json"), "utf8")) as RecordingMeta;
    expect(meta.case).toBe("triage-rule-edges");
    expect(typeof meta.capture_command).toBe("string");
    expect(meta.capture_command).toContain("capture-page-inventory-ingest.ts");
    expect(meta.capture_command).toContain("triage-rule-edges");
    expect(meta.source_revision).toMatch(/^[0-9a-f]{40}$/);
    expect(meta.recorded_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(typeof meta.launch.model).toBe("string");
    expect(meta.launch.model.length).toBeGreaterThan(0);
    expect(typeof meta.child_pin.model).toBe("string");
    expect(meta.child_pin.model.length).toBeGreaterThan(0);
  });
});

describe("technical-seo spine (audit side)", () => {
  test("ingest plus replayed triage passes verification and promotion hands the pack to shared deliverables", () => {
    const spine = runSpine();
    // Criterion 1 wall time: recorded in this output line and the run log,
    // asserted positive only — no cap is applied.
    expect(spine.ingest.wallMs, "ingest wall time recorded").toBeGreaterThan(0);

    // The fresh findings carry the triage facts the recorded plan cites.
    // This binding is what a deliberate break in crawl-finding extraction
    // turns red (criterion 2). Read them at the promoted root: promotion
    // renames the local deliverable root wholesale, so the bytes there are
    // the fresh ingest bytes.
    const findings = JSON.parse(readFileSync(join(spine.sharedRootAbs, SLUG, "findings.json"), "utf8")) as {
      provenance: { target_host: string };
      findings: { category?: string; address?: string; evidence?: Record<string, unknown> }[];
      sitemap_membership?: { orphans?: { address: string; cause?: string }[] };
    };
    expect(findings.provenance.target_host).toBe("triage-edges.ref.test");

    const orphan = (findings.sitemap_membership?.orphans ?? []).find((entry) =>
      entry.address === "https://triage-edges.ref.test/orphan/");
    expect(orphan, "the /orphan/ sitemap-only orphan fact the recorded plan cites as A3").toBeDefined();
    expect(orphan?.cause).toBe("no_inlinks");

    for (const [slug, length] of [["desc161", 161], ["desc170", 170], ["desc69", 69]] as const) {
      const finding = findings.findings.find((f) =>
        f.category === "meta-description" && f.address === `https://triage-edges.ref.test/${slug}/`);
      expect(finding, `findings carry the meta-description fact for /${slug}/ the recorded plan cites`).toBeDefined();
      expect(
        finding?.evidence?.meta_description_1_length,
        `the /${slug}/ length fact is the raw ${length} the recorded plan classifies`,
      ).toBe(length);
    }

    // The verifier-plus-promotion chain hands the audit pack on.
    expect(
      spine.verification.passed,
      `verification must pass: ${JSON.stringify(spine.verification.failed)}`,
    ).toBe(true);
    expect(spine.promotion.promoted, `promotion must move the pack: ${spine.promotion.error ?? "no error"}`).toBe(true);

    const sharedPack = join(spine.sharedRootAbs, SLUG);
    expect(existsSync(join(sharedPack, "findings.json")), "shared pack holds findings.json").toBe(true);
    expect(existsSync(join(sharedPack, "remediation-plan.md")), "shared pack holds remediation-plan.md").toBe(true);
    expect(existsSync(join(spine.sharedRootAbs, "promotion.yaml")), "shared root holds promotion.yaml").toBe(true);

    // The promoted plan is the recorded replay, byte for byte.
    expect(readFileSync(join(sharedPack, "remediation-plan.md"), "utf8")).toBe(
      readFileSync(join(RECORDING, "01-ingest", "output", "remediation-plan.md"), "utf8"),
    );
  });
});
