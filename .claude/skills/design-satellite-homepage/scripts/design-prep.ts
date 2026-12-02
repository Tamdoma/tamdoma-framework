#!/usr/bin/env bun
/**
 * Homepage-design phase prep (plan D4/D5/D10, notes N1/N2/N8).
 *
 * Classifies every affected site, writes the prep ledger, the batch-lane
 * manifest, the emitted handoffs and the renderer upgrade pin under
 * <network_root>/00-network/.
 *
 * Staged and idempotent (N1): when 00-network/homepage-directions.json is
 * absent or invalid the run emits only the network-plan handoff plus a
 * manifest carrying the plan unit; when directions exist the run emits this
 * run's site units.
 * A re-run over the same state emits the same files; request files are
 * consumed by writing consumed_at once their handoff is emitted, and an
 * existing handoff is retained only for the same revision.
 *
 * The design a site carries is the site-design package at
 * 05-design-system/site-design/manifest.json (manifest_version 2, loose
 * read of {cycle, revision, repairs_used}); a legacy homepage-design/ dir
 * is never a package. The save check's plan-inputs.json record beside it
 * names the site name and page list the package was designed under; a
 * packaged site whose recorded inputs moved (or which carries no readable
 * record) is re-emitted as a fresh design unit, never admitted finished.
 *
 * Usage:
 *   bun design-prep.ts <network_id> [--root <artifact_root>]
 *
 * --root exists for tests: config is read from <root>/network.json and every
 * config site counts as affected (the fixture carries no ledger). Production
 * resolves config and ledger through network-paths and affectedSites.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as yaml from 'js-yaml';
import { Node as HtmlNode, NodeType, parse as parseHtml } from 'node-html-parser';
import { extractFrontmatter, isFrontmatterError } from '../../../hooks/infrastructure/frontmatter-utils';
import { repoRelativePath, resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { readEffectivePhaseSnapshot } from '../../../hooks/infrastructure/phase-actor';
import {
	networkArtifactRoot,
	networkConfigPath,
} from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { affectedSites, cycleBaseline, openCycleSite } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { CONTACT_FIELD_PROFILES } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import {
	readNetworkLedger,
	readSatelliteConfig,
	type NetworkLedger,
	type SatelliteNetworkConfig,
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import {
	RENDERER_VERSION,
	resolveRendererVersion,
	siteUsesNavRoutes,
	versionLt,
} from '../../dev-render-satellite/scripts/render-sites';
import { PHOTO_MIN_VERSION } from '../../dev-render-satellite/scripts/photos-file';
import { loadSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import { ArtifactLoadStop } from '../../_shared/libraries/artifact-contract';
import { transferInventory } from '../../_shared/scripts/unit-outcomes';
import { parseHomeDisplay, type HomeDisplay } from '../../write-satellite-content/scripts/home-display-contract';
import { parseBuildRecord } from '../../_shared/libraries/build-record';
import { ChromeCopyHalt, parseChromeJson, sectionRoots } from '../../_shared/libraries/chrome-copy';
import { holdsDesignRepairAllowance } from '../../_shared/libraries/homepage-design';
import {
	designPlanInputs,
	isDesignRequestConsumed,
	planInputsDiffer,
	readDesignPlanInputsRecord,
	SITE_PACKAGE_DIR,
} from '../../_shared/libraries/site-design';
import { siteModes } from '../../_shared/libraries/network-text';
import {
	constraintSpec,
	drawSiteConstraint,
} from '../../_shared/libraries/site-design-constraint';
import {
	designReasonsForSite,
	gateNetworkText,
	type NetworkTextGateResult,
} from '../../_shared/libraries/network-text/gate';
import {
	validateHomepageDirections,
	type DirectionsConfigLike,
	type ValidatedDirection,
} from './check-homepage-directions';

const BLUEPRINT = 'satellite-network-v2';
const PHASE = 'network-homepage-design';
const SKILL = 'design-satellite-homepage';

function usage(): never {
	console.error('usage: bun design-prep.ts <network_id> [--root <artifact_root>]');
	process.exit(2);
}

const args = process.argv.slice(2);
const rootFlagIndex = args.indexOf('--root');
const rootFlag = rootFlagIndex >= 0 ? args[rootFlagIndex + 1] : undefined;
const positional = args.filter((arg, index) => arg !== '--root' && (rootFlagIndex < 0 || index !== rootFlagIndex + 1));
if (positional.length !== 1 || (rootFlagIndex >= 0 && rootFlag === undefined)) usage();
const networkId = positional[0];

interface NetworkSites {
	sites: { site_id: string }[];
	client?: { industry?: string };
}

interface RootConfig {
	config: NetworkSites;
	siteIds: string[];
	configInputPath: string;
	ledger: NetworkLedger | null;
}

const artifactRoot = rootFlag !== undefined ? rootFlag : networkArtifactRoot(networkId);
const netRel = 'seo/satellite-network/' + networkId;
const networkRel = join(artifactRoot, '00-network');
const handoffsDir = join(networkRel, 'homepage-design-handoffs');
const displayCopyDir = join(networkRel, 'display-copy-handoffs');
const specsDir = join(networkRel, 'homepage-design-specs');
const directionsPath = join(networkRel, 'homepage-directions.json');
const manifestRel = netRel + '/00-network/homepage-design-manifest.yaml';
const directionsRel = netRel + '/00-network/homepage-directions.json';
const siteSpecRel = (siteId: string): string => netRel + '/00-network/homepage-design-specs/' + siteId + '.yaml';
const networkPlanSpecRel: string = netRel + '/00-network/homepage-design-specs/network-plan.yaml';
const logDirRel = '.spec/workspaces/seo/satellite-network/' + networkId + '/design-logs';

async function loadNetwork(): Promise<RootConfig> {
	if (rootFlag !== undefined) {
		const raw = JSON.parse(readFileSync(join(artifactRoot, 'network.json'), 'utf8')) as NetworkSites;
		return {
			config: raw,
			siteIds: raw.sites.map((site) => site.site_id),
			configInputPath: join(artifactRoot, 'network.json'),
			ledger: null,
		};
	}
	const config = await readSatelliteConfig(networkId);
	const ledger = await readNetworkLedger(networkId);
	return {
		config,
		siteIds: affectedSites(ledger, config),
		configInputPath: repoRelativePath(networkConfigPath(networkId)),
		ledger,
	};
}

// batch-lane sync binds path:/status: to the enclosing column-0 '- unit_id:'
// item and string-matches the unquoted path value, so the manifest needs the
// canonical fixture style: column-0 items, two-space keys, plain scalars
// (same rule prepare-briefs' renderManifest follows).
const PLAIN_SCALAR = /^[A-Za-z0-9_/.:@-]+$/;
const yamlScalar = (value: string): string => (PLAIN_SCALAR.test(value) ? value : JSON.stringify(value));

interface ManifestUnit {
	unit_id: string;
	unit_type: string;
	path: string;
	spec_path: string;
}

function renderManifest(units: ManifestUnit[], updated: string, inventory?: { generation: number; phaseEnteredAt: number | null }): string {
	const lines = [
		'blueprint: ' + yamlScalar(BLUEPRINT),
		'output_dir: ' + yamlScalar('/' + netRel),
		'units_per_batch: 1',
		'updated: ' + yamlScalar(updated),
		...(inventory !== undefined ? [
			'inventory_generation: ' + String(inventory.generation),
			'phase_entered_at: ' + String(inventory.phaseEnteredAt),
		] : []),
		units.length === 0 ? 'units: []' : 'units:',
	];
	for (const unit of units) {
		if (!PLAIN_SCALAR.test(unit.path)) {
			throw new Error('MANIFEST_PATH_UNSAFE: ' + unit.unit_id + ' path ' + unit.path);
		}
		lines.push('- unit_id: ' + yamlScalar(unit.unit_id));
		lines.push('  unit_type: ' + yamlScalar(unit.unit_type));
		lines.push('  path: ' + unit.path);
		lines.push('  spec_path: ' + yamlScalar(unit.spec_path));
		lines.push('  status: pending');
	}
	return lines.join('\n') + '\n';
}

interface Handoff {
	$schema: 'handoff-v1';
	id: string;
	mode: 'blueprint' | 'direct';
	skill: string;
	// blueprint-mode handoffs carry the blueprint and phase the gate routes
	// through; direct-mode dispatches inside a phase carry neither.
	blueprint?: string;
	phase?: string;
	route: string;
	objective: string;
	inputs: Record<string, unknown>;
	verified_inputs: string[];
	outputs: { deliverable_dir: string; log_path: string };
	work: { items: { unit_id: string; unit_type: string; path: string; spec_path: string }[] };
}

function writeJson(path: string, value: unknown): void {
	writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
}

const readJsonIf = <T>(path: string): T | null =>
	existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : null;

interface RequestFile {
	consumed_at?: string;
	design_revisions?: Record<string, number>;
	[key: string]: unknown;
}

// Emitted handoffs are receipts: a file this run did not emit belongs to an
// earlier pass and stays dispatchable only in its own wave. Prune stale
// files so a dir-scanning lane never relaunches work prep classified as
// unchanged (review-A F1).
function pruneHandoffs(keep: Set<string>): void {
	for (const name of readdirSync(handoffsDir).filter((file) => file.endsWith('.json') && !keep.has(file))) {
		unlinkSync(join(handoffsDir, name));
	}
}

function consume(path: string, at: string, siteId: string, revision: number): void {
	const record: RequestFile = JSON.parse(readFileSync(path, 'utf8')) as RequestFile;
	writeJson(path, {
		...record,
		consumed_at: record.consumed_at ?? at,
		design_revisions: { ...record.design_revisions, [siteId]: revision },
	});
}

// A finished run's log under its own DONE rule: posttool credits only a log
// written after its dispatch opened, so a rerun must never reuse the path —
// overwriting would destroy the finished run's record, and an interrupted
// rerun would leave evidence no completion may credit. The plan generation
// counts past every DONE log.
const DONE_LOG_RESULTS: ReadonlySet<string> = new Set(['done', 'partial']);
const DONE_LOG_STATUSES: ReadonlySet<string> = new Set(['success', 'partial']);

function logIsDone(logPathRel: string): boolean {
	const resolved = resolveRepoPathField(logPathRel);
	if (!existsSync(resolved)) return false;
	const frontmatter = extractFrontmatter(readFileSync(resolved, 'utf8'));
	return frontmatter !== null && !isFrontmatterError(frontmatter)
		&& (DONE_LOG_RESULTS.has(String(frontmatter.result ?? '').toLowerCase())
			|| DONE_LOG_STATUSES.has(String(frontmatter.status ?? '').toLowerCase()));
}

function planLogPathRel(generation: number): string {
	return logDirRel + '/homepage-design-' + networkId + '-plan-' + generation + '.md';
}

// The generation lives in the network-plan spec this run already writes, so
// an outstanding plan keeps its id across preps while a completed one (DONE
// log at its own path) is counted past — including a spec lost to a later
// DONE generation.
function planGeneration(): number {
	const specPath = join(specsDir, 'network-plan.yaml');
	const existing: unknown = existsSync(specPath) ? yaml.load(readFileSync(specPath, 'utf8')) : null;
	const recorded: unknown = typeof existing === 'object' && existing !== null
		? (existing as Record<string, unknown>).generation
		: null;
	let generation = typeof recorded === 'number' ? recorded : 1;
	while (logIsDone(planLogPathRel(generation))) generation += 1;
	return generation;
}

function planHandoff(generation: number, violations?: string[]): Handoff {
	const id = 'homepage-design-' + networkId + '-plan-' + generation;
	return {
		$schema: 'handoff-v1',
		id,
		mode: 'blueprint',
		skill: SKILL,
		blueprint: BLUEPRINT,
		phase: PHASE,
		route: 'network-plan',
		objective: 'Write homepage directions for network ' + networkId + '.',
		inputs: {
			network_id: networkId,
			manifest_path: manifestRel,
			directions_path: directionsRel,
			network_config_path: netConfigInputPath,
			network_root: netRel,
			...(violations !== undefined ? { directions_violations: violations } : {}),
		},
		verified_inputs: ['manifest_path', 'directions_path', 'network_config_path', 'network_root'],
		outputs: {
			deliverable_dir: netRel + '/00-network/',
			log_path: logDirRel + '/' + id + '.md',
		},
		work: {
			items: [{
				unit_id: 'network-plan',
				unit_type: 'network-plan',
				path: directionsRel,
				spec_path: networkPlanSpecRel,
			}],
		},
	};
}

interface SiteUnit {
	siteId: string;
	revision: number;
	cycle: number;
	repairsUsed: number;
	repair: { kind?: 'rebind'; reasons: string[]; revision: number; repairs_used: number } | null;
	redesign: Redesign | null;
}

// Keys are absent, never undefined, when they do not apply.
interface Redesign {
	replaced_revision?: number;
	operator_reason?: string;
	gate_reasons: string[];
}

function siteHandoff(unit: SiteUnit): Handoff {
	// Cycle + revision in the id: a legacy-to-package create (cycle 1,
	// revision 1) can never reuse an earlier generation's `<site>-<rev>` log.
	const id = 'homepage-design-' + networkId + '-' + unit.siteId + '-c' + unit.cycle + '-r' + unit.revision;
	const inputs: Record<string, unknown> = {
		network_id: networkId,
		manifest_path: manifestRel,
		directions_path: directionsRel,
		// The receiving manifest for route default (units/site-design) requires
		// inputs.spec_path; the unit copy under work.items is the spec the
		// worker reads.
		spec_path: siteSpecRel(unit.siteId),
	};
	if (unit.repair !== null) {
		inputs.repair = { kind: 'design', items: unit.repair.reasons };
	}
	return {
		$schema: 'handoff-v1',
		id,
		mode: 'blueprint',
		skill: SKILL,
		blueprint: BLUEPRINT,
		phase: PHASE,
		route: 'default',
		objective: unit.redesign?.replaced_revision !== undefined
			? 'Redesign the homepage for site ' + unit.siteId + ' of network ' + networkId + ', replacing saved revision '
				+ unit.redesign.replaced_revision + '; spec.redesign lists the reasons the new package resolves.'
			: 'Design the homepage for site ' + unit.siteId + ' of network ' + networkId + '.',
		inputs: { ...inputs, network_config_path: netConfigInputPath },
		verified_inputs: ['manifest_path', 'directions_path', 'network_config_path'],
		outputs: {
			deliverable_dir: netRel + '/' + unit.siteId + '/05-design-system/site-design/',
			log_path: logDirRel + '/' + id + '.md',
		},
		work: {
			items: [{
				unit_id: unit.siteId,
				unit_type: 'site',
				path: netRel + '/' + unit.siteId + '/05-design-system/site-design/manifest.json',
				spec_path: siteSpecRel(unit.siteId),
			}],
		},
	};
}

// The display-copy id counts past every DONE log at its own path, the same
// rule planGeneration runs: a rerun after a finished dispatch gets its own
// numbered path, since posttool credits only a log written after its
// dispatch opened (issue 496).
function displayCopyId(siteId: string): string {
	let n = 1;
	while (logIsDone(logDirRel + '/display-copy-' + networkId + '-' + siteId + '-' + n + '.md')) n += 1;
	return 'display-copy-' + networkId + '-' + siteId + '-' + n;
}

// Emitted by both display-copy branches: an existing handoff whose own
// outputs.log_path is not done is still dispatchable and kept byte-identical;
// one whose log finished is replaced at the next free id.
function emitDisplayCopyHandoff(siteId: string): void {
	mkdirSync(displayCopyDir, { recursive: true });
	const filePath = join(displayCopyDir, siteId + '.json');
	const previous: Handoff | null = readJsonIf<Handoff>(filePath);
	const previousLog = previous?.outputs?.log_path;
	if (previous !== null && (typeof previousLog !== 'string' || !logIsDone(previousLog))) return;
	writeJson(filePath, displayCopyHandoff(siteId));
}

function displayCopyHandoff(siteId: string): Handoff {
	const id = displayCopyId(siteId);
	return {
		$schema: 'handoff-v1',
		id,
		// Direct mode: the design lane dispatches this handoff inside its own
		// phase; the blueprint admits only design-satellite-homepage there, so a
		// blueprint-mode handoff naming write-satellite-content is undispatchable.
		mode: 'direct',
		skill: 'write-satellite-content',
		route: 'display-copy',
		objective: 'Write home display copy for site ' + siteId + ' of network ' + networkId + '.',
		inputs: {
			mode: 'display-copy',
			network_id: networkId,
			site_id: siteId,
			network_config_path: netConfigInputPath,
			network_root: netRel,
			providers_path: netRel + '/00-network/providers.json',
		},
		verified_inputs: ['network_config_path', 'network_root', 'providers_path'],
		outputs: {
			deliverable_dir: netRel + '/' + siteId + '/04-content/',
			log_path: logDirRel + '/' + id + '.md',
		},
		work: {
			items: [{
				unit_id: siteId,
				unit_type: 'site',
				path: netRel + '/' + siteId + '/04-content/home-display.json',
				spec_path: '',
			}],
		},
	};
}

function writeSpec(name: string, spec: Record<string, unknown>): void {
	writeFileSync(join(specsDir, name + '.yaml'), yaml.dump(spec));
}

const { config, siteIds, configInputPath: netConfigInputPath, ledger } = await loadNetwork();
// Photos-file floor (photo-gate-holds-reply D7), before any write — above
// the emitPlanOnly path as well as unit emission: an affected site resolving
// at or above PHOTO_MIN_VERSION with no 06-images/photos.json never answered
// the network-photo-gate phase, so prep refuses instead of emitting design
// work whose render must halt. The upgrade pin counts only when the file
// already exists; a malformed one is the later RENDERER_UPGRADE_INVALID
// refusal's job, so the floor reads no upgrade from it.
const preexistingUpgradePath = join(networkRel, 'renderer-upgrade.json');
let preexistingUpgrade: { to_version: string; site_ids: string[] } | undefined;
if (existsSync(preexistingUpgradePath)) {
	try {
		const parsed: unknown = JSON.parse(readFileSync(preexistingUpgradePath, 'utf8'));
		const shape = parsed as { to_version?: unknown; site_ids?: unknown };
		if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
			&& typeof shape.to_version === 'string'
			&& Array.isArray(shape.site_ids)
			&& (shape.site_ids as unknown[]).every((entry) => typeof entry === 'string')) {
			preexistingUpgrade = shape as { to_version: string; site_ids: string[] };
		}
	} catch {
		// malformed JSON: the RENDERER_UPGRADE_INVALID refusal below owns it
	}
}
for (const siteId of siteIds) {
	const siteRoot = join(artifactRoot, siteId);
	const version = await resolveRendererVersion({
		siteRoot,
		siteId,
		...(preexistingUpgrade === undefined ? {} : { upgrade: preexistingUpgrade }),
	});
	if (versionLt(version, PHOTO_MIN_VERSION)) continue;
	if (existsSync(join(siteRoot, '06-images', 'photos.json'))) continue;
	process.stderr.write('PHOTOS_FILE_MISSING: site ' + siteId + ' resolved renderer ' + version + ' but has no 06-images/photos.json; answer the network-photo-gate phase (dev-render-satellite photo-gate route) before running design-prep\n');
	process.exit(1);
}
const industry = config.client?.industry ?? null;
const now = new Date().toISOString();
mkdirSync(networkRel, { recursive: true });
mkdirSync(handoffsDir, { recursive: true });
mkdirSync(specsDir, { recursive: true });

const prep = {
	needs_display_copy: [] as string[],
	needs_photo_gate: [] as string[],
	design_handoffs: [] as string[],
	network_plan_handoff: null as string | null,
	display_copy_handoffs: [] as string[],
};

// Staged run (N1): directions absent or invalid → the network-plan unit
// only; a file that fails the validator carries its violation list.
async function emitPlanOnly(violations?: string[]): Promise<never> {
	const generation = planGeneration();
	const planSpec: Record<string, unknown> = {
		unit: 'network-plan',
		industry,
		site_ids: siteIds,
		// network-design-draw: the plan steers directions inside each site's
		// drawn constraint; the same resolved specs every site spec carries.
		// Keys stay the config site_id while the draw runs under
		// sitemap.site_id, the identity the save check recomputes.
		constraints: Object.fromEntries(config.sites.map(({ site_id: siteId }) => [
			siteId,
			constraintSpec(drawSiteConstraint(
				networkId,
				(readJsonIf<{ site_id?: string }>(join(artifactRoot, siteId, '03-ia', 'sitemap.json'))?.site_id) ?? siteId,
			)),
		])),
		directions_path: directionsRel,
		output: '00-network/homepage-directions.json',
		network_root: netRel,
		generation,
	};
	if (violations !== undefined) planSpec.violations = violations;
	writeSpec('network-plan', planSpec);
	writeJson(join(handoffsDir, 'network-plan.json'), planHandoff(generation, violations));
	writeFileSync(
		join(networkRel, 'homepage-design-manifest.yaml'),
		renderManifest([{
			unit_id: 'network-plan',
			unit_type: 'network-plan',
			path: '00-network/homepage-directions.json',
			spec_path: networkPlanSpecRel,
		}], now)
	);
	prep.network_plan_handoff = 'network-plan.json';
	pruneHandoffs(new Set(['network-plan.json']));
	writeJson(join(networkRel, 'homepage-design-prep.json'), prep);
	process.exit(0);
}

if (!existsSync(directionsPath)) await emitPlanOnly();

const directions = JSON.parse(readFileSync(directionsPath, 'utf8')) as unknown;
// The validator checks every config site, so its sitemap prefetch reads the
// config set like the gate, not this run's affected subset.
const directionsConfig = config as DirectionsConfigLike;
const sitemapKindsBySite = new Map<string, Set<string>>();
for (const site of directionsConfig.sites ?? []) {
	const sitemap = JSON.parse(readFileSync(join(artifactRoot, site.site_id, '03-ia', 'sitemap.json'), 'utf8')) as {
		pages?: { page_kind?: string }[];
	};
	sitemapKindsBySite.set(
		site.site_id,
		new Set((sitemap.pages ?? []).map((page) => page.page_kind).filter((kind): kind is string => typeof kind === 'string'))
	);
}
const validation = validateHomepageDirections(directions, directionsConfig, sitemapKindsBySite);
const validated = validation.valid
	? validation.directions
	: await emitPlanOnly(validation.violations);
const directionBySiteId: Map<string, ValidatedDirection> = new Map(
	validated.map((entry) => [entry.site_id, entry])
);
// The operator request is parsed once, before any site write or consume: a
// named site still pending at its package revision must carry a non-blank
// operator_reasons entry, and every entry must name a named site.
const designRequestPath = join(networkRel, 'homepage-design-request.json');
function refuseDesignRequest(subject: string, problem: string): never {
	process.stderr.write('DESIGN_REQUEST_INVALID: ' + designRequestPath + ': ' + subject + ': ' + problem + '\n');
	process.exit(1);
}
function parseDesignRequest(): { named: Set<string>; reasons: Record<string, string>; record: RequestFile | null } {
	const record = readJsonIf<{ operator_named_sites?: string[] } & RequestFile>(designRequestPath);
	const named = new Set(record?.operator_named_sites ?? []);
	const raw = record?.operator_reasons === undefined ? {} : record.operator_reasons;
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
		refuseDesignRequest('operator_reasons', 'expected an object keyed by site id');
	}
	const reasons: Record<string, string> = {};
	for (const [siteId, reason] of Object.entries(raw as Record<string, unknown>)) {
		if (!named.has(siteId)) refuseDesignRequest(siteId, 'operator_reasons key not in operator_named_sites');
		if (typeof reason !== 'string' || reason.trim().length === 0) refuseDesignRequest(siteId, 'operator reason must be a non-blank string');
		reasons[siteId] = reason;
	}
	for (const siteId of named) {
		if (!(siteId in reasons) && !isDesignRequestConsumed(record, siteId, readPackage(join(artifactRoot, siteId))?.revision ?? 0)) {
			refuseDesignRequest(siteId, 'named site has no operator_reasons entry');
		}
	}
	return { named, reasons, record };
}
const designRequest = parseDesignRequest();
const designUnits: SiteUnit[] = [];

// D5's frozen set: every site this phase entry owes a design, in config
// order — emitted units plus sites deferred behind display copy or the
// photo gate. A site whose repair request the spent-allowance bound
// ignores is never owed: its design cannot happen this entry.
const siteManifestUnit = (siteId: string): ManifestUnit => ({
	unit_id: siteId,
	unit_type: 'site',
	path: siteId + '/05-design-system/site-design/manifest.json',
	spec_path: siteSpecRel(siteId),
});
const owedUnits: ManifestUnit[] = [];

// The package manifest is a loose read: presence plus the three numbers the
// cycle bookkeeping needs. Anything else (absent, malformed, a legacy v1
// homepage-design manifest under homepage-design/) counts as no package.
interface PackageManifest {
	cycle: number;
	revision: number;
	repairs_used: number;
	repairCycleId: string | null;
	templates?: { home?: string };
}

function readPackage(siteRoot: string): PackageManifest | null {
	const raw = readJsonIf<{ manifest_version?: unknown; cycle?: unknown; revision?: unknown; repairs_used?: unknown; repair_cycle_id?: unknown; templates?: { home?: unknown } }>(
		join(siteRoot, SITE_PACKAGE_DIR, 'manifest.json')
	);
	if (raw === null || raw.manifest_version !== 2) return null;
	if (typeof raw.cycle !== 'number' || typeof raw.revision !== 'number' || typeof raw.repairs_used !== 'number') return null;
	const pkg: PackageManifest = {
		cycle: raw.cycle,
		revision: raw.revision,
		repairs_used: raw.repairs_used,
		repairCycleId: typeof raw.repair_cycle_id === 'string' ? raw.repair_cycle_id : null,
	};
	if (typeof raw.templates?.home === 'string') pkg.templates = { home: raw.templates.home };
	return pkg;
}

function currentCycle(pkg: PackageManifest | null): number {
	return pkg?.cycle ?? 0;
}

// D5 create rule: no package and the site is unbuilt. Under --root there is
// no ledger, so a missing build record alone counts; in production a site
// with an open cycle entry also needs baseline 'none' (never deployed).
function isUnbuilt(siteRoot: string, siteId: string): boolean {
	if (existsSync(join(siteRoot, '07-build', 'build-record.json'))) return false;
	if (ledger === null) return true;
	const open = openCycleSite(ledger, siteId);
	return open === null || cycleBaseline(open.site) === null;
}

// G7 (network-text-gates D11): a request's gate-shaped reasons are alive
// only while the collector still sees them. One collection per run, fired
// lazily from the request branch below, recomputes the live reason set; a
// collection that cannot run or reports input failures proves nothing, so
// every reason is kept verbatim. The ledger-free --root posture stands in a
// building-state ledger so every config site compares writable.
const GATE_REASON = /^SITE_PACKAGE_(TEXT_REPEAT|CSS_CONTENT):/;
let gateMemo: Promise<NetworkTextGateResult | null> | null = null;
const currentGateReasons = async (siteId: string): Promise<string[] | null> => {
	if (gateMemo === null) {
		gateMemo = (async () => {
			try {
				const effectiveLedger = ledger ?? {
					sites: config.sites.map((site) => ({ site_id: site.site_id, current_state: 'building' })),
					phase_log: [],
					update_cycles: [],
				};
				const gateConfig = config as SatelliteNetworkConfig;
				return await gateNetworkText({
					artifactRoot,
					ledger: effectiveLedger as NetworkLedger,
					config: { ...gateConfig, per_site_overrides: gateConfig.per_site_overrides ?? [] },
					workedSiteIds: [...siteModes(effectiveLedger as NetworkLedger, gateConfig)]
						.filter(([, mode]) => mode === 'writable')
						.map(([siteId]) => siteId),
				});
			} catch {
				return null;
			}
		})();
	}
	const gate = await gateMemo;
	if (gate === null || gate.inputFailures.length > 0) return null;
	return designReasonsForSite(gate, siteId);
};

// A review request's reasons minus the gate reasons the collector no longer
// sees; shared by the repair branch and a redesign's gate_reasons.
const liveReviewReasons = async (reviewRequest: { reasons?: string[] }, siteId: string): Promise<string[]> => {
	const current = await currentGateReasons(siteId);
	return (reviewRequest.reasons ?? []).filter(
		(reason) => !GATE_REASON.test(reason) || current === null || current.includes(reason)
	);
};
const affectedSiteIds: Set<string> = new Set(siteIds);
for (const { site_id: siteId } of config.sites) {
	const siteRoot = join(artifactRoot, siteId);
	const pkg = readPackage(siteRoot);
	const openCycleId: string | null = ledger === null ? null : openCycleSite(ledger, siteId)?.cycle_id ?? null;
	const currentRevision: number = pkg?.revision ?? 0;
	const bindingRepairPath = join(siteRoot, SITE_PACKAGE_DIR, 'binding-repair.json');
	const reviewRequestPath = join(siteRoot, '05-design-system', 'design-review-request.json');
	const bindingRepair = readJsonIf<{ missing?: string; binding?: string; evidence?: string; photo_gate_completed_at?: string } & RequestFile>(bindingRepairPath);
	const reviewRequest = readJsonIf<{ reasons?: string[] } & RequestFile>(reviewRequestPath);
	const hasDisplayCopy = existsSync(join(siteRoot, '04-content', 'home-display.json'));
	const operatorRedesign: boolean = designRequest.named.has(siteId) && !isDesignRequestConsumed(designRequest.record, siteId, currentRevision);

	// Repair units require a package: a package-less site with a pending
	// request falls through to create/skip by the D5 rule. repairCycle
	// pairs with repair; both are 'not-repair'/undefined without a package.
	let repair: SiteUnit['repair'] | 'not-repair' = 'not-repair';
	let repairCycle: number | undefined;
	let reasons: string[] = [];
	let requestPath: string | null = null;

	// Home-rebind trigger (home-rebind-repair D2/D3): a built package site
	// whose home template cannot render the home-display sidecar gets a
	// rebind unit ahead of every request route. The sidecar read mirrors the
	// render-side contract (package + a '/' route): absent halts
	// INPUT_MISSING, an invalid file propagates HOME_DISPLAY_INVALID. A
	// sitemap that will not parse counts as no '/' route — the same loose
	// posture the package read takes — so the site simply falls through.
	let sitemap: ReturnType<typeof loadSitemap> | null = null;
	if (pkg !== null && existsSync(join(siteRoot, '07-build', 'build-record.json'))) {
		try {
			sitemap = loadSitemap(join(siteRoot, '03-ia', 'sitemap.json'));
		} catch (error) {
			if (!(error instanceof ArtifactLoadStop)) throw error;
		}
		let homeDisplay: HomeDisplay | null = null;
		if (sitemap !== null && sitemap.pages.some((page) => page.url_path === '/')) {
			const homeDisplayPath = join(siteRoot, '04-content', 'home-display.json');
			if (!existsSync(homeDisplayPath)) {
				process.stderr.write('INPUT_MISSING: required input missing: ' + homeDisplayPath + '\n');
				process.exit(1);
			}
			let sidecarValue: unknown;
			try {
				sidecarValue = JSON.parse(readFileSync(homeDisplayPath, 'utf8'));
			} catch (error) {
				if (!(error instanceof SyntaxError)) throw error;
				process.stderr.write('INPUT_MISSING: unparseable JSON at ' + homeDisplayPath + ': ' + error.message + '\n');
				process.exit(1);
			}
			homeDisplay = parseHomeDisplay(sidecarValue, siteId);
		}
		const rebindReasons: string[] = [];
		const homeTemplateRel = pkg.templates?.home;
		let homeTemplate: string | null = null;
		if (homeTemplateRel !== undefined) {
			try {
				homeTemplate = readFileSync(join(siteRoot, SITE_PACKAGE_DIR, homeTemplateRel), 'utf8');
			} catch {
				homeTemplate = null;
			}
		}
		if (homeTemplate === null) {
			rebindReasons.push('home template missing or unreadable');
		} else if (!homeTemplate.includes('{{{display.lines}}}')) {
			rebindReasons.push('home template lacks {{{display.lines}}}');
		} else if (homeDisplay !== null) {
			const headlineText = homeDisplay.headline.text.trim();
			const lineTexts = new Set(homeDisplay.lines.map((line) => line.text.trim()).filter((lineText) => lineText.length > 0));
			let literalHeadline = false;
			let literalLine = false;
			const walk = (node: HtmlNode): void => {
				for (const child of node.childNodes) {
					if (child.nodeType === NodeType.TEXT_NODE) {
						const nodeText = child.text.trim();
						if (nodeText === headlineText) literalHeadline = true;
						if (lineTexts.has(nodeText)) literalLine = true;
					}
					walk(child);
				}
			};
			walk(parseHtml(homeTemplate));
			if (literalHeadline) rebindReasons.push('home template holds literal sidecar headline copy');
			if (literalLine) rebindReasons.push('home template holds literal sidecar line copy');
		}
		if (rebindReasons.length > 0) {
			repair = { kind: 'rebind', reasons: rebindReasons, revision: pkg.revision + 1, repairs_used: pkg.repairs_used };
			repairCycle = pkg.cycle;
			reasons = rebindReasons;
		}
	}

	if (repair === 'not-repair' && !affectedSiteIds.has(siteId)) continue;

	if (repair === 'not-repair' && pkg !== null && bindingRepair !== null && !isDesignRequestConsumed(bindingRepair, siteId, currentRevision)) {
		if (bindingRepair.missing === 'copy' && !hasDisplayCopy) {
			emitDisplayCopyHandoff(siteId);
			prep.needs_display_copy.push(siteId);
			prep.display_copy_handoffs.push(siteId + '.json');
			owedUnits.push(siteManifestUnit(siteId));
			continue;
		}
		if (bindingRepair.missing === 'photo' && bindingRepair.photo_gate_completed_at === undefined) {
			prep.needs_photo_gate.push(siteId);
			owedUnits.push(siteManifestUnit(siteId));
			continue;
		}
		reasons = [bindingRepair.evidence ?? bindingRepair.binding ?? 'binding repair'].filter((text) => text.length > 0);
		repair = { reasons, revision: pkg.revision + 1, repairs_used: 1 };
		repairCycle = pkg.cycle;
		requestPath = bindingRepairPath;
	} else if (repair === 'not-repair' && pkg !== null && reviewRequest !== null && !isDesignRequestConsumed(reviewRequest, siteId, currentRevision)) {
		reasons = await liveReviewReasons(reviewRequest, siteId);
		// A request holding only dead gate reasons leaves repair as
		// 'not-repair': no repair unit and no consumption.
		if (reasons.length > 0) {
			repair = { reasons, revision: pkg.revision + 1, repairs_used: 1 };
			repairCycle = pkg.cycle;
			requestPath = reviewRequestPath;
		}
	}

	if (operatorRedesign && (repair === 'not-repair' || repair.kind !== 'rebind')) {
		repair = null;
		requestPath = designRequestPath;
	}

	// replan-walk D8: a packaged site whose recorded plan inputs moved is a
	// redesign, not a repair — no record or an unreadable one proves
	// nothing, so it emits a fresh unit the same way an operator-named
	// redesign does.
	if (repair === 'not-repair' && pkg !== null && planInputsDiffer(readDesignPlanInputsRecord(siteRoot), designPlanInputs(siteRoot))) {
		repair = null;
	}

	// D6: the one-repair-per-cycle bound — a package that already spent its
	// repair is ignored instead of served another unit: one stdout line, no
	// state file, the request left unconsumed. A rebind carries the
	// manifest's repairs_used verbatim and skips this bound (D4): its
	// trigger is template state, not a request's spend.
	if (repair !== 'not-repair' && repair !== null && repair.kind !== 'rebind' && pkg !== null && !holdsDesignRepairAllowance(pkg.repairs_used, pkg.repairCycleId, openCycleId)) {
		process.stdout.write('design repair ignored for ' + siteId + ': allowance already spent this walk\n');
		continue;
	}

	if (repair === 'not-repair') {
		if (pkg === null && isUnbuilt(siteRoot, siteId)) {
			repair = null;
		} else {
			continue;
		}
	}

	if (!hasDisplayCopy) {
		// Display copy is an emitted-before-design input (N8): the design
		// worker's spec declares home_display_path, so a site without it takes
		// the display-copy dispatch this run and its design unit next run.
		emitDisplayCopyHandoff(siteId);
		prep.needs_display_copy.push(siteId);
		prep.display_copy_handoffs.push(siteId + '.json');
		owedUnits.push(siteManifestUnit(siteId));
		continue;
	}

	const unit: SiteUnit = {
		siteId,
		// revision feeds the handoff id: creates and operator-named redesigns
		// get prev+1 (a fresh create lands cycle 1 revision 1), repairs get
		// the spec's raised revision inside the package's current cycle.
		revision: repair === null ? currentRevision + 1 : repair.revision,
		cycle: repair === null ? currentCycle(pkg) + 1 : repairCycle ?? 1,
		// repairs_used mirrors the emitted repair's: 1 for an ordinary repair,
		// the manifest's spent count verbatim for a rebind (D4).
		repairsUsed: repair === null ? 0 : repair.repairs_used,
		repair: repair,
		// A unit replacing a package or answering the operator is a redesign:
		// gate_reasons are the pending review reasons still alive, first copy
		// kept — nothing else.
		redesign: repair === null && (operatorRedesign || pkg !== null)
			? {
				...(pkg !== null ? { replaced_revision: pkg.revision } : {}),
				...(operatorRedesign ? { operator_reason: designRequest.reasons[siteId] } : {}),
				gate_reasons: [...new Set([
					...(reviewRequest !== null && !isDesignRequestConsumed(reviewRequest, siteId, currentRevision)
						? await liveReviewReasons(reviewRequest, siteId)
						: []),
				])],
			}
			: null,
	};
	const handoff: Handoff = siteHandoff(unit);
	const handoffPath: string = join(handoffsDir, siteId + '.json');
	const previousHandoff: Handoff | null = readJsonIf<Handoff>(handoffPath);
	const handoffRewritten: boolean = previousHandoff === null || previousHandoff.id !== handoff.id;
	if (handoffRewritten) {
		writeJson(handoffPath, handoff);
	}
	const direction = directionBySiteId.get(siteId);
	// The spec carries the site's drawn contact pair resolved to its field
	// definitions; no contact page or an unresolvable profile emits null.
	const contactPage = (sitemap ?? loadSitemap(join(siteRoot, '03-ia', 'sitemap.json'))).pages
		.find((page) => page.page_kind === 'contact');
	const pair = contactPage?.contact_pair;
	const profile = pair === undefined
		? undefined
		: CONTACT_FIELD_PROFILES.find((entry) => entry.id === pair.field_profile);
	// The link plan is optional and the field is informational: a missing or
	// malformed plan emits null, not a prep halt.
	let clientLinkPlacement: string | null = null;
	try {
		const plan = readJsonIf<{ site_placement?: unknown }>(join(siteRoot, '04-content', 'link-plan.json'));
		if (plan?.site_placement === 'footer' || plan?.site_placement === 'rank' || plan?.site_placement === 'home') {
			clientLinkPlacement = plan.site_placement;
		}
	} catch {}
	const spec: Record<string, unknown> = {
		unit: 'site',
		site_id: siteId,
		// network-design-draw: the drawn constraint the writer must satisfy,
		// resolved from (network_id, sitemap.site_id ?? site directory) the
		// same way the save check recomputes it.
		constraint: constraintSpec(drawSiteConstraint(
			networkId,
			(readJsonIf<{ site_id?: string }>(join(siteRoot, '03-ia', 'sitemap.json'))?.site_id) ?? siteId,
		)),
		industry,
		direction: direction!.direction,
		kinds: direction!.kinds,
		// The directions-declared variety axes (directions-variety-axes D3)
		// and per-kind container arrangements (kind-arrangement-spread 3a):
		// create, redesign and repair units share this one spec writer, so
		// every emitted spec carries all of them.
		arrangements: direction!.arrangements,
		lockup: direction!.lockup,
		pinning: direction!.pinning,
		sitemap_path: '03-ia/sitemap.json',
		chrome_path: '04-content/chrome.json',
		bodies_dir: '04-content/pages',
		home_display_path: '04-content/home-display.json',
		photos_path: '06-images/photos.json',
		site_root: netRel + '/' + siteId,
		output_dir: '05-design-system/site-design',
		cycle: unit.cycle,
		revision: unit.revision,
		repairs_used: unit.repairsUsed,
		// repair-allowance-per-walk (D4): the stamp the worker copies into
		// the manifest verbatim. A rebind re-serves its repair, so it keeps
		// the manifest's own stamp; every other unit stamps the walk's open
		// cycle (null when the site has none).
		repair_cycle_id: unit.repair?.kind === 'rebind' && pkg !== null ? pkg.repairCycleId : openCycleId,
		client_link_placement: clientLinkPlacement,
		contact_profile: pair === undefined || profile === undefined
			? null
			: { field_profile: pair.field_profile, layout: pair.layout, fields: profile.fields },
	};
	if (unit.repair !== null) spec.repair = unit.repair;
	if (unit.redesign !== null) spec.redesign = unit.redesign;
	// The spec rewrites with the handoff (D5): a rebind sharing the
	// c<cycle>-r<rev> id of an outstanding ordinary handoff must not re-task
	// that dispatch's spec. A redesign spec also rewrites alone when its
	// content changed (an edited reason) while the handoff's log is not done;
	// a byte-identical rerun touches neither file.
	const specFile = join(specsDir, siteId + '.yaml');
	const redesignSpecChanged: boolean = unit.redesign !== null
		&& (existsSync(specFile) ? readFileSync(specFile, 'utf8') : null) !== yaml.dump(spec)
		&& !logIsDone(handoff.outputs.log_path);
	if (handoffRewritten || redesignSpecChanged) writeSpec(siteId, spec);
	prep.design_handoffs.push(siteId + '.json');
	if (requestPath !== null) consume(requestPath, now, siteId, unit.revision);
	if (operatorRedesign && repair === null) {
		if (bindingRepair !== null) consume(bindingRepairPath, now, siteId, unit.revision);
		if (reviewRequest !== null) consume(reviewRequestPath, now, siteId, unit.revision);
	}
	designUnits.push(unit);
	owedUnits.push(siteManifestUnit(unit.siteId));
}

pruneHandoffs(new Set(designUnits.map((unit) => unit.siteId + '.json')));
// Freeze inventory within one phase entry. A new entry replaces the owed
// set; growth within the entry retains its prior rows. Both changes transfer
// inventory before publishing the next generation at the same manifest path.
const phaseRead: ReturnType<typeof readEffectivePhaseSnapshot> = readEffectivePhaseSnapshot();
const phaseEnteredAt: number | null = phaseRead.kind === 'snapshot' ? phaseRead.snapshot.phaseEnteredAt : null;
const manifestAbs = join(networkRel, 'homepage-design-manifest.yaml');
const priorManifest: unknown = existsSync(manifestAbs) ? yaml.load(readFileSync(manifestAbs, 'utf8')) : null;
const priorUnits: Record<string, unknown>[] =
	typeof priorManifest === 'object' && priorManifest !== null && Array.isArray((priorManifest as Record<string, unknown>).units)
		? ((priorManifest as Record<string, unknown>).units as unknown[]).filter(
			(unit): unit is Record<string, unknown> => typeof unit === 'object' && unit !== null
		)
		: [];
const priorGeneration: unknown =
	typeof priorManifest === 'object' && priorManifest !== null
		? (priorManifest as Record<string, unknown>).inventory_generation
		: undefined;
if (typeof priorGeneration !== 'number') {
	writeFileSync(manifestAbs, renderManifest(owedUnits, now, { generation: 1, phaseEnteredAt }));
} else {
	const sameEntry: boolean = (priorManifest as Record<string, unknown>).phase_entered_at === phaseEnteredAt;
	const priorIds = new Set(
		priorUnits.map((unit) => unit.unit_id).filter((id): id is string => typeof id === 'string')
	);
	const newUnits = owedUnits.filter((unit) => !priorIds.has(unit.unit_id));
	if (!sameEntry || newUnits.length > 0) {
		const rewriteUnits: ManifestUnit[] = sameEntry ? newUnits : owedUnits;
		const nextUnits: Record<string, unknown>[] = sameEntry
			? [...priorUnits, ...newUnits.map((unit) => ({ ...unit, status: 'pending' }))]
			: owedUnits.map((unit) => ({ ...unit, status: 'pending' }));
		const stagedAbs = manifestAbs + '.next';
		writeFileSync(stagedAbs, yaml.dump({
			...(priorManifest as Record<string, unknown>),
			inventory_generation: priorGeneration + 1,
			phase_entered_at: phaseEnteredAt,
			updated: now,
			units: nextUnits,
		}));
		transferInventory(manifestAbs, stagedAbs, new Set(rewriteUnits.map((unit) => unit.unit_id)));
		renameSync(stagedAbs, manifestAbs);
	}
}
// The upgrade file is the only record that survives a zero-unit rerun
// (issue 499). An absent file means no members; an unreadable or
// wrong-shape file halts rather than silently losing pending work.
const upgradeFilePath = join(networkRel, 'renderer-upgrade.json');
if (existsSync(upgradeFilePath)) {
	let parsed: unknown;
	try {
		parsed = JSON.parse(readFileSync(upgradeFilePath, 'utf8'));
	} catch (error) {
		process.stderr.write('RENDERER_UPGRADE_INVALID: ' + upgradeFilePath + ': ' + (error instanceof Error ? error.message : String(error)) + '\n');
		process.exit(1);
	}
	const shape = parsed as { to_version?: unknown; site_ids?: unknown };
	if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)
		|| typeof shape.to_version !== 'string'
		|| !Array.isArray(shape.site_ids)
		|| shape.site_ids.some((entry) => typeof entry !== 'string')) {
		process.stderr.write('RENDERER_UPGRADE_INVALID: ' + upgradeFilePath + ': expected {to_version: string, site_ids: string[]}\n');
		process.exit(1);
	}
}
// Admission is state-derived plus emitted-unit (home-rebind-repair D6):
// every configured site carrying a package or an emitted design unit and a
// build record pinned below RENDERER_VERSION lists for upgrade in config
// order — a pending member re-derives on a zero-unit rerun, a pooled site
// with no unit never lists, and a member whose build reached the target,
// whose record or package vanished, or which left the configured site set
// drops out. The emitted-unit arm covers a redesign emitting on a built,
// package-less site: its new package must render on the current renderer.
// PACKAGE_MIN_RENDERER is unchanged — it still gates frozen-bundle
// renders, not this selection.
const upgradeSiteIds: string[] = [];
const emittedSiteIds = new Set(designUnits.map((unit) => unit.siteId));
for (const site of config.sites) {
	const siteRoot = join(artifactRoot, site.site_id);
	if (readPackage(siteRoot) === null && !emittedSiteIds.has(site.site_id)) continue;
	if (!existsSync(join(siteRoot, '07-build', 'build-record.json'))) continue;
	const record = await parseBuildRecord(siteRoot);
	if (versionLt(record.renderer_version, RENDERER_VERSION)) upgradeSiteIds.push(site.site_id);
}
writeJson(upgradeFilePath, {
	to_version: RENDERER_VERSION,
	site_ids: upgradeSiteIds,
});
// Chrome migration (D2/D3): every site admitted this run whose resolved
// renderer consumes the routes rule gets nav_routes = its section roots in
// sitemap order, labels unchanged. Only roots-parseable chrome migrates,
// which makes the routes re-parse a locked-design guard that cannot refuse
// the emitted doc — a refusal means the design's invariant broke and halts.
for (const unit of designUnits) {
	const siteRoot = join(artifactRoot, unit.siteId);
	const version = await resolveRendererVersion({
		siteRoot,
		siteId: unit.siteId,
		upgrade: { to_version: RENDERER_VERSION, site_ids: upgradeSiteIds },
	});
	if (!siteUsesNavRoutes(version)) continue;
	const sitemap = loadSitemap(join(siteRoot, '03-ia', 'sitemap.json'));
	const chromePath = join(siteRoot, '04-content', 'chrome.json');
	if (!existsSync(chromePath)) continue;
	let doc: unknown;
	try {
		doc = JSON.parse(readFileSync(chromePath, 'utf8'));
	} catch (error) {
		if (!(error instanceof SyntaxError)) throw error;
		continue;
	}
	const roots = sectionRoots(sitemap.pages, sitemap.site_type).map((root) => root.route);
	try {
		parseChromeJson(doc, unit.siteId, { kind: 'roots', routes: roots });
	} catch (error) {
		if (!(error instanceof ChromeCopyHalt)) throw error;
		continue;
	}
	const migrated = { ...(doc as Record<string, unknown>), nav_routes: roots };
	try {
		parseChromeJson(migrated, unit.siteId, { kind: 'routes', sitemap: sitemap.pages });
	} catch (error) {
		if (!(error instanceof ChromeCopyHalt)) throw error;
		process.stderr.write('CHROME_MIGRATION_REFUSED: site=' + unit.siteId + ' field=' + error.field + '\n');
		process.exit(1);
	}
	writeJson(chromePath, migrated);
}
writeJson(join(networkRel, 'homepage-design-prep.json'), prep);
