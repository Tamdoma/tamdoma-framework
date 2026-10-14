#!/usr/bin/env bun
/**
 * CLI entry for dev-render-satellite.
 *
 * Usage:
 *   bun run-sites.ts --network <id> [--sites site-1,site-2]
 *                    [--upgrade <path-to-json>] [--audit-evidence-dir <dir>]
 *                    [--frozen-time <iso>] [--dev-source]
 *
 * --dev-source renders from the source tree instead of frozen bundles and
 * writes no build record, ledger entry or audit.
 *
 * Exit 0 when every affected site renders and passes its per-site audit plus the
 * network comparison. Exit 1 otherwise; the ledger already carries the failed
 * site-render/network-build receipt.
 */

import { existsSync, readFileSync } from "node:fs";
import {
	RENDERER_VERSION,
	RenderNetworkHalt,
	renderSites,
} from "./render-sites";

interface CliArgs {
	networkId: string;
	siteIds?: string[];
	upgrade?: { to_version: string; site_ids: string[] };
	auditEvidenceDir?: string;
	frozenTimeIso?: string;
	devSource?: boolean;
	faviconReassign: string[];
}

function usage(): never {
	console.error(
		"usage: run-sites.ts --network <id> [--sites a,b] [--upgrade file.json] " +
			"[--audit-evidence-dir dir] [--frozen-time iso] [--dev-source] " +
			"[--favicon-reassign site-id ...]",
	);
	process.exit(2);
}

function parseArgs(argv: string[]): CliArgs {
	const out: CliArgs = { networkId: "", faviconReassign: [] };
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index] as string;
		const next = (): string => {
			const value = argv[index + 1];
			if (value === undefined) usage();
			index += 1;
			return value;
		};
		if (arg === "--network") out.networkId = next();
		else if (arg === "--sites")
			out.siteIds = next()
				.split(",")
				.filter((id) => id.length > 0);
		else if (arg === "--upgrade") {
			const file = next();
			if (!existsSync(file)) usage();
			const raw = JSON.parse(readFileSync(file, "utf8")) as {
				to_version?: string;
				site_ids?: string[];
			};
			if (typeof raw.to_version !== "string" || !Array.isArray(raw.site_ids))
				usage();
			out.upgrade = { to_version: raw.to_version, site_ids: raw.site_ids };
		} else if (arg === "--audit-evidence-dir") out.auditEvidenceDir = next();
		else if (arg === "--frozen-time") out.frozenTimeIso = next();
		else if (arg === "--dev-source") out.devSource = true;
		else if (arg === "--favicon-reassign") {
			const siteId = next();
			if (!out.faviconReassign.includes(siteId)) out.faviconReassign.push(siteId);
		} else usage();
	}
	if (out.networkId.length === 0) usage();
	return out;
}

async function main(): Promise<number> {
	const args = parseArgs(process.argv.slice(2));
	try {
		const summary = await renderSites(args.networkId, args.siteIds, {
			renderer_upgrade: args.upgrade,
			audit_evidence_dir: args.auditEvidenceDir,
			frozen_time_iso: args.frozenTimeIso,
			dev_source: args.devSource,
			favicon_reassign: args.faviconReassign,
		});
		console.log(
			"rendered " +
				summary.sites.length +
				" sites @ renderer " +
				RENDERER_VERSION +
				", comparison=" +
				summary.comparisonStatus +
				", report=" +
				summary.reportPath,
		);
		return 0;
	} catch (error) {
		if (error instanceof RenderNetworkHalt) {
			console.error(
				`HALT ${error.code}${error.siteId === null ? "" : ` site=${error.siteId}`}: ${error.message}`,
			);
			return 1;
		}
		throw error;
	}
}

process.exitCode = await main();
