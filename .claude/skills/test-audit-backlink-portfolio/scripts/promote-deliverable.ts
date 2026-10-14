import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  rmSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { PROMOTION_MAP } from "./verify-promotion-map";

// Promotes the nine-artifact analytical pack from a run folder to
// .spec/shared/deliverables/seo/backlink-portfolio-audit/<site_slug>/. The run
// folder is the identity-validated manifest's parent; no run_root key is read
// or written. A missing mapped source refuses before any destination change,
// and a failure after a destination change restores the prior pack from
// .staging-prior/.

class PromotionHalt extends Error {
  constructor(
    readonly code: string,
    detail: string,
  ) {
    super(`${code}: ${detail}`);
    this.name = "PromotionHalt";
  }
}

const STAGING = ".staging";
const PRIOR = ".staging-prior";

const RESOLVER = join(import.meta.dir, "resolve-run-identity.ts");

const resolveIdentity = (manifestPath: string): { site_slug: string; run_id: string } => {
  const result = spawnSync("bun", [RESOLVER, "--manifest", manifestPath], {
    encoding: "utf8",
  });
  if (result.status !== 0) {
    process.stderr.write(result.stderr ?? "");
    process.exit(1);
  }
  return JSON.parse(result.stdout) as { site_slug: string; run_id: string };
};

// Restore the pre-promotion pack: drop every target entry, copy the snapshot
// back, remove both staging dirs.
const rollback = (target: string, prior: string, staging: string): void => {
  for (const entry of readdirSync(target)) {
    if (entry !== STAGING && entry !== PRIOR) {
      rmSync(join(target, entry), { recursive: true, force: true });
    }
  }
  if (existsSync(prior)) {
    for (const entry of readdirSync(prior)) {
      cpSync(join(prior, entry), join(target, entry), { recursive: true });
    }
  }
  rmSync(staging, { recursive: true, force: true });
  rmSync(prior, { recursive: true, force: true });
};

const promote = (manifestPath: string): void => {
  const identity = resolveIdentity(manifestPath);
  const runRoot = dirname(resolve(manifestPath));
  const workspaceRoot = join(runRoot, "..", "..", "..", "..");
  const target = join(
    workspaceRoot,
    ".spec",
    "shared",
    "deliverables",
    "seo",
    "backlink-portfolio-audit",
    identity.site_slug,
  );
  const staging = join(target, STAGING);
  const prior = join(target, PRIOR);

  const missing = PROMOTION_MAP.map((entry) => entry.source).filter(
    (source) => !existsSync(join(runRoot, source)),
  );
  if (missing.length > 0) {
    throw new PromotionHalt("missing-source-artifact", missing.join(", "));
  }

  mkdirSync(target, { recursive: true });
  if (existsSync(staging) || existsSync(prior)) {
    throw new PromotionHalt("target-locked", `${staging} or ${prior} already exists`);
  }
  mkdirSync(staging, { recursive: true });
  mkdirSync(prior, { recursive: true });

  for (const entry of readdirSync(target)) {
    if (entry !== STAGING && entry !== PRIOR) {
      cpSync(join(target, entry), join(prior, entry), { recursive: true });
    }
  }
  for (const entry of PROMOTION_MAP) {
    copyFileSync(join(runRoot, entry.source), join(staging, entry.dest));
  }

  let flipping = "";
  try {
    for (const entry of PROMOTION_MAP) {
      flipping = entry.dest;
      renameSync(join(staging, entry.dest), join(target, entry.dest));
    }
    flipping = "";
    const absent = PROMOTION_MAP.map((entry) => entry.dest).filter(
      (dest) => !existsSync(join(target, dest)),
    );
    if (absent.length > 0) {
      throw new PromotionHalt("staging-incomplete", `post-flip: ${absent.join(", ")}`);
    }
    const present = readdirSync(target).filter(
      (entry) => entry !== STAGING && entry !== PRIOR,
    );
    const leaked = present.filter(
      (entry) =>
        ["disavow.txt", "disavow-tld-aggressive.txt", "disavow-cumulative.txt", "manifest.json", "raw", "analysis"].includes(entry) ||
        entry.startsWith("pass-2-note-"),
    );
    if (leaked.length > 0) {
      throw new PromotionHalt("excluded-artifact-leaked", leaked.join(", "));
    }
    // The pack is exactly the mapped set: a destination entry with no mapped
    // source (stale, hand-placed, or from a retired map) rejects the promotion
    // and rolls the destination back to its pre-promotion state.
    const mapped = new Set(PROMOTION_MAP.map((entry) => entry.dest));
    const unexpected = present.filter((entry) => !mapped.has(entry));
    if (unexpected.length > 0) {
      throw new PromotionHalt("unexpected-destination-artifact", unexpected.join(", "));
    }
  } catch (error) {
    rollback(target, prior, staging);
    if (error instanceof PromotionHalt) throw error;
    throw new PromotionHalt("flip-failed", `${flipping}: ${String(error)}`);
  }

  rmSync(staging, { recursive: true, force: true });
  rmSync(prior, { recursive: true, force: true });

  const summary = {
    site_slug: identity.site_slug,
    run_id: identity.run_id,
    target_path: target,
    artifact_count: PROMOTION_MAP.length,
    verified_at: new Date().toISOString(),
  };
  process.stdout.write(`${JSON.stringify(summary)}\n`);
};

const main = (): void => {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args[0] !== "--manifest" || args[1].startsWith("--")) {
    process.stderr.write("usage: promote-deliverable.ts --manifest <path>\n");
    process.exit(2);
  }
  try {
    promote(args[1]);
  } catch (error) {
    if (error instanceof PromotionHalt) {
      process.stderr.write(`HALT: ${error.message}\n`);
      process.exit(1);
    }
    throw error;
  }
};

main();
