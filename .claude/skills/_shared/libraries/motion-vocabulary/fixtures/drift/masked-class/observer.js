const visibleClass = 'motion-visible';
document.querySelectorAll('[data-animate]').forEach(element => {
  element.classList.add('visible');
  element.style.setProperty('--motion-delay', element.dataset.delay);
});
window.matchMedia('(prefers-reduced-motion: reduce)');
