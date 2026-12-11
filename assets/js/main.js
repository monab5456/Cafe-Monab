document.addEventListener("DOMContentLoaded", () => {
  const productPhotoSets = {"black-coffee": ["assets/images/black-coffee/user-photo-1.jpg", "assets/images/black-coffee/user-photo-2.jpg", "https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1497515114629-f71d768fd07c?auto=format&fit=crop&w=1200&q=85"], "black-tea": ["assets/images/black-tea/user-photo-1.jpg", "assets/images/black-tea/user-photo-2.jpg", "https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?auto=format&fit=crop&w=1200&q=85"], "iced-tea-and-coffee": ["https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1537401198317-1231361cbd5f?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1643945007749-bd99ea43c047?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=1200&q=85"], "vanilla-ice-cream-with-milk": ["https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1560008581-09826d1de69e?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1488900128323-21503983a07e?auto=format&fit=crop&w=1200&q=85"], "latte": ["https://images.unsplash.com/photo-1537286164997-b6a9bbac8b55?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1525629505067-73d18610bc39?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1525629545813-e4e7ba89e506?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1582152747136-af63c112fce5?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1562609291-761ceb928409?auto=format&fit=crop&w=1200&q=85"], "cappuccino": ["https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1200&q=85"], "americano": ["https://images.unsplash.com/photo-1497515114629-f71d768fd07c?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=1200&q=85"], "green-tea": ["https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=1200&q=85", "assets/images/green-tea/user-photo-1.jpg", "assets/images/green-tea/user-photo-2.jpg", "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=1200&q=85", "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?auto=format&fit=crop&w=1200&q=85"]};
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

  // Format and convert menu prices using the visitor's browser locale.
  // Reference rates are ECB rates dated 10 Dec 2026; prices remain USD-based.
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
  const eurosPerCurrency = {
    USD: 1.0855, JPY: 174.98, CZK: 24.474, DKK: 7.4740, GBP: 0.83418,
    HUF: 367.63, PLN: 4.4595, RON: 5.3495, SEK: 11.2745, CHF: 0.9324,
    ISK: 136.80, NOK: 10.6480, TRY: 55.4666, AUD: 1.6486, BRL: 6.2003,
    CAD: 1.5530, CNY: 7.2427, HKD: 8.5007, IDR: 19954.10, ILS: 3.5635,
    INR: 100.7088, KRW: 1435.29, MXN: 21.5146, MYR: 4.5016, NZD: 2.0067,
    PHP: 69.532, SGD: 1.4035, THB: 36.766, ZAR: 18.9099, EUR: 1
  };
  const locale = navigator.languages?.[0] || navigator.language || "en-US";
  let country = "";
  try { country = new Intl.Locale(locale).region || ""; } catch (_) {}
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  if (!country && timezone === "Asia/Kolkata") country = "IN";
  const currency = currenciesByCountry[country] || "INR";
  const usdRate = eurosPerCurrency.USD;
  const currencyRate = eurosPerCurrency[currency] || usdRate;
  const formatCurrency = (amount) => new Intl.NumberFormat(locale, {
    style: "currency", currency, maximumFractionDigits: currency === "JPY" || currency === "KRW" ? 0 : 2
  }).format(amount * currencyRate / usdRate);
  document.querySelectorAll(".currency-price").forEach((price) => {
    const usd = Number(price.dataset.value);
    if (!Number.isFinite(usd)) return;
    price.textContent = formatCurrency(usd);
  });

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

  // Rotate homepage product photos through their galleries every four seconds.
  const rotateProductImage = (img, slug) => {
    const photos = productPhotoSets[slug];
    if (!img || !photos || photos.length < 2) return;
    const currentPath = new URL(img.src, window.location.href).pathname;
    let index = photos.findIndex((src) => new URL(src, window.location.href).pathname === currentPath);
    if (index < 0) index = 0;
    let timer;
    let resumeTimer;
    const startRotation = () => {
      timer = window.setInterval(() => {
      if (document.hidden) return;
      index = (index + 1) % photos.length;
      img.src = photos[index];
      }, 4000);
    };
    const pauseAndResume = () => {
      window.clearInterval(timer);
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(startRotation, 5000);
    };
    startRotation();
    img.addEventListener("click", pauseAndResume);
  };
  document.querySelectorAll(".product-card[data-href]").forEach((card) => {
    const slug = card.dataset.href.split("/").pop().slice(0, -5);
    rotateProductImage(card.querySelector(".card-image-link img"), slug);
  });
  document.querySelectorAll(".product-marquee .marquee-card").forEach((card) => {
    rotateProductImage(card.querySelector("img"), card.dataset.productSlug);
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
      if (title && mainTitle) mainTitle.textContent = title;
      if (desc && mainDesc) mainDesc.textContent = desc;
      thumbBtns.forEach((thumb) => thumb.classList.remove("active"));
      btn.classList.add("active");
    };
    const startGalleryRotation = () => {
      galleryTimer = window.setInterval(() => {
        if (!document.hidden) showGalleryImage((activeIndex + 1) % thumbBtns.length);
      }, 5000);
    };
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
    startGalleryRotation();
  }

  // Coupon code display/copy helper (10% discount)
  const copyBtn = document.querySelector("[data-copy-coupon]");
  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      const code = copyBtn.getAttribute("data-copy-coupon") || "MONAB10";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      copyBtn.textContent = "Coupon Applied (10% Off)";
      const listedPrice = document.querySelector("[data-listed-price]");
      const currentPrice = Number(listedPrice?.dataset.value);
      if (listedPrice && Number.isFinite(currentPrice) && listedPrice.dataset.couponApplied !== "true") {
        const discountedPrice = currentPrice * 0.9;
        listedPrice.dataset.value = discountedPrice.toFixed(2);
        listedPrice.dataset.couponApplied = "true";
        listedPrice.textContent = formatCurrency(discountedPrice);
        listedPrice.closest(".price-row")?.classList.add("discount-applied");
      }
      const discountLabel = document.querySelector("[data-discount-label]");
      if (discountLabel) discountLabel.textContent = "Coupon applied: extra 10% off";
    });
  }

});
