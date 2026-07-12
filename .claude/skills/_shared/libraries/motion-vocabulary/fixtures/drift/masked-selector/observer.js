const motionSelector = '[data-animate]';
document.querySelectorAll('[data-motion]').forEach(element => {
  element.classList.add('motion-visible');
  element.style.setProperty('--motion-delay', element.dataset.delay);
});
window.matchMedia('(prefers-reduced-motion: reduce)');
