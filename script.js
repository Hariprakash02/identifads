const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Preloader counter
const pl = $("#preloader");
function ready() { document.body.classList.add("ready"); if (pl) setTimeout(() => pl.remove(), 1000); }
// show on every fresh visit or reload of the homepage; skip only when arriving from another page of this site
let plSeen = false; try { plSeen = !!document.referrer && new URL(document.referrer).host === location.host; } catch (e) {}
if (pl && !reduce && !plSeen) {
  const num = $("#plNum"), plBar = $("#plBar"), t0 = performance.now(), dur = 7500;
  const step = (t) => {
    const p = Math.min((t - t0) / dur, 1), v = Math.round(p * 100);
    num.textContent = v; plBar.style.width = v + "%";
    if (p < 1) requestAnimationFrame(step);
    else {
      // never close before the magnifier animation has finished
      const lens = pl.querySelector(".pl8-lens"), anims = lens && lens.getAnimations ? lens.getAnimations() : [];
      Promise.all(anims.map((a) => a.finished.catch(() => {}))).then(() => { pl.classList.add("done"); ready(); });
    }
  };
  requestAnimationFrame(step);
} else { ready(); }

// Mobile menu
const btn = $(".menu-btn");
const menu = $("#menu");
if (btn && menu) {
  btn.addEventListener("click", () => {
    const open = menu.classList.toggle("open");
    btn.setAttribute("aria-expanded", open);
  });
  menu.addEventListener("click", (e) => {
    if (e.target.tagName === "A") { menu.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }
  });
}

// Reveal on scroll, with staggered children
$$(".stagger").forEach((g) => $$(".reveal", g).forEach((el, i) => { el.style.transitionDelay = `${i * 90}ms`; }));
const revealEls = $$(".reveal, .reveal-img, #heroVisual");
const countUp = (el) => {
  const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0);
  const pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
  const fmt = (v) => pre + (dec === 0 && to >= 1000 ? Math.round(v).toLocaleString("en-IN") : v.toFixed(dec)) + suf;
  if (reduce || to === 0) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), dur = 1400;
  const tick = (t) => {
    const p = Math.min((t - t0) / dur, 1), eased = 1 - Math.pow(1 - p, 4);
    el.textContent = fmt(to * eased);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add("in");
      if (el.dataset.count) countUp(el);
      $$("[data-count]", el).forEach(countUp);
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
  revealEls.forEach((el) => io.observe(el));
  $$(".case-card [data-count]").forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("in"));
  $$("[data-count]").forEach(countUp);
}

// Scroll-linked effects: progress bar, header, parallax, sticky CTA
const hx = $("[data-hx]");
const hxPacks = hx ? $$(".hx-pack", hx) : [], hxWords = hx ? $$(".hx-word", hx) : [], hxFl = hx ? $$(".hx-fl", hx) : [];
const hxBg = ["#070D18", "#08141F", "#0A1020", "#07161A"];
const reel = $("#reel-frame");
const bar = $("#progress"), header = $("#header"), sticky = $("#fab"), toTop = $("#toTop");
const shapes = $$("[data-speed]");
const frames = $$("[data-parallax]");
const tracks = $$(".bt-track");
const pin = $("[data-pin]");
let ticking = false, coverCount = 0;
// hide the floating buttons while the contact form is on screen
if ("IntersectionObserver" in window) {
  const co = new IntersectionObserver((en) => { en.forEach((e) => { coverCount += e.isIntersecting ? 1 : -1; }); coverCount = Math.max(coverCount, 0); onScroll(); });
  $$("#contact").forEach((el) => co.observe(el));
}
function onScroll() {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  if (header) header.classList.toggle("scrolled", y > 8);
  if (sticky) { const past = hx ? y > hx.offsetTop + hx.offsetHeight - innerHeight * 0.4 : y > 300; sticky.classList.toggle("show", past); sticky.classList.toggle("hide", coverCount > 0); if (toTop) toTop.classList.toggle("on", past && y > 700); }
  if (!reduce) {
    // Floating elements drift relative to the centre of the viewport
    shapes.forEach((s) => {
      const host = s.closest("section") || document.body, r = host.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) return;
      const d = (r.top + r.height / 2 - innerHeight / 2) * -parseFloat(s.dataset.speed);
      s.style.setProperty("--sy", d.toFixed(1) + "px");
    });
    // Images move slower than their frame
    frames.forEach((img) => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      img.style.transform = `translate3d(0, ${p * -7}%, 0) scale(1.04)`;
    });
    // Giant text slides sideways as you scroll
    tracks.forEach((t) => {
      const r = t.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = (innerHeight - r.top) / (innerHeight + r.height), dir = parseFloat(t.dataset.dir);
      const span = Math.max(t.scrollWidth - innerWidth, 0);
      t.style.transform = `translate3d(${dir < 0 ? -p * span : (p - 1) * span}px, 0, 0)`;
    });
  }
  // Hero product reel: scroll progress drives pack positions, giant words, details and background
  if (hx && !reduce) {
    const sticky = hx.firstElementChild, W = innerWidth, H = sticky.clientHeight, m = W <= 860;
    const total = hx.offsetHeight - sticky.clientHeight;
    const p = Math.min(Math.max(-hx.getBoundingClientRect().top / total, 0), 1);
    const INTRO = 0.14, u = Math.min(p / INTRO, 1), e = u * u * (3 - 2 * u);
    const pos = Math.min(0.5 + Math.max(p - INTRO, 0) / (1 - INTRO) * 3, 3.5);
    const idx = Math.min(3, Math.floor(pos));
    const fcalc = (i, ps = pos) => { const d = i + 0.5 - ps, a = Math.max(Math.abs(d) - 0.22, 0) / 0.78; return Math.sign(d) * a; };
    hxPacks.forEach((el, i) => {
      const f = fcalc(i, u < 1 ? 0.5 : pos), af = Math.min(Math.abs(f), 1.2);
      const baseY = m ? -H * 0.17 : 0;
      const fx = f * W * (m ? 0.2 : 0.12), fy = baseY + f * H * 0.95, fr = f * 16, fs = 1 - 0.14 * Math.min(Math.abs(f), 1);
      const ix = m ? (i - 1.5) * W * 0.2 : W * 0.29 + (i - 1.5) * W * 0.07;
      const iy = m ? H * 0.41 + (i % 2 ? 1 : -1) * H * 0.02 : (i % 2 ? 1 : -1) * H * 0.04;
      const ir = (i - 1.5) * 9, is = m ? 0.5 : 0.6;
      // blend from the fanned intro cluster to this pack's own scroll slot
      const x = ix + (fx - ix) * e, y = iy + (fy - iy) * e, r = ir + (fr - ir) * e, sc = is + (fs - is) * e;
      el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${r.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
      el.style.opacity = (1 + (Math.max(0, 1 - Math.max(af - 0.85, 0) * 5) - 1) * e).toFixed(2);
      el.style.zIndex = i === idx ? 3 : 2;
    });
    hxWords.forEach((el, i) => {
      const f = fcalc(i);
      el.style.transform = `translate(-50%, -50%) translate3d(${(f * W * 0.85).toFixed(1)}px, 0, 0)`;
      el.style.opacity = u < 1 ? 0 : Math.max(0, 1 - Math.abs(f) * 1.8).toFixed(2);
    });
    hxFl.forEach((el, k) => {
      const dir = k % 2 ? -1 : 1, y = Math.max(-45, Math.min(45, (pos - 0.5) * H * 0.03 * dir * (1 + k * 0.2) * 1.4));
      el.style.transform = `translate3d(0, ${(-y).toFixed(1)}px, 0) rotate(${(pos * 5 * dir).toFixed(1)}deg)`;
      el.style.opacity = e.toFixed(2);
    });
    const intro = $(".hx-intro", hx);
    intro.style.opacity = Math.max(1 - u * 1.6, 0).toFixed(2);
    intro.style.transform = (m ? "" : "translateY(-50%) ") + `translate3d(${(-u * 60).toFixed(1)}px, ${(-u * 70).toFixed(1)}px, 0)`;
    intro.style.pointerEvents = u > 0.5 ? "none" : "auto";
    const run = u > 0.55;
    hx.classList.toggle("run", run);
    sticky.style.setProperty("--hxbg", run ? hxBg[idx] : hxBg[0]);
    $$(".hx-card", hx).forEach((el, i) => el.classList.toggle("active", run && i === idx));
    $$(".hx-dots i", hx).forEach((el, i) => el.classList.toggle("on", i === idx));
    $("#hxNum").textContent = run ? "0" + (idx + 1) + " / 04" : "00";
    $("#hxHint").style.opacity = p < 0.03 ? 1 : 0;
  }
  // Showreel grows to full width as it arrives; images counter-move inside
  if (reel && !reduce) {
    const wr = $("#reelWrap").getBoundingClientRect();
    if (wr.bottom > 0 && wr.top < innerHeight) {
      const p = Math.min(Math.max((innerHeight * 0.95 - wr.top) / (innerHeight * 0.6), 0), 1);
      reel.style.setProperty("--rs", (0.82 + 0.18 * p).toFixed(3));
      reel.style.setProperty("--py", ((wr.top + wr.height / 2 - innerHeight / 2) * -0.1).toFixed(1) + "px");
    }
  }
  // Pinned process: scroll position drives the active step
  if (pin) {
    const r = pin.getBoundingClientRect(), total = pin.offsetHeight - innerHeight;
    const p = Math.min(Math.max(-r.top / total, 0), 1), idx = Math.min(3, Math.floor(p * 4));
    $("#meterFill").style.width = p * 100 + "%";
    $("#meterPct").textContent = Math.round(p * 100) + "%";
    $$(".step-copy", pin).forEach((el, i) => el.classList.toggle("active", i === idx));
    $$(".pimg", pin).forEach((el, i) => el.classList.toggle("active", i === idx));
    $$(".step-dots li", pin).forEach((el, i) => el.classList.toggle("on", i === idx));
  }
  ticking = false;
}
addEventListener("resize", onScroll);
addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

// Scroll-spy for in-page nav
const links = $$('.nav-links a[href^="#"]');
const spy = links.map((a) => ({ a, sec: $(a.getAttribute("href")) })).filter((x) => x.sec);
if (spy.length && "IntersectionObserver" in window) {
  const so = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) spy.forEach((x) => x.a.classList.toggle("active", x.sec === en.target));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  spy.forEach((x) => so.observe(x.sec));
}

// Before/after compare slider
const cmp = $("#compare"), range = $("#compareRange");
if (cmp && range) range.addEventListener("input", () => cmp.style.setProperty("--pos", range.value + "%"));

// Footer year
const yr = $("#yr");
if (yr) yr.textContent = new Date().getFullYear();

// Forms (no backend yet — wire to Formspree / your API / Zapier webhook)
function wireForm(id, msgId) {
  const form = document.getElementById(id);
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    // TODO: fetch("YOUR_ENDPOINT", { method: "POST", body: new FormData(form) })
    document.getElementById(msgId).classList.add("show");
    form.reset();
  });
}
wireForm("contact-form", "form-msg");
wireForm("news-form", "news-msg");
wireForm("f-news-form", "f-news-msg");

// Category filter (blog + case studies)
$$(".filters").forEach((group) => {
  const chips = $$(".chip", group);
  const scope = group.parentElement;
  chips.forEach((chip) => chip.addEventListener("click", () => {
    chips.forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    $$("[data-cat]", scope).forEach((p) => { p.style.display = chip.dataset.filter === "all" || p.dataset.cat === chip.dataset.filter ? "" : "none"; });
  }));
});

// Mouse parallax: layers inside the hero and any [data-stage] shift by their data-depth, eased toward the pointer
if (!reduce && matchMedia("(pointer: fine)").matches) {
  $$(".hero, [data-stage]").forEach((host) => {
    const layers = $$("[data-depth]", host);
    let tx = 0, ty = 0, cx = 0, cy = 0, running = false;
    const loop = () => {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      layers.forEach((el) => {
        const d = parseFloat(el.dataset.depth) * 22;
        el.style.setProperty("--mx", (cx * d).toFixed(1) + "px");
        el.style.setProperty("--my", (cy * d).toFixed(1) + "px");
      });
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) requestAnimationFrame(loop); else running = false;
    };
    const kick = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
    host.addEventListener("pointermove", (e) => {
      const r = host.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5; kick();
    });
    host.addEventListener("pointerleave", () => { tx = 0; ty = 0; kick(); });
  });
}

// Showreel: slides advance when the active progress bar finishes; pauses off-screen or on button
if (reel) {
  const slides = $$(".slide", reel), bars = $$("#reelBars i"), btn2 = $("#reelBtn");
  let cur = 0;
  const show = (n) => {
    cur = (n + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle("active", i === cur));
    bars.forEach((b, i) => { b.classList.toggle("done", i < cur); b.classList.remove("on"); });
    void reel.offsetWidth;                  // restart the bar animation
    bars[cur].classList.add("on");
  };
  bars.forEach((b, i) => { b.addEventListener("animationend", () => show(cur + 1)); b.addEventListener("click", () => show(i)); });
  const slidesImgs = $$(".slide-px img", reel);
  slidesImgs.forEach((im) => im.addEventListener("animationend", (e) => e.stopPropagation()));
  let userPaused = false, visible = false;
  const sync = () => {
    reel.classList.toggle("paused", userPaused || !visible);
    btn2.textContent = userPaused ? "▶" : "❚❚";
    btn2.setAttribute("aria-label", userPaused ? "Play showreel" : "Pause showreel");
  };
  btn2.addEventListener("click", () => { userPaused = !userPaused; sync(); });
  if (!reduce) {
    show(0);
    if ("IntersectionObserver" in window) new IntersectionObserver((en) => { visible = en[0].isIntersecting; sync(); }, { threshold: 0.25 }).observe(reel);
    else { visible = true; sync(); }
  }
}

// Carousels (tablet & mobile): one dot per visible card, kept in sync with the scroll position
const carousels = $$(".grid.g3, .grid.g4").filter((g) => g.querySelector(".card, .stat"));
carousels.forEach((g) => {
  const dots = document.createElement("div");
  dots.className = "dots"; dots.setAttribute("aria-hidden", "true");
  g.after(dots);
  const items = () => [...g.children].filter((el) => el.offsetParent !== null);
  const build = () => {
    dots.innerHTML = "";
    items().forEach((el, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.tabIndex = -1;
      b.addEventListener("click", () => g.scrollTo({ left: el.offsetLeft - g.offsetLeft - 20, behavior: reduce ? "auto" : "smooth" }));
      dots.appendChild(b);
    });
    sync();
  };
  const sync = () => {
    const list = items(), ds = [...dots.children];
    if (!list.length) return;
    let best = 0, dist = Infinity;
    list.forEach((el, i) => { const d = Math.abs(el.offsetLeft - g.offsetLeft - 20 - g.scrollLeft); if (d < dist) { dist = d; best = i; } });
    if (g.scrollLeft + g.clientWidth >= g.scrollWidth - 4) best = list.length - 1;
    ds.forEach((d, i) => d.classList.toggle("on", i === best));
  };
  g.addEventListener("scroll", () => requestAnimationFrame(sync), { passive: true });
  addEventListener("resize", sync);
  g.addEventListener("carousel:refresh", build);
  build();
});
$$(".chip").forEach((chip) => chip.addEventListener("click", () => setTimeout(() => $$(".grid.g3, .grid.g4").forEach((g) => g.dispatchEvent(new Event("carousel:refresh"))), 0)));

// Article share buttons and copy link
(() => {
  const url = encodeURIComponent(location.href.split("#")[0]), text = encodeURIComponent(document.title);
  const map = { wa: `https://wa.me/?text=${text}%20${url}`, li: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`, x: `https://twitter.com/intent/tweet?text=${text}&url=${url}` };
  document.querySelectorAll("[data-share]").forEach((a) => { a.href = map[a.dataset.share]; });
  document.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
    const link = location.href.split("#")[0], old = b.textContent;
    try { await navigator.clipboard.writeText(link); b.textContent = "Link copied"; }
    catch (e) { b.textContent = "Press Ctrl/Cmd+C"; const t = document.createElement("input"); t.value = link; document.body.appendChild(t); t.select(); setTimeout(() => t.remove(), 3000); }
    setTimeout(() => { b.textContent = old; }, 2200);
  }));
})();

// Back to top
(() => {
  const b = document.getElementById("toTop");
  if (!b) return;
  b.addEventListener("click", () => { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); const h = document.querySelector(".logo"); if (h) h.focus({ preventScroll: true }); });
})();

// Motion pass: showreel video, tilt cards, magnetic buttons
(() => {
  const v = document.getElementById("motionVid"), b = document.getElementById("motionBtn");
  if (v && b) {
    let userPaused = false;
    const setBtn = () => { b.textContent = v.paused ? "▶" : "❚❚"; b.setAttribute("aria-label", v.paused ? "Play video" : "Pause video"); };
    if (!reduce && "IntersectionObserver" in window) {
      v.preload = "auto";
      new IntersectionObserver(([en]) => {
        if (en.isIntersecting && !userPaused) v.play().then(setBtn).catch(() => {});
        else { v.pause(); setBtn(); }
      }, { threshold: 0.4 }).observe(v);
    }
    b.addEventListener("click", () => { if (v.paused) { userPaused = false; v.play(); } else { userPaused = true; v.pause(); } setBtn(); });
    setBtn();
  }
  if (reduce || !matchMedia("(hover: hover)").matches) return;
  $$(".grid .card, .case-card, .plan, .post-card").forEach((el) => {
    el.setAttribute("data-tilt", "");
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-3px)`;
    });
    el.addEventListener("pointerleave", () => { el.style.transform = ""; });
  });
  $$(".btn-primary").forEach((el) => {
    el.setAttribute("data-mag", "");
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${((e.clientX - r.left) / r.width - .5) * 8}px, ${((e.clientY - r.top) / r.height - .5) * 6}px)`;
    });
    el.addEventListener("pointerleave", () => { el.style.transform = ""; });
  });
})();

// Background videos play only while visible
(() => {
  const vids = $$("[data-bgvid]");
  if (!vids.length || reduce || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.preload = "auto"; e.target.play().catch(() => {}); } else e.target.pause(); }), { threshold: 0.2 });
  vids.forEach((v) => io.observe(v));
})();

// Spotlight glow follows the cursor on cards
(() => {
  if (reduce || !matchMedia("(hover: hover)").matches) return;
  $$(".card, .stat, .price, .case-card").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (e.clientX - r.left) + "px");
      el.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });
})();

// Adaptive header: soft white over dark areas, navy over white/light areas
(() => {
  const header = document.getElementById("header");
  if (!header) return;
  const img = header.querySelector(".logo img");
  const lightSrc = img ? img.getAttribute("src").replace("logo-dark.svg", "logo.svg") : "";
  const darkSrc = lightSrc.replace("logo.svg", "logo-dark.svg");
  const lum = (rgb) => {
    const m = rgb.match(/[\d.]+/g);
    if (!m) return null;
    const [r, g, b] = m.map(Number), a = m.length > 3 ? +m[3] : 1;
    if (a < 0.2) return null;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  };
  const under = () => {
    const y = header.getBoundingClientRect().bottom + 4;
    let el = document.elementFromPoint(innerWidth / 2, Math.min(y, innerHeight - 1));
    while (el && el !== document.documentElement) {
      // only section-level backgrounds count (photos/cards inside a section do not)
      if (/^(SECTION|FOOTER|ARTICLE|HEADER|MAIN)$/.test(el.tagName) || el.classList.contains("hx-sticky")) {
        const l = lum(getComputedStyle(el).backgroundColor);
        if (l !== null) return l;
      }
      el = el.parentElement;
    }
    return 1;
  };
  let busy = false, last = null;
  const apply = () => {
    busy = false;
    const overLight = under() > 0.55;
    if (overLight === last) return;
    last = overLight;
    header.classList.toggle("over-light", overLight);
    if (img && lightSrc) img.setAttribute("src", overLight ? darkSrc : lightSrc);
  };
  const tick = () => { if (!busy) { busy = true; requestAnimationFrame(apply); } };
  addEventListener("scroll", tick, { passive: true });
  addEventListener("resize", tick);
  addEventListener("load", tick);
  [300, 1200, 2200].forEach((t) => setTimeout(tick, t)); // after the preloader clears
  tick();
})();
