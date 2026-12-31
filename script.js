(() => {
  "use strict";

  const SERVER_HOST = "play.pieapplesmp.pp.ua";
  const SERVER_PORT = null;
  const rootEl = document.documentElement;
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
        if (rootEl.classList.contains("perf")) return;
        gx = e.clientX;
        gy = e.clientY;
        document.body.classList.add("has-cursor");
        if (!raf) raf = requestAnimationFrame(render);
      },
      { passive: true }
    );
  }

  /* ---------- Sticky nav + scroll progress + parallax + back-to-top ---------- */
  const nav = document.getElementById("nav");
  const progressBar = document.getElementById("progressBar");
  const heroMedia = document.querySelector(".hero-media");
  const toTop = document.getElementById("toTop");

  let scrollQueued = false;
  let navStuck = false;
  let toTopShown = false;
  let scrollRange = 0;

  const measureDoc = () => {
    scrollRange = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  };

  const applyScroll = () => {
    scrollQueued = false;
    const y = window.scrollY || window.pageYOffset || 0;

    const stuck = y > 16;
    if (nav && stuck !== navStuck) {
      navStuck = stuck;
      nav.classList.toggle("is-stuck", stuck);
    }

    if (progressBar) {
      const p = scrollRange > 0 ? Math.min(1, Math.max(0, y / scrollRange)) : 0;
      progressBar.style.transform = `scaleX(${p.toFixed(4)})`;
    }

    if (heroMedia && !reduceMotion && !rootEl.classList.contains("perf") && y < window.innerHeight * 1.2) {
      heroMedia.style.translate = `0 ${(y * 0.16).toFixed(1)}px`;
    }

    if (toTop) {
      const show = y > 640;
      if (show !== toTopShown) {
        toTopShown = show;
        toTop.classList.toggle("is-visible", show);
      }
    }
  };

  const requestScroll = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(applyScroll);
  };

  measureDoc();
  window.addEventListener("scroll", requestScroll, { passive: true });
  window.addEventListener("resize", () => { measureDoc(); requestScroll(); }, { passive: true });
  window.addEventListener("load", measureDoc);
  if ("ResizeObserver" in window) {
    new ResizeObserver(measureDoc).observe(document.body);
  }
  applyScroll();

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
  const sectionIds = ["home", "about", "newyear", "join", "team", "rules"];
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
    if (!Number.isFinite(target) || reduceMotion || rootEl.classList.contains("perf")) {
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
  if (toTop) {
    toTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ---------- 3D tilt on cards ---------- */
  if (finePointer && !reduceMotion) {
    const MAX = 6;

    document.querySelectorAll(".feature, .member, .about-us-card").forEach((card) => {
      let raf = null;
      let lastX = 0;
      let lastY = 0;

      card.addEventListener(
        "pointermove",
        (e) => {
          if (rootEl.classList.contains("perf")) return;
          lastX = e.clientX;
          lastY = e.clientY;
          if (raf) return;
          raf = requestAnimationFrame(() => {
            raf = null;
            const r = card.getBoundingClientRect();
            const px = (lastX - r.left) / r.width;
            const py = (lastY - r.top) / r.height;
            card.style.setProperty("--ry", `${((px - 0.5) * MAX * 2).toFixed(2)}deg`);
            card.style.setProperty("--rx", `${((0.5 - py) * MAX * 2).toFixed(2)}deg`);
            card.style.setProperty("--lift", "-4px");
            card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
            card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
          });
        },
        { passive: true }
      );

      card.addEventListener("pointerleave", () => {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = null;
        }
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

  /* ---------- Performance mode ---------- */
  const perfToggle = document.getElementById("perfToggle");
  const PERF_KEY = "pieapple:perf";

  const applyPerfUI = (on) => {
    if (!perfToggle) return;
    perfToggle.setAttribute("aria-pressed", String(on));
    perfToggle.setAttribute("aria-label", on ? "ปิดโหมดประสิทธิภาพ" : "เปิดโหมดประสิทธิภาพ");
    perfToggle.title = on
      ? "โหมดประสิทธิภาพ: เปิดอยู่ — คลิกเพื่อกลับไปโหมดปกติ"
      : "โหมดประสิทธิภาพ: ปิดอยู่ — คลิกเพื่อลดเอฟเฟกต์หนัก";
  };

  const setPerf = (on, persist) => {
    rootEl.classList.toggle("perf", on);
    applyPerfUI(on);
    if (persist) {
      try {
        localStorage.setItem(PERF_KEY, on ? "1" : "0");
      } catch (_) {
        /* ignore */
      }
    }
  };

  applyPerfUI(rootEl.classList.contains("perf"));

  if (perfToggle) {
    perfToggle.addEventListener("click", () => {
      const next = !rootEl.classList.contains("perf");
      setPerf(next, true);
      requestScroll();
      showToast(next ? "⚡ เปิดโหมดประสิทธิภาพแล้ว — เว็บลื่นขึ้น" : "ปิดโหมดประสิทธิภาพแล้ว");
    });
  }

  /* ---------- Pause offscreen / hidden-tab animations ---------- */
  if ("IntersectionObserver" in window) {
    const pauseObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle("anim-paused", !entry.isIntersecting);
        });
      },
      { rootMargin: "120px 0px" }
    );
    document.querySelectorAll(".hero, .ticker, .mini-panel, .join-card, .cta-card").forEach((el) => pauseObserver.observe(el));
  }

  document.addEventListener("visibilitychange", () => {
    rootEl.classList.toggle("is-tab-hidden", document.hidden);
  });

  /* ---------- Falling sakura petals ---------- */
  const sakura = document.getElementById("sakura");
  if (sakura) {
    const palette = ["#ffc2d1", "#ffb3c7", "#ff9db5", "#ffe0e9", "#ffd6e3"];
    const count = 16;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "petal";
      const size = (7 + Math.random() * 8).toFixed(1);
      const dur = 10 + Math.random() * 10;
      p.style.cssText =
        `--x:${(Math.random() * 100).toFixed(1)}%;` +
        `--s:${size}px;` +
        `--d:${dur.toFixed(1)}s;` +
        `--delay:-${(Math.random() * dur).toFixed(1)}s;` +
        `--drift:${Math.round((Math.random() * 2 - 1) * 140)}px;` +
        `--spin:${Math.round(360 + Math.random() * 720)}deg;` +
        `--o:${(0.45 + Math.random() * 0.4).toFixed(2)};` +
        `--c:${palette[i % palette.length]};` +
        `--r:${Math.round(Math.random() * 360)}deg;`;
      frag.appendChild(p);
    }
    sakura.appendChild(frag);
  }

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

  /* ---------- Happy New Year 2027: countdown, wishes, music ---------- */
  (() => {
    const target = new Date("2027-01-01T00:00:00+07:00").getTime();
    const countdown = document.getElementById("nyCountdown");
    const titleEl = document.getElementById("nyCountTitle");
    const subEl = document.getElementById("nyCountSub");
    const nums = {};
    if (countdown) {
      countdown.querySelectorAll("[data-ny]").forEach((el) => {
        nums[el.dataset.ny] = el;
      });
    }

    const pad = (n) => String(n).padStart(2, "0");
    let countdownTimer = null;

    const renderCountdown = () => {
      if (!countdown) return;
      const diff = target - Date.now();

      if (diff <= 0) {
        ["days", "hours", "minutes", "seconds"].forEach((key) => {
          if (nums[key]) nums[key].textContent = "00";
        });
        if (titleEl) titleEl.textContent = "สุขสันต์วันปีใหม่ 2027! 🎉";
        if (subEl) subEl.textContent = "ปี 2027 มาถึงแล้ว ขอให้เป็นปีที่ดีที่สุดของคุณ";
        if (countdownTimer) {
          clearInterval(countdownTimer);
          countdownTimer = null;
        }
        return;
      }

      const total = Math.floor(diff / 1000);
      if (nums.days) nums.days.textContent = pad(Math.floor(total / 86400));
      if (nums.hours) nums.hours.textContent = pad(Math.floor((total % 86400) / 3600));
      if (nums.minutes) nums.minutes.textContent = pad(Math.floor((total % 3600) / 60));
      if (nums.seconds) nums.seconds.textContent = pad(total % 60);
    };

    if (countdown) {
      renderCountdown();
      countdownTimer = setInterval(renderCountdown, 1000);
    }

    /* ---- New Year song ---- */
    const audio = document.getElementById("nyAudio");
    const musicBtn = document.getElementById("nyMusicBtn");
    const musicLabel = document.getElementById("nyMusicLabel");

    const setMusicState = (playing) => {
      if (musicBtn) {
        musicBtn.classList.toggle("is-playing", playing);
        musicBtn.setAttribute("aria-pressed", String(playing));
      }
      if (musicLabel) musicLabel.textContent = playing ? "กำลังเล่นเพลงปีใหม่" : "เล่นเพลงปีใหม่";
    };

    const playSong = () => {
      if (!audio) return;
      if (!audio.paused) {
        setMusicState(true);
        return;
      }
      audio.volume = 0.55;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => setMusicState(false));
      }
    };

    if (audio) {
      audio.addEventListener("play", () => setMusicState(true));
      audio.addEventListener("pause", () => setMusicState(false));
      audio.addEventListener("ended", () => setMusicState(false));
      audio.addEventListener("error", () => setMusicState(false));
    }

    if (musicBtn) {
      musicBtn.addEventListener("click", () => {
        if (!audio) return;
        if (audio.paused) playSong();
        else audio.pause();
      });
    }

    // Clicking the “ปีใหม่ 2027” menu starts the song; clicking other nav links stops it.
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      const href = link.getAttribute("href");
      link.addEventListener("click", () => {
        if (href === "#newyear") playSong();
        else if (audio && !audio.paused) audio.pause();
      });
    });

    /* ---- Wish wall (saved in this browser via localStorage) ---- */
    const STORAGE_KEY = "pieapple:ny-wishes:v1";
    const MAX_WISHES = 60;
    const SEED_WISHES = [
      {
        id: "seed-1",
        seed: true,
        name: "ทีมงาน Pieapple SMP",
        text: "สุขสันต์วันปีใหม่ 2027 ขอให้ทุกคนมีความสุข สุขภาพแข็งแรง และสนุกกับการเล่นเซิร์ฟเวอร์นี้ไปอีกนาน ๆ 🎉",
        time: Date.parse("2026-12-31T09:00:00+07:00"),
      },
      {
        id: "seed-2",
        seed: true,
        name: "August",
        text: "ปีใหม่นี้ขอให้ฟาร์มไม่พัง บ้านไม่โดน grief และได้เจอเพื่อนใหม่ ๆ ในเซิร์ฟเวอร์เยอะ ๆ นะ!",
        time: Date.parse("2026-12-31T10:30:00+07:00"),
      },
      {
        id: "seed-3",
        seed: true,
        name: "มะลิ",
        text: "สวัสดีปีใหม่ 2027 ขอให้ทุกวันเต็มไปด้วยรอยยิ้มและเรื่องดี ๆ ค่ะ 🌸",
        time: Date.parse("2026-12-31T11:15:00+07:00"),
      },
      {
        id: "seed-4",
        seed: true,
        name: "น้องฟ้า",
        text: "ขอให้ปี 2027 เป็นปีที่ความฝันทุกอย่างเป็นจริง สุขสันต์วันปีใหม่ครับ ✨",
        time: Date.parse("2026-12-31T12:00:00+07:00"),
      },
    ];

    const form = document.getElementById("nyWishForm");
    const nameInput = document.getElementById("nyName");
    const msgInput = document.getElementById("nyMessage");
    const msgCount = document.getElementById("nyMsgCount");
    const hint = document.getElementById("nyFormHint");
    const listEl = document.getElementById("nyWishList");
    const emptyEl = document.getElementById("nyWishEmpty");
    const countEl = document.getElementById("nyWishCount");
    const clearBtn = document.getElementById("nyClearMine");

    if (!form || !listEl) return;

    const loadMine = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed
          .filter((w) => w && typeof w.text === "string" && w.text.trim())
          .slice(0, MAX_WISHES)
          .map((w, i) => ({
            id: String(w.id || `w-${i}`),
            name: String(w.name || "ผู้เล่นนิรนาม").slice(0, 24),
            text: String(w.text).slice(0, 160),
            time: Number(w.time) || Date.now(),
          }));
      } catch (_) {
        return [];
      }
    };

    const saveMine = (items) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_WISHES)));
        return true;
      } catch (_) {
        return false;
      }
    };

    const setHint = (text, isError) => {
      if (!hint) return;
      hint.textContent = text;
      hint.classList.toggle("is-error", Boolean(isError));
    };

    let mine = loadMine();

    const timeFmt = new Intl.DateTimeFormat("th-TH", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

    const formatTime = (time) => {
      try {
        return timeFmt.format(new Date(time));
      } catch (_) {
        return "";
      }
    };

    const toneFor = (value, index) => {
      let h = index + 7;
      for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) >>> 0;
      return h % 5;
    };

    const initialOf = (name) => {
      const first = Array.from(String(name).trim())[0] || "?";
      return first.toUpperCase();
    };

    const renderWishes = () => {
      const all = [...mine, ...SEED_WISHES];
      listEl.textContent = "";

      all.forEach((wish, index) => {
        const li = document.createElement("li");
        li.className = `ny-wish ny-tone-${toneFor(wish.name + wish.id, index)}`;

        const top = document.createElement("div");
        top.className = "ny-wish-top";

        const avatar = document.createElement("span");
        avatar.className = "ny-avatar";
        avatar.setAttribute("aria-hidden", "true");
        avatar.textContent = initialOf(wish.name);

        const who = document.createElement("div");
        who.className = "ny-wish-who";

        const nameEl = document.createElement("span");
        nameEl.className = "ny-wish-name";
        nameEl.textContent = wish.name;

        const timeEl = document.createElement("time");
        timeEl.className = "ny-wish-time";
        const date = new Date(wish.time);
        if (!Number.isNaN(date.getTime())) timeEl.dateTime = date.toISOString();
        timeEl.textContent = formatTime(wish.time);

        who.append(nameEl, timeEl);
        top.append(avatar, who);

        if (!wish.seed) {
          const del = document.createElement("button");
          del.type = "button";
          del.className = "ny-wish-del";
          del.setAttribute("aria-label", `ลบคำอวยพรของ ${wish.name}`);
          del.title = "ลบคำอวยพรนี้";
          del.textContent = "✕";
          del.addEventListener("click", () => {
            mine = mine.filter((item) => item.id !== wish.id);
            saveMine(mine);
            renderWishes();
            setHint("ลบคำอวยพรแล้ว", false);
          });
          top.append(del);
        }

        const textEl = document.createElement("p");
        textEl.className = "ny-wish-text";
        textEl.textContent = wish.text;

        li.append(top, textEl);
        listEl.append(li);
      });

      if (countEl) countEl.textContent = String(all.length);
      if (emptyEl) emptyEl.hidden = all.length > 0;
      if (clearBtn) clearBtn.hidden = mine.length === 0;
    };

    const updateCount = () => {
      if (msgCount && msgInput) msgCount.textContent = `${msgInput.value.length} / 160`;
    };

    if (msgInput) {
      msgInput.addEventListener("input", updateCount);
      updateCount();
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = (msgInput ? msgInput.value : "").trim().replace(/\s+/g, " ");
      if (text.length < 2) {
        setHint("เขียนคำอวยพรก่อนนะ (อย่างน้อย 2 ตัวอักษร) ✍️", true);
        if (msgInput) msgInput.focus();
        return;
      }

      const name =
        ((nameInput ? nameInput.value : "").trim().replace(/\s+/g, " ")).slice(0, 24) || "ผู้เล่นนิรนาม";
      const item = {
        id: `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        text: text.slice(0, 160),
        time: Date.now(),
      };
      const next = [item, ...mine].slice(0, MAX_WISHES);

      if (!saveMine(next)) {
        setHint("บันทึกไม่สำเร็จ — เบราว์เซอร์อาจปิดการเก็บข้อมูลไว้", true);
        return;
      }

      mine = next;
      renderWishes();
      form.reset();
      updateCount();
      setHint("ส่งคำอวยพรแล้ว ขอบคุณมาก! 🎉", false);
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        if (!mine.length) return;
        mine = [];
        saveMine(mine);
        renderWishes();
        setHint("ล้างคำอวยพรของฉันแล้ว", false);
      });
    }

    renderWishes();
  })();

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
