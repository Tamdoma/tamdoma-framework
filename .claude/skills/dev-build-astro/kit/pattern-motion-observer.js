/* global document, window, IntersectionObserver, getComputedStyle */

const motionSelector = '[data-animate]';
const visibleClass = 'motion-visible';
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const armedAttribute = 'data-motion-armed';

let activeObserver = null;
let initSeq = 0;

function staggerStepMs() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--motion-stagger-step').trim();
  const match = /^(\d+(?:\.\d+)?)(ms|s)$/.exec(raw);
  if (!match) return 0;
  return Number(match[1]) * (match[2] === 's' ? 1000 : 1);
}

function normalizeDelay(value, index, stepMs) {
  if (value) {
    return /^\d+(\.\d+)?$/.test(value) ? `${Number(value) * 1000}ms` : value;
  }

  return `${index * stepMs}ms`;
}

function revealElement(element) {
  element.classList.add(visibleClass);
}

function intersectsViewport(element) {
  const rect = element.getBoundingClientRect();
  return rect.top < window.innerHeight
    && rect.bottom > 0
    && rect.left < window.innerWidth
    && rect.right > 0;
}

// Arming waits for web fonts: a font swap moves elements, so "in view" is
// measured on the settled layout. Until then every element stays visible.
export function initMotion() {
  teardownMotion();

  const elements = Array.from(document.querySelectorAll(motionSelector));
  if (window.matchMedia(reducedMotionQuery).matches) {
    elements.forEach(revealElement);
    return Promise.resolve();
  }

  const seq = initSeq;
  return document.fonts.ready.then(() => {
    if (seq === initSeq) armMotion();
  });
}

function armMotion() {
  const armed = [];
  try {
    const elements = Array.from(document.querySelectorAll(motionSelector));
    const stepMs = staggerStepMs();
    const observer = new IntersectionObserver((entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry) => {
          revealElement(entry.target);
          observer.unobserve(entry.target);
        });
    });
    activeObserver = observer;

    elements.forEach((element, index) => {
      if (intersectsViewport(element)) {
        revealElement(element);
        return;
      }
      element.setAttribute(armedAttribute, '');
      armed.push(element);
      element.style.setProperty('--motion-delay', normalizeDelay(element.dataset.delay, index, stepMs));
      observer.observe(element);
    });
  } catch (error) {
    armed.forEach((element) => element.removeAttribute(armedAttribute));
    throw error;
  }
}

export function teardownMotion() {
  initSeq += 1;
  document.querySelectorAll(motionSelector).forEach((element) => {
    element.removeAttribute(armedAttribute);
    element.style.removeProperty('--motion-delay');
  });
  if (activeObserver) {
    activeObserver.disconnect();
    activeObserver = null;
  }
}
