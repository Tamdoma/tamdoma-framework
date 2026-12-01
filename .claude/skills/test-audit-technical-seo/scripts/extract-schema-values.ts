import fs from "node:fs";
import path from "node:path";
import * as yaml from "js-yaml";
import { parseCsv } from "./lib/parse-csv";

const EXPORT_FILE = "contains_structured_data_detailed_report.csv";
const OUTPUT_FILE = "schema-values.json";
const RULES_FILE = path.join(
	import.meta.dir,
	"..",
	"data",
	"schema-value-rules.yaml",
);
const RDF_TYPE = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";
const SCHEMA_ORG = "http://schema.org/";
const FORMAT_PREDICATES: Record<string, "json-ld" | "microdata" | "rdfa"> = {
	"JSON-LD": "json-ld",
	Microdata: "microdata",
	RDFa: "rdfa",
};

interface RuleFile {
	checked: string;
	business_types: { local_business: string[]; organization: string[] };
	identity: { address_fields: string[] };
	self_rating: { repeated_rating_min_pages: number };
	hours_conflict: { fields: string[] };
	incomplete_entity: Record<
		string,
		| {
				required?: string[];
				recommended?: string[];
				excluded?: Record<string, string>;
		  }
		| string
	>;
	foreign_host?: { site_types: string[] };
	placeholder_value?: unknown;
}

interface Manifest {
	run_id: string;
	site: string;
	structured_data_extraction?: string;
}

interface NestedEntity {
	types: string[];
	properties: Record<string, unknown>;
}

interface SchemaEntity extends NestedEntity {
	format: "json-ld" | "microdata" | "rdfa";
	identifier: string | null;
}

interface PageEntities {
	url: string;
	entities: SchemaEntity[];
}

interface Flag {
	rule:
		| "self-rating"
		| "hours-conflict"
		| "incomplete-entity"
		| "ambiguous-main-entity"
		| "foreign-host"
		| "placeholder-value";
	pages: string[];
	evidence: Record<string, unknown>;
}

interface SchemaValuesOutput {
	run_id: string;
	rules: { file: string; checked: string };
	pages: PageEntities[];
	unplaced: { url: string; subject: string }[];
	flags: Flag[];
}

interface PredicateRow {
	predicate: string;
	object: string;
}

interface PageTriples {
	top: { id: string; format: "json-ld" | "microdata" | "rdfa" }[];
	rows: Map<string, PredicateRow[]>;
}

const readManifest = (runDir: string): Manifest => {
	const manifestPath = path.join(runDir, "manifest.json");
	const manifest = yaml.load(fs.readFileSync(manifestPath, "utf8")) as Record<
		string,
		unknown
	>;
	if (
		manifest === null ||
		typeof manifest.run_id !== "string" ||
		typeof manifest.site !== "string"
	) {
		throw new Error(`manifest missing run_id or site: ${manifestPath}`);
	}
	return manifest as unknown as Manifest;
};

export const readRules = (): RuleFile => {
	const rules = yaml.load(fs.readFileSync(RULES_FILE, "utf8")) as RuleFile;
	if (
		rules === null ||
		typeof rules.checked !== "string" ||
		rules.business_types === undefined
	) {
		throw new Error(`rule file malformed: ${RULES_FILE}`);
	}
	return rules;
};

const rowsByPage = (csv: string): Map<string, PageTriples> => {
	const rows = parseCsv(csv);
	const header = rows[0] ?? [];
	const missing = ["URL", "Subject", "Predicate", "Object"].filter(
		(name) => !header.includes(name),
	);
	if (missing.length > 0) {
		throw new Error(
			`${EXPORT_FILE} missing required columns: ${missing.join(", ")}`,
		);
	}
	const [urlCol, subjectCol, predicateCol, objectCol] = [
		"URL",
		"Subject",
		"Predicate",
		"Object",
	].map((name) => header.indexOf(name));
	const pages = new Map<string, PageTriples>();
	for (const row of rows.slice(1)) {
		const url = row[urlCol] ?? "";
		const subject = row[subjectCol] ?? "";
		if (url === "" || subject === "") continue;
		let page = pages.get(url);
		if (page === undefined) {
			page = { top: [], rows: new Map() };
			pages.set(url, page);
		}
		const predicate = row[predicateCol] ?? "";
		const object = row[objectCol] ?? "";
		if (subject === "subject0" && FORMAT_PREDICATES[predicate] !== undefined) {
			page.top.push({ id: object, format: FORMAT_PREDICATES[predicate] });
		}
		let subjectRows = page.rows.get(subject);
		if (subjectRows === undefined) {
			subjectRows = [];
			page.rows.set(subject, subjectRows);
		}
		subjectRows.push({ predicate, object });
	}
	return pages;
};

const buildNested = (
	subjectId: string,
	pageRows: Map<string, PredicateRow[]>,
	ancestors: Set<string>,
): NestedEntity => {
	const visited = new Set([...ancestors, subjectId]);
	const entity: NestedEntity = { types: [], properties: {} };
	for (const { predicate, object } of pageRows.get(subjectId) ?? []) {
		if (predicate === RDF_TYPE) {
			const type = object.startsWith(SCHEMA_ORG)
				? object.slice(SCHEMA_ORG.length)
				: object;
			if (!entity.types.includes(type)) entity.types.push(type);
			continue;
		}
		if (!predicate.startsWith(SCHEMA_ORG)) continue;
		const name = predicate.slice(SCHEMA_ORG.length);
		const value: unknown =
			pageRows.has(object) && object !== subjectId && !visited.has(object)
				? buildNested(object, pageRows, visited)
				: object;
		const existing = entity.properties[name];
		if (existing === undefined) {
			entity.properties[name] = value;
		} else if (Array.isArray(existing)) {
			existing.push(value);
		} else {
			entity.properties[name] = [existing, value];
		}
	}
	return entity;
};

const buildPage = (page: PageTriples, pageUrl: string): SchemaEntity[] =>
	page.top.map(({ id, format }) => {
		const nested = buildNested(id, page.rows, new Set([id]));
		const identifierValue = nested.properties.identifier;
		const rawId =
			typeof identifierValue === "string"
				? identifierValue
				: Array.isArray(identifierValue)
					? identifierValue.find(
							(value): value is string => typeof value === "string",
						)
					: undefined;
		delete nested.properties.identifier;
		return {
			...nested,
			format,
			identifier: rawId !== undefined && rawId !== pageUrl ? rawId : null,
		};
	});

const unplacedSubjects = (page: PageTriples): string[] => {
	const seen = new Set<string>();
	const stack = page.top.map(({ id }) => id);
	while (stack.length > 0) {
		const id = stack.pop();
		if (id === undefined || seen.has(id) || !page.rows.has(id)) continue;
		seen.add(id);
		for (const { object } of page.rows.get(id) ?? []) {
			if (page.rows.has(object) && !seen.has(object)) stack.push(object);
		}
	}
	return [...page.rows.keys()].filter(
		(subject) => subject !== "subject0" && !seen.has(subject),
	);
};

const scalarStrings = (value: unknown): string[] => {
	if (typeof value === "string") return [value];
	if (Array.isArray(value)) return value.flatMap(scalarStrings);
	return [];
};

const isEmptyValue = (value: unknown): boolean => {
	if (typeof value === "string") return value === "";
	if (Array.isArray(value)) return value.length === 0;
	if (typeof value === "object" && value !== null) {
		const entity = value as NestedEntity;
		return (
			entity.types.length === 0 && Object.keys(entity.properties).length === 0
		);
	}
	return value === undefined || value === null;
};

const collapseWhitespace = (value: string): string =>
	value.trim().toLowerCase().replace(/\s+/g, " ");

interface BusinessTypes {
	local: Set<string>;
	org: Set<string>;
}

const businessTypeSets = (rules: RuleFile): BusinessTypes => ({
	local: new Set(rules.business_types.local_business),
	org: new Set(rules.business_types.organization),
});

const isBusiness = (entity: SchemaEntity, types: BusinessTypes): boolean =>
	entity.types.some((type) => types.local.has(type) || types.org.has(type));

// Type-list form: the type-to-group rule keeps one home here. Callers hand
// over the entity's type list (JSON-LD arrayFromType of @type) and the rule
// file; local types win over organization types when both appear.
export const propertyListKey = (
	entityTypes: string[],
	rules: RuleFile,
): "LocalBusiness" | "Organization" | null => {
	const types = businessTypeSets(rules);
	if (entityTypes.some((type) => types.local.has(type)))
		return "LocalBusiness";
	if (entityTypes.some((type) => types.org.has(type))) return "Organization";
	return null;
};

interface Occurrence {
	page: string;
	entity: SchemaEntity;
}

interface Identity {
	key: string;
	occurrences: Occurrence[];
}

const identityKey = (entity: SchemaEntity, rules: RuleFile): string | null => {
	if (entity.identifier !== null && entity.identifier !== "")
		return `id:${entity.identifier}`;
	const name = scalarStrings(entity.properties.name).map(collapseWhitespace)[0];
	const address = entity.properties.address;
	const addressEntity =
		typeof address === "object" && address !== null && !Array.isArray(address)
			? (address as NestedEntity)
			: undefined;
	const fields = rules.identity.address_fields.map(
		(field) =>
			scalarStrings(addressEntity?.properties[field]).map(
				collapseWhitespace,
			)[0] ?? "",
	);
	if (name === undefined || name === "" || fields.some((field) => field === ""))
		return null;
	return `na:${name}|${fields.join("|")}`;
};

const groupIdentities = (
	pages: PageEntities[],
	rules: RuleFile,
	types: BusinessTypes,
): Identity[] => {
	const groups = new Map<string, Identity>();
	for (const { url, entities } of pages) {
		const seenOnPage = new Set<string>();
		for (const [index, entity] of entities.entries()) {
			if (!isBusiness(entity, types)) continue;
			const key = identityKey(entity, rules) ?? `page:${url}#entity:${index}`;
			if (seenOnPage.has(key)) continue;
			seenOnPage.add(key);
			const group = groups.get(key) ?? { key, occurrences: [] };
			group.occurrences.push({ page: url, entity });
			groups.set(key, group);
		}
	}
	return [...groups.values()];
};

const DAYS = ["mo", "tu", "we", "th", "fr", "sa", "su"];

const expandDays = (daysText: string): string[] => {
	const result = new Set<string>();
	for (const part of daysText
		.split(",")
		.map((piece) => piece.trim())
		.filter((piece) => piece !== "")) {
		const range = part.match(/^([A-Za-z]{2,9})-([A-Za-z]{2,9})$/);
		if (range !== null) {
			const from = DAYS.indexOf(range[1].slice(0, 2).toLowerCase());
			const to = DAYS.indexOf(range[2].slice(0, 2).toLowerCase());
			if (from !== -1 && to !== -1 && from <= to) {
				for (let index = from; index <= to; index += 1) result.add(DAYS[index]);
				continue;
			}
		}
		const single = DAYS.indexOf(part.slice(0, 2).toLowerCase());
		if (single !== -1) result.add(DAYS[single]);
	}
	return [...result].sort();
};

const normalizeHours = (entity: SchemaEntity, fields: string[]): string[] => {
	const tuples = new Set<string>();
	for (const field of fields) {
		const raw = entity.properties[field];
		const entries = Array.isArray(raw) ? raw : raw === undefined ? [] : [raw];
		for (const entry of entries) {
			if (typeof entry === "string") {
				const match = entry
					.trim()
					.match(/^([A-Za-z,\s-]+?)\s+(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/);
				if (match === null) {
					if (entry.trim() !== "") tuples.add(`raw:${entry.trim()}`);
					continue;
				}
				for (const day of expandDays(match[1]))
					tuples.add(`${day}|${match[2]}|${match[3]}`);
				continue;
			}
			if (typeof entry === "object" && entry !== null) {
				const spec = entry as NestedEntity;
				const days = scalarStrings(spec.properties.dayOfWeek).map(
					(day) =>
						DAYS.find((short) => day.toLowerCase().includes(short)) ??
						collapseWhitespace(day),
				);
				const opens = scalarStrings(spec.properties.opens)[0] ?? "";
				const closes = scalarStrings(spec.properties.closes)[0] ?? "";
				for (const day of days) tuples.add(`${day}|${opens}|${closes}`);
			}
		}
	}
	return [...tuples].sort();
};

const ratingPair = (
	entity: SchemaEntity,
): { ratingValue: string; reviewCount: string } | null => {
	const nested = entity.properties.aggregateRating;
	const candidates = Array.isArray(nested)
		? nested
		: nested === undefined
			? []
			: [nested];
	for (const candidate of candidates) {
		if (typeof candidate === "object" && candidate !== null) {
			const properties = (candidate as NestedEntity).properties;
			const ratingValue = scalarStrings(properties.ratingValue)[0];
			const reviewCount = scalarStrings(properties.reviewCount)[0];
			if (ratingValue !== undefined && reviewCount !== undefined)
				return { ratingValue, reviewCount };
		}
	}
	const ratingValue = scalarStrings(entity.properties.ratingValue)[0];
	const reviewCount = scalarStrings(entity.properties.reviewCount)[0];
	return ratingValue !== undefined && reviewCount !== undefined
		? { ratingValue, reviewCount }
		: null;
};

const mergedProperties = (group: Identity): Record<string, unknown> => {
	const merged: Record<string, unknown> = {};
	for (const { entity } of group.occurrences) {
		for (const [name, value] of Object.entries(entity.properties)) {
			if (merged[name] === undefined) merged[name] = value;
		}
	}
	return merged;
};

// Same normalization ingest applies to manifest.site for target_host:
// lowercased, one leading www. stripped, one trailing dot stripped. Only
// http(s) values that parse as URLs carry a host to compare; anything else
// returns null and is never checked. RFC 3986 schemes are case-insensitive.
const hostKey = (value: string): string | null => {
	if (!/^https?:\/\//i.test(value)) return null;
	try {
		return new URL(value).host
			.toLowerCase()
			.replace(/^www\./, "")
			.replace(/\.$/, "");
	} catch {
		return null;
	}
};

const PLACEHOLDER_TOKEN = /^\[[^\s\[\]]+\]$/;

interface PositionOccurrence {
	page: string;
	path: string;
	value: string;
}

interface ForeignOccurrence extends PositionOccurrence {
	host: string;
}

const applyFlags = (
	pages: PageEntities[],
	site: string,
	rules: RuleFile,
	types: BusinessTypes,
): Flag[] => {
	const flags: Flag[] = [];
	const identities = groupIdentities(pages, rules, types);
	const pagesOf = (group: Identity): string[] =>
		group.occurrences.map((occurrence) => occurrence.page);

	let main: Identity | null = null;
	const onStart = identities.filter((group) =>
		group.occurrences.some((occurrence) => occurrence.page === site),
	);
	if (onStart.length === 1) {
		main = onStart[0];
	} else {
		const maxPages = Math.max(
			0,
			...identities.map((group) => group.occurrences.length),
		);
		const mostVisible = identities.filter(
			(group) => group.occurrences.length === maxPages,
		);
		if (mostVisible.length === 1) {
			main = mostVisible[0];
		} else if (mostVisible.length > 1) {
			flags.push({
				rule: "ambiguous-main-entity",
				pages: [...new Set(mostVisible.flatMap(pagesOf))],
				evidence: {
					candidates: mostVisible.map((group) => group.key),
					review: "no single main business entity; candidates need review",
				},
			});
		}
	}

	if (main !== null) {
		const ratedOccurrences = main.occurrences.filter(
				({ entity }) =>
					entity.properties.aggregateRating !== undefined ||
					entity.properties.review !== undefined,
			);
		if (ratedOccurrences.length > 0) {
			const sample = (ratedOccurrences.find(
				({ entity }) => ratingPair(entity) !== null,
			) ?? ratedOccurrences[0]).entity;
			flags.push({
				rule: "self-rating",
				pages: ratedOccurrences.map(({ page }) => page),
				evidence: {
					trigger: "main-entity",
					entity: sample.types,
					identifier: main.key,
					rating: ratingPair(sample),
					review:
						"the rating on the main business entity may be self-assigned and needs review",
				},
			});
		}
	}

	const repeated = new Map<
		string,
		{ ratingValue: string; reviewCount: string; pages: Set<string> }
	>();
	for (const { url, entities } of pages) {
		for (const entity of entities) {
			if (
				!entity.types.includes("Product") &&
				!entity.types.includes("Service")
			)
				continue;
			const pair = ratingPair(entity);
			if (pair === null) continue;
			const key = `${pair.ratingValue}|${pair.reviewCount}`;
			const entry = repeated.get(key) ?? { ...pair, pages: new Set<string>() };
			entry.pages.add(url);
			repeated.set(key, entry);
		}
	}
	const minPages = rules.self_rating.repeated_rating_min_pages;
	for (const entry of repeated.values()) {
		if (entry.pages.size >= minPages) {
			flags.push({
				rule: "self-rating",
				pages: [...entry.pages].sort(),
				evidence: {
					trigger: "repeated-rating",
					ratingValue: entry.ratingValue,
					reviewCount: entry.reviewCount,
					min_pages: minPages,
					review:
						"the same rating repeated across pages may be self-assigned and needs review",
				},
			});
		}
	}

	for (const group of identities) {
		const sets = new Map<string, string[]>();
		for (const { page, entity } of group.occurrences) {
			const normalized = normalizeHours(entity, rules.hours_conflict.fields);
			const key = normalized.join(";");
			if (key === "") continue;
			const list = sets.get(key) ?? [];
			if (!list.includes(page)) list.push(page);
			sets.set(key, list);
		}
		if (sets.size >= 2) {
			flags.push({
				rule: "hours-conflict",
				pages: [...new Set([...sets.values()].flat())],
				evidence: {
					identity: group.key,
					sets: [...sets.entries()].map(([hours, setPages]) => ({
						hours,
						pages: setPages,
					})),
					review: "conflicting opening hours across pages need review",
				},
			});
		}
	}

	if (main !== null) {
		const listKey = propertyListKey(main.occurrences[0].entity.types, rules);
		const list =
			listKey === null ? undefined : rules.incomplete_entity[listKey];
		if (listKey !== null && typeof list === "object" && list !== null) {
			const merged = mergedProperties(main);
			const missing = [
				...(list.required ?? []),
				...(list.recommended ?? []),
			].filter(
				(name) => merged[name] === undefined || isEmptyValue(merged[name]),
			);
			if (missing.length > 0) {
				flags.push({
					rule: "incomplete-entity",
					pages: pagesOf(main),
					evidence: {
						type: listKey,
						missing,
						review: "missing properties need review",
					},
				});
			}
		}
	}

	const siteHost = hostKey(site);
	const siteOwnedTypes = new Set([
		...types.local,
		...types.org,
		...(rules.foreign_host?.site_types ?? []),
	]);
	const foreign: ForeignOccurrence[] = [];
	const placeholders: PositionOccurrence[] = [];
	const noteForeign = (page: string, path: string, value: string): void => {
		const host = hostKey(value);
		if (host !== null && siteHost !== null && host !== siteHost)
			foreign.push({ host, page, path, value });
	};
	const walkValue = (
		page: string,
		path: string,
		value: unknown,
		containerTypes: string[],
	): void => {
		if (typeof value === "string") {
			if (PLACEHOLDER_TOKEN.test(value))
				placeholders.push({ page, path, value });
			return;
		}
		if (Array.isArray(value)) {
			for (const entry of value) walkValue(page, path, entry, containerTypes);
			return;
		}
		if (typeof value === "object" && value !== null)
			walkEntity(page, path, value as NestedEntity, containerTypes);
	};
	const noteItemEntry = (page: string, path: string, entry: unknown): void => {
		if (typeof entry === "string") {
			noteForeign(page, path, entry);
			return;
		}
		if (Array.isArray(entry)) {
			for (const inner of entry) noteItemEntry(page, path, inner);
			return;
		}
		if (typeof entry === "object" && entry !== null) {
			const item = entry as NestedEntity;
			if (item.types.some((type) => siteOwnedTypes.has(type))) return;
			for (const key of ["identifier", "url"]) {
				for (const scalar of scalarStrings(item.properties[key]))
					noteForeign(page, `${path}.${key}`, scalar);
			}
		}
	};
	const walkEntity = (
		page: string,
		path: string,
		entity: NestedEntity,
		containerTypes: string[],
	): void => {
		const siteOwned = entity.types.some((type) => siteOwnedTypes.has(type));
		for (const [name, value] of Object.entries(entity.properties)) {
			const propPath = path === "" ? name : `${path}.${name}`;
			if (siteOwned && (name === "identifier" || name === "url")) {
				for (const scalar of scalarStrings(value))
					noteForeign(page, propPath, scalar);
			}
			// Item positions are checked only inside a BreadcrumbList: a nested item
			// node carrying a site-owned type is skipped here because the generic
			// typed walk owns its identifier/url check, so each value counts once.
			if (
				containerTypes.includes("BreadcrumbList") &&
				entity.types.includes("ListItem") &&
				name === "item"
			)
				noteItemEntry(page, propPath, value);
			walkValue(page, propPath, value, entity.types);
		}
	};
	for (const { url, entities } of pages) {
		for (const entity of entities) {
			if (
				entity.identifier !== null &&
				entity.types.some((type) => siteOwnedTypes.has(type))
			)
				noteForeign(url, "identifier", entity.identifier);
			walkEntity(url, "", entity, []);
		}
	}

	const foreignByHost = new Map<string, ForeignOccurrence[]>();
	for (const occurrence of foreign) {
		const list = foreignByHost.get(occurrence.host) ?? [];
		list.push(occurrence);
		foreignByHost.set(occurrence.host, list);
	}
	for (const [host, occurrences] of foreignByHost) {
		flags.push({
			rule: "foreign-host",
			pages: [...new Set(occurrences.map((occurrence) => occurrence.page))].sort(),
			evidence: {
				host,
				examples: occurrences
					.slice(0, 5)
					.map(({ page, path, value }) => ({ page, path, value })),
				count: occurrences.length,
				review: "identifier or url values point at a foreign host and need review",
			},
		});
	}

	const placeholdersByToken = new Map<string, PositionOccurrence[]>();
	for (const occurrence of placeholders) {
		const list = placeholdersByToken.get(occurrence.value) ?? [];
		list.push(occurrence);
		placeholdersByToken.set(occurrence.value, list);
	}
	for (const [token, occurrences] of placeholdersByToken) {
		flags.push({
			rule: "placeholder-value",
			pages: [...new Set(occurrences.map((occurrence) => occurrence.page))].sort(),
			evidence: {
				token,
				examples: occurrences
					.slice(0, 5)
					.map(({ page, path, value }) => ({ page, path, value })),
				count: occurrences.length,
				review: "a bracketed placeholder token in schema values needs review",
			},
		});
	}

	return flags;
};

export const extractSchemaValues = (
	runDir: string,
): SchemaValuesOutput | null => {
	const manifest = readManifest(runDir);
	if (manifest.structured_data_extraction !== "enabled") {
		return null;
	}
	const rules = readRules();
	const csv = fs.readFileSync(path.join(runDir, "raw", EXPORT_FILE), "utf8");
	const pageTriples = rowsByPage(csv);
	const pages: PageEntities[] = [];
	const unplaced: { url: string; subject: string }[] = [];
	for (const [url, triples] of pageTriples) {
		pages.push({ url, entities: buildPage(triples, url) });
		for (const subject of unplacedSubjects(triples))
			unplaced.push({ url, subject });
	}
	return {
		run_id: manifest.run_id,
		rules: { file: "schema-value-rules.yaml", checked: rules.checked },
		pages,
		unplaced,
		flags: applyFlags(pages, manifest.site, rules, businessTypeSets(rules)),
	};
};

const writeOutput = (runDir: string, output: SchemaValuesOutput): void => {
	const target = path.join(runDir, OUTPUT_FILE);
	const temporary = `${target}.tmp-${process.pid}`;
	fs.writeFileSync(temporary, `${JSON.stringify(output, null, 2)}\n`, "utf8");
	fs.renameSync(temporary, target);
};

if (import.meta.main) {
	const runDir = Bun.argv[2];
	if (runDir === undefined) {
		console.error("usage: extract-schema-values.ts <run folder>");
		process.exit(1);
	}
	const output = extractSchemaValues(path.resolve(runDir));
	if (output === null) {
		console.log(
			JSON.stringify({
				outcome: "skipped",
				reason: "structured_data_extraction not enabled",
			}),
		);
	} else {
		writeOutput(path.resolve(runDir), output);
		console.log(
			JSON.stringify({
				outcome: "written",
				file: OUTPUT_FILE,
				pages: output.pages.length,
				flags: output.flags.length,
				unplaced: output.unplaced.length,
			}),
		);
	}
}
