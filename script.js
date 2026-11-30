(() => {
  "use strict";

  const SERVER_HOST = "play.pieapplesmp.pp.ua";
  const SERVER_PORT = null;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Year ---------- */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Cursor glow ---------- */
  const glow = document.getElementById("cursorGlow");
  if (glow && finePointer && !reduceMotion) {
    let gx = window.innerWidth / 2;
    let gy = window.innerHeight / 3;
    let cx = gx;
    let cy = gy;
    let raf = null;

    const render = () => {
      cx += (gx - cx) * 0.12;
      cy += (gy - cy) * 0.12;
      glow.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = Math.abs(gx - cx) > 0.4 || Math.abs(gy - cy) > 0.4 ? requestAnimationFrame(render) : null;
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        gx = e.clientX;
        gy = e.clientY;
        document.body.classList.add("has-cursor");
        if (!raf) raf = requestAnimationFrame(render);
      },
      { passive: true }
    );
  }

  /* ---------- Sticky nav + scroll progress + parallax ---------- */
  const nav = document.getElementById("nav");
  const progressBar = document.getElementById("progressBar");
  const heroMedia = document.querySelector(".hero-media");

  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle("is-stuck", y > 16);

    if (progressBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.width = max > 0 ? `${Math.min(100, (y / max) * 100)}%` : "0%";
    }

    if (heroMedia && !reduceMotion && y < window.innerHeight * 1.2) {
      heroMedia.style.translate = `0 ${y * 0.16}px`;
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");

  const closeMenu = () => {
    navLinks.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "เปิดเมนู");
  };

  navToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "ปิดเมนู" : "เปิดเมนู");
  });

  navLinks.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));

  document.addEventListener("click", (e) => {
    if (!navLinks.classList.contains("is-open")) return;
    if (!navLinks.contains(e.target) && !navToggle.contains(e.target)) closeMenu();
  });

  /* ---------- Active nav link ---------- */
  const sectionIds = ["home", "about", "join", "team", "rules"];
  const navAnchors = Array.from(navLinks.querySelectorAll("a"));

  const setActive = (id) => {
    navAnchors.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${id}`));
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    },
    { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
  );

  sectionIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });

  /* ---------- Scroll reveal ---------- */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const delay = Number(el.dataset.delay || 0);
          setTimeout(() => el.classList.add("is-in"), delay);
          obs.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );

    reveals.forEach((el, i) => {
      if (!el.dataset.delay) el.dataset.delay = String((i % 4) * 70);
      revealObserver.observe(el);
    });
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Stat counters ---------- */
  const counters = document.querySelectorAll("[data-count]");

  const runCount = (el) => {
    const target = Number(el.dataset.count || 0);
    if (!Number.isFinite(target) || reduceMotion) {
      el.textContent = String(target);
      return;
    }
    const duration = 1300;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = String(target);
    };
    requestAnimationFrame(tick);
  };

  if (counters.length) {
    if ("IntersectionObserver" in window) {
      const counterObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            runCount(entry.target);
            obs.unobserve(entry.target);
          });
        },
        { threshold: 0.5 }
      );
      counters.forEach((el) => counterObserver.observe(el));
    } else {
      counters.forEach(runCount);
    }
  }

  /* ---------- Back to top ---------- */
  const toTop = document.getElementById("toTop");
  if (toTop) {
    const syncToTop = () => toTop.classList.toggle("is-visible", window.scrollY > 640);
    window.addEventListener("scroll", syncToTop, { passive: true });
    syncToTop();
    toTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ---------- 3D tilt on cards ---------- */
  if (finePointer && !reduceMotion) {
    const MAX = 6;

    document.querySelectorAll(".feature, .member, .about-us-card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--ry", `${((px - 0.5) * MAX * 2).toFixed(2)}deg`);
        card.style.setProperty("--rx", `${((0.5 - py) * MAX * 2).toFixed(2)}deg`);
        card.style.setProperty("--lift", "-4px");
        card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      });

      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--lift", "0px");
      });
    });
  }

  /* ---------- Toast ---------- */
  const toast = document.getElementById("toast");
  let toastTimer;

  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
  };

  /* ---------- Copy to clipboard ---------- */
  const fallbackCopy = (text) => {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (_) {
      /* ignore */
    }
    document.body.removeChild(ta);
  };

  const copyText = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        fallbackCopy(text);
      }
    } catch (_) {
      fallbackCopy(text);
    }
  };

  document.querySelectorAll("[data-copy]").forEach((trigger) => {
    trigger.addEventListener("click", async () => {
      const value = trigger.dataset.copy;
      await copyText(value);
      showToast(`คัดลอกแล้ว: ${value}`);

      if (trigger.classList.contains("copy-btn")) {
        const label = trigger.querySelector("span");
        if (!label) return;
        const original = label.textContent;
        trigger.classList.add("is-copied");
        label.textContent = "คัดลอกแล้ว";
        setTimeout(() => {
          trigger.classList.remove("is-copied");
          label.textContent = original;
        }, 1600);
      }

      if (trigger.classList.contains("addr")) {
        const hint = trigger.querySelector(".addr-copy");
        if (!hint) return;
        const original = hint.textContent;
        hint.textContent = "คัดลอกแล้ว";
        setTimeout(() => {
          hint.textContent = original;
        }, 1600);
      }
    });
  });

  /* ---------- Java / Bedrock tabs ---------- */
  const tabs = document.querySelectorAll(".tab");
  const panels = document.querySelectorAll("[data-panel]");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", String(on));
      });
      panels.forEach((panel) => {
        panel.classList.toggle("is-hidden", panel.dataset.panel !== tab.dataset.tab);
      });
    });
  });

  /* ---------- Gallery lightbox ---------- */
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");

  const openLightbox = (src, caption, alt) => {
    if (!lightbox) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || caption || "";
    lightboxCaption.textContent = caption || "";
    lightbox.classList.add("is-open");
    document.body.style.overflow = "hidden";
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    document.body.style.overflow = "";
  };

  document.querySelectorAll(".tile").forEach((tile) => {
    tile.addEventListener("click", () => {
      const img = tile.querySelector("img");
      openLightbox(tile.dataset.full, tile.dataset.caption, img ? img.alt : "");
    });
  });

  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox || e.target.id === "lightboxClose") closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeLightbox();
    });
  }

  /* ---------- Server status ---------- */
  const statusEl = document.getElementById("serverStatus");
  const statusText = document.getElementById("statusText");
  const playersEl = document.getElementById("statPlayers");

  const setStatus = (online, text, players) => {
    if (statusEl) statusEl.classList.toggle("is-offline", !online);
    if (statusText) statusText.textContent = text;
    if (playersEl) playersEl.textContent = Number.isFinite(players) ? String(players) : "--";
  };

  const fetchStatus = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const res = await fetch(
        `https://api.mcsrvstat.us/3/${SERVER_HOST}${SERVER_PORT ? `:${SERVER_PORT}` : ""}`,
        { signal: controller.signal, cache: "no-store" }
      );
      if (!res.ok) throw new Error("bad response");
      const data = await res.json();

      if (data && data.online) {
        const n = data.players && Number.isFinite(data.players.online) ? data.players.online : null;
        setStatus(true, n === null ? "ออนไลน์" : `ออนไลน์ · ${n}/${data.players.max ?? "?"} คน`, n);
      } else {
        setStatus(false, "ปิดปรับปรุงชั่วคราว", null);
      }
    } catch (_) {
      setStatus(false, "ตรวจสอบสถานะไม่ได้", null);
    } finally {
      clearTimeout(timer);
    }
  };

  fetchStatus();
  setInterval(fetchStatus, 120000);
})();
