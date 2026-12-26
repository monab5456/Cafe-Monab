document.addEventListener("DOMContentLoaded", () => {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const active = new Map();
  let lastBubble = -Infinity;
  const clear = () => {
    active.forEach((bubble, animation) => {
      animation.cancel();
      bubble.remove();
    });
    active.clear();
    lastBubble = -Infinity;
  };
  document.addEventListener("pointermove", event => {
    if (motion.matches || !pointer.matches || event.pointerType !== "mouse" || active.size >= 12) return;
    const now = performance.now();
    if (now - lastBubble < 70) return;
    lastBubble = now;
    const bubble = document.createElement("span");
    if (!bubble.animate) return;
    bubble.className = "monab-cursor-bubble";
    bubble.setAttribute("aria-hidden", "true");
    // Native dialogs occupy the top layer, so draw their trail inside them.
    const dialog = event.target.closest?.("dialog[open]");
    let x = event.clientX, y = event.clientY;
    if (dialog) {
      const rect = dialog.getBoundingClientRect();
      x += dialog.scrollLeft - rect.left - dialog.clientLeft;
      y += dialog.scrollTop - rect.top - dialog.clientTop;
    }
    bubble.style.left = `${x}px`;
    bubble.style.top = `${y}px`;
    (dialog || document.body).append(bubble);
    const animation = bubble.animate([
      { opacity: .45, transform: "translate(-50%, -50%) scale(1)" },
      { opacity: 0, transform: "translate(-50%, -25px) scale(.3)" }
    ], { duration: 750, easing: "ease-out" });
    active.set(animation, bubble);
    const cleanup = () => { active.delete(animation); bubble.remove(); };
    animation.onfinish = cleanup;
    animation.oncancel = cleanup;
  }, { passive: true });
  [motion, pointer].forEach(query => {
    const update = () => { if (motion.matches || !pointer.matches) clear(); };
    if (query.addEventListener) query.addEventListener("change", update);
    else query.addListener(update);
  });
  window.addEventListener("pagehide", clear);
  window.addEventListener("blur", clear);
  document.addEventListener("scroll", clear, { capture: true, passive: true });
  document.addEventListener("pointerout", event => { if (!event.relatedTarget) clear(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) clear(); });
});
