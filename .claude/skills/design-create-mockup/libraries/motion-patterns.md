# Motion.js Animation Patterns

Common animation patterns for framework website mockups using Motion One library.

Use the canonical `data-animate` vocabulary from `_shared/libraries/motion-vocabulary/README.md`. Do not produce `data-reveal` attributes or any alternate hidden-by-default reveal namespace without a connected runtime driver and visible terminal state.

## Setup

Motion One is loaded via CDN:
```html
<script src="https://cdn.jsdelivr.net/npm/motion@11/dist/motion.min.js"
        crossorigin="anonymous"></script>
```

> **Version policy:** URL uses a floating major version (`@11`) for prototype convenience. For production with SRI, pin to an exact version and generate `integrity` hashes via [srihash.org](https://www.srihash.org/). Omit `integrity` rather than using placeholder values.

### Required Guard Pattern

All Motion.js code **must** be wrapped in the CDN Resilience Contract guard from `animation-strategy.md`. The fallback function must be defined **before** the CDN script tag (in its own `<script>` block) with `onerror="revealAllAnimatedElements()"` on the CDN tag.

In the guarded init block:

```javascript
if (typeof Motion !== 'undefined') {
  try {
    const { animate, stagger, inView, scroll } = Motion;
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

> **Prohibited:** Bare `const { animate } = Motion` without a `typeof` guard. Missing `clearTimeout(_cdnFallbackTimer)` after successful init (causes fallback to override active animations at 3s). See CDN Resilience Contract in `animation-strategy.md` for the full canonical three-block pattern.

---

## Page Load Animations

### Hero Fade Up

**Use for:** Hero headlines, subtitles, CTAs
**Effect:** Elements fade in and slide up on page load

```javascript
// HTML: Add data-animate="fade-up" to elements
// Optional: data-delay="0.2" for staggered timing

const heroElements = document.querySelectorAll('#hero [data-animate="fade-up"]');
heroElements.forEach((el, index) => {
  const delay = parseFloat(el.dataset.delay || index * 0.1);
  animate(el,
    { opacity: [0, 1], y: [30, 0] },
    { duration: 0.6, delay: delay, easing: 'ease-out' }
  );
});
```

### Staggered Children

**Use for:** Service cards, feature lists, team members
**Effect:** Children animate in sequence

```javascript
const cards = document.querySelectorAll('.service-card');
animate(cards,
  { opacity: [0, 1], y: [20, 0] },
  { duration: 0.4, delay: stagger(0.1) }
);
```

---

## Scroll-Triggered Animations

### Section Reveal

**Use for:** Any content section below the fold
**Effect:** Elements fade in when they enter viewport

```javascript
const animatedSections = document.querySelectorAll('[data-animate="fade-up"]');
animatedSections.forEach(el => {
  // Set initial state
  el.style.opacity = '0';
  el.style.transform = 'translateY(30px)';

  inView(el, () => {
    animate(el,
      { opacity: 1, y: 0 },
      { duration: 0.6, easing: 'ease-out' }
    );
  }, { margin: '-100px' }); // Trigger 100px before element enters
});
```

### Slide In from Side

**Use for:** Image + text sections, alternating layouts
**Effect:** Element slides in from left or right

```javascript
// HTML: data-animate="slide-left" or data-animate="slide-right"

document.querySelectorAll('[data-animate="slide-left"]').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateX(-50px)';

  inView(el, () => {
    animate(el, { opacity: 1, x: 0 }, { duration: 0.6, easing: 'ease-out' });
  });
});

document.querySelectorAll('[data-animate="slide-right"]').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateX(50px)';

  inView(el, () => {
    animate(el, { opacity: 1, x: 0 }, { duration: 0.6, easing: 'ease-out' });
  });
});
```

### Scale In

**Use for:** Stats, numbers, important callouts
**Effect:** Element scales in from smaller size

```javascript
document.querySelectorAll('[data-animate="scale-in"]').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'scale(0.8)';

  inView(el, () => {
    animate(el,
      { opacity: 1, scale: 1 },
      { duration: 0.5, easing: [0.22, 1, 0.36, 1] } // Custom ease-out
    );
  });
});
```

---

## Hover Interactions

### Button Scale

**Use for:** CTAs, buttons, clickable cards
**Effect:** Slight scale up on hover

```javascript
const buttons = document.querySelectorAll('.btn, [data-hover="scale"]');
buttons.forEach(btn => {
  btn.addEventListener('mouseenter', () => {
    animate(btn, { scale: 1.03 }, { duration: 0.2, easing: 'ease-out' });
  });
  btn.addEventListener('mouseleave', () => {
    animate(btn, { scale: 1 }, { duration: 0.2, easing: 'ease-out' });
  });
});
```

### Card Lift

**Use for:** Service cards, testimonial cards
**Effect:** Card lifts with shadow increase

```javascript
const cards = document.querySelectorAll('.card, [data-hover="lift"]');
cards.forEach(card => {
  card.addEventListener('mouseenter', () => {
    animate(card,
      { y: -8, boxShadow: '0 20px 40px rgba(0,0,0,0.15)' },
      { duration: 0.3, easing: 'ease-out' }
    );
  });
  card.addEventListener('mouseleave', () => {
    animate(card,
      { y: 0, boxShadow: '0 4px 6px rgba(0,0,0,0.1)' },
      { duration: 0.3, easing: 'ease-out' }
    );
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
const imageContainers = document.querySelectorAll('.image-zoom-container');
imageContainers.forEach(container => {
  const img = container.querySelector('img');
  container.addEventListener('mouseenter', () => {
    animate(img, { scale: 1.05 }, { duration: 0.4, easing: 'ease-out' });
  });
  container.addEventListener('mouseleave', () => {
    animate(img, { scale: 1 }, { duration: 0.4, easing: 'ease-out' });
  });
});
```

---

## Focus States

### Input Focus Ring

**Use for:** Form inputs, textareas
**Effect:** Animated focus ring expansion

```javascript
const inputs = document.querySelectorAll('input, textarea, select');
inputs.forEach(input => {
  input.addEventListener('focus', () => {
    animate(input,
      { boxShadow: '0 0 0 3px rgba(var(--brand-primary-rgb), 0.2)' },
      { duration: 0.2 }
    );
  });
  input.addEventListener('blur', () => {
    animate(input, { boxShadow: 'none' }, { duration: 0.2 });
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
    animate(mobileMenu,
      { opacity: [0, 1], height: ['0px', 'auto'] },
      { duration: 0.3, easing: 'ease-out' }
    );
  } else {
    animate(mobileMenu,
      { opacity: [1, 0] },
      { duration: 0.2 }
    ).finished.then(() => {
      mobileMenu.style.display = 'none';
    });
  }
});
```

### Header Scroll State

**Use for:** Fixed header background change on scroll
**Effect:** Header becomes solid after scrolling

```javascript
const header = document.querySelector('header');
let lastScroll = 0;

window.addEventListener('scroll', () => {
  const currentScroll = window.scrollY;

  if (currentScroll > 50) {
    header.classList.add('scrolled');
    animate(header,
      { backgroundColor: 'rgba(255,255,255,0.98)' },
      { duration: 0.3 }
    );
  } else {
    header.classList.remove('scrolled');
    animate(header,
      { backgroundColor: 'rgba(255,255,255,0.95)' },
      { duration: 0.3 }
    );
  }
});
```

---

## Special Effects

### Counter Animation

**Use for:** Stats, numbers, years of experience
**Effect:** Number counts up from 0

```javascript
function animateCounter(el, target, duration = 2) {
  const obj = { value: 0 };
  animate(obj, { value: target }, {
    duration: duration,
    easing: 'ease-out',
    onUpdate: () => {
      el.textContent = Math.round(obj.value);
    }
  });
}

// Usage
inView('.stat-number', (el) => {
  const target = parseInt(el.dataset.target);
  animateCounter(el, target);
});
```

### Testimonial Carousel Auto-Play

**Use for:** Testimonial sections
**Effect:** Testimonials fade between each other

```javascript
const testimonials = document.querySelectorAll('.testimonial');
let currentIndex = 0;

function showTestimonial(index) {
  testimonials.forEach((t, i) => {
    animate(t,
      { opacity: i === index ? 1 : 0 },
      { duration: 0.5 }
    );
    t.style.display = i === index ? 'block' : 'none';
  });
}

// Auto-advance every 5 seconds
setInterval(() => {
  currentIndex = (currentIndex + 1) % testimonials.length;
  showTestimonial(currentIndex);
}, 5000);
```

---

## Accessibility: Reduced Motion

**Always include this check:**

```javascript
// Respect user's motion preferences
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!prefersReducedMotion) {
  // Run animations
} else {
  // Show elements immediately without animation
  document.querySelectorAll('[data-animate]').forEach(el => {
    el.style.opacity = '1';
    el.style.transform = 'none';
  });
}
```

---

## Easing Reference

| Name | Value | Use Case |
|------|-------|----------|
| ease-out | `'ease-out'` | Most animations (natural deceleration) |
| ease-in-out | `'ease-in-out'` | Looping animations |
| spring | `[0.22, 1, 0.36, 1]` | Bouncy, playful feel |
| sharp | `[0.4, 0, 0.2, 1]` | Quick, snappy interactions |

---

## Duration Guidelines

| Animation Type | Duration | Notes |
|----------------|----------|-------|
| Micro-interactions (hover) | 0.15-0.25s | Quick, responsive |
| UI transitions | 0.3-0.4s | Noticeable but not slow |
| Page element reveals | 0.5-0.7s | Enough to draw attention |
| Complex sequences | 0.8-1.2s | For dramatic effect |

**Rule of thumb:** Faster is almost always better. If in doubt, make it faster.
