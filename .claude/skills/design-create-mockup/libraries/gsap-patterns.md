# GSAP Animation Patterns

Common animation patterns for website mockups using GSAP (GreenSock Animation Platform).

Use `data-animate` as the only framework attribute namespace for reveal effects. The canonical vocabulary lives at `_shared/libraries/motion-vocabulary/README.md`; do not produce `data-reveal` attributes or alternate hidden-by-default reveal classes without a connected driver.

## Setup

GSAP is loaded via CDN:
```html
<script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"
        crossorigin="anonymous"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/ScrollTrigger.min.js"
        crossorigin="anonymous"></script>
```

> **Version policy:** URLs use floating major versions (`@3`) for prototype convenience. For production with SRI, pin to an exact version and generate `integrity` hashes via [srihash.org](https://www.srihash.org/). Omit `integrity` rather than using placeholder values.

### Required Guard Pattern

All GSAP code **must** be wrapped in the CDN Resilience Contract guard from `animation-strategy.md`. The fallback function must be defined **before** the CDN script tags (in its own `<script>` block) with `onerror="revealAllAnimatedElements()"` on each CDN tag.

In the guarded init block:

```javascript
if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
  try {
    gsap.registerPlugin(ScrollTrigger);
    clearTimeout(_cdnFallbackTimer);
    _cdnFallbackDone = true;
    // ... animation code ...
  } catch (e) {
    revealAllAnimatedElements();
  }
} else {
  revealAllAnimatedElements();
}
```

> **Prohibited:** Bare `gsap.registerPlugin(ScrollTrigger)` without a `typeof` guard. Missing `clearTimeout(_cdnFallbackTimer)` after successful init (causes fallback to override active animations at 3s). See CDN Resilience Contract in `animation-strategy.md` for the full canonical three-block pattern.

---

## Page Load Animations

### Hero Fade Up

**Use for:** Hero headlines, subtitles, CTAs
**Effect:** Elements fade in and slide up on page load

```javascript
// HTML: Add data-animate="fade-up" to elements

gsap.from('#hero [data-animate="fade-up"]', {
  y: 30,
  opacity: 0,
  duration: 0.6,
  stagger: 0.1,
  ease: "power2.out"
});
```

### Staggered Children

**Use for:** Service cards, feature lists, team members
**Effect:** Children animate in sequence

```javascript
gsap.from('.service-card', {
  y: 20,
  opacity: 0,
  duration: 0.4,
  stagger: 0.1,
  ease: "power2.out"
});
```

---

## Scroll-Triggered Animations

### Section Reveal

**Use for:** Any content section below the fold
**Effect:** Elements fade in when they enter viewport

```javascript
gsap.utils.toArray('[data-animate="fade-up"]').forEach(el => {
  gsap.from(el, {
    y: 30,
    opacity: 0,
    duration: 0.6,
    ease: "power2.out",
    scrollTrigger: {
      trigger: el,
      start: "top 85%",
      toggleActions: "play none none none"
    }
  });
});
```

### Slide In from Side

**Use for:** Image + text sections, alternating layouts
**Effect:** Element slides in from left or right

```javascript
// HTML: data-animate="slide-left" or data-animate="slide-right"

gsap.utils.toArray('[data-animate="slide-left"]').forEach(el => {
  gsap.from(el, {
    x: -50,
    opacity: 0,
    duration: 0.6,
    ease: "power2.out",
    scrollTrigger: { trigger: el, start: "top 85%" }
  });
});

gsap.utils.toArray('[data-animate="slide-right"]').forEach(el => {
  gsap.from(el, {
    x: 50,
    opacity: 0,
    duration: 0.6,
    ease: "power2.out",
    scrollTrigger: { trigger: el, start: "top 85%" }
  });
});
```

### Scale In

**Use for:** Stats, numbers, important callouts
**Effect:** Element scales in from smaller size

```javascript
gsap.utils.toArray('[data-animate="scale-in"]').forEach(el => {
  gsap.from(el, {
    scale: 0.8,
    opacity: 0,
    duration: 0.5,
    ease: "back.out(1.7)",
    scrollTrigger: { trigger: el, start: "top 85%" }
  });
});
```

---

## Hover Interactions

### Button Scale

**Use for:** CTAs, buttons, clickable cards
**Effect:** Slight scale up on hover

```javascript
document.querySelectorAll('.btn, [data-hover="scale"]').forEach(btn => {
  btn.addEventListener('mouseenter', () => {
    gsap.to(btn, { scale: 1.03, duration: 0.2, ease: "power2.out" });
  });
  btn.addEventListener('mouseleave', () => {
    gsap.to(btn, { scale: 1, duration: 0.2, ease: "power2.out" });
  });
});
```

### Card Lift

**Use for:** Service cards, testimonial cards
**Effect:** Card lifts with shadow increase

```javascript
document.querySelectorAll('.card, [data-hover="lift"]').forEach(card => {
  card.addEventListener('mouseenter', () => {
    gsap.to(card, {
      y: -8,
      boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
      duration: 0.3,
      ease: "power2.out"
    });
  });
  card.addEventListener('mouseleave', () => {
    gsap.to(card, {
      y: 0,
      boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
      duration: 0.3,
      ease: "power2.out"
    });
  });
});
```

### Image Zoom

**Use for:** Gallery images, service images
**Effect:** Image zooms slightly within container

```css
/* CSS: Container needs overflow hidden */
.image-zoom-container {
  overflow: hidden;
}
```

```javascript
document.querySelectorAll('.image-zoom-container').forEach(container => {
  const img = container.querySelector('img');
  container.addEventListener('mouseenter', () => {
    gsap.to(img, { scale: 1.05, duration: 0.4, ease: "power2.out" });
  });
  container.addEventListener('mouseleave', () => {
    gsap.to(img, { scale: 1, duration: 0.4, ease: "power2.out" });
  });
});
```

---

## Focus States

### Input Focus Ring

**Use for:** Form inputs, textareas
**Effect:** Animated focus ring expansion

```javascript
document.querySelectorAll('input, textarea, select').forEach(input => {
  input.addEventListener('focus', () => {
    gsap.to(input, {
      boxShadow: '0 0 0 3px rgba(var(--brand-primary-rgb), 0.2)',
      duration: 0.2
    });
  });
  input.addEventListener('blur', () => {
    gsap.to(input, { boxShadow: 'none', duration: 0.2 });
  });
});
```

---

## Navigation

### Mobile Menu Slide

**Use for:** Mobile hamburger menu
**Effect:** Menu slides down from header

```javascript
const mobileMenu = document.getElementById('mobile-menu');
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
let isOpen = false;

mobileMenuBtn.addEventListener('click', () => {
  isOpen = !isOpen;

  if (isOpen) {
    mobileMenu.style.display = 'block';
    gsap.from(mobileMenu, {
      height: 0,
      opacity: 0,
      duration: 0.3,
      ease: "power2.out"
    });
  } else {
    gsap.to(mobileMenu, {
      opacity: 0,
      duration: 0.2,
      onComplete: () => { mobileMenu.style.display = 'none'; }
    });
  }
});
```

### Header Scroll State

**Use for:** Fixed header background change on scroll
**Effect:** Header becomes solid after scrolling

```javascript
const header = document.querySelector('header');

ScrollTrigger.create({
  start: 50,
  onEnter: () => {
    header.classList.add('scrolled');
    gsap.to(header, { backgroundColor: 'rgba(255,255,255,0.98)', duration: 0.3 });
  },
  onLeaveBack: () => {
    header.classList.remove('scrolled');
    gsap.to(header, { backgroundColor: 'rgba(255,255,255,0.95)', duration: 0.3 });
  }
});
```

---

## Special Effects

### Counter Animation

**Use for:** Stats, numbers, years of experience
**Effect:** Number counts up from 0

```javascript
gsap.utils.toArray('.stat-number').forEach(el => {
  const target = parseInt(el.dataset.target);
  const obj = { value: 0 };

  ScrollTrigger.create({
    trigger: el,
    start: "top 85%",
    onEnter: () => {
      gsap.to(obj, {
        value: target,
        duration: 2,
        ease: "power2.out",
        onUpdate: () => { el.textContent = Math.round(obj.value); }
      });
    }
  });
});
```

### Testimonial Carousel Auto-Play

**Use for:** Testimonial sections
**Effect:** Testimonials fade between each other

```javascript
const testimonials = gsap.utils.toArray('.testimonial');
let currentIndex = 0;

function showTestimonial(index) {
  testimonials.forEach((t, i) => {
    gsap.to(t, {
      opacity: i === index ? 1 : 0,
      duration: 0.5,
      display: i === index ? 'block' : 'none'
    });
  });
}

setInterval(() => {
  currentIndex = (currentIndex + 1) % testimonials.length;
  showTestimonial(currentIndex);
}, 5000);
```

---

## GSAP-Specific Strengths

These patterns are unique to GSAP and are the primary reason to escalate to Tier 2.

### Complex Timeline

**Use for:** Multi-step orchestrated sequences, page transitions
**Effect:** Precisely choreographed multi-element animation

```javascript
const tl = gsap.timeline({ defaults: { ease: "power2.out" } });

tl.from('.hero-bg', { scale: 1.1, duration: 1 })
  .from('.hero-title', { y: 50, opacity: 0, duration: 0.6 }, "-=0.5")
  .from('.hero-subtitle', { y: 30, opacity: 0, duration: 0.5 }, "-=0.3")
  .from('.hero-cta', { y: 20, opacity: 0, duration: 0.4 }, "-=0.2")
  .from('.hero-badge', { scale: 0, rotation: -10, duration: 0.4 }, "-=0.1");

// Timeline controls
tl.pause();   // Pause
tl.play();    // Play
tl.reverse(); // Reverse
tl.seek(1);   // Jump to 1 second
```

### Pin + Scrub (Scrollytelling)

**Use for:** Scroll-driven narratives, pinned section animations
**Effect:** Section stays fixed while scroll drives animation progress

```javascript
// Pin a section and scrub through a timeline
const scrollTl = gsap.timeline({
  scrollTrigger: {
    trigger: '.scrollytelling-section',
    start: 'top top',
    end: '+=200%',      // 2x viewport height of scroll distance
    pin: true,           // Pin the section
    scrub: 1,            // Smooth scrub (1 second lag)
    snap: {
      snapTo: 1 / 4,    // Snap to 25% increments
      duration: 0.3
    }
  }
});

scrollTl
  .from('.step-1', { opacity: 0, y: 50 })
  .to('.step-1', { opacity: 0, y: -50 })
  .from('.step-2', { opacity: 0, y: 50 })
  .to('.step-2', { opacity: 0, y: -50 })
  .from('.step-3', { opacity: 0, y: 50 });
```

### Horizontal Scroll Section

**Use for:** Portfolio galleries, product showcases, feature tours
**Effect:** Vertical scroll drives horizontal movement

```javascript
const sections = gsap.utils.toArray('.horizontal-panel');

gsap.to(sections, {
  xPercent: -100 * (sections.length - 1),
  ease: "none",
  scrollTrigger: {
    trigger: '.horizontal-container',
    pin: true,
    scrub: 1,
    end: () => "+=" + document.querySelector('.horizontal-container').offsetWidth
  }
});
```

### SVG Path Morphing

**Use for:** Logo animations, icon transitions, decorative effects
**Effect:** SVG shape transforms into another shape

```javascript
// Requires GSAP MorphSVG plugin (Club GreenSock — paid license required)
// ⚠ Do NOT use MorphSVG in default mockups unless the project has a confirmed Club GreenSock license.
// Default: use CSS clip-path transitions as the free alternative below.

// CSS clip-path alternative (no plugin needed):
gsap.to('.morph-element', {
  clipPath: 'circle(50% at 50% 50%)',
  duration: 1,
  ease: "power2.inOut",
  scrollTrigger: { trigger: '.morph-element', start: "top 80%" }
});

// Or animate SVG path data with standard GSAP:
gsap.to('#svg-path', {
  attr: { d: 'M10,80 Q52.5,10,95,80 T180,80' },
  duration: 1,
  ease: "power2.inOut"
});
```

### Parallax Layers

**Use for:** Hero backgrounds, depth effects
**Effect:** Elements move at different rates on scroll

```javascript
gsap.to('.parallax-bg', {
  y: -100,
  ease: "none",
  scrollTrigger: {
    trigger: '.hero-section',
    start: "top top",
    end: "bottom top",
    scrub: true
  }
});

gsap.to('.parallax-mid', {
  y: -50,
  ease: "none",
  scrollTrigger: {
    trigger: '.hero-section',
    start: "top top",
    end: "bottom top",
    scrub: true
  }
});
```

### Scroll-Driven Progress Bar

**Use for:** Reading progress, section progress indicators
**Effect:** Bar fills as user scrolls

```javascript
gsap.to('.progress-bar', {
  scaleX: 1,
  transformOrigin: "left center",
  ease: "none",
  scrollTrigger: {
    trigger: document.body,
    start: "top top",
    end: "bottom bottom",
    scrub: true
  }
});
```

---

## Performance Guardrails

### ScrollTrigger.batch() — Batch Similar Elements

When many elements share the same scroll-triggered animation (e.g., a grid of cards), avoid creating individual ScrollTrigger instances per element. Use `ScrollTrigger.batch()` to group them into a single callback:

```javascript
// BAD: N individual ScrollTrigger instances
document.querySelectorAll('[data-animate="fade-up"]').forEach(card => {
  gsap.from(card, {
    y: 40,
    opacity: 0,
    duration: 0.6,
    scrollTrigger: { trigger: card, start: "top 85%" }
  });
});

// GOOD: One batched ScrollTrigger
ScrollTrigger.batch('[data-animate="fade-up"]', {
  onEnter: (batch) => {
    gsap.from(batch, {
      y: 40,
      opacity: 0,
      duration: 0.6,
      stagger: 0.1,
      overwrite: true
    });
  },
  start: "top 85%"
});
```

`batch()` fires its callback with an array of elements that entered the viewport together, so stagger values apply naturally across each visible group.

### Shared Timeline — One Trigger Per Container

When multiple animations play inside the same scrollable container, attach a single ScrollTrigger to one shared timeline instead of N separate triggers:

```javascript
// BAD: Three separate ScrollTriggers for one section
gsap.from('.hero-badge', { opacity: 0, scrollTrigger: { trigger: '.hero' } });
gsap.from('.hero-title', { y: 30, scrollTrigger: { trigger: '.hero' } });
gsap.from('.hero-cta',   { scale: 0.9, scrollTrigger: { trigger: '.hero' } });

// GOOD: Single ScrollTrigger on a shared timeline
const heroTl = gsap.timeline({
  scrollTrigger: {
    trigger: '.hero',
    start: "top 80%"
  }
});
heroTl
  .from('.hero-badge', { opacity: 0, duration: 0.4 })
  .from('.hero-title', { y: 30, duration: 0.5 }, "-=0.2")
  .from('.hero-cta',   { scale: 0.9, duration: 0.4 }, "-=0.2");
```

This reduces trigger count and guarantees correct sequencing without extra coordination.

### Trigger-Count Guidance

- **Rule of thumb:** Prefer `ScrollTrigger.batch()` when **>10 individually-triggered elements** exist on a page. Below that threshold, per-element triggers are fine.
- **Audit active triggers:** `ScrollTrigger.getAll().length` in devtools shows the current count. Aim to stay under ~50 active instances per page.
- **Use `ScrollTrigger.refresh()` sparingly** — call it only after layout shifts (e.g., dynamic content injection, accordion expand). Avoid calling it on every scroll event or in tight loops.
- **Kill what you don't need:** When removing animated elements from the DOM, kill their triggers: `ScrollTrigger.getById("myId")?.kill()`. Orphaned triggers waste memory and cause stale callbacks.

---

## Accessibility: Reduced Motion

**Always include this check:**

```javascript
// Respect user's motion preferences
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (prefersReducedMotion) {
  // Kill all ScrollTriggers
  ScrollTrigger.getAll().forEach(st => st.kill());
  // Make all animations instant
  gsap.globalTimeline.timeScale(1000);
  // Show all elements immediately
  gsap.set('[data-animate]', { opacity: 1, x: 0, y: 0, scale: 1 });
}
```

---

## Easing Reference

| Name | Value | Use Case |
|------|-------|----------|
| power2.out | `"power2.out"` | Most animations (natural deceleration) |
| power2.inOut | `"power2.inOut"` | Looping or symmetric animations |
| back.out(1.7) | `"back.out(1.7)"` | Overshoot effect, playful feel |
| elastic.out(1, 0.3) | `"elastic.out(1, 0.3)"` | Bouncy, spring-like motion |
| none | `"none"` | Linear, for scrub animations |
| expo.out | `"expo.out"` | Dramatic deceleration |
| circ.out | `"circ.out"` | Circular easing, smooth entry |

### GSAP vs CSS Easing Equivalents

| CSS | GSAP |
|-----|------|
| `ease-out` | `"power2.out"` |
| `ease-in-out` | `"power2.inOut"` |
| `cubic-bezier(0.22, 1, 0.36, 1)` | `"power3.out"` |
| `cubic-bezier(0.4, 0, 0.2, 1)` | `"power1.inOut"` |

---

## Duration Guidelines

| Animation Type | Duration | Notes |
|----------------|----------|-------|
| Micro-interactions (hover) | 0.15-0.25s | Quick, responsive |
| UI transitions | 0.3-0.4s | Noticeable but not slow |
| Page element reveals | 0.5-0.7s | Enough to draw attention |
| Complex sequences | 0.8-1.2s | For dramatic effect |
| Scrub animations | N/A | Duration controlled by scroll distance |

**Rule of thumb:** Faster is almost always better. If in doubt, make it faster.

---

## ScrollTrigger Quick Reference

| Property | What It Does | Example |
|----------|--------------|---------|
| `trigger` | Element to watch | `trigger: '.section'` |
| `start` | When to start | `start: "top 85%"` |
| `end` | When to end | `end: "bottom 20%"` |
| `toggleActions` | Enter/Leave/EnterBack/LeaveBack | `toggleActions: "play none none none"` |
| `scrub` | Tie progress to scroll | `scrub: 1` (1s smoothing) |
| `pin` | Fix element during animation | `pin: true` |
| `snap` | Snap to progress values | `snap: 0.25` |
| `markers` | Debug markers (dev only) | `markers: true` |
