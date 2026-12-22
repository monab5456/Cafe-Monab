/* Runs at the start of <body>; without JavaScript the page remains visible. */
(() => {
  "use strict";
  const root = document.documentElement;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Anchor links should reach their destination immediately, including About Us.
  if (motion.matches || document.hidden || window.location.hash) return;

  const timing = { minimumFill: 900, maximumWait: 2300, finishFill: 160, zoom: 620, iris: 560, text: 640, hardStop: 4700 };
  const start = performance.now();
  const events = new AbortController();
  const timers = [];
  const inertElements = new Map();
  let loader;
  let frame;
  let items = [];
  let finished = false;
  let revealed = false;
  let exitAt = null;
  let exitFrom = 0;
  let progress = 0;
  let target = 0;
  let lastFrame = start;
  let parsed = false;
  let pageLoaded = document.readyState === "complete";
  let fontsReady = !document.fonts;
  let imageCount = 0;
  let imagesSettled = 0;

  const finish = () => {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    timers.forEach(clearTimeout);
    events.abort();
    const restoreFocus = loader?.contains(document.activeElement);
    loader?.remove();
    root.classList.remove("monab-intro-active", "monab-intro-reveal");
    inertElements.forEach((wasInert, element) => { element.inert = wasInert; });
    items.forEach(item => item.style.removeProperty("--monab-stagger"));
    if (restoreFocus) document.querySelector(".site-header a")?.focus({ preventScroll: true });
  };
  // Independent of resource events, animation frames, and CSS animation events.
  timers.push(setTimeout(finish, timing.hardStop));

  try {
    loader = document.createElement("div");
    loader.className = "monab-preloader";
    loader.dataset.phase = "loading";
    loader.innerHTML = `
      <div class="monab-preloader-stage">
        <div class="monab-preloader-mark" aria-hidden="true">
          <svg viewBox="-12 -12 324 216" focusable="false">
            <defs>
              <clipPath id="monab-liquid-clip" clipPathUnits="userSpaceOnUse">
                <path class="monab-liquid-level" transform="translate(0 210)" d="M-320 0 Q-280 -10 -240 0 T-160 0 T-80 0 T0 0 T80 0 T160 0 T240 0 T320 0 T400 0 T480 0 T560 0 T640 0 V440 H-320Z" />
              </clipPath>
            </defs>
            <g class="monab-mark-outline">
              <path d="M0 192 88 0 150 135 124 192Z" />
              <path d="M212 0 300 192H176L150 135Z" />
            </g>
            <g clip-path="url(#monab-liquid-clip)">
              <path class="monab-mark-gold" d="M0 192 88 0 150 135 124 192Z" />
              <path class="monab-mark-silver" d="M212 0 300 192H176L150 135Z" />
            </g>
          </svg>
        </div>
        <div class="monab-preloader-caption">
          <span class="monab-preloader-wordmark">MONAB</span>
          <span class="monab-preloader-message" role="status">Loading your cafe experience</span>
          <div class="monab-preloader-progress" role="progressbar" aria-label="Page loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div>
        </div>
      </div>`;
    document.body.append(loader);
    // If the dedicated stylesheet failed, never leave an unstyled blocker.
    if (getComputedStyle(loader).position !== "fixed") { finish(); return; }
    root.classList.add("monab-intro-active");
    const level = loader.querySelector(".monab-liquid-level");
    const mark = loader.querySelector(".monab-preloader-mark");
    const meter = loader.querySelector("[role=progressbar]");
    const meterFill = meter.querySelector("span");
    const message = loader.querySelector("[role=status]");
    const listen = (element, event, callback) => element.addEventListener(event, callback, { signal: events.signal });
    const ease = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
    const drawFill = (value, now) => {
      const wave = 80 * (Math.cos((now - start) * Math.PI / 700) - 1);
      level.setAttribute("transform", `translate(${wave} ${210 - value * 2.3})`);
      meterFill.style.transform = `scaleX(${value / 100})`;
    };
    const updateProgress = () => {
      if (finished || exitAt !== null) return;
      // Resource milestones, not simulated download percentages. Errors settle too.
      target = (parsed ? 20 : 0) + (parsed ? 50 * (imageCount ? imagesSettled / imageCount : 1) : 0) + (fontsReady ? 10 : 0) + (pageLoaded ? 20 : 0);
      meter.setAttribute("aria-valuenow", String(Math.round(target)));
    };
    const beginExit = now => {
      if (finished || exitAt !== null) return;
      exitAt = now;
      exitFrom = progress;
      loader.dataset.phase = "finishing";
      message.textContent = "Welcome to Cafe Monab";
      // At the time limit, reveal the usable page even if a resource is still pending.
      if (target < 100) meter.removeAttribute("aria-valuenow");
    };
    const revealHero = () => {
      if (revealed) return;
      revealed = true;
      const restoreFocus = loader.contains(document.activeElement);
      loader.remove();
      root.classList.replace("monab-intro-active", "monab-intro-reveal");
      inertElements.forEach((wasInert, element) => { element.inert = wasInert; });
      if (restoreFocus) document.querySelector(".site-header a")?.focus({ preventScroll: true });
    };
    const tick = now => {
      if (finished) return;
      if (now - start >= timing.hardStop) { finish(); return; }
      if (exitAt === null) {
        const wanted = Math.min(target, (now - start) / timing.minimumFill * 100);
        progress += (wanted - progress) * (1 - Math.exp(-(now - lastFrame) / 70));
        drawFill(progress, now);
        if ((target === 100 && progress >= 99.5) || now - start >= timing.maximumWait) beginExit(now);
      }
      if (exitAt !== null) {
        const elapsed = now - exitAt;
        drawFill(exitFrom + (100 - exitFrom) * ease(elapsed / timing.finishFill), now);
        if (!revealed && elapsed >= timing.finishFill) {
          loader.dataset.phase = "zoom";
          const scale = 1 + (Math.hypot(innerWidth, innerHeight) / mark.clientWidth * 7 - 1) * ease((elapsed - timing.finishFill) / timing.zoom);
          mark.style.transform = `scale(${scale})`;
        }
        const revealAt = timing.finishFill + timing.zoom;
        if (!revealed && elapsed >= revealAt) {
          loader.dataset.phase = "reveal";
          const amount = ease((elapsed - revealAt) / timing.iris);
          loader.style.setProperty("--monab-iris", `${amount * (Math.hypot(innerWidth, innerHeight) / 2 + 4)}px`);
          // Also dissolves gracefully in browsers without radial mask support.
          loader.style.opacity = String(1 - amount);
        }
        const textAt = revealAt + timing.iris;
        if (elapsed >= textAt) revealHero();
        if (elapsed >= textAt + timing.text) { finish(); return; }
      }
      lastFrame = now;
      frame = requestAnimationFrame(tick);
    };
    const onParsed = () => {
      if (finished || parsed) return;
      parsed = true;
      items = Array.from(document.querySelectorAll("[data-intro-item]"));
      items.forEach((item, i) => item.style.setProperty("--monab-stagger", `${Math.min(i, 3) * 80}ms`));
      Array.from(document.body.children).forEach(element => {
        if (element === loader || /^(SCRIPT|STYLE|LINK)$/.test(element.tagName)) return;
        inertElements.set(element, element.inert);
        element.inert = true;
      });
      const images = Array.from(document.images).filter(image => image.loading !== "lazy");
      imageCount = images.length;
      images.forEach(image => {
        if (image.complete) { imagesSettled++; return; }
        let settled = false;
        const settle = () => {
          if (settled || finished) return;
          settled = true;
          imagesSettled++;
          updateProgress();
        };
        listen(image, "load", settle);
        listen(image, "error", settle);
      });
      if (document.fonts) document.fonts.ready.then(() => { fontsReady = true; updateProgress(); }, () => { fontsReady = true; updateProgress(); });
      updateProgress();
    };
    listen(document, "keydown", event => { if (event.key === "Escape") finish(); });
    listen(document, "visibilitychange", () => { if (document.hidden) finish(); });
    listen(window, "pagehide", finish);
    listen(window, "pageshow", event => { if (event.persisted) finish(); });
    listen(motion, "change", () => { if (motion.matches) finish(); });
    listen(window, "load", () => { pageLoaded = true; updateProgress(); });
    if (document.readyState === "loading") listen(document, "DOMContentLoaded", onParsed);
    else onParsed();
    timers.push(setTimeout(() => beginExit(performance.now()), timing.maximumWait));
    frame = requestAnimationFrame(tick);
  } catch (error) {
    finish();
    console.warn("Monab intro skipped:", error);
  }
})();
