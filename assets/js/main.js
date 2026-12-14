/* Brandlifto — interactions (nav, 3D tilt, reveals, counters, form) */
(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---- Year ---- */
  const y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---- Header + mobile nav ---- */
  const header = document.querySelector(".header");
  const onScroll = () => header.classList.toggle("is-solid", window.scrollY > 40);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const burger = document.getElementById("burger");
  const nav = document.getElementById("nav");
  const closeNav = () => { nav.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); };
  burger.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeNav));

  /* ---- Nav: sliding pill follows hover, rests on the section in view ---- */
  const links = [...nav.querySelectorAll(".nav__links a")];
  const pill = nav.querySelector(".nav__pill");
  let current = null;
  const movePill = (a) => {
    if (!pill) return;
    if (!a) { pill.classList.remove("is-on"); return; }
    pill.style.width = a.offsetWidth + "px";
    pill.style.transform = `translateX(${a.offsetLeft}px)`;
    pill.classList.add("is-on");
  };
  links.forEach((a) => {
    a.addEventListener("mouseenter", () => movePill(a));
    a.addEventListener("focus", () => movePill(a));
  });
  nav.querySelector(".nav__links").addEventListener("mouseleave", () => movePill(current));
  const sections = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const setActive = () => {
    const y = window.innerHeight * 0.35;
    let found = null;
    sections.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) found = links[i]; });
    if (found !== current) {
      links.forEach((a) => a.classList.toggle("is-active", a === found));
      current = found;
      if (!nav.querySelector(".nav__links:hover")) movePill(current);
    }
  };
  window.addEventListener("scroll", setActive, { passive: true });
  window.addEventListener("resize", () => movePill(current));
  setActive();

  /* ---- 3D scroll reveal ---- */
  const revealSel = ".section__head, .svc, .work__item, .case, .serve__list li, .serve__head, .serve__photo, .about > *, .vm__card, .pcard, .team__intro, .quote, .proof, .stat, .contact__info, .form, .liftoff h2";
  const revealEls = document.querySelectorAll(revealSel);
  revealEls.forEach((el) => {
    el.classList.add("reveal");
    const sibs = [...el.parentElement.children].filter((c) => c.matches(revealSel));
    el.style.setProperty("--d", `${Math.min(sibs.indexOf(el), 5) * 0.08}s`);
  });
  if ("IntersectionObserver" in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* ---- 3D tilt cards ---- */
  if (finePointer && !reduced) {
    document.querySelectorAll(".svc, .work__item, .case, .serve__list li, .vm__card, .pcard, .quote, .stat, .form").forEach((el) => {
      el.classList.add("tilt");
      const max = el.matches(".form, .vm__card") ? 4 : el.matches(".work__item--lg") ? 6 : 10;
      let raf = 0;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          el.classList.add("is-hover");
          el.style.setProperty("--ry", `${(px - 0.5) * max * 2}deg`);
          el.style.setProperty("--rx", `${(0.5 - py) * max * 2}deg`);
          el.style.setProperty("--gx", `${px * 100}%`);
          el.style.setProperty("--gy", `${py * 100}%`);
        });
      });
      el.addEventListener("pointerleave", () => {
        cancelAnimationFrame(raf);
        el.classList.remove("is-hover");
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ---- Hero parallax, cursor glow, 3D headline ---- */
  const heroPhoto = document.querySelector(".hero__photo");
  const glow = document.querySelector(".cursor-glow");
  const extrude = document.querySelector(".extrude");
  if (finePointer && !reduced) {
    window.addEventListener("pointermove", (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      if (heroPhoto) { heroPhoto.style.setProperty("--hry", `${-14 + nx * 12}deg`); heroPhoto.style.setProperty("--hrx", `${4 - ny * 10}deg`); }
      if (glow) { glow.style.setProperty("--cx", `${e.clientX}px`); glow.style.setProperty("--cy", `${e.clientY}px`); }
      if (extrude) {
        const r = extrude.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          extrude.style.setProperty("--ery", `${nx * 18}deg`);
          extrude.style.setProperty("--erx", `${10 - ny * 16}deg`);
        }
      }
    }, { passive: true });
  } else if (glow) {
    glow.remove();
  }

  /* ---- Founder cards: depth parallax (name behind moves one way, portrait the other) ---- */
  if (finePointer && !reduced) {
    document.querySelectorAll(".pcard").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        card.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--mx", 0);
        card.style.setProperty("--my", 0);
      });
    });
  }

  /* ---- Partner wall: cards drop in, then a spotlight moves from logo to logo ---- */
  const wall = document.querySelector(".logo-wall");
  if (wall) {
    const cards = [...wall.querySelectorAll(".logo-card")];
    cards.forEach((c, i) => c.style.setProperty("--i", i));
    let timer = null, idx = -1;
    const step = () => {
      cards.forEach((c) => c.classList.remove("is-lit"));
      let next;
      do { next = Math.floor(Math.random() * cards.length); } while (next === idx && cards.length > 1);
      idx = next;
      cards[idx].classList.add("is-lit");
    };
    const start = () => { if (!timer && !reduced) { step(); timer = setInterval(step, 1800); } };
    const stop = () => { clearInterval(timer); timer = null; cards.forEach((c) => c.classList.remove("is-lit")); };
    wall.addEventListener("mouseenter", stop);
    wall.addEventListener("mouseleave", () => { if (wall.dataset.visible) start(); });
    if (!reduced && "IntersectionObserver" in window) {
      wall.classList.add("is-armed");
      new IntersectionObserver((entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          wall.classList.add("is-in"); wall.dataset.visible = "1";
          setTimeout(start, 900);
        } else { delete wall.dataset.visible; stop(); }
      }), { threshold: 0.3 }).observe(wall);
    }
  }

  /* ---- Counters ---- */
  const counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window && !reduced) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target; co.unobserve(el);
        const end = +el.dataset.count, suf = el.dataset.suffix || "";
        const t0 = performance.now(), dur = 1600;
        const step = (t) => {
          const p = Math.min((t - t0) / dur, 1);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4))) + suf;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.5 });
    counters.forEach((c) => co.observe(c));
  }

  /* ---- Contact form → WhatsApp or email ---- */
  const form = document.getElementById("contact-form");
  const err = document.getElementById("form-error");
  let via = "whatsapp";
  form.querySelectorAll("button[type=submit]").forEach((b) => b.addEventListener("click", () => { via = b.dataset.via; }));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email || "");
    if (!d.name?.trim() || !emailOk) {
      err.textContent = !d.name?.trim() ? "Please enter your name." : "Please enter a valid email address.";
      err.hidden = false;
      form.elements[!d.name?.trim() ? "name" : "email"].focus();
      return;
    }
    err.hidden = true;
    const text = [
      `Hi Brandlifto, I'd like to discuss a project.\n`,
      `Name: ${d.name}`,
      `Email: ${d.email}`,
      d.phone && `Phone: ${d.phone}`,
      d.company && `Company: ${d.company}`,
      d.service && `Service: ${d.service}`,
      d.details && `Details: ${d.details}`,
    ].filter(Boolean).join("\n");
    if (via === "email") {
      const subject = `New enquiry from ${d.name}${d.company ? " (" + d.company + ")" : ""}`;
      window.location.href = `mailto:info@brandlifto.in?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    } else {
      window.open(`https://wa.me/916207577121?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    }
  });
})();
