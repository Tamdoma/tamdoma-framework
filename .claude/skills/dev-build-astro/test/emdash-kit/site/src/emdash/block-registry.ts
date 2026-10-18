/**
 * Fixture block registry. Keys are EmDash block type slugs (snake_case); the
 * values are the fixture section renderers. "hero" is the page-field role:
 * it has no seeded block type, so it cannot appear in entry blocks.
 */
import type { Component } from 'astro';
import BodyProse from '../components/blocks/BodyProse.astro';
import ClientGallery from '../components/blocks/ClientGallery.astro';
import Cta from '../components/blocks/Cta.astro';
import Faq from '../components/blocks/Faq.astro';
import Hero from '../components/blocks/Hero.astro';
import PlainImage from '../components/blocks/PlainImage.astro';

export default {
  body_prose: BodyProse,
  client_gallery: ClientGallery,
  cta: Cta,
  faq: Faq,
  hero: Hero,
  plain_image: PlainImage,
} satisfies Record<string, Component>;
