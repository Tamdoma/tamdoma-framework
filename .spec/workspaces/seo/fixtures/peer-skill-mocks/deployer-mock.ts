#!/usr/bin/env bun

// Fixture peer contract: .claude/skills/dev-cf-pages-deploy/SKILL.md target 1.0.0

import { createHash } from "node:crypto";

interface LinkRemovalHandoff {
  readonly inputs: {
    readonly mode: "link-removal-only" | "restore-link";
    readonly site_id: string;
    readonly public_path: string;
    readonly deploy_log_path: string;
    readonly client_payload_signature?: string;
    readonly link_bearing_urls: readonly string[];
    readonly simulate_live_verify_failure?: boolean;
    readonly restore_source_path?: string;
  };
  readonly outputs: {
    readonly log_path: string;
  };
}

const handoffPath = process.argv[2];
if (handoffPath === undefined) throw new Error("handoff path required");
const handoff = JSON.parse(await Bun.file(handoffPath).text()) as LinkRemovalHandoff;
if (handoff.inputs.mode !== "link-removal-only" && handoff.inputs.mode !== "restore-link") throw new Error("invalid deployer mock mode");
const html = await Bun.file(handoff.inputs.public_path).text();
const nextHtml = handoff.inputs.mode === "restore-link"
  ? await Bun.file(handoff.inputs.restore_source_path ?? (() => { throw new Error("restore source path required"); })()).text()
  : handoff.inputs.simulate_live_verify_failure === true
    ? html
    : html.replaceAll(handoff.inputs.client_payload_signature ?? (() => { throw new Error("client payload signature required"); })(), "");
await Bun.write(handoff.inputs.public_path, nextHtml);
const signature = handoff.inputs.client_payload_signature ?? "CLIENT-LINK-SIGNATURE";
const linkRemoved = handoff.inputs.mode === "restore-link" ? false : nextHtml.includes(signature) === false;
const linkRemovedAt = linkRemoved ? new Date("2026-05-09T12:00:00.000Z").toISOString() : null;
const deployLog = {
  _schema_version: "1.0.0",
  site_id: handoff.inputs.site_id,
  mode: handoff.inputs.mode,
  link_removed: linkRemoved,
  link_removed_at: linkRemovedAt,
  deployed_tree_hash: createHash("sha256").update(nextHtml).digest("hex"),
  live_url: handoff.inputs.link_bearing_urls[0] ?? "https://example.test/",
};
await Bun.write(handoff.inputs.deploy_log_path, `${JSON.stringify(deployLog, null, 2)}\n`);
await Bun.write(handoff.outputs.log_path, `${JSON.stringify({
  site_id: handoff.inputs.site_id,
  link_removed: linkRemoved,
  link_removed_at: linkRemovedAt,
  deploy_log_path: handoff.inputs.deploy_log_path,
  mode: handoff.inputs.mode,
}, null, 2)}\n`);
