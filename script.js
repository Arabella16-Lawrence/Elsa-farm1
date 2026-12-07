/* =========================================================
   ELSA FARM — Script (vanilla JavaScript)
   ========================================================= */

/* EDIT: Replace with ELSA FARM's real contact details.
   WhatsApp number: international format, digits only (e.g. 2348012345678). */
const CONFIG = {
  whatsappNumber: "2348154714989",
  email: "annyberrylaw@gmail.com",
  slideDuration: 6000
};

(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- 1. Preloader (never gets stuck) ---------- */
  const preloader = $("#preloader");
  const progressBar = $("#preloader-progress");
  if (preloader) {
    const start = performance.now();
    const minVisible = reduceMotion ? 0 : 1400;
    let progress = 0;
    let dismissed = false;

    const tick = setInterval(() => {
      progress = Math.min(progress + Math.random() * 18, 90);
      if (progressBar) progressBar.style.width = progress + "%";
    }, 180);

    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      clearInterval(tick);
      if (progressBar) progressBar.style.width = "100%";
      const wait = Math.max(0, minVisible - (performance.now() - start));
      setTimeout(() => {
        preloader.classList.add("is-hidden");
        preloader.setAttribute("aria-hidden", "true");
        document.body.classList.add("is-loaded");
        setTimeout(() => preloader.remove(), 900);
      }, wait + 250);
    };

    // Dismiss on full load, or once the DOM is ready + short grace,
    // and always after a hard maximum — whichever comes first.
    if (document.readyState === "complete") dismiss();
    else window.addEventListener("load", dismiss, { once: true });
    setTimeout(dismiss, 2800);
    setTimeout(dismiss, 4500); // hard fallback
  }

  /* ---------- 2. Sticky header + back to top + active link ---------- */
  const header = $("#site-header");
  const backToTop = $("#back-to-top");
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    header && header.classList.toggle("is-scrolled", y > 20);
    backToTop && backToTop.classList.toggle("is-visible", y > 700);
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  backToTop && backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });

  const navLinks = $$(".nav__link");
  const sections = navLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => {
          const on = a.getAttribute("href") === "#" + entry.target.id;
          a.classList.toggle("is-active", on);
          on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------- 3. Mobile navigation ---------- */
  const navToggle = $("#nav-toggle");
  const nav = $("#primary-nav");
  const setNav = (open) => {
    if (!navToggle || !nav) return;
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("is-locked", open);
  };
  navToggle && navToggle.addEventListener("click", () => setNav(navToggle.getAttribute("aria-expanded") !== "true"));
  nav && nav.addEventListener("click", (e) => { if (e.target.closest("a")) setNav(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav && nav.classList.contains("is-open")) { setNav(false); navToggle.focus(); }
  });
  window.addEventListener("resize", () => { if (window.innerWidth > 1024) setNav(false); });

  /* ---------- 4. Hero slider ---------- */
  const hero = $(".hero");
  const slides = $$(".hero__slide");
  const dots = $$(".hero__dot");
  const counter = $("#hero-current");
  const pauseBtn = $("#hero-pause");
  if (hero && slides.length) {
    let current = 0;
    let timer = null;
    let userPaused = reduceMotion; // reduced-motion users start paused
    let hoverPaused = false;
    hero.style.setProperty("--slide-duration", CONFIG.slideDuration + "ms");

    const updatePauseBtn = () => {
      if (!pauseBtn) return;
      pauseBtn.setAttribute("aria-label", userPaused ? "Play slideshow" : "Pause slideshow");
      $("use", pauseBtn).setAttribute("href", userPaused ? "#i-play" : "#i-pause");
    };

    const go = (index) => {
      const next = (index + slides.length) % slides.length;
      if (next === current) return;
      const prevSlide = slides[current];
      const nextSlide = slides[next];
      // Ensure lazy images are requested before the crossfade
      const img = $("img", nextSlide);
      if (img && img.loading === "lazy") img.loading = "eager";

      prevSlide.classList.remove("is-active");
      prevSlide.setAttribute("aria-hidden", "true");
      $$("a, button", prevSlide).forEach((el) => el.setAttribute("tabindex", "-1"));

      nextSlide.classList.add("is-active");
      nextSlide.removeAttribute("aria-hidden");
      $$("a, button", nextSlide).forEach((el) => el.removeAttribute("tabindex"));

      dots.forEach((d, i) => {
        d.classList.toggle("is-active", i === next);
        i === next ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current");
      });
      // restart dot progress animation
      const bar = $("span", dots[next]);
      if (bar) { bar.style.display = "none"; void bar.offsetWidth; bar.style.display = ""; }
      if (counter) counter.textContent = String(next + 1).padStart(2, "0");
      current = next;
      schedule();
    };

    const stop = () => { clearTimeout(timer); timer = null; };
    const schedule = () => {
      stop();
      const paused = userPaused || hoverPaused || document.hidden;
      hero.classList.toggle("is-paused", paused);
      if (!paused) timer = setTimeout(() => go(current + 1), CONFIG.slideDuration);
    };

    $("#hero-next") && $("#hero-next").addEventListener("click", () => go(current + 1));
    $("#hero-prev") && $("#hero-prev").addEventListener("click", () => go(current - 1));
    dots.forEach((d, i) => d.addEventListener("click", () => go(i)));
    pauseBtn && pauseBtn.addEventListener("click", () => { userPaused = !userPaused; updatePauseBtn(); schedule(); });

    // Pause on hover / keyboard focus inside the hero, and when tab is hidden
    hero.addEventListener("mouseenter", () => { hoverPaused = true; schedule(); });
    hero.addEventListener("mouseleave", () => { hoverPaused = false; schedule(); });
    hero.addEventListener("focusin", () => { hoverPaused = true; schedule(); });
    hero.addEventListener("focusout", (e) => { if (!hero.contains(e.relatedTarget)) { hoverPaused = false; schedule(); } });
    document.addEventListener("visibilitychange", schedule);

    // Keyboard arrows when focus is in the hero
    hero.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") go(current + 1);
      if (e.key === "ArrowLeft") go(current - 1);
    });

    // Touch swipe
    let touchX = null;
    hero.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener("touchend", (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) go(current + (dx < 0 ? 1 : -1));
      touchX = null;
    });

    updatePauseBtn();
    schedule();
  }

  /* ---------- 5. Scroll reveal ---------- */
  const revealEls = $$(".reveal");
  if (!reduceMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); obs.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- 6. Animated statistics ---------- */
  const counters = $$(".js-count");
  const format = (n) => n.toLocaleString("en-NG");
  const animateCount = (el) => {
    const target = parseInt(el.dataset.target, 10) || 0;
    if (reduceMotion) { el.textContent = format(target); return; }
    const duration = 1800;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min((now - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = format(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window) {
    const co = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { animateCount(entry.target); obs.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => { c.textContent = "0"; co.observe(c); });
  }

  /* ---------- 7. FAQ accordion ---------- */
  $$(".accordion__trigger").forEach((btn) => {
    const panel = document.getElementById(btn.getAttribute("aria-controls"));
    const item = btn.closest(".accordion__item");
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") === "true";
      // close others
      $$(".accordion__trigger[aria-expanded='true']").forEach((other) => {
        if (other !== btn) closeItem(other);
      });
      open ? closeItem(btn) : openItem(btn, panel, item);
    });
  });
  function openItem(btn, panel, item) {
    btn.setAttribute("aria-expanded", "true");
    panel.hidden = false;
    void panel.offsetHeight; // allow the height transition to play
    item.classList.add("is-open");
  }
  function closeItem(btn) {
    const panel = document.getElementById(btn.getAttribute("aria-controls"));
    const item = btn.closest(".accordion__item");
    btn.setAttribute("aria-expanded", "false");
    item.classList.remove("is-open");
    const hide = () => { if (btn.getAttribute("aria-expanded") === "false") panel.hidden = true; };
    reduceMotion ? hide() : setTimeout(hide, 450);
  }

  /* ---------- 8. Enquiry links pre-fill the contact form ---------- */
  const subjectInput = $("#f-subject");
  const messageInput = $("#f-message");
  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-subject]");
    if (!link || !subjectInput) return;
    subjectInput.value = link.dataset.subject;
    if (messageInput && !messageInput.value.trim()) {
      const item = link.dataset.subject.split(": ")[1] || "";
      messageInput.value = item ? `Hello ELSA FARM, I'm interested in ${item}. Please share availability and pricing.` : "";
    }
    if (productDialog && productDialog.open) productDialog.close();
  });

  /* ---------- 9. Product details dialog ---------- */
  const productDialog = $("#product-dialog");
  if (productDialog && typeof productDialog.showModal === "function") {
    const pd = {
      img: $("#pd-img"), cat: $("#pd-cat"), title: $("#pd-title"),
      status: $("#pd-status"), desc: $("#pd-desc"), price: $("#pd-price"), enquire: $("#pd-enquire")
    };
    $$(".js-details").forEach((btn) => {
      btn.addEventListener("click", () => {
        const card = btn.closest(".product-card");
        const img = $("img", card);
        const status = $(".status", card);
        pd.img.src = img.currentSrc || img.src;
        pd.img.alt = img.alt;
        pd.cat.textContent = $(".product-card__cat", card).textContent;
        pd.title.textContent = $(".product-card__name", card).textContent;
        pd.status.textContent = status.textContent;
        pd.status.className = status.className;
        pd.desc.textContent = card.dataset.details || $(".product-card__desc", card).textContent;
        pd.price.innerHTML = $(".product-card__price", card).innerHTML;
        pd.enquire.dataset.subject = $("[data-subject]", card).dataset.subject;
        productDialog.showModal();
      });
    });
    $("#pd-close").addEventListener("click", () => productDialog.close());
    productDialog.addEventListener("click", (e) => { if (e.target === productDialog) productDialog.close(); });
  } else {
    // Very old browsers: send "View Details" to the contact form instead
    $$(".js-details").forEach((btn) => btn.addEventListener("click", () => { location.hash = "#contact"; }));
  }

  /* ---------- 10. Contact form validation + WhatsApp / email hand-off ---------- */
  const form = $("#contact-form");
  if (form) {
    const handoff = $("#form-handoff");
    const rules = {
      name: (v) => v.trim().length >= 2 || "Please enter your full name.",
      email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Please enter a valid email address.",
      phone: (v) => /^\+?[\d\s()-]{7,20}$/.test(v.trim()) || "Please enter a valid phone number.",
      subject: (v) => v.trim().length >= 3 || "Please add a short subject.",
      message: (v) => v.trim().length >= 10 || "Please write a message of at least 10 characters."
    };
    const validateField = (input) => {
      const rule = rules[input.name];
      if (!rule) return true;
      const result = rule(input.value);
      const err = document.getElementById(input.id + "-err");
      const ok = result === true;
      input.setAttribute("aria-invalid", ok ? "false" : "true");
      if (err) err.textContent = ok ? "" : result;
      return ok;
    };
    $$("input, textarea", form).forEach((input) => {
      input.addEventListener("blur", () => { if (input.value) validateField(input); });
      input.addEventListener("input", () => { if (input.getAttribute("aria-invalid") === "true") validateField(input); });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const inputs = $$("input, textarea", form);
      const results = inputs.map(validateField);
      const firstInvalid = inputs[results.indexOf(false)];
      if (firstInvalid) { firstInvalid.focus(); handoff.hidden = true; return; }

      const data = Object.fromEntries(new FormData(form));
      const body =
        `Hello ELSA FARM,\n\n${data.message.trim()}\n\n` +
        `Name: ${data.name.trim()}\nEmail: ${data.email.trim()}\nPhone: ${data.phone.trim()}`;
      $("#handoff-whatsapp").href =
        `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(`*${data.subject.trim()}*\n\n${body}`)}`;
      $("#handoff-email").href =
        `mailto:${CONFIG.email}?subject=${encodeURIComponent(data.subject.trim())}&body=${encodeURIComponent(body)}`;
      handoff.hidden = false;
      handoff.focus();
    });
  }

  /* ---------- 11. Footer year ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
})();
