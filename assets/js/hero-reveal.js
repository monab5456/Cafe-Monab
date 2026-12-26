document.addEventListener("DOMContentLoaded", () => {
  const hero = document.querySelector("[data-hero-reveal]");
  const sections = Array.from(document.querySelectorAll("[data-scroll-reveal]"));
  if (!hero && !sections.length) return;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const active = new Set();
  const revealed = new Set();
  let introObserver, scrollObserver, ready = false, stopped = false;

  const reveal = (group, stagger = 0) => {
    if (revealed.has(group)) return;
    revealed.add(group);
    if (motion.matches || document.hidden || !group.animate) return;
    const originals = new Map();
    const animations = new Set();
    let cleanupTimer;
    const cleanup = () => {
      window.clearTimeout(cleanupTimer);
      animations.forEach(animation => animation.cancel());
      animations.clear();
      originals.forEach((text, element) => { element.textContent = text; });
      originals.clear();
      active.delete(cleanup);
    };
    active.add(cleanup);
    const lines = [];
    try {
      group.querySelectorAll(".hero-eyebrow, .cafe-kicker, .story-kicker, h1, h2, h3, p, figcaption").forEach(element => {
        if (element.matches(".hero-eyebrow, .cafe-kicker, .story-kicker")) {
          lines.push([element]);
          return;
        }
        // Keep existing formatted lines and their transforms, such as the story heading.
        if (element.children.length) {
          Array.from(element.children).forEach(child => lines.push([child]));
          return;
        }
        const text = element.textContent;
        originals.set(element, text);
        const words = [];
        const nodes = text.split(/(\s+)/).filter(Boolean).map(part => {
          if (/^\s+$/.test(part)) return document.createTextNode(part);
          const word = document.createElement("span");
          word.className = "hero-reveal-word";
          word.textContent = part;
          words.push(word);
          return word;
        });
        element.replaceChildren(...nodes);
        let top = null, line;
        words.forEach(word => {
          const y = word.getBoundingClientRect().top;
          if (top === null || Math.abs(y - top) > 2) {
            line = [];
            lines.push(line);
            top = y;
          }
          line.push(word);
        });
      });
      if (lines.length) group.querySelectorAll("img").forEach(image => lines.unshift([image]));
      // Media-only groups and footer rows get the same gentle entrance.
      if (!lines.length) lines.push([group]);
      group.querySelectorAll(".hero-actions > *, .cafe-hero-actions > *, .cafe-text-link").forEach(action => lines.push([action]));
      lines.forEach((line, index) => line.forEach(element => {
        animations.add(element.animate([
          { opacity: 0, translate: "0 22px" },
          { opacity: 1, translate: "0 0" }
        ], { duration: 480, delay: stagger + index * 500 / Math.max(1, lines.length - 1), easing: "cubic-bezier(.4,0,.2,1)", fill: "both" }));
      }));
      cleanupTimer = window.setTimeout(cleanup, stagger + 1000);
    } catch (_) {
      cleanup();
    }
  };

  const start = () => {
    if (ready || stopped) return;
    ready = true;
    introObserver?.disconnect();
    if (hero && !window.location.hash) reveal(hero);
    if ("IntersectionObserver" in window) {
      scrollObserver = new IntersectionObserver(entries => {
        entries.filter(entry => entry.isIntersecting).forEach((entry, index) => {
          scrollObserver.unobserve(entry.target);
          reveal(entry.target, Math.min(index, 2) * 90);
        });
      }, { threshold: .12 });
      sections.forEach(section => scrollObserver.observe(section));
    }
  };
  const clearAnimations = () => Array.from(active).forEach(cleanup => cleanup());
  if (root.classList.contains("monab-intro-active")) {
    introObserver = new MutationObserver(() => {
      if (!root.classList.contains("monab-intro-active")) start();
    });
    introObserver.observe(root, { attributes: true, attributeFilter: ["class"] });
  } else start();
  const reduce = () => { if (motion.matches) clearAnimations(); };
  if (motion.addEventListener) motion.addEventListener("change", reduce);
  else motion.addListener(reduce);
  window.addEventListener("pagehide", () => {
    stopped = true;
    introObserver?.disconnect();
    scrollObserver?.disconnect();
    clearAnimations();
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    stopped = false;
    ready = false;
    start();
  });
  window.addEventListener("resize", clearAnimations);
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearAnimations(); });
});
