#!/usr/bin/env bun

/**
 * Q34 colour allowlist check. The renderer emits a closed CSS grammar: literal
 * colours exist only inside the generated :root token block; every other colour
 * must be var(--x) of a generated token or --fg-<role> alias, and hover/focus/
 * media rules must land on SATELLITE_COLOUR_PAIRS rows. Unknown colour syntax
 * fails. Runs over the emitted stylesheet (per fixture persona) plus rendered
 * HTML (style attributes, <style>, SVG colour attributes).
 *
 * Usage: bun check-colour-allowlist.ts            run over emitted surfaces
 *        bun check-colour-allowlist.ts --self-test  six required negatives + positive
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { load as loadYaml } from "js-yaml";
import { type HTMLElement, parse } from "node-html-parser";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";
import valueParser from "postcss-value-parser";
import {
	SEMANTIC_SURFACE_CLASS_PATTERN,
	SEMANTIC_SURFACE_ROLES,
	type SurfaceRole,
	type TextRole,
} from "../../_shared/schemas/semantic-carrier-contract";
import { generateSatelliteTokens } from "../../design-create-design-system/scripts/generate-satellite-tokens";
import { SATELLITE_COLOUR_PAIRS } from "../../test-audit-satellite-network/scripts/contrast-core";
import type { PageContext } from "../templates/context";
import { tokensToStylesheet } from "../templates/styles";
import { fontFacesFor, loadProfilePool } from "./profiles";
import { type PageSource, render404, renderPage } from "./render-page";
import { parseTokensYaml, type SchemePalette } from "./tokens-css";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = resolve(HERE, "..");
const REPO = resolve(SKILL_DIR, "..", "..", "..");

type ColourState = "rest" | "hover" | "focus";

interface Finding {
	file: string;
	selector: string;
	property: string;
	message: string;
}

interface TokenIndex {
	/** generated custom property name -> token ref (e.g. text.primary) */
	varToToken: Map<string, string>;
	/** token ref -> literal hex from tokens.yaml */
	tokenToHex: Map<string, string>;
	/** --profile-* vars declared inside generated :root blocks (design-profiles) */
	profileDecls: Set<string>;
	/** scheme the component rules reference (first scheme in tokens.yaml) */
	primaryScheme: string;
}

const PURE_COLOR_PROPS = new Set([
	"color",
	"background-color",
	"border-color",
	"border-top-color",
	"border-right-color",
	"border-bottom-color",
	"border-left-color",
	"outline-color",
	"text-decoration-color",
	"fill",
	"stroke",
	"stop-color",
	"caret-color",
	"column-rule-color",
]);
const SHORTHAND_PROPS = new Set([
	"background",
	"border",
	"border-top",
	"border-right",
	"border-bottom",
	"border-left",
	"outline",
	"text-decoration",
	"box-shadow",
	"column-rule",
]);
const NAMED_COLORS = new Set([
	"aliceblue",
	"black",
	"blue",
	"brown",
	"cyan",
	"fuchsia",
	"gold",
	"gray",
	"green",
	"grey",
	"indigo",
	"lime",
	"magenta",
	"maroon",
	"navy",
	"olive",
	"orange",
	"pink",
	"purple",
	"red",
	"silver",
	"teal",
	"violet",
	"white",
	"yellow",
	"rebeccapurple",
	"darkblue",
	"darkred",
	"lightblue",
	"lightgrey",
]);
const SAFE_WORDS = new Set([
	"solid",
	"dashed",
	"dotted",
	"double",
	"none",
	"auto",
	"underline",
	"overline",
	"line-through",
	"wavy",
	"inset",
	"outset",
	"ridge",
	"groove",
	"hidden",
	"visible",
	"scroll",
	"fixed",
	"local",
	"repeat",
	"no-repeat",
	"repeat-x",
	"repeat-y",
	"cover",
	"contain",
	"center",
	"left",
	"right",
	"top",
	"bottom",
	"middle",
	"round",
	"space",
]);
const COLOR_FUNCTIONS = new Set([
	"rgb",
	"rgba",
	"hsl",
	"hsla",
	"hwb",
	"lab",
	"lch",
	"oklab",
	"oklch",
	"color",
	"light-dark",
]);
const KEYWORD_COLOURS = new Set(["inherit", "currentcolor", "transparent"]);

/** #371: the hero scrim paints exactly rgba(0,0,0,.65); accept ".65"/"0.65" and any spacing, reject every other channel. */
function isHeroScrimRgba(fn: valueParser.FunctionNode): boolean {
	const name = fn.value.toLowerCase();
	if (name !== "rgb" && name !== "rgba") return false;
	const channels = fn.nodes
		.filter((n): n is valueParser.WordNode => n.type === "word")
		.map((n) => parseFloat(n.value));
	return (
		channels.length === 4 &&
		channels.every((n) => !Number.isNaN(n)) &&
		channels[0] === 0 &&
		channels[1] === 0 &&
		channels[2] === 0 &&
		channels[3] === 0.65
	);
}

interface SelectorCtx {
	state: ColourState;
	scheme: string;
	surface: SurfaceRole | null;
	roles: TextRole[];
	carrier: boolean;
}

function selectorCtx(selector: string, scheme: string): SelectorCtx {
	const ctx: SelectorCtx = {
		state: "rest",
		scheme,
		surface: null,
		roles: [],
		carrier: false,
	};
	const parsed = selectorParser().astSync(selector);
	parsed.walk((node) => {
		if (node.type === "class") {
			const name = node.value;
			const surfaceMatch = name.match(
				new RegExp(`^bg-surface-(${SEMANTIC_SURFACE_ROLES.join("|")})$`),
			);
			if (surfaceMatch !== null) {
				ctx.surface = surfaceMatch[1] as SurfaceRole;
				ctx.carrier = true;
			}
			const roleMatch = name.match(
				/^text-role-(body|heading|muted|link|inverse)$/,
			);
			if (roleMatch !== null) {
				ctx.roles.push(roleMatch[1] as TextRole);
				ctx.carrier = true;
			}
		}
		if (node.type === "pseudo") {
			const pseudo = node.value.toLowerCase();
			if (pseudo === ":hover") ctx.state = "hover";
			if (
				pseudo === ":focus" ||
				pseudo === ":focus-visible" ||
				pseudo === ":focus-within"
			)
				ctx.state = "focus";
		}
	});
	return ctx;
}

/** pair-table membership: does a row name (state, fg/bg token) for the declaration context? */
function pairNamed(token: string, state: ColourState): boolean {
	const bare = token.replace(/^(light|dark)\./, "");
	return SATELLITE_COLOUR_PAIRS.some(
		(pair) =>
			pair.state === state &&
			(pair.foreground === bare || pair.background === bare),
	);
}

function ruleSelector(decl: postcss.Declaration): string {
	let rule:
		| postcss.Container
		| postcss.Document
		| postcss.Declaration
		| undefined = decl.parent;
	while (rule !== undefined && rule.type !== "rule")
		rule = rule.parent as postcss.Rule | undefined;
	return rule !== undefined && rule.type === "rule"
		? (rule as postcss.Rule).selector
		: "<at-root>";
}

/** Generated token declarations live only in :root blocks (optionally inside a dark @media). */
function generatedContext(decl: postcss.Declaration): {
	generated: boolean;
	scheme: string;
} {
	let rule:
		| postcss.Container
		| postcss.Document
		| postcss.Declaration
		| undefined = decl.parent;
	while (rule !== undefined && rule.type !== "rule")
		rule = rule.parent as postcss.Rule | undefined;
	if (rule === undefined || rule.type !== "rule")
		return { generated: false, scheme: "light" };
	const selector = (rule as postcss.Rule).selector.trim();
	const container = rule.parent;
	if (
		container !== undefined &&
		container.type === "atrule" &&
		(container as postcss.AtRule).name === "media"
	) {
		const params = (container as postcss.AtRule).params;
		if (selector === ":root" && /prefers-color-scheme:\s*dark/.test(params))
			return { generated: true, scheme: "dark" };
		return { generated: false, scheme: "dark" };
	}
	return { generated: selector === ":root", scheme: "light" };
}

const VAR_ONLY_RE = /^var\(--[a-zA-Z0-9-]+\)$/;

/** Resolve a var(--x) to a token ref; --fg-<role> aliases resolve via the carrier surface row. */
function resolveVarToken(
	varName: string,
	ctx: SelectorCtx,
	tokens: TokenIndex,
): string | null {
	const direct = tokens.varToToken.get(varName);
	if (direct !== undefined) return direct;
	const alias = varName.match(/^--fg-(body|heading|muted|link|inverse)$/);
	if (alias !== null) {
		const surface = ctx.surface ?? "base";
		return (
			tokens.varToToken.get(
				`--fg-${tokens.primaryScheme}-${surface}-${alias[1]}`,
			) ?? null
		);
	}
	return null;
}

function checkVarRef(
	varName: string,
	ctx: SelectorCtx,
	decl: postcss.Declaration,
	file: string,
	tokens: TokenIndex,
	findings: Finding[],
	prop: string,
): void {
	if (/^--profile-[a-z0-9-]+$/i.test(varName) && tokens.profileDecls.has(varName)) {
		// A --profile-* reference is legal when the stylesheet declares it in a
		// generated :root block: the profile block is generator output like the
		// token decls, and its colour-carrying vars chain to --bg-*/--border-*
		// generated tokens, so the pair-table surface check stays inherited.
		return;
	}
	const known =
		tokens.varToToken.has(varName) ||
		/^--fg-(body|heading|muted|link|inverse)$/.test(varName);
	if (!known) {
		findings.push({
			file,
			selector: ruleSelector(decl),
			property: prop,
			message: `var(${varName}) is not a generated token`,
		});
		return;
	}
	const token = resolveVarToken(varName, ctx, tokens);
	if (token === null) {
		findings.push({
			file,
			selector: ruleSelector(decl),
			property: prop,
			message: `var(${varName}) does not resolve in this selector context`,
		});
		return;
	}
	if (!pairNamed(token, ctx.state)) {
		findings.push({
			file,
			selector: ruleSelector(decl),
			property: prop,
			message: `var(${varName}) -> ${token} has no ${ctx.state} row in SATELLITE_COLOUR_PAIRS`,
		});
	}
}

const ROLE_TOKEN: Record<TextRole, string> = {
	body: "text.primary",
	heading: "text.primary",
	muted: "text.muted",
	link: "brand.accent",
	inverse: "text.inverse",
};

function checkKeyword(
	word: string,
	ctx: SelectorCtx,
	decl: postcss.Declaration,
	file: string,
	findings: Finding[],
	prop: string,
): void {
	const named =
		ctx.roles.some((role) => pairNamed(ROLE_TOKEN[role], ctx.state)) ||
		(ctx.surface !== null && pairNamed(`surface.${ctx.surface}`, ctx.state));
	if (!ctx.carrier || !named) {
		findings.push({
			file,
			selector: ruleSelector(decl),
			property: prop,
			message: `${word} allowed only on carriers the pair table names`,
		});
	}
}

function checkColourDecl(
	decl: postcss.Declaration,
	file: string,
	tokens: TokenIndex,
	findings: Finding[],
): void {
	const prop = decl.prop.toLowerCase();
	const selector = ruleSelector(decl);
	const gen = generatedContext(decl);
	const alias = prop.match(/^--fg-(body|heading|muted|link|inverse)$/);
	if (
		prop.startsWith("--") &&
		(gen.generated || alias !== null || tokens.varToToken.has(prop))
	) {
		if (gen.generated) {
			if (tokens.profileDecls.has(prop)) return;
			const token = tokens.varToToken.get(prop);
			if (token === undefined) {
				findings.push({
					file,
					selector,
					property: prop,
					message: `generated block declares unknown token ${prop}`,
				});
				return;
			}
			const literal = decl.value.trim().toLowerCase();
			const expected = tokens.tokenToHex.get(token);
			if (expected === undefined || literal !== expected) {
				findings.push({
					file,
					selector,
					property: prop,
					message: `generated literal ${decl.value.trim()} != tokens.yaml ${String(expected)} for ${token}`,
				});
			}
			return;
		}
		// #366+#371 hero: the scrim paints its --fg-heading/--fg-muted alias
		// vars with the fixed #fff literal; anywhere else that literal is a
		// redefinition or a literal colour and still flags below.
		if (
			alias !== null &&
			(prop === "--fg-heading" || prop === "--fg-muted") &&
			selector.includes("hero-scrim") &&
			/^(#fff|white)$/.test(decl.value.trim().toLowerCase())
		)
			return;
		const carrierClass = selector
			.split(/\s|,/)
			.some((part) =>
				part.split(".").some((cls) => SEMANTIC_SURFACE_CLASS_PATTERN.test(cls)),
			);
		if (alias === null || !carrierClass) {
			findings.push({
				file,
				selector,
				property: prop,
				message: "token redefinition outside the generated block",
			});
			return;
		}
		const value = decl.value.trim();
		if (!VAR_ONLY_RE.test(value)) {
			findings.push({
				file,
				selector,
				property: prop,
				message: `alias ${prop} must reference a token via var()`,
			});
			return;
		}
		const target = value.slice(4, -1);
		if (!tokens.varToToken.has(target)) {
			findings.push({
				file,
				selector,
				property: prop,
				message: `alias ${prop} targets unknown token ${target}`,
			});
		}
		return;
	}
	if (gen.generated) {
		findings.push({
			file,
			selector,
			property: prop,
			message: "non-token declaration inside the generated block",
		});
		return;
	}
	const pure = PURE_COLOR_PROPS.has(prop);
	const shorthand = SHORTHAND_PROPS.has(prop);
	if (!pure && !shorthand) {
		let suspicious = false;
		valueParser(decl.value).walk((node) => {
			if (
				node.type === "word" &&
				(/^#([0-9a-f]{3,8})$/i.test(node.value) ||
					NAMED_COLORS.has(node.value.toLowerCase()))
			)
				suspicious = true;
			if (
				node.type === "function" &&
				COLOR_FUNCTIONS.has(node.value.toLowerCase())
			)
				suspicious = true;
		});
		if (suspicious)
			findings.push({
				file,
				selector,
				property: prop,
				message: "colour syntax in a non-colour property",
			});
		return;
	}
	const ctx = selectorCtx(
		selector,
		gen.scheme === "dark" ? "dark" : tokens.primaryScheme,
	);
	// A colour function node (rgb/hsl/lab/...) is itself a literal colour;
	// walking into it would only expose its numeric args. Non-colour
	// functions (calc, gradient, url) keep the old behaviour: the walk
	// descends and var() stays atomic.
	const parts: valueParser.Node[] = [];
	const colourFns: valueParser.FunctionNode[] = [];
	valueParser(decl.value).walk((node) => {
		if (node.type === "function") {
			const name = node.value.toLowerCase();
			if (name === "var") {
				parts.push(node);
				return false;
			}
			if (COLOR_FUNCTIONS.has(name)) {
				colourFns.push(node as valueParser.FunctionNode);
				return false;
			}
		}
		if (
			node.type !== "div" &&
			node.type !== "comment" &&
			node.type !== "space" &&
			node.type !== "function"
		)
			parts.push(node);
		return undefined;
	});
	// #366+#371 hero: .hero-scrim may paint the fixed scrim rgba(0,0,0,.65) on
	// background/background-color; .hero-has-photo may paint its #fff backing
	// on background-color. Everything else falls through to the literal rules.
	const scrim = colourFns.length === 1 ? colourFns[0] : undefined;
	if (
		selector.includes("hero-scrim") &&
		(prop === "background" || prop === "background-color") &&
		parts.length === 0 &&
		scrim !== undefined &&
		isHeroScrimRgba(scrim)
	)
		return;
	const colourLiteral = colourFns[0];
	if (colourLiteral !== undefined) {
		findings.push({
			file,
			selector,
			property: prop,
			message: `literal colour ${valueParser.stringify(colourLiteral)} outside the generated block`,
		});
		return;
	}
	if (pure) {
		const onlyVar = parts.length === 1 && parts[0]?.type === "function";
		if (onlyVar) {
			const fn = parts[0] as valueParser.FunctionNode;
			const inner = fn.nodes[0];
			checkVarRef(
				inner !== undefined && inner.type === "word" ? inner.value : "",
				ctx,
				decl,
				file,
				tokens,
				findings,
				prop,
			);
			return;
		}
		const onlyKeyword =
			parts.length === 1 &&
			parts[0]?.type === "word" &&
			KEYWORD_COLOURS.has(
				(parts[0] as valueParser.WordNode).value.toLowerCase(),
			);
		if (onlyKeyword) {
			checkKeyword(
				(parts[0] as valueParser.WordNode).value.toLowerCase(),
				ctx,
				decl,
				file,
				findings,
				prop,
			);
			return;
		}
		const colourWord = parts.find(
			(node) =>
				node.type === "word" &&
				(/^#([0-9a-f]{3,8})$/i.test(node.value) ||
					NAMED_COLORS.has(node.value.toLowerCase())),
		);
		if (
			colourWord !== undefined &&
			selector.includes("hero-has-photo") &&
			prop === "background-color" &&
			parts.length === 1 &&
			/^(#fff|white)$/i.test(
				(colourWord as valueParser.WordNode).value,
			)
		)
			return;
		if (colourWord !== undefined) {
			findings.push({
				file,
				selector,
				property: prop,
				message: `literal colour ${(colourWord as valueParser.WordNode).value} outside the generated block`,
			});
			return;
		}
		findings.push({
			file,
			selector,
			property: prop,
			message: "colour value must be var(--token) of a generated token",
		});
		return;
	}
	for (const node of parts) {
		if (node.type === "function") {
			const inner = (node as valueParser.FunctionNode).nodes[0];
			checkVarRef(
				inner !== undefined && inner.type === "word" ? inner.value : "",
				ctx,
				decl,
				file,
				tokens,
				findings,
				prop,
			);
			continue;
		}
		const word = (node as valueParser.WordNode).value;
		const lower = word.toLowerCase();
		if (KEYWORD_COLOURS.has(lower)) {
			checkKeyword(lower, ctx, decl, file, findings, prop);
			continue;
		}
		if (/^#([0-9a-f]{3,8})$/i.test(word) || NAMED_COLORS.has(lower)) {
			findings.push({
				file,
				selector,
				property: prop,
				message: `literal colour ${word} outside the generated block`,
			});
			continue;
		}
		if (!SAFE_WORDS.has(lower) && !/^[0-9.]+[a-z%]*$/.test(lower)) {
			findings.push({
				file,
				selector,
				property: prop,
				message: `unknown colour syntax ${word}`,
			});
		}
	}
}

/** Build the token index from tokens.yaml (styles parse for values, raw doc for fg refs). */
function buildTokenIndex(yamlText: string): TokenIndex {
	const tokens = parseTokensYaml(yamlText);
	const doc = loadYaml(yamlText) as {
		semantic?: {
			colors?: Record<
				string,
				{ surface_foreground?: Record<string, Record<string, string>> }
			>;
		};
	};
	const index: TokenIndex = {
		varToToken: new Map(),
		tokenToHex: new Map(),
		profileDecls: new Set(),
		primaryScheme: Object.keys(tokens.schemes)[0] ?? "light",
	};
	const register = (token: string, hex: string): void => {
		index.tokenToHex.set(token, hex.toLowerCase());
	};
	for (const [scheme, palette] of Object.entries(tokens.schemes) as [
		string,
		SchemePalette,
	][]) {
		const sf = doc.semantic?.colors?.[scheme]?.surface_foreground ?? {};
		for (const surface of Object.keys(palette.surface)) {
			index.varToToken.set(
				`--bg-${scheme}-${surface}`,
				`${scheme}.surface.${surface}`,
			);
			register(
				`${scheme}.surface.${surface}`,
				palette.surface[surface] as string,
			);
			for (const role of Object.keys(sf[surface] ?? {})) {
				const ref = sf[surface]?.[role];
				if (typeof ref === "string")
					index.varToToken.set(
						`--fg-${scheme}-${surface}-${role}`,
						`${scheme}.${ref}`,
					);
			}
			for (const ref of Object.values(sf[surface] ?? {})) {
				if (typeof ref === "string" && !/^#/.test(ref)) {
					const [group, key] = ref.split(".");
					const table =
						group === "text"
							? palette.text
							: group === "brand"
								? palette.brand
								: group === "border"
									? palette.border
									: palette.surface;
					const hex = (table as Record<string, string>)[key ?? ""];
					if (typeof hex === "string") register(`${scheme}.${ref}`, hex);
				}
			}
		}
		index.varToToken.set(`--brand-${scheme}-accent`, `${scheme}.brand.accent`);
		index.varToToken.set(
			`--brand-${scheme}-accent-hover`,
			`${scheme}.brand.accentHover`,
		);
		index.varToToken.set(
			`--brand-${scheme}-on-accent`,
			`${scheme}.brand.onAccent`,
		);
		index.varToToken.set(`--focus-${scheme}-ring`, `${scheme}.brand.accent`);
		index.varToToken.set(
			`--border-${scheme}-default`,
			`${scheme}.border.default`,
		);
		index.varToToken.set(
			`--border-${scheme}-subtle`,
			`${scheme}.border.subtle`,
		);
		register(`${scheme}.brand.accent`, palette.brand.accent);
		register(`${scheme}.brand.accentHover`, palette.brand.accentHover);
		register(`${scheme}.brand.onAccent`, palette.brand.onAccent);
		register(`${scheme}.border.default`, palette.border.default);
		register(`${scheme}.border.subtle`, palette.border.subtle);
		for (const [key, value] of Object.entries(palette.text))
			register(`${scheme}.text.${key}`, value);
	}
	return index;
}

export function checkStylesheet(
	css: string,
	tokensYamlText: string,
	file: string,
): Finding[] {
	const tokens = buildTokenIndex(tokensYamlText);
	const findings: Finding[] = [];
	const root = postcss.parse(css);
	// First pass: profile vars declared inside generated :root blocks count as
	// generated tokens; the same prop declared elsewhere still hits the
	// redefinition rule below.
	root.walkDecls((decl) => {
		const d = decl as postcss.Declaration;
		const prop = d.prop.toLowerCase();
		if (/^--profile-[a-z0-9-]+$/.test(prop) && generatedContext(d).generated)
			tokens.profileDecls.add(prop);
	});
	root.walkDecls((decl) =>
		checkColourDecl(decl as postcss.Declaration, file, tokens, findings),
	);
	return findings;
}

const SVG_COLOR_ATTRS = new Set(["fill", "stroke", "stop-color", "color"]);
const SVG_TAGS = new Set([
	"svg",
	"path",
	"rect",
	"circle",
	"ellipse",
	"line",
	"polyline",
	"polygon",
	"stop",
	"g",
	"defs",
	"text",
]);

export function checkHtml(
	html: string,
	tokensYamlText: string,
	file: string,
): Finding[] {
	const tokens = buildTokenIndex(tokensYamlText);
	const findings: Finding[] = [];
	const doc = parse(html);
	const checkDeclText = (text: string, label: string): void => {
		const parsed = postcss.parse(`x{${text}}`);
		parsed.walkDecls((decl) => {
			const list: Finding[] = [];
			checkColourDecl(decl as postcss.Declaration, file, tokens, list);
			for (const f of list) findings.push({ ...f, selector: label });
		});
	};
	for (const el of doc.querySelectorAll("[style]")) {
		const node = el as unknown as HTMLElement;
		checkDeclText(
			node.getAttribute("style") ?? "",
			`style-attr:${String(node.tagName).toLowerCase()}`,
		);
	}
	for (const el of doc.querySelectorAll("style")) {
		const node = el as unknown as HTMLElement;
		findings.push(
			...checkStylesheet(node.text, tokensYamlText, `${file}:<style>`),
		);
	}
	for (const el of doc.querySelectorAll("*")) {
		const node = el as unknown as HTMLElement;
		const tag = String(node.tagName ?? "").toLowerCase();
		if (!SVG_TAGS.has(tag)) continue;
		for (const attr of SVG_COLOR_ATTRS) {
			const value = node.getAttribute(attr);
			if (value === undefined) continue;
			checkDeclText(`${attr}: ${value};`, `svg-attr:${tag}[${attr}]`);
		}
	}
	return findings;
}

// ---------- self-test fixtures ----------

const PERSONA_DIR = join(
	REPO,
	".claude",
	"skills",
	"arch-differentiate-satellite-anatomy",
	"test",
	"fixtures",
	"personas",
);
const PERSONA_PATH = join(PERSONA_DIR, "persona-01.json");

function sampleTokensYaml(): string {
	const persona = JSON.parse(readFileSync(PERSONA_PATH, "utf8"));
	return generateSatelliteTokens(persona);
}

function sampleHtml(): string {
	const ctx: PageContext = {
		siteId: "colour-probe",
		siteUrl: "https://colour-probe.fixture.test",
		businessName: "Colour Probe",
		clientLink: null,
		nav: [{ urlPath: "/", title: "Home", depth: 0 }],
		chrome: {
			menuLabel: "Menu",
			footerLine: "Probe footer line.",
			strapline: null,
			notFound: {
				heading: "Not found",
				body: "Missing page.",
				returnLink: "Home",
			},
		},
		contactUrlPath: "/contact",
		chromePlan: { headerBehaviour: "static", mobileMenu: "drawer" },
		assignment: {
			header_nav: "brand-left",
			hero: "hero-lede",
			hierarchy: "standard",
			columns: "single",
			footer: "single-line",
		},
		assets: {
			stylesheet: "/assets/site.x.css",
			background: "/assets/bg.x.svg",
			ogCard: "/assets/og.x.svg",
			favicon: "/favicon.png",
		},
		rendererVersion: "0.0.0-test",
	};
	const fence = String.fromCharCode(96, 96, 96);
	const source: PageSource = {
		urlPath: "/",
		title: "Probe",
		metaDescription: "probe",
		pageKind: "home",
		depth: 0,
		parentUrlPath: null,
		noindex: false,
		bodyMarkdown: ["Body [link](/).", "> quote", fence, "code", fence].join(
			"\n",
		),
		schemaGraph: [],
	};
	const page = renderPage(ctx, source, new Map());
	const nf = render404(ctx);
	return page.page.html + String.fromCharCode(10) + nf.html;
}

const NEGATIVES: Array<{
	name: string;
	css: string;
	html: string;
	want: RegExp;
}> = [
	{
		name: "hex hover in template",
		css: ".text-role-link:hover { color: #ff0000; }",
		html: "",
		want: /literal colour/,
	},
	{
		name: "rgb() media override",
		css: "@media (prefers-color-scheme: dark) { .hero { background-color: rgb(1 2 3); } }",
		html: "",
		want: /colour value must be var|literal colour|unknown colour/,
	},
	{
		name: "off-table focus var",
		css: "a:focus-visible { color: var(--brand-light-secondary); }",
		html: "",
		want: /not a generated token/,
	},
	{
		name: "hover border literal",
		css: ".card:hover { border: 1px solid red; }",
		html: "",
		want: /literal colour red/,
	},
	{
		name: "media token redefinition",
		css: "@media (prefers-color-scheme: dark) { .x { --fg-body: var(--fg-dark-base-body); } }",
		html: "",
		want: /token redefinition/,
	},
	{
		name: "template SVG fill literal",
		css: "",
		html: '<svg><rect fill="#ff0000"/></svg>',
		want: /literal colour/,
	},
	// #366+#371 hero: the allowance is scoped to the hero scrim's fixed
	// literals; the same literal off-hero, an arbitrary literal on the hero,
	// an alias literal off the scrim, and a wrong scrim value must all keep
	// producing findings.
	{
		name: "hero literal rejected off-hero",
		css: ".site-footer { background-color: #fff; }",
		html: "",
		want: /literal colour/,
	},
	{
		name: "hero scrim arbitrary literal",
		css: ".hero-scrim { color: #123456; }",
		html: "",
		want: /literal colour/,
	},
	{
		name: "hero alias literal off-scrim",
		css: ".hero-lede { --fg-heading: #fff; }",
		html: "",
		want: /token redefinition|literal colour/,
	},
	{
		name: "hero scrim wrong scrim value",
		css: ".hero-scrim { background: rgba(1,2,3,.5); }",
		html: "",
		want: /literal colour|unknown colour|colour value must be var/,
	},
];

// Rules that must produce no findings: the hero photo backing and scrim
// literals the render now emits (design.md #371+#366).
const POSITIVES: Array<{ name: string; css: string }> = [
	{
		name: "hero scrim literals",
		css: ".hero-has-photo{position:relative;background-color:#fff}.hero-scrim{position:relative;background:rgba(0,0,0,.65);background-color:rgba(0,0,0,.65);--fg-heading:#fff;--fg-muted:#fff}.hero-scrim .hero-title{color:var(--fg-heading)}",
	},
];

function selfTest(): number {
	let failures = 0;
	const tokensYamlText = sampleTokensYaml();
	// The shipped stylesheet always carries a drawn profile; checking the
	// profiled emission proves the --profile-* and @font-face additions too.
	const profile = loadProfilePool()[0];
	const css = tokensToStylesheet(
		parseTokensYaml(tokensYamlText),
		profile,
		fontFacesFor(profile).map((face) => ({ ...face, href: "/assets/fonts/" + face.file })),
	);
	const positive = checkStylesheet(css, tokensYamlText, "positive.css");
	if (positive.length > 0) {
		failures++;
		console.error(
			`self-test positive failed: ${JSON.stringify(positive, null, 2)}`,
		);
	}
	const positiveHtml = checkHtml(sampleHtml(), tokensYamlText, "positive.html");
	if (positiveHtml.length > 0) {
		failures++;
		console.error(
			`self-test html positive failed: ${JSON.stringify(positiveHtml, null, 2)}`,
		);
	}
	for (const neg of NEGATIVES) {
		const findings =
			neg.css.length > 0
				? checkStylesheet(neg.css, tokensYamlText, neg.name)
				: checkHtml(neg.html, tokensYamlText, neg.name);
		const matched = findings.some((f) => neg.want.test(f.message));
		if (!matched) {
			failures++;
			console.error(
				`self-test negative "${neg.name}" produced no matching finding: ${JSON.stringify(findings)}`,
			);
		}
	}
	for (const pos of POSITIVES) {
		const findings = checkStylesheet(pos.css, tokensYamlText, pos.name);
		if (findings.length > 0) {
			failures++;
			console.error(
				`self-test positive "${pos.name}" produced findings: ${JSON.stringify(findings)}`,
			);
		}
	}
	if (failures === 0)
		console.log(`[PASS] colour allowlist self-test (positive + ${POSITIVES.length} scoped positives + ${NEGATIVES.length} negatives)`);
	return failures === 0 ? 0 : 1;
}

async function main(): Promise<number> {
	if (process.argv.includes("--self-test")) return selfTest();
	const findings: Finding[] = [];
	const personas = existsSync(PERSONA_DIR)
		? readdirSync(PERSONA_DIR)
				.filter((n) => n.endsWith(".json"))
				.sort()
		: [];
	if (personas.length === 0) {
		console.error(`HALT: COLOUR_FIXTURES_MISSING: ${PERSONA_DIR}`);
		return 1;
	}
	const profile = loadProfilePool()[0];
	const profileFaces = fontFacesFor(profile).map((face) => ({ ...face, href: "/assets/fonts/" + face.file }));
	for (const name of personas) {
		const yamlText = generateSatelliteTokens(
			JSON.parse(readFileSync(join(PERSONA_DIR, name), "utf8")),
		);
		findings.push(
			...checkStylesheet(
				tokensToStylesheet(parseTokensYaml(yamlText), profile, profileFaces),
				yamlText,
				`stylesheet:${name}`,
			),
		);
	}
	const yamlText = generateSatelliteTokens(
		JSON.parse(readFileSync(join(PERSONA_DIR, personas[0] as string), "utf8")),
	);
	findings.push(...checkHtml(sampleHtml(), yamlText, "rendered-html"));
	if (findings.length > 0) {
		for (const f of findings)
			console.error(
				`COLOUR_ALLOWLIST ${f.file} selector=${f.selector} property=${f.property}: ${f.message}`,
			);
		return 1;
	}
	console.log(
		`[PASS] colour allowlist: ${personas.length} personas, emitted stylesheet + rendered HTML clean`,
	);
	return 0;
}

process.exitCode = await main();
