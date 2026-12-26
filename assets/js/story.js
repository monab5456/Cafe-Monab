document.addEventListener("DOMContentLoaded", () => {
  const stories = Array.from(document.querySelectorAll(".monab-story"));
  if (!stories.length) return;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const panels = stories.map(story => story.querySelector(".story-inner"));
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        if (!motion.matches) entry.target.classList.add("is-revealing");
      });
    }, { threshold:.12 });
    panels.forEach(panel => {
      observer.observe(panel);
      const parts = panel.querySelectorAll("[data-story-reveal]");
      parts[parts.length - 1]?.addEventListener("animationend", () => panel.classList.remove("is-revealing"));
    });
  }
  const cancelAnimations = () => {
    panels.forEach(panel => panel.classList.remove("is-revealing"));
  };
  const update = () => { if (motion.matches) cancelAnimations(); };
  if (motion.addEventListener) motion.addEventListener("change", update);
  else motion.addListener(update);
  window.addEventListener("pagehide", cancelAnimations);
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancelAnimations(); });
});
