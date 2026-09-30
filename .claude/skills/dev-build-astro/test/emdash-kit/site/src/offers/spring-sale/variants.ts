/**
 * Approved variant copy for the spring-sale offer. The variant name is the
 * [variant] route param; unknown names 404.
 */

export const variants: Record<string, { heading: string; ctaText: string; ctaHref: string }> = {
  alt: {
    heading: "Spring Sale — alternate headline",
    ctaText: "Claim the alternate offer",
    ctaHref: "/spring-sale?ref=alt",
  },
};
