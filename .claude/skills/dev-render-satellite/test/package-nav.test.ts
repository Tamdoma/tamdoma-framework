// packageNav only-catcher (cut-heavy-satellite): the deleted whole-site
// chain test site-nav-routes.test.ts was the only proof that a chrome.json
// nav_routes selection reaches the emitted menu in order, grouped under the
// farthest selected non-home ancestor. packageNav is the pure function the
// package renderer builds that menu from; these cases run it in-process on
// the smallest input and fail on the same wrong outcomes.

import { describe, expect, test } from "bun:test";
import { packageNav } from "../scripts/site-package-render";
import type { SiteInputs } from "../scripts/site-dist";

const inputs = (
	routes: string[],
	labels: Record<string, string>,
	pages: Array<{ url_path: string; parent_url_path: string | null; depth: number }>,
): SiteInputs =>
	({
		chrome: { nav_routes: routes, nav_labels: labels },
		sitemapPages: pages.map((page) => ({ ...page, page_kind: "article" })),
	}) as unknown as SiteInputs;

const PAGE_TABLE = [
	{ url_path: "/", parent_url_path: null, depth: 0 },
	{ url_path: "/services/", parent_url_path: "/", depth: 1 },
	{ url_path: "/services/ants/", parent_url_path: "/services/", depth: 2 },
	{ url_path: "/services/ants/carpenter/", parent_url_path: "/services/ants/", depth: 3 },
	{ url_path: "/about/", parent_url_path: "/", depth: 1 },
];

describe("packageNav nav_routes selection", () => {
	test("every selected route emits in nav_routes order with its label", () => {
		const nav = packageNav(
			inputs(
				["/", "/services/", "/about/"],
				{ "/": "Home", "/services/": "Services", "/about/": "About" },
				PAGE_TABLE,
			),
		);
		expect(nav.map((entry) => [entry.urlPath, entry.title, entry.depth])).toEqual([
			["/", "Home", 0],
			["/services/", "Services", 0],
			["/about/", "About", 0],
		]);
	});

	test("a selected child anchors under its farthest selected non-home ancestor, never under home", () => {
		const nav = packageNav(
			inputs(
				["/", "/services/", "/services/ants/", "/services/ants/carpenter/"],
				{
					"/": "Home",
					"/services/": "Services",
					"/services/ants/": "Ants",
					"/services/ants/carpenter/": "Carpenter ants",
				},
				PAGE_TABLE,
			),
		);
		const services = nav.find((entry) => entry.urlPath === "/services/");
		// carpenter's farthest selected ancestor is /services/, not its parent
		// /services/ants/: both selected descendants flatten one level deep
		// under the anchor in nav_routes order.
		expect(services?.children.map((entry) => [entry.urlPath, entry.depth])).toEqual([
			["/services/ants/", 1],
			["/services/ants/carpenter/", 1],
		]);
	});

	test("a selected grandchild with no selected intermediate parent anchors under the top selection", () => {
		const nav = packageNav(
			inputs(
				["/services/", "/services/ants/carpenter/"],
				{ "/services/": "Services", "/services/ants/carpenter/": "Carpenter ants" },
				PAGE_TABLE,
			),
		);
		expect(nav).toHaveLength(1);
		expect(nav[0]?.children.map((entry) => [entry.urlPath, entry.depth])).toEqual([
			["/services/ants/carpenter/", 1],
		]);
	});

	test("home never anchors children even when selected", () => {
		const nav = packageNav(
			inputs(["/", "/services/"], { "/": "Home", "/services/": "Services" }, PAGE_TABLE),
		);
		expect(nav.find((entry) => entry.urlPath === "/")?.children).toEqual([]);
	});
});
