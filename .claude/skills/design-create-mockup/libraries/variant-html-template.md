# Variant HTML Template Contract

Each variant HTML file follows this structure:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>[Page Title] | [Business Name] -- Variant [N]: [Style Name]</title>

  <!-- Google Fonts (from tokens) -->
  <link href="[GOOGLE_FONTS_URL_FROM_TOKENS]" rel="stylesheet">

  <!-- Tailwind CSS Play CDN (preview/prototyping only -- production must use pinned local dependencies) -->
  <script src="https://cdn.tailwindcss.com/3.4.17?plugins=typography"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            // ALL colors from tokens.yaml injected here
          },
          fontFamily: {
            // Font families from tokens.yaml
          },
          // Variant-specific creative decisions:
          // spacing, borderRadius, boxShadow, etc.
        }
      }
    }
  </script>

  <!-- Animation Library (choose ONE per tier -- see animation-strategy.md) -->
  <!-- Framework reveal vocabulary: use data-animate plus optional data-delay per _shared/libraries/motion-vocabulary/README.md -->
  <!-- Tier 1: No JS needed -- Tailwind transitions + CSS keyframes + IntersectionObserver -->
  <!-- Tier 2/3: Include CDN Resilience Contract (fallback definition + onerror + guard) per animation-strategy.md -->
  <!-- Tier 2: <script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js" crossorigin="anonymous" onerror="revealAllAnimatedElements()"></script> -->
  <!-- Tier 2: <script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/ScrollTrigger.min.js" crossorigin="anonymous" onerror="revealAllAnimatedElements()"></script> -->
  <!-- Tier 3: <script src="https://cdn.jsdelivr.net/npm/motion@11/dist/motion.min.js" crossorigin="anonymous" onerror="revealAllAnimatedElements()"></script> -->

  <style>
    /* Reduced motion preference (from accessibility tokens) */
    @media (prefers-reduced-motion: reduce) {
      * {
        animation-duration: 0.01ms !important;
        transition-duration: 0.01ms !important;
      }
    }
    /* Focus visible styles */
    :focus-visible {
      outline: 2px solid theme('colors.brand.primary.500');
      outline-offset: 2px;
    }
  </style>
</head>
<body>
  <!-- Full homepage with variant-specific aesthetic -->
</body>
</html>
```
