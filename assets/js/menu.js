document.addEventListener("DOMContentLoaded", () => {
  const menu = document.querySelector(".menu-showcase");
  if (!menu) return;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cards = Array.from(menu.querySelectorAll(".menu-card"));
  const toast = menu.querySelector(".menu-toast");
  const activeAnimations = new Set();
  const animate = (element, frames, options) => {
    if (!element.animate) { element.remove(); return; }
    const animation = element.animate(frames, options);
    activeAnimations.add(animation);
    const clean = () => { activeAnimations.delete(animation); element.remove(); };
    animation.onfinish = clean;
    animation.oncancel = clean;
  };
  let observer;
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach((entry, index) => {
        observer.unobserve(entry.target);
        if (motion.matches) return;
        entry.target.style.setProperty("--enter-delay", `${Math.min(index, 2) * 120}ms`);
        entry.target.style.setProperty("--enter-tilt", `${cards.indexOf(entry.target) % 2 ? 3 : -3}deg`);
        entry.target.classList.add("is-entering");
      });
    }, { threshold: .08 });
    cards.forEach(card => {
      observer.observe(card);
      card.addEventListener("animationend", event => {
        if (event.target === card) card.classList.remove("is-entering");
      });
    });
  }
  let toastTimer;
  const pulseTimers = new Map();
  menu.addEventListener("monab:menu-add", event => {
    const button = event.target;
    const card = button.closest(".menu-card");
    if (!card) return;
    window.clearTimeout(toastTimer);
    toast.textContent = event.detail.added ? `${event.detail.name} added to your order` : `You already have 99 of this item in your order`;
    toast.classList.add("is-visible");
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2800);
    if (!event.detail.added || motion.matches) return;
    button.classList.remove("is-added");
    button.getBoundingClientRect();
    button.classList.add("is-added");
    window.clearTimeout(pulseTimers.get(button));
    pulseTimers.set(button, window.setTimeout(() => { button.classList.remove("is-added"); pulseTimers.delete(button); }, 800));
    const image = card.querySelector(".menu-cutout");
    const cart = document.querySelector("[data-cart-toggle]");
    if (!image || !cart || !image.naturalWidth) return;
    const start = image.getBoundingClientRect();
    const end = cart.getBoundingClientRect();
    const cup = image.cloneNode();
    cup.className = "menu-flying-cup";
    cup.alt = "";
    cup.setAttribute("aria-hidden", "true");
    cup.removeAttribute("loading");
    Object.assign(cup.style, { left: `${start.left}px`, top: `${start.top}px`, width: `${start.width}px`, height: `${start.height}px` });
    document.body.append(cup);
    const dx = end.left + end.width / 2 - (start.left + start.width / 2);
    const dy = end.top + end.height / 2 - (start.top + start.height / 2);
    animate(cup, [
      { transform: "translate(0, 0) scale(1)", opacity: 1, offset: 0 },
      { transform: `translate(${dx * .22}px, ${Math.min(-100, dy * .55)}px) scale(.8) rotate(-9deg)`, opacity: .95, offset: .4 },
      { transform: `translate(${dx}px, ${dy}px) scale(.06) rotate(8deg)`, opacity: 0, offset: 1 }
    ], { duration: 950, easing: "cubic-bezier(.4,0,.2,1)" });
  });
  const resetMotion = () => {
    if (!motion.matches) return;
    cards.forEach(card => card.classList.remove("is-entering"));
    Array.from(activeAnimations).forEach(animation => animation.cancel());
  };
  if (motion.addEventListener) motion.addEventListener("change", resetMotion);
  else motion.addListener(resetMotion);
  window.addEventListener("pagehide", () => {
    window.clearTimeout(toastTimer);
    toast.classList.remove("is-visible");
    pulseTimers.forEach((timer, button) => { window.clearTimeout(timer); button.classList.remove("is-added"); });
    pulseTimers.clear();
    Array.from(activeAnimations).forEach(animation => animation.cancel());
  });
});
