// The renderer's halt, in its own module so light readers of site inputs
// (photos-file.ts) throw it without loading site-dist.ts.
export class SiteRenderHalt extends Error {
	constructor(
		public readonly code: string,
		public readonly siteId: string,
		message: string,
	) {
		super(message);
		this.name = "SiteRenderHalt";
	}
}
