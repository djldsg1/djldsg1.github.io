/* =========================================================
   帧间 · 影像作品集
   交互：首屏短片、滚动出现、作品放映、二维码与移动菜单
   ========================================================= */

(() => {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  /* -------------------------------------------------------
     页头
     ------------------------------------------------------- */

  const header = $("#siteHeader");
  let ticking = false;

  const updateHeader = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 24);
    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateHeader);
    },
    { passive: true }
  );
  updateHeader();

  /* -------------------------------------------------------
     首屏循环短片
     ------------------------------------------------------- */

  const heroVideo = $("#heroVideo");

  const startHeroVideo = () => {
    if (!heroVideo || !heroVideo.dataset.src) return;
    if (!window.matchMedia("(min-width: 960px)").matches) return;
    if (reduceMotion.matches) return;
    if (heroVideo.src) return;

    heroVideo.src = heroVideo.dataset.src;
    heroVideo.load();
    heroVideo.addEventListener(
      "canplay",
      () => {
        heroVideo.classList.add("is-ready");
        heroVideo.play().catch(() => {
          /* 浏览器阻止自动播放时，保留海报即可 */
        });
      },
      { once: true }
    );
  };

  if (document.readyState === "complete") {
    startHeroVideo();
  } else {
    window.addEventListener("load", startHeroVideo, { once: true });
  }

  document.addEventListener("visibilitychange", () => {
    if (!heroVideo || !heroVideo.src) return;
    if (document.hidden) {
      heroVideo.pause();
    } else if (!reduceMotion.matches) {
      heroVideo.play().catch(() => {});
    }
  });

  /* -------------------------------------------------------
     滚动出现
     ------------------------------------------------------- */

  const revealItems = $$(".reveal");

  if (reduceMotion.matches || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -7% 0px" }
    );
    revealItems.forEach((item) => revealObserver.observe(item));
  }

  /* -------------------------------------------------------
     移动端菜单
     ------------------------------------------------------- */

  const menu = $("#mobileMenu");
  const menuToggle = $("#menuToggle");
  const menuLabel = menuToggle ? $(".sr-only", menuToggle) : null;
  const main = $("#main");
  const footer = $(".site-footer");
  let menuOpen = false;

  const setMenu = (open, restoreFocus = false) => {
    if (!menu || !menuToggle) return;
    menuOpen = open;
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", String(!open));
    menuToggle.setAttribute("aria-expanded", String(open));
    body.classList.toggle("menu-open", open);

    if (menuLabel) menuLabel.textContent = open ? "关闭菜单" : "打开菜单";
    if (main) main.inert = open;
    if (footer) footer.inert = open;

    if (open) {
      window.setTimeout(() => {
        const firstLink = $("a", menu);
        if (firstLink) firstLink.focus({ preventScroll: true });
      }, 180);
    } else if (restoreFocus) {
      menuToggle.focus({ preventScroll: true });
    }
  };

  if (menuToggle) {
    menuToggle.addEventListener("click", () => setMenu(!menuOpen));
  }

  $$("[data-menu-close]").forEach((link) => {
    link.addEventListener("click", () => {
      const wasOpen = menuOpen;
      setMenu(false);
      if (wasOpen && menu && menu.contains(link)) {
        window.setTimeout(() => menuToggle.focus({ preventScroll: true }), 0);
      }
    });
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900 && menuOpen) setMenu(false);
  });

  /* -------------------------------------------------------
     作品数据
     ------------------------------------------------------- */

  const workCards = $$(".work");
  const works = workCards.map((card) => {
    const desc = card.dataset.desc || "";
    const summary = $(".work__summary", card);
    if (summary) summary.textContent = desc;

    return {
      slug: card.dataset.slug,
      title: card.dataset.title,
      en: card.dataset.en,
      category: card.dataset.category,
      catEn: card.dataset.catEn,
      duration: card.dataset.duration,
      year: card.dataset.year,
      video: card.dataset.video,
      poster: card.dataset.poster,
      qr: card.dataset.qr,
      desc,
      tags: (card.dataset.tags || "").split("|").filter(Boolean),
      credit: card.dataset.credit,
      trigger: $(".work__link", card),
    };
  });

  /* -------------------------------------------------------
     二维码 / 站点地址
     ------------------------------------------------------- */

  const siteConfig = window.SITE_CONFIG || {};
  const fallbackBase = `${window.location.origin}/`;
  const siteBase = siteConfig.baseUrl || fallbackBase;
  const siteUrl = $("#siteUrl");
  const copyButton = $("#copyUrl");
  const toast = $("#toast");
  let toastTimer = 0;

  if (siteUrl) siteUrl.textContent = siteBase;

  const showToast = (message) => {
    if (!toast) return;
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add("is-visible");
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2400);
  };

  const selectSiteUrl = () => {
    if (!siteUrl || !window.getSelection) return false;
    try {
      const range = document.createRange();
      range.selectNodeContents(siteUrl);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      return true;
    } catch (error) {
      return false;
    }
  };

  const copyText = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const blocker = document.createElement("textarea");
        blocker.value = text;
        blocker.setAttribute("readonly", "");
        blocker.style.position = "fixed";
        blocker.style.opacity = "0";
        body.appendChild(blocker);
        blocker.focus();
        blocker.select();
        const copied = document.execCommand("copy");
        blocker.remove();
        if (!copied) throw new Error("copy command was rejected");
      }
      showToast("链接已复制");
    } catch (error) {
      if (selectSiteUrl()) {
        showToast("地址已选中，请按 Ctrl+C 或长按复制");
      } else {
        showToast("请手动复制上方地址");
      }
    }
  };

  if (copyButton) {
    copyButton.addEventListener("click", () => copyText(siteBase));
  }

  /* -------------------------------------------------------
     作品放映室
     ------------------------------------------------------- */

  const lightbox = $("#lightbox");
  const lightboxPanel = $(".lightbox__panel", lightbox);
  const lightboxVideo = $("#lightboxVideo");
  const lightboxClose = $("#lightboxClose");
  const lightboxPrev = $("#lightboxPrev");
  const lightboxNext = $("#lightboxNext");
  const lightboxPlay = $("#lightboxPlay");
  const lightboxTitle = $("#lightboxTitle");
  const lightboxEn = $("#lightboxEn");
  const lightboxCategory = $("#lightboxCategory");
  const lightboxCount = $("#lightboxCount");
  const lightboxDesc = $("#lightboxDesc");
  const lightboxTags = $("#lightboxTags");
  const lightboxCredit = $("#lightboxCredit");
  const lightboxQr = $("#lightboxQr");

  let currentIndex = -1;
  let lastTrigger = null;
  let lightboxOpen = false;

  const pad = (number) => String(number).padStart(2, "0");

  const setBackgroundInert = (inert) => {
    [header, main, footer].forEach((element) => {
      if (element) element.inert = inert;
    });
  };

  const setQuery = (slug) => {
    if (!window.history || !window.history.replaceState) return;
    try {
      const url = new URL(window.location.href);
      if (slug) {
        url.searchParams.set("work", slug);
      } else {
        url.searchParams.delete("work");
      }
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    } catch (error) {
      /* 用 file:// 直接打开时，部分浏览器会禁止修改地址栏 */
    }
  };

  const updateLightbox = (index) => {
    const work = works[index];
    if (!work) return;

    currentIndex = index;
    lightboxVideo.pause();
    lightboxVideo.removeAttribute("src");
    lightboxVideo.load();
    lightboxVideo.poster = work.poster;
    lightboxVideo.src = work.video;
    lightboxVideo.load();

    lightboxTitle.textContent = work.title;
    lightboxEn.textContent = work.en;
    lightboxCategory.textContent = `${work.category} / ${work.catEn}`;
    lightboxCount.textContent = `${pad(index + 1)} / ${pad(works.length)}`;
    lightboxDesc.textContent = work.desc;
    lightboxCredit.textContent = work.credit || "";
    lightboxTags.replaceChildren(
      ...work.tags.map((tag) => {
        const item = document.createElement("li");
        item.textContent = tag;
        return item;
      })
    );
    lightboxQr.src = work.qr;
    lightboxQr.alt = `${work.title}手机访问二维码`;
    lightboxPlay.classList.remove("is-hidden");
    lightboxVideo.controls = true;
    setQuery(work.slug);
  };

  const openLightbox = (slug, trigger = null, updateUrl = true) => {
    const index = works.findIndex((work) => work.slug === slug);
    if (index < 0 || !lightbox) return;

    if (menuOpen) setMenu(false);
    lastTrigger = trigger || works[index].trigger || null;
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    lightboxOpen = true;
    body.classList.add("no-scroll");
    setBackgroundInert(true);
    updateLightbox(index);
    if (!updateUrl) setQuery(slug);

    window.setTimeout(() => {
      if (lightboxClose) lightboxClose.focus({ preventScroll: true });
    }, 80);
  };

  const closeLightbox = () => {
    if (!lightboxOpen || !lightbox) return;
    lightboxOpen = false;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    body.classList.remove("no-scroll");
    setBackgroundInert(false);
    setQuery(null);

    if (lightboxVideo) {
      lightboxVideo.pause();
      lightboxVideo.removeAttribute("src");
      lightboxVideo.load();
    }

    currentIndex = -1;
    if (lastTrigger && document.contains(lastTrigger)) {
      window.setTimeout(() => lastTrigger.focus({ preventScroll: true }), 30);
    }
  };

  const stepLightbox = (direction) => {
    if (!lightboxOpen || !works.length) return;
    const next = (currentIndex + direction + works.length) % works.length;
    updateLightbox(next);
  };

  $$("[data-work-link]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openLightbox(link.dataset.workLink, link);
    });
  });

  $$("[data-open-work]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openLightbox(link.dataset.openWork, link);
    });
  });

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener("click", () => stepLightbox(-1));
  if (lightboxNext) lightboxNext.addEventListener("click", () => stepLightbox(1));

  $$("[data-close]", lightbox).forEach((element) => {
    element.addEventListener("click", closeLightbox);
  });

  if (lightboxPlay && lightboxVideo) {
    lightboxPlay.addEventListener("click", () => {
      lightboxVideo.play().catch(() => {
        lightboxPlay.classList.remove("is-hidden");
      });
    });

    lightboxVideo.addEventListener("play", () => {
      lightboxPlay.classList.add("is-hidden");
    });

    lightboxVideo.addEventListener("pause", () => {
      if (!lightboxVideo.ended) lightboxPlay.classList.remove("is-hidden");
    });

    lightboxVideo.addEventListener("ended", () => {
      lightboxPlay.classList.remove("is-hidden");
    });
  }

  /* 键盘：关闭、切换、焦点循环 */
  document.addEventListener("keydown", (event) => {
    if (menuOpen) {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenu(false, true);
        return;
      }
      if (event.key === "Tab") {
        const focusables = [
          menuToggle,
          ...$$(".site-header a, .mobile-menu a").filter((element) => element.getClientRects().length > 0),
        ].filter(Boolean);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
      return;
    }

    if (!lightboxOpen) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeLightbox();
      return;
    }

    if (event.key === "Tab") {
      const focusables = $$(
        'a[href], button:not([disabled]), video[controls], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        lightboxPanel
      ).filter((element) => element.getClientRects().length > 0 && !element.hasAttribute("disabled"));
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }

    const targetTag = event.target.tagName;
    const inVideo = targetTag === "VIDEO" || event.target.closest("video");
    if (!inVideo && event.key === "ArrowLeft") {
      event.preventDefault();
      stepLightbox(-1);
    } else if (!inVideo && event.key === "ArrowRight") {
      event.preventDefault();
      stepLightbox(1);
    }
  });

  /* 从二维码或分享链接直接打开某支作品 */
  const initialSlug = new URLSearchParams(window.location.search).get("work");
  if (initialSlug && works.some((work) => work.slug === initialSlug)) {
    window.setTimeout(() => openLightbox(initialSlug, null, false), 260);
  }

  /* 让旧浏览器也至少显示内容 */
  window.addEventListener("error", () => {
    root.classList.remove("js");
  });
})();
