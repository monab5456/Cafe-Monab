document.addEventListener("DOMContentLoaded", () => {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onMediaChange = (query, callback) => {
    if (query.addEventListener) query.addEventListener("change", callback);
    else query.addListener(callback);
  };
  // Keep menus usable when the native dialog API is unavailable.
  const prepareDialog = (dialog) => {
    if (typeof dialog.showModal === "function") return;
    let returnFocus;
    const backgrounds = new Map();
    const backdrop = document.createElement("div");
    backdrop.className = "dialog-fallback-backdrop";
    backdrop.hidden = true;
    document.body.append(backdrop);
    dialog.classList.add("dialog-fallback");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.showModal = () => {
      returnFocus = document.activeElement;
      Array.from(document.body.children).forEach(element => {
        if (element === dialog || element === backdrop || /^(SCRIPT|STYLE|LINK)$/.test(element.tagName)) return;
        backgrounds.set(element, element.inert);
        element.inert = true;
      });
      dialog.setAttribute("open", "");
      dialog.open = true;
      backdrop.hidden = false;
      dialog.querySelector("button, a[href], input, textarea")?.focus();
    };
    dialog.close = () => {
      dialog.removeAttribute("open");
      dialog.open = false;
      backdrop.hidden = true;
      backgrounds.forEach((value, element) => { element.inert = value; });
      backgrounds.clear();
      returnFocus?.focus();
      dialog.dispatchEvent(new Event("close"));
    };
    backdrop.addEventListener("click", () => {
      if (dialog.dispatchEvent(new Event("cancel", { cancelable: true }))) dialog.close();
    });
    document.addEventListener("focusin", event => {
      if (dialog.open && !dialog.contains(event.target)) dialog.querySelector("button, a[href], input, textarea")?.focus();
    });
    dialog.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (dialog.dispatchEvent(new Event("cancel", { cancelable: true }))) dialog.close();
      }
      if (event.key !== "Tab") return;
      const controls = Array.from(dialog.querySelectorAll('button, a[href], input, textarea, [tabindex="0"]'))
        .filter(element => !element.disabled && element.getClientRects().length);
      const first = controls[0], last = controls[controls.length - 1];
      if ((event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    });
  };
  // The same responsive menu serves every page, using its existing link targets.
  const menuToggle = document.querySelector("[data-mobile-menu-toggle]");
  if (menuToggle) {
    const compactHeader = window.matchMedia("(max-width: 1200px)");
    const menuDialog = document.createElement("dialog");
    menuDialog.id = "mobile-navigation";
    menuDialog.className = "mobile-navigation";
    menuDialog.setAttribute("aria-label", "Main menu");
    const drawer = document.createElement("div");
    drawer.className = "mobile-menu-panel";
    const menuNav = document.createElement("nav");
    menuNav.className = "mobile-menu-links";
    menuNav.setAttribute("aria-label", "Explore Cafe Monab");
    document.querySelectorAll(".header-left .header-links a, .header-right .desktop-header-link").forEach((link) => {
      const copy = link.cloneNode(true);
      copy.className = "";
      copy.removeAttribute("data-nav-section");
      menuNav.append(copy);
    });
    const closeToggle = menuToggle.cloneNode(true);
    closeToggle.removeAttribute("data-mobile-menu-toggle");
    closeToggle.setAttribute("aria-label", "Close menu");
    closeToggle.setAttribute("autofocus", "");
    closeToggle.classList.add("mobile-menu-close");
    drawer.append(menuNav);
    menuDialog.append(drawer, closeToggle);
    document.body.append(menuDialog);
    prepareDialog(menuDialog);
    document.documentElement.classList.add("has-mobile-menu");
    let closeTimer;
    let closing = false;
    const finishClose = () => {
      window.clearTimeout(closeTimer);
      menuDialog.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
      closeToggle.setAttribute("aria-expanded", "false");
      if (menuDialog.open) menuDialog.close();
      document.documentElement.classList.remove("mobile-menu-open");
      closing = false;
    };
    const closeMenu = () => {
      if (!menuDialog.open || closing) return;
      closing = true;
      menuDialog.classList.remove("is-open");
      closeToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-expanded", "false");
      const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 280;
      closeTimer = window.setTimeout(finishClose, duration);
    };
    menuToggle.addEventListener("click", () => {
      if (!compactHeader.matches || menuDialog.open) return;
      const rect = menuToggle.getBoundingClientRect();
      menuDialog.style.setProperty("--menu-button-top", `${rect.top}px`);
      menuDialog.style.setProperty("--menu-button-left", `${rect.left}px`);
      menuDialog.style.setProperty("--menu-content-top", `${rect.bottom + 24}px`);
      menuDialog.showModal();
      document.documentElement.classList.add("mobile-menu-open");
      menuToggle.setAttribute("aria-expanded", "true");
      // Lay out the hidden panel before starting its entrance transition.
      drawer.getBoundingClientRect();
      menuDialog.classList.add("is-open");
      closeToggle.setAttribute("aria-expanded", "true");
      closeToggle.focus({ preventScroll: true });
    });
    closeToggle.addEventListener("click", closeMenu);
    menuDialog.addEventListener("cancel", (event) => { event.preventDefault(); closeMenu(); });
    menuDialog.addEventListener("click", (event) => { if (event.target === menuDialog) closeMenu(); });
    menuDialog.addEventListener("close", finishClose);
    menuNav.addEventListener("click", (event) => { if (event.target.closest("a")) finishClose(); });
    onMediaChange(compactHeader, finishClose);
  }
  // Flip the homepage hero between the three supplied product photos.
  const heroFlip = document.querySelector("[data-hero-flip]");
  if (heroFlip) {
    const front = heroFlip.querySelector(".hero-front");
    const back = heroFlip.querySelector(".hero-back");
    const photos = [
      { src: "assets/images/hero-carousel/caramel-boba-milk-tea.png", alt: "Cafe Monab caramel boba milk tea" },
      { src: "assets/images/hero-carousel/amber-iced-espresso.png", alt: "Cafe Monab amber iced espresso" },
      { src: "assets/images/hero-carousel/caramel-chocolate-sundae.png", alt: "Cafe Monab caramel chocolate sundae" }
    ];
    let photoIndex = 0;
    let flipTimer;
    let finishTimer;
    let flipping = false;
    const showNextPhoto = () => {
      if (motion.matches) return;
      if (document.hidden || heroFlip.matches(":hover, :focus-within")) {
        flipTimer = window.setTimeout(showNextPhoto, 1000);
        return;
      }
      photoIndex = (photoIndex + 1) % photos.length;
      flipping = true;
      heroFlip.classList.add("is-flipping");
      finishTimer = window.setTimeout(finishFlip, 1000);
    };
    const finishFlip = () => {
      if (!flipping) return;
      flipping = false;
      window.clearTimeout(finishTimer);
      front.src = photos[photoIndex].src;
      front.alt = photos[photoIndex].alt;
      back.src = photos[(photoIndex + 1) % photos.length].src;
      back.alt = photos[(photoIndex + 1) % photos.length].alt;
      heroFlip.style.transition = "none";
      heroFlip.classList.remove("is-flipping");
      heroFlip.getBoundingClientRect();
      heroFlip.style.transition = "";
      if (!motion.matches) flipTimer = window.setTimeout(showNextPhoto, 3000);
    };
    heroFlip.addEventListener("transitionend", (event) => {
      if (event.target === heroFlip && event.propertyName === "transform") finishFlip();
    });
    onMediaChange(motion, () => {
      window.clearTimeout(flipTimer);
      const wasFlipping = flipping;
      finishFlip();
      if (!motion.matches && !wasFlipping) flipTimer = window.setTimeout(showNextPhoto, 3000);
    });
    if (!motion.matches) flipTimer = window.setTimeout(showNextPhoto, 3000);
  }
  // Keep the homepage navigation highlight in sync with the visible section.
  const menuSection = document.getElementById("menu");
  const craftSection = document.getElementById("craft");
  const sectionNav = document.querySelectorAll(".nav-links [data-nav-section]");
  if (menuSection && craftSection && sectionNav.length) {
    const updateSectionNav = () => {
      const header = document.querySelector(".site-header");
      const marker = window.scrollY + (header?.offsetHeight || 0) + 80;
      let current = "home";
      if (craftSection.offsetTop <= marker) current = "craft";
      else if (menuSection.offsetTop <= marker) current = "menu";
      sectionNav.forEach((link) => {
        link.classList.toggle("active", link.dataset.navSection === current);
      });
    };
    window.addEventListener("scroll", updateSectionNav, { passive: true });
    window.addEventListener("resize", updateSectionNav);
    updateSectionNav();
  }

  // Select the display currency from the browser region; source prices stay unchanged.
  const currenciesByCountry = {
    US: "USD", IN: "INR", GB: "GBP", DE: "EUR", FR: "EUR", IT: "EUR",
    ES: "EUR", NL: "EUR", BE: "EUR", AT: "EUR", IE: "EUR", PT: "EUR",
    FI: "EUR", GR: "EUR", LU: "EUR", SI: "EUR", SK: "EUR", EE: "EUR",
    LV: "EUR", LT: "EUR", CY: "EUR", MT: "EUR", HR: "EUR", BG: "EUR",
    AD: "EUR", MC: "EUR", SM: "EUR", VA: "EUR", XK: "EUR",
    JP: "JPY", CH: "CHF", AU: "AUD", CA: "CAD", NZ: "NZD", SG: "SGD",
    CN: "CNY", HK: "HKD", ID: "IDR", IL: "ILS", KR: "KRW", MX: "MXN",
    MY: "MYR", PH: "PHP", TH: "THB", ZA: "ZAR", BR: "BRL", DK: "DKK",
    CZ: "CZK", HU: "HUF", PL: "PLN", RO: "RON", SE: "SEK", NO: "NOK",
    IS: "ISK", TR: "TRY"
  };
  // Fixed reference rates (currency units per euro), not a live exchange-rate feed.
  const eurosPerCurrency = {
    USD: 1.0855, JPY: 174.98, CZK: 24.474, DKK: 7.4740, GBP: 0.83418,
    HUF: 367.63, PLN: 4.4595, RON: 5.3495, SEK: 11.2745, CHF: 0.9324,
    ISK: 136.80, NOK: 10.6480, TRY: 55.4666, AUD: 1.6486, BRL: 6.2003,
    CAD: 1.5530, CNY: 7.2427, HKD: 8.5007, IDR: 19954.10, ILS: 3.5635,
    INR: 100.7088, KRW: 1435.29, MXN: 21.5146, MYR: 4.5016, NZD: 2.0067,
    PHP: 69.532, SGD: 1.4035, THB: 36.766, ZAR: 18.9099, EUR: 1
  };
  const browserLocales = navigator.languages?.length ? navigator.languages : [navigator.language || "en-IN"];
  let locale = "en-IN";
  for (const candidate of browserLocales) {
    try { locale = Intl.getCanonicalLocales(candidate)[0]; break; } catch (_) {}
  }
  const country = typeof Intl.Locale === "function" ? new Intl.Locale(locale).region : locale.split("-").slice(1).find(part => /^[A-Z]{2}$/.test(part));
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const timezoneCurrencies = {
    "Asia/Kolkata": "INR", "Asia/Calcutta": "INR", "Europe/London": "GBP",
    "America/New_York": "USD", "America/Chicago": "USD", "America/Denver": "USD",
    "America/Los_Angeles": "USD", "America/Phoenix": "USD", "Pacific/Honolulu": "USD",
    "America/Toronto": "CAD", "America/Vancouver": "CAD", "Europe/Paris": "EUR",
    "Europe/Berlin": "EUR", "Europe/Rome": "EUR", "Europe/Madrid": "EUR",
    "Europe/Amsterdam": "EUR", "Europe/Dublin": "EUR", "Europe/Zurich": "CHF",
    "Asia/Tokyo": "JPY", "Asia/Seoul": "KRW", "Asia/Singapore": "SGD",
    "Asia/Shanghai": "CNY", "Asia/Hong_Kong": "HKD", "Australia/Sydney": "AUD",
    "Australia/Melbourne": "AUD", "Australia/Perth": "AUD", "Pacific/Auckland": "NZD"
  };
  const currency = currenciesByCountry[country] || (!country && timezoneCurrencies[timezone]) || "INR";
  const usdRate = eurosPerCurrency.USD;
  const currencyRate = eurosPerCurrency[currency] || usdRate;
  const convertCurrency = (amount, baseCurrency = "USD") => {
    const baseRate = eurosPerCurrency[baseCurrency] || usdRate;
    return amount * currencyRate / baseRate;
  };
  const currencyFormatter = new Intl.NumberFormat(locale, { style: "currency", currency });
  const currencyScale = 10 ** currencyFormatter.resolvedOptions().maximumFractionDigits;
  const formatMinorUnits = (amount) => currencyFormatter.format(amount / currencyScale);
  const formatCurrency = (amount, baseCurrency = "USD") => currencyFormatter.format(convertCurrency(amount, baseCurrency));
  const cartKey = "cafeMonabCart";
  const couponKey = "cafeMonabCoupon";
  const couponRates = { MONAB10: 0.1, NEWYEAR20: 0.2 };
  const normalizeCoupon = value => {
    if (typeof value !== "string" || value.length > 40) return "";
    const code = value.replace(/\s+/g, "").toUpperCase();
    return Object.prototype.hasOwnProperty.call(couponRates, code) ? code : "";
  };
  const readCoupon = () => {
    try {
      const saved = localStorage.getItem(couponKey);
      if (saved !== null) return normalizeCoupon(saved);
      // Migrate older carts' per-item MONAB10 selection to one order coupon.
      const raw = localStorage.getItem(cartKey) || "[]";
      const legacy = raw.length <= 100000 ? JSON.parse(raw) : [];
      return Array.isArray(legacy) && legacy.some(item => item && item.couponApplied === true) ? "MONAB10" : "";
    } catch (_) { return ""; }
  };
  let activeCoupon = readCoupon();
  try { localStorage.setItem(couponKey, activeCoupon); } catch (_) {}
  let refreshCartCoupon = () => {};
  const setCoupon = value => {
    const code = normalizeCoupon(value);
    if (value !== "" && !code) return false;
    activeCoupon = code;
    try { localStorage.setItem(couponKey, code); } catch (_) {}
    renderProductPricing();
    refreshCartCoupon();
    return true;
  };
  // Round each unit's discounts in the displayed currency so every visible row adds up.
  const calculatePrices = (amount, baseCurrency, coupon = "") => {
    const base = Math.round(convertCurrency(amount, baseCurrency) * currencyScale);
    const productDiscount = Math.round(base * 0.1);
    const listed = base - productDiscount;
    const couponDiscount = Math.round(listed * (couponRates[normalizeCoupon(coupon)] || 0));
    return { base, productDiscount, listed, couponDiscount, total: listed - couponDiscount };
  };
  document.querySelectorAll(".currency-price").forEach((price) => {
    const amount = Number(price.dataset.value);
    if (!Number.isFinite(amount)) return;
    price.textContent = formatCurrency(amount, price.dataset.currency);
  });

  const pricingBox = document.querySelector("[data-product-pricing]");
  const productBasePrice = Number(pricingBox?.dataset.basePrice);
  const productBaseCurrency = pricingBox?.dataset.baseCurrency;
  const renderProductPricing = () => {
    if (!pricingBox || !Number.isFinite(productBasePrice)) return;
    const prices = calculatePrices(productBasePrice, productBaseCurrency, activeCoupon);
    const currentPrice = pricingBox.querySelector("[data-current-price-display]");
    const basePrice = pricingBox.querySelector("[data-base-price-display]");
    currentPrice.textContent = formatMinorUnits(prices.total);
    currentPrice.setAttribute("aria-label", `${activeCoupon ? "Price after coupon" : "Listed price"} ${currentPrice.textContent}`);
    basePrice.textContent = formatMinorUnits(prices.base);
    basePrice.setAttribute("aria-label", `Base price ${basePrice.textContent}`);
    pricingBox.querySelectorAll("[data-apply-coupon]").forEach(button => {
      const applied = button.dataset.applyCoupon === activeCoupon;
      button.disabled = applied;
      button.textContent = applied ? "Applied" : "Apply";
      button.setAttribute("aria-pressed", String(applied));
    });
  };
  renderProductPricing();

  // Search and recommend products from the shared catalog on every page.
  const searchForm = document.querySelector(".site-search");
  const searchInput = searchForm?.querySelector('input[name="search"]');
  const searchToggle = searchForm?.querySelector("[data-search-toggle]");
  const suggestions = searchForm?.querySelector("[data-search-suggestions]");
  const productGrid = document.querySelector(".product-grid");
  const specialtyGroups = document.querySelector(".specialty-groups");
  const products = [
    ["Black Coffee", "black-coffee", "black coffee coffee", 4.50, "USD"],
    ["Latte", "latte", "latte coffee", 5.50, "USD"],
    ["Cappuccino", "cappuccino", "cappuccino coffee", 5.25, "USD"],
    ["Americano", "americano", "americano coffee", 4.25, "USD"],
    ["Iced Tea and Coffee", "iced-tea-and-coffee", "iced tea coffee", 5.75, "USD"],
    ["Vanilla Ice Cream with Milk", "vanilla-ice-cream-with-milk", "vanilla ice cream milk", 6.25, "USD"],
    ["Black Tea", "black-tea", "black tea", 4.00, "USD"],
    ["Green Tea", "green-tea", "green tea", 4.50, "USD"],
    ["Chocolate Ice Cream", "chocolate-ice-cream", "chocolate ice cream cocoa dessert scoop", 400.00, "INR"],
    ["Mango Ice Cream", "mango-ice-cream", "mango ice cream fruit dessert scoop", 380.00, "INR"],
    ["Milk Tea", "milk-tea", "milk tea black tea creamy warm", 180.00, "INR"],
    ["Boba Tea", "boba-tea", "boba tea bubble tea milk tea tapioca pearls iced", 320.00, "INR"]
  ];
  const matchesSearch = (text, query) => query.trim().toLowerCase().split(/\s+/)
    .every(word => text.toLowerCase().includes(word));
  const productSearchText = ([name, slug, terms]) => `${name} ${slug.replace(/-/g, " ")} ${terms}`;
  if (searchForm && searchInput && searchToggle && suggestions) {
    const isProductPage = window.location.pathname.includes("/products/");
    const productHref = (slug) => `${isProductPage ? "" : "products/"}${slug}.html`;
    const drawSuggestions = () => {
      const query = searchInput.value.trim().toLowerCase();
      suggestions.replaceChildren();
      if (!query) { suggestions.hidden = true; return; }
      const matches = products.filter(product => matchesSearch(productSearchText(product), query)).slice(0, 5);
      if (!matches.length) {
        const empty = document.createElement("span");
        empty.className = "search-suggestion-empty";
        empty.textContent = "No matching products";
        suggestions.append(empty);
      } else matches.forEach(([name, slug]) => {
        const link = document.createElement("a");
        link.className = "search-suggestion";
        link.href = productHref(slug);
        link.textContent = name;
        suggestions.append(link);
      });
      suggestions.hidden = false;
    };
    searchToggle.addEventListener("click", () => {
      const opening = searchForm.classList.contains("is-collapsed");
      searchForm.classList.toggle("is-collapsed", !opening);
      searchToggle.setAttribute("aria-expanded", String(opening));
      searchToggle.setAttribute("aria-label", opening ? "Close product search" : "Open product search");
      if (opening) searchInput.focus();
      else suggestions.hidden = true;
    });
    searchInput.addEventListener("input", () => {
      drawSuggestions();
      if (specialtyGroups) filterHomeProducts(searchInput.value, specialtyGroups);
      else if (productGrid) filterProductCards(searchInput.value, productGrid);
    });
    searchInput.addEventListener("focus", drawSuggestions);
    document.addEventListener("click", (event) => {
      if (!searchForm.contains(event.target)) {
        suggestions.hidden = true;
        if (window.matchMedia("(max-width: 1200px)").matches) {
          searchForm.classList.add("is-collapsed");
          searchToggle.setAttribute("aria-expanded", "false");
          searchToggle.setAttribute("aria-label", "Open product search");
        }
      }
    });
    searchForm.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      searchForm.classList.add("is-collapsed");
      suggestions.hidden = true;
      searchToggle.setAttribute("aria-expanded", "false");
      searchToggle.setAttribute("aria-label", "Open product search");
      searchToggle.focus();
    });
    searchInput.value = new URLSearchParams(window.location.search).get("search") || "";
    if (searchInput.value) {
      searchForm.classList.remove("is-collapsed");
      searchToggle.setAttribute("aria-expanded", "true");
      searchToggle.setAttribute("aria-label", "Close product search");
      drawSuggestions();
    }
    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!searchInput.value.trim()) { searchInput.focus(); return; }
      const firstMatch = products.find(product => matchesSearch(productSearchText(product), searchInput.value));
      if (firstMatch) window.location.href = productHref(firstMatch[1]);
      else if (specialtyGroups || productGrid) {
        if (specialtyGroups) filterHomeProducts(searchInput.value, specialtyGroups);
        else filterProductCards(searchInput.value, productGrid);
      }
    });
  }
  const filterHomeProducts = (value, group) => {
    const groups = Array.from(group.querySelectorAll(".specialty-group"));
    const emptyMessage = group.parentElement.querySelector(".search-no-results") || document.createElement("p");
    emptyMessage.className = "search-no-results";
    emptyMessage.textContent = "No menu items match that search.";
    if (!emptyMessage.isConnected) { emptyMessage.hidden = true; group.after(emptyMessage); }
    const query = value.trim().toLowerCase();
    let count = 0;
    groups.forEach((item) => {
      const product = products.find(([, slug]) => slug === item.dataset.productSlug);
      const matches = matchesSearch(product ? productSearchText(product) : `${item.textContent} ${item.dataset.search || ""}`, query);
      item.hidden = !matches;
      if (matches) count++;
    });
    emptyMessage.hidden = count > 0;
  };
  const filterProductCards = (value, grid) => {
    const cards = Array.from(grid.querySelectorAll(".product-card"));
    const emptyMessage = grid.parentElement.querySelector(".search-no-results") || document.createElement("p");
    emptyMessage.className = "search-no-results";
    emptyMessage.textContent = "No menu items match that search.";
    if (!emptyMessage.isConnected) { emptyMessage.hidden = true; grid.after(emptyMessage); }
    const query = value.trim().toLowerCase();
    let count = 0;
    cards.forEach((card) => {
      const matches = matchesSearch(`${card.textContent} ${card.dataset.search || ""}`, query);
      card.hidden = !matches;
      if (matches) count++;
    });
    emptyMessage.hidden = count > 0;
  };
  if (searchForm && searchInput && specialtyGroups) {
    filterHomeProducts(searchInput.value, specialtyGroups);
  } else if (searchForm && searchInput && productGrid) {
    filterProductCards(searchInput.value, productGrid);
  }

  // Browser-local cart shared by menu and product pages.
  const siteRoot = new URL(window.location.pathname.includes("/products/") ? "../" : "./", window.location.href);
  const maxQuantity = 99;
  // Cloudflare Pages redirects .html URLs to clean URLs; cart IDs stay canonical.
  const productKey = slug => new URL(`products/${slug}.html`, siteRoot).pathname;
  const productFromPath = path => typeof path === "string" ? products.find(([, slug]) =>
    path === productKey(slug) || path === productKey(slug).replace(/\.html$/, "")) : undefined;
  const productImage = slug => new URL(`assets/images/${slug}/${["boba-tea", "milk-tea", "chocolate-ice-cream", "mango-ice-cream"].includes(slug) ? "signature-serve.png" : "photo-1.png"}`, siteRoot).href;
  const safeCartImage = (value, slug) => {
    if (typeof value === "string" && value.length < 2048) {
      try {
        const url = new URL(value, window.location.href);
        const localImages = new URL("assets/images/", siteRoot);
        if (!url.username && !url.password &&
          ((url.origin === localImages.origin && url.pathname.startsWith(localImages.pathname)) ||
           (url.protocol === "https:" && url.hostname === "images.unsplash.com" && !url.port))) return url.href;
      } catch (_) {}
    }
    return productImage(slug);
  };
  // Persist identifiers and quantities; never trust stored names, prices or arbitrary URLs.
  const normalizeCart = saved => {
    if (!Array.isArray(saved)) return [];
    const normalized = [];
    saved.slice(0, 100).forEach(item => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return;
      const product = productFromPath(item.key) || (!item.key && typeof item.name === "string" ?
        products.find(([name]) => item.name === name) : undefined);
      if (!product) return;
      const [name, slug, , markedPrice, baseCurrency] = product;
      const rawQuantity = item.quantity == null ? 1 : (typeof item.quantity === "number" || typeof item.quantity === "string") ? Number(item.quantity) : NaN;
      if (!Number.isFinite(rawQuantity) || rawQuantity < 1) return;
      const quantity = Math.min(maxQuantity, Math.floor(rawQuantity));
      const key = productKey(slug);
      const existing = normalized.find(row => row.key === key);
      if (existing) existing.quantity = Math.min(maxQuantity, existing.quantity + quantity);
      else normalized.push({ key, name, markedPrice, baseCurrency, quantity, image: safeCartImage(item.image, slug) });
    });
    return normalized;
  };
  const readCart = () => {
    try {
      const raw = localStorage.getItem(cartKey) || "[]";
      return raw.length <= 100000 ? normalizeCart(JSON.parse(raw)) : [];
    } catch (_) { return []; }
  };
  let cart = readCart();
  const saveCart = () => {
    try { localStorage.setItem(cartKey, JSON.stringify(cart)); } catch (_) {}
  };
  // Menu additions use the same trusted catalog and discount calculation as product pages.
  const addMenuItem = (slug, image) => {
    const product = products.find(product => product[1] === slug);
    if (!product) return false;
    const [name, , , markedPrice, baseCurrency] = product;
    const key = productKey(slug);
    const existing = cart.find(item => item.key === key);
    if (existing?.quantity >= maxQuantity) return false;
    if (existing) existing.quantity++;
    else cart.push({ key, name, markedPrice, baseCurrency, image: safeCartImage(image, slug), quantity: 1 });
    cart = normalizeCart(cart);
    saveCart();
    return true;
  };
  document.querySelectorAll(".menu-card[data-product-slug]").forEach(card => {
    const product = products.find(product => product[1] === card.dataset.productSlug);
    if (product) card.querySelector("[data-menu-price]").textContent = formatMinorUnits(calculatePrices(product[3], product[4]).listed);
  });
  const cartButton = document.querySelector("[data-cart-toggle]");
  if (cartButton) {
    const dialog = document.createElement("dialog");
    dialog.className = "cart-dialog";
    dialog.setAttribute("aria-labelledby", "cart-title");
    dialog.innerHTML = '<div class="cart-drawer"><div class="cart-dialog-head"><div><p class="cart-eyebrow">CAFE MONAB</p><h2 id="cart-title">Your Cart <span data-cart-heading-count>(0)</span></h2></div><button class="cart-dialog-close" type="button" data-cart-close aria-label="Close cart">×</button></div><p class="cart-empty" data-cart-empty>Your cart is empty. Add something lovely from our menu.</p><div class="cart-items" data-cart-items></div><label class="cart-note-label" for="cart-order-note">Add order note</label><textarea id="cart-order-note" class="cart-order-note" data-cart-note maxlength="1000" rows="2" placeholder="Anything we should know?"></textarea><div class="cart-summary" data-cart-summary hidden><h3>Price summary</h3><div class="cart-summary-row"><span>Price</span><span data-summary-original></span></div><div class="cart-summary-row discount"><span>Product discount (10%)</span><span data-summary-product-discount></span></div><div class="cart-summary-row discount"><span data-summary-coupon-label>Coupon savings</span><span data-summary-coupon-discount></span></div><div class="cart-summary-row"><span>Shipping</span><span data-summary-shipping>Free</span></div><div class="cart-summary-row cart-grand-total"><strong>Total</strong><strong data-summary-total></strong></div><p class="cart-savings" data-cart-savings role="status" aria-atomic="true"></p><button class="cart-checkout" type="button" data-cart-checkout>Checkout</button><p class="cart-checkout-note" data-checkout-note role="status" hidden>Thank you for choosing us.</p></div></div>';
    document.body.append(dialog);
    prepareDialog(dialog);
    const itemList = dialog.querySelector("[data-cart-items]");
    const emptyNote = dialog.querySelector("[data-cart-empty]");
    const summary = dialog.querySelector("[data-cart-summary]");
    const noteField = dialog.querySelector("[data-cart-note]");
    try { noteField.value = (localStorage.getItem("cafeMonabOrderNote") || "").slice(0, 1000); } catch (_) {}
    noteField.addEventListener("input", () => {
      try { localStorage.setItem("cafeMonabOrderNote", noteField.value.slice(0, 1000)); } catch (_) {}
    });
    const renderCart = (focusIndex, action = "minus") => {
      itemList.replaceChildren();
      const count = cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
      cartButton.querySelector("[data-cart-count]").textContent = count > 99 ? "99+" : String(count);
      cartButton.setAttribute("aria-label", `Open cart, ${count} ${count === 1 ? "item" : "items"}`);
      dialog.querySelector("[data-cart-heading-count]").textContent = `(${count})`;
      emptyNote.hidden = cart.length > 0;
      summary.hidden = cart.length === 0;
      dialog.querySelector("[data-summary-coupon-label]").textContent = activeCoupon ? `${activeCoupon} savings` : "Coupon savings";
      dialog.querySelector("[data-checkout-note]").hidden = true;
      let markedTotal = 0;
      let productDiscount = 0;
      let couponDiscount = 0;
      let total = 0;
      cart.forEach((item, index) => {
        const quantity = Math.max(1, Number(item.quantity) || 1);
        const prices = calculatePrices(item.markedPrice, item.baseCurrency, activeCoupon);
        markedTotal += prices.base * quantity;
        productDiscount += prices.productDiscount * quantity;
        couponDiscount += prices.couponDiscount * quantity;
        total += prices.total * quantity;
        const row = document.createElement("article");
        row.className = "cart-item";
        const image = document.createElement("img");
        image.className = "cart-item-image";
        image.src = item.image;
        image.addEventListener("error", () => { image.src = new URL("assets/images/cafe-monab-logo.png", siteRoot).href; }, { once: true });
        image.alt = item.name || "Cafe Monab menu item";
        const content = document.createElement("div");
        content.className = "cart-item-content";
        const title = document.createElement("h3");
        title.textContent = item.name || "Cafe Monab item";
        const price = document.createElement("strong");
        price.className = "cart-item-price";
        price.textContent = formatMinorUnits(prices.total);
        const controls = document.createElement("div");
        controls.className = "cart-quantity";
        const minus = document.createElement("button");
        minus.type = "button";
        minus.dataset.cartAction = "minus";
        minus.textContent = "−";
        minus.setAttribute("aria-label", `Decrease ${item.name} quantity`);
        minus.addEventListener("click", () => {
          if (quantity <= 1) cart.splice(index, 1);
          else cart[index].quantity = quantity - 1;
          saveCart(); renderCart(index);
        });
        const quantityText = document.createElement("span");
        quantityText.textContent = String(quantity);
        const plus = document.createElement("button");
        plus.type = "button";
        plus.dataset.cartAction = "plus";
        plus.disabled = quantity >= maxQuantity;
        plus.textContent = "+";
        plus.setAttribute("aria-label", `Increase ${item.name} quantity`);
        plus.addEventListener("click", () => { cart[index].quantity = Math.min(maxQuantity, quantity + 1); saveCart(); renderCart(index, quantity + 1 >= maxQuantity ? "minus" : "plus"); });
        controls.append(minus, quantityText, plus);
        content.append(title, price, controls);
        if (activeCoupon) {
          const couponLabel = document.createElement("small");
          couponLabel.className = "cart-item-coupon";
          couponLabel.textContent = `${activeCoupon} applied`;
          content.append(couponLabel);
        }
        const remove = document.createElement("button");
        remove.className = "cart-item-remove";
        remove.type = "button";
        remove.dataset.cartAction = "remove";
        remove.textContent = "×";
        remove.setAttribute("aria-label", `Remove ${item.name} from cart`);
        remove.addEventListener("click", () => { cart.splice(index, 1); saveCart(); renderCart(index, "remove"); });
        row.append(image, content, remove);
        itemList.append(row);
      });
      dialog.querySelector("[data-summary-original]").textContent = formatMinorUnits(markedTotal);
      dialog.querySelector("[data-summary-product-discount]").textContent = `−${formatMinorUnits(productDiscount)}`;
      dialog.querySelector("[data-summary-coupon-discount]").textContent = `−${formatMinorUnits(couponDiscount)}`;
      dialog.querySelector("[data-summary-total]").textContent = formatMinorUnits(total);
      dialog.querySelector("[data-cart-savings]").textContent = `You will save ${formatMinorUnits(productDiscount + couponDiscount)} on this order`;
      if (Number.isInteger(focusIndex)) {
        const row = itemList.children[Math.min(focusIndex, cart.length - 1)];
        (row?.querySelector(`[data-cart-action="${action}"]`) || dialog.querySelector("[data-cart-close]")).focus({ preventScroll: true });
      }
    };
    refreshCartCoupon = () => renderCart();
    let closeCartTimer;
    const openCart = () => {
      renderCart();
      window.clearTimeout(closeCartTimer);
      dialog.classList.remove("is-closing");
      document.documentElement.classList.add("cart-open");
      if (!dialog.open) {
        dialog.classList.remove("is-closing", "is-open");
        dialog.showModal();
        dialog.getBoundingClientRect();
        requestAnimationFrame(() => dialog.classList.add("is-open"));
      } else dialog.classList.add("is-open");
      cartButton.setAttribute("aria-expanded", "true");
    };
    const closeCart = () => {
      if (!dialog.open || dialog.classList.contains("is-closing")) return;
      dialog.classList.remove("is-open");
      dialog.classList.add("is-closing");
      closeCartTimer = window.setTimeout(() => { if (dialog.open) dialog.close(); }, motion.matches ? 0 : 320);
    };
    cartButton.addEventListener("click", openCart);
    dialog.querySelector("[data-cart-close]").addEventListener("click", closeCart);
    dialog.addEventListener("cancel", (event) => { event.preventDefault(); closeCart(); });
    dialog.addEventListener("close", () => {
      window.clearTimeout(closeCartTimer);
      document.documentElement.classList.remove("cart-open");
      dialog.classList.remove("is-open", "is-closing");
      cartButton.setAttribute("aria-expanded", "false");
    });
    dialog.addEventListener("click", (event) => { if (event.target === dialog) closeCart(); });
    dialog.querySelector("[data-cart-checkout]").addEventListener("click", () => {
      dialog.querySelector("[data-checkout-note]").hidden = false;
    });
    const addCurrentProduct = (openAfterAdd) => {
      const name = document.querySelector(".detail-title")?.textContent.trim() || "Cafe Monab item";
      if (!pricingBox || !Number.isFinite(productBasePrice)) return;
      const image = document.querySelector("#main-product-photo")?.src || "";
      const product = productFromPath(window.location.pathname);
      if (!product) return;
      const key = productKey(product[1]);
      const existing = cart.find(item => item.key === key);
      if (existing) {
        existing.quantity = Math.min(maxQuantity, existing.quantity + 1);
        existing.baseCurrency = productBaseCurrency;
        existing.markedPrice = productBasePrice;
        existing.image = image;
      } else {
        cart.push({ key, name, markedPrice: productBasePrice, baseCurrency: productBaseCurrency, image, quantity: 1 });
      }
      cart = normalizeCart(cart);
      saveCart();
      renderCart();
      if (openAfterAdd) openCart();
    };
    document.querySelectorAll("[data-menu-add]").forEach(button => {
      button.disabled = false;
      button.addEventListener("click", () => {
        const card = button.closest(".menu-card");
        const image = card.querySelector(".menu-cutout");
        const added = addMenuItem(button.dataset.menuAdd, image.src);
        renderCart();
        button.dispatchEvent(new CustomEvent("monab:menu-add", { bubbles: true, detail: { added, name: card.querySelector("h3").textContent } }));
      });
    });
    document.querySelectorAll("[data-add-to-cart]").forEach((button) => button.addEventListener("click", () => addCurrentProduct(true)));
    document.querySelectorAll("[data-buy-now]").forEach((button) => button.addEventListener("click", () => addCurrentProduct(true)));
    window.addEventListener("storage", event => {
      if (event.key === cartKey || event.key === couponKey || event.key === null) {
        cart = readCart();
        activeCoupon = readCoupon();
        renderProductPricing();
        renderCart();
      }
      if ((event.key === "cafeMonabOrderNote" || event.key === null) && document.activeElement !== noteField) {
        try { noteField.value = (localStorage.getItem("cafeMonabOrderNote") || "").slice(0, 1000); } catch (_) {}
      }
    });
    renderCart();
  }

  document.querySelectorAll(".product-card[data-href]").forEach((card) => {
    const openCard = () => { window.location.href = card.dataset.href; };
    card.addEventListener("click", openCard);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openCard();
      }
    });
  });

  // Interactive product gallery switcher on product pages
  const mainImg = document.getElementById("main-product-photo");
  const mainTitle = document.getElementById("gallery-photo-title");
  const mainDesc = document.getElementById("gallery-photo-desc");
  const thumbBtns = document.querySelectorAll(".thumb-btn");

  if (mainImg && thumbBtns.length > 0) {
    let galleryTimer;
    let resumeGalleryTimer;
    let activeIndex = 0;
    const showGalleryImage = (index) => {
      activeIndex = index;
      const btn = thumbBtns[index];
      const src = btn.getAttribute("data-src");
      const title = btn.getAttribute("data-title");
      const desc = btn.getAttribute("data-desc");
      if (src) mainImg.src = src;
      const photoAlt = btn.querySelector("img")?.alt;
      if (photoAlt) mainImg.alt = photoAlt;
      if (title && mainTitle) mainTitle.textContent = title;
      if (desc && mainDesc) mainDesc.textContent = desc;
      thumbBtns.forEach((thumb) => {
        thumb.classList.toggle("active", thumb === btn);
        thumb.setAttribute("aria-pressed", String(thumb === btn));
      });
    };
    const startGalleryRotation = () => {
      window.clearInterval(galleryTimer);
      if (motion.matches) return;
      galleryTimer = window.setInterval(() => {
        if (!document.hidden && !mainImg.closest(".product-gallery-column")?.matches(":hover, :focus-within")) {
          showGalleryImage((activeIndex + 1) % thumbBtns.length);
        }
      }, 5000);
    };
    onMediaChange(motion, () => {
      window.clearTimeout(resumeGalleryTimer);
      startGalleryRotation();
    });
    const pauseAndResumeGallery = () => {
      window.clearInterval(galleryTimer);
      window.clearTimeout(resumeGalleryTimer);
      resumeGalleryTimer = window.setTimeout(startGalleryRotation, 5000);
    };
    mainImg.addEventListener("click", pauseAndResumeGallery);
    thumbBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        showGalleryImage(Array.from(thumbBtns).indexOf(btn));
        pauseAndResumeGallery();
      });
    });
    activeIndex = Math.max(0, Array.from(thumbBtns).findIndex((btn) => btn.classList.contains("active")));
    thumbBtns.forEach((btn, index) => btn.setAttribute("aria-pressed", String(index === activeIndex)));
    startGalleryRotation();
  }

  // Use a local fallback when a remote product photo fails to load.
  document.querySelectorAll("img").forEach(image => {
    const fallback = () => {
      const slug = image.closest("[data-product-slug]")?.dataset.productSlug ||
        productFromPath(window.location.pathname)?.[1];
      image.src = slug ? productImage(slug) : new URL("assets/images/cafe-monab-logo.png", siteRoot).href;
    };
    image.addEventListener("error", fallback, { once: true });
    if (image.complete && image.naturalWidth === 0 && image.getAttribute("src")) fallback();
  });

  // One order coupon: choosing a different offer replaces the current selection.
  pricingBox?.querySelectorAll("[data-apply-coupon]").forEach(button => button.addEventListener("click", () => {
    setCoupon(button.dataset.applyCoupon);
    pricingBox.querySelector("[data-coupon-status]").textContent = `${activeCoupon} applied to your order. Price after coupon: ${pricingBox.querySelector("[data-current-price-display]").textContent}.`;
  }));


});
