One disagreement.

**Logo and favicon should not go into EmDash media, and it is not a probe.** The merge's 1a sends the logo and favicon into settings media and leaves SVG to a format probe. The source settles it: SVG is excluded from the default upload list (guides/media-library.mdx:63), and even when a field allows it, the media route and the image endpoint serve anything outside the raster allowlist as an attachment, never inline (media/image-endpoint.ts:59-70, "Mirrors the `/_emdash/api/media/file/{key}` route's allowlist"). Kit logos are SVG by default (image-prop-wiring.md:100, `06-images/logo.svg`). So an SVG logo in the native Logo setting cannot render in a page at all, and a favicon `.ico` passes only because `image/x-icon` is on the allowlist.

Consequence: keep logo and favicon as site files, rendered by the kit header and head as today (typed-header-template.astro:88), and leave the Logo and Favicon settings empty. Site name, social and default SEO stay native settings, so the editor-access lock on agency-managed settings is unchanged. This is 1c's serving half without breaking anything the lock actually protects. If the operator wants the admin to show the logo, a raster copy in the Logo setting is display-only and never rendered by templates.

Content-model 2a needs a one-line revision: "native settings for site name, social and default SEO; logo and favicon are site files."

No other disagreements. The per-block alt field, the one-hour image cache rule, the per-account transformation budget and the per-file 20 MB check stand.
