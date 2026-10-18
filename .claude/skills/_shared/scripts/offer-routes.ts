// Offer route calculation shared by reservation and assembly: one slug plus
// its variant ids produces the offer's pages, optional pages and sitemap URLs.
// Pure: no fs, no env, same output for the same slug and variants.

export interface OfferRoutes {
  routes: string[];
  optional_routes: string[];
  sitemap_urls: string[];
}

export const offerRoutes = (slug: string, variants: string[]): OfferRoutes => {
  const variantRoutes = variants.map((variant) => `/${slug}/v/${variant}`);
  const indexedRoutes = [`/${slug}`, ...variantRoutes, `/${slug}/disclaimer`];
  const privacyRoute = `/${slug}/privacy`;
  return {
    routes: [...indexedRoutes, `/${slug}/thank-you`],
    optional_routes: [privacyRoute],
    sitemap_urls: [...indexedRoutes, privacyRoute],
  };
};
