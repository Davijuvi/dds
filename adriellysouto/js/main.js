(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => [...(root || document).querySelectorAll(sel)];

  const header = $(".header");
  const toggle = $(".nav-toggle");
  const menu = $("#menu");
  const toggleLabel = $(".nav-toggle .sr-only");

  function setMenu(open) {
    menu.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("nav-open", open);
    if (toggleLabel) toggleLabel.textContent = open ? "Fechar menu" : "Abrir menu";
  }

  toggle.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("is-open")) setMenu(false);
  });

  const syncHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  syncHeader();
  document.addEventListener("scroll", syncHeader, { passive: true });

  const navLinks = $$(".menu a[href^='#']");
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    const byId = new Map(navLinks.map((link) => [link.getAttribute("href").slice(1), link]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => link.classList.remove("is-current"));
        const current = byId.get(entry.target.id);
        if (current) current.classList.add("is-current");
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    sections.forEach((section) => spy.observe(section));
  }

  $$(".work-media, .about img").forEach((el) => el.classList.add("mask-in"));
  const revealEls = $$(".reveal, .mask-in");
  revealEls.forEach((el) => {
    if (reduce || !("IntersectionObserver" in window)) el.classList.add("is-in");
  });
  if (!reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach((el) => io.observe(el));
  }

  const filterButtons = $$(".filters button");
  const cards = $$(".work");
  const filterCount = $("#filter-count");

  function applyFilter(name) {
    let visible = 0;
    cards.forEach((card) => {
      const cats = (card.dataset.cats || "").split(/\s+/);
      const show = name === "todos" || cats.includes(name);
      card.hidden = !show;
      if (show) visible += 1;
    });
    filterButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.filter === name));
    });
    if (filterCount) {
      filterCount.textContent = visible === 1 ? "1 trabalho" : visible + " trabalhos";
    }
  }

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => applyFilter(button.dataset.filter));
  });
  applyFilter("todos");

  const dialog = $("#projeto");
  const stage = $("#stage");
  const frame = $("#stage-frame");
  const stageImg = $("#stage-img");
  const stageEmpty = $("#stage-empty");
  const emptyMark = $("#empty-mark");
  const caption = $("#stage-caption");
  const count = $("#shot-count");
  const thumbs = $("#thumbs");
  const bar = $("#stage-bar");
  const prevBtn = $("#shot-prev");
  const nextBtn = $("#shot-next");
  const zoomBtn = $("#shot-zoom");
  const kicker = $("#modal-kicker");
  const title = $("#modal-titulo");
  const role = $("#modal-role");
  const facts = $("#modal-facts");
  const text = $("#modal-text");
  const note = $("#modal-note");
  const luz = $("#luz");
  const luzImg = $("#luz-img");
  const luzCap = $("#luz-caption");

  let shots = [];
  let index = 0;
  let lastFocus = null;

  function shotFrom(img) {
    return {
      src: img.getAttribute("data-src"),
      alt: img.getAttribute("alt") || "",
      caption: img.dataset.caption || img.getAttribute("alt") || "",
      kind: img.dataset.kind || "render",
      w: Number(img.getAttribute("width")) || 0,
      h: Number(img.getAttribute("height")) || 0
    };
  }

  function show(next) {
    if (!shots.length) return;
    index = (next + shots.length) % shots.length;
    const shot = shots[index];
    stageImg.hidden = false;
    stageImg.src = shot.src;
    stageImg.alt = shot.alt;
    stageImg.width = shot.w;
    stageImg.height = shot.h;
    caption.textContent = shot.caption;
    count.textContent = (index + 1) + " / " + shots.length;
    stage.classList.toggle("is-drawing", shot.kind === "desenho");
    $$("button", thumbs).forEach((button, i) => {
      button.setAttribute("aria-current", String(i === index));
    });
    const currentThumb = $$("button", thumbs)[index];
    if (currentThumb) {
      currentThumb.scrollIntoView({ inline: "center", block: "nearest", behavior: reduce ? "auto" : "smooth" });
    }
    if (!luz.hidden) paintLuz();
  }

  function paintLuz() {
    const shot = shots[index];
    if (!shot) return;
    luzImg.src = shot.src;
    luzImg.alt = shot.alt;
    luzImg.style.maxWidth = shot.w ? "min(" + shot.w + "px, 92vw)" : "92vw";
    luzImg.style.maxHeight = shot.h ? "min(" + shot.h + "px, 78vh)" : "78vh";
    luzCap.textContent = shot.caption + " (" + (index + 1) + " de " + shots.length + ")";
  }

  function showLuz() {
    if (!shots.length) return;
    paintLuz();
    luz.hidden = false;
    $("#luz-close").focus();
  }

  function closeLuz(restore) {
    if (luz.hidden) return;
    luz.hidden = true;
    luzImg.removeAttribute("src");
    if (restore) zoomBtn.focus();
  }

  function openModal(article) {
    lastFocus = document.activeElement;
    const store = $(".store", article);
    kicker.textContent = article.dataset.kicker || "";
    title.textContent = article.dataset.title || "";
    const roleEl = $(".store-role", store);
    role.textContent = roleEl ? roleEl.textContent.trim() : "";
    const noteEl = $(".store-note", store);
    note.textContent = noteEl ? noteEl.textContent.trim() : "";
    note.hidden = !note.textContent;
    text.replaceChildren();
    $$(".store-text", store).forEach((paragraph) => {
      const p = document.createElement("p");
      p.textContent = paragraph.textContent.trim();
      if (p.textContent) text.append(p);
    });
    facts.replaceChildren();
    $$(".store-facts div", store).forEach((row) => facts.append(row.cloneNode(true)));

    shots = $$(".store-shots img", store).map(shotFrom);
    thumbs.replaceChildren();
    stage.classList.remove("is-drawing");
    if (!shots.length) {
      stage.classList.add("is-empty");
      frame.hidden = true;
      bar.hidden = true;
      thumbs.hidden = true;
      stageEmpty.hidden = false;
      emptyMark.textContent = article.dataset.mark || "";
      stageImg.removeAttribute("src");
    } else {
      stage.classList.remove("is-empty");
      frame.hidden = false;
      bar.hidden = false;
      thumbs.hidden = false;
      stageEmpty.hidden = true;
      shots.forEach((shot, i) => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("aria-label", shot.caption);
        const thumb = document.createElement("img");
        thumb.src = shot.src;
        thumb.alt = "";
        button.append(thumb);
        button.addEventListener("click", () => show(i));
        thumbs.append(button);
      });
      const multi = shots.length > 1;
      prevBtn.hidden = !multi;
      nextBtn.hidden = !multi;
      count.hidden = !multi;
      show(0);
    }
    closeLuz(false);
    const origin = $(".photo, .work-media img", article);
    const from = origin ? origin.getBoundingClientRect() : null;
    dialog.showModal();
    $("#modal-close").focus();
    if (from && !reduce && frame && !frame.hidden) {
      const flyer = origin.cloneNode();
      flyer.className = "flyer";
      flyer.alt = "";
      const place = (rect) => {
        flyer.style.left = rect.left + "px";
        flyer.style.top = rect.top + "px";
        flyer.style.width = rect.width + "px";
        flyer.style.height = rect.height + "px";
      };
      place(from);
      document.body.append(flyer);
      requestAnimationFrame(() => {
        const to = frame.getBoundingClientRect();
        flyer.animate([
          { left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px" },
          { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px" }
        ], { duration: 720, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }).finished.then(() => flyer.remove()).catch(() => flyer.remove());
      });
    }
  }

  $$(".work").forEach((article) => {
    const face = $(".work-face", article);
    const button = $(".work-open", article);
    const open = () => openModal(article);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      open();
    });
    face.addEventListener("click", (event) => {
      if (event.target.closest(".work-open")) return;
      open();
    });
    face.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.target === face) open();
    });
  });

  prevBtn.addEventListener("click", () => show(index - 1));
  nextBtn.addEventListener("click", () => show(index + 1));
  zoomBtn.addEventListener("click", showLuz);
  stageImg.addEventListener("click", showLuz);
  $("#luz-close").addEventListener("click", () => closeLuz(true));
  $("#luz-prev").addEventListener("click", () => show(index - 1));
  $("#luz-next").addEventListener("click", () => show(index + 1));
  luz.addEventListener("click", (event) => {
    if (event.target === luz) closeLuz(true);
  });

  let touchX = 0;
  frame.addEventListener("touchstart", (event) => {
    touchX = event.changedTouches[0].clientX;
  }, { passive: true });
  frame.addEventListener("touchend", (event) => {
    const delta = event.changedTouches[0].clientX - touchX;
    if (Math.abs(delta) > 48) show(index + (delta < 0 ? 1 : -1));
  }, { passive: true });

  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    if (!shots.length) return;
    event.preventDefault();
    show(index + (event.key === "ArrowRight" ? 1 : -1));
  });

  dialog.addEventListener("cancel", (event) => {
    if (!luz.hidden) {
      event.preventDefault();
      closeLuz(true);
    }
  });

  $("#modal-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("close", () => {
    closeLuz(false);
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  });

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!reduce && !finePointer && "IntersectionObserver" in window) {
    const live = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-live");
        live.unobserve(entry.target);
      });
    }, { threshold: 0.55 });
    $$(".work-media.has-sketch").forEach((el) => live.observe(el));
  }
  if (!reduce && "IntersectionObserver" in window) {
    const rules = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-on");
        rules.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    $$(".ink-rule").forEach((el) => rules.observe(el));
  }

  const spine = $("#spine");
  const setScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? window.scrollY / max : 0;
    document.documentElement.style.setProperty("--scroll", String(p));
    if (spine) spine.style.height = (p * 100) + "%";
  };
  setScroll();
  document.addEventListener("scroll", setScroll, { passive: true });

  if (finePointer && !reduce) {
    let y = window.scrollY;
    let target = y;
    let running = false;
    const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.addEventListener("wheel", (event) => {
      if (document.querySelector("dialog[open]") || document.body.classList.contains("nav-open")) return;
      event.preventDefault();
      target = Math.max(0, Math.min(maxScroll(), target + event.deltaY));
      if (!running) {
        running = true;
        const step = () => {
          y += (target - y) * 0.12;
          if (Math.abs(target - y) < 0.5) {
            y = target;
            running = false;
          }
          window.scrollTo(0, y);
          if (running) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    }, { passive: false });
    document.addEventListener("click", (event) => {
      const link = event.target.closest("a[href^='#']");
      if (!link) return;
      const id = link.getAttribute("href").slice(1);
      const dest = document.getElementById(id);
      if (!dest) return;
      target = Math.max(0, dest.getBoundingClientRect().top + window.scrollY - 72);
      y = window.scrollY;
    });

    const cursor = $("#cursor");
    if (cursor) {
      document.body.classList.add("has-cursor");
      cursor.hidden = false;
      window.addEventListener("mousemove", (event) => {
        cursor.style.left = event.clientX + "px";
        cursor.style.top = event.clientY + "px";
        const hot = event.target.closest("a, button");
        cursor.classList.toggle("is-hot", Boolean(hot));
      });
    }
    $$(".btn, .brand, .work-open").forEach((el) => {
      el.addEventListener("mousemove", (event) => {
        const rect = el.getBoundingClientRect();
        const x = (event.clientX - (rect.left + rect.width / 2)) * 0.2;
        const yOff = (event.clientY - (rect.top + rect.height / 2)) * 0.28;
        el.style.transform = "translate(" + x.toFixed(1) + "px, " + yOff.toFixed(1) + "px)";
      });
      el.addEventListener("mouseleave", () => { el.style.transform = ""; });
    });
  }

  (function measureHero() {
    const root = document.documentElement;
    const hero = $(".hero");
    const skip = $("#hero-skip");
    const line = $("#room-line");
    const dims = $$("#dims path");
    const depth = $("#room-depth");
    const notes = $("#notes");
    const fly = $("#fly-mark");
    const mark = $("#hero-mark");
    const figure = $("#hero-figure");
    const nW = $("#n-w");
    const nH = $("#n-h");
    const nArea = $("#n-area");
    const nPd = $("#n-pd");
    const nAng = $("#n-ang");
    if (!hero || !root.classList.contains("play-hero")) {
      if (skip) skip.hidden = true;
      return;
    }
    const mobile = window.matchMedia("(max-width: 700px)").matches;
    const dur = mobile ? 4600 : 6400;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const span = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const num = (n, digits) => n.toFixed(digits).replace(".", ",");
    [line, ...dims].forEach((path) => {
      if (!path) return;
      path.style.strokeDasharray = "1";
      path.style.strokeDashoffset = "1";
    });
    let started = 0;
    let stopped = false;
    let settling = false;
    let from = null;
    let to = null;

    function finish() {
      if (stopped) return;
      stopped = true;
      root.classList.remove("play-hero");
      hero.classList.remove("is-settling");
      hero.classList.add("is-ready");
      if (skip) skip.hidden = true;
      if (fly) fly.hidden = true;
      if (figure) figure.style.clipPath = "inset(0)";
    }

    if (skip) skip.addEventListener("click", finish);

    function frame(now) {
      if (stopped) return;
      if (!started) started = now;
      const u = Math.min(1, (now - started) / dur);
      const draw = ease(span(u, 0, 0.24));
      if (line) line.style.strokeDashoffset = String(1 - draw);
      const dimsP = ease(span(u, 0.16, 0.42));
      dims.forEach((path) => { path.style.strokeDashoffset = String(1 - dimsP); });
      const w = 4.5 * ease(span(u, 0.18, 0.46));
      const h = 3.2 * ease(span(u, 0.22, 0.5));
      if (nW) nW.textContent = num(w, 2);
      if (nH) nH.textContent = num(h, 2);
      if (nArea) nArea.textContent = num(w * h, 2);
      if (nPd) nPd.textContent = num(2.8 * ease(span(u, 0.3, 0.52)), 2);
      if (nAng) nAng.textContent = String(Math.round(32 * ease(span(u, 0.32, 0.54))));
      const vol = ease(span(u, 0.4, 0.66)) * (1 - ease(span(u, 0.6, 0.8)));
      if (depth) {
        depth.style.opacity = String(vol);
        depth.style.transform = "translate(" + ((1 - Math.min(1, vol * 1.4)) * -28) + "px, " + ((1 - Math.min(1, vol * 1.4)) * 18) + "px)";
      }
      const fadeNotes = 1 - ease(span(u, 0.56, 0.76));
      const showNotes = Math.min(1, ease(span(u, 0.12, 0.28)) * 3);
      if (notes) {
        const pull = ease(span(u, 0.54, 0.76));
        notes.style.opacity = String(showNotes * fadeNotes);
        notes.style.transform = "translate(" + (-pull * 22) + "vw, " + (pull * 8) + "vh) scale(" + (1 - pull * 0.4) + ")";
      }
      const leave = String(1 - ease(span(u, 0.58, 0.78)));
      if (line) line.style.opacity = leave;
      const dimGroup = $("#dims");
      if (dimGroup) dimGroup.style.opacity = leave;
      const markIn = ease(span(u, 0.58, 0.8));
      if (fly && !settling) fly.style.clipPath = "inset(0 0 " + ((1 - markIn) * 100) + "% 0)";
      if (u >= 0.72 && !settling && fly && mark) {
        settling = true;
        const stage = $("#hero-stage").getBoundingClientRect();
        const box = fly.getBoundingClientRect();
        from = { left: box.left - stage.left, top: box.top - stage.top, width: box.width };
        root.classList.remove("play-hero");
        hero.classList.add("is-settling");
        if (figure) figure.style.clipPath = "inset(0 100% 0 0)";
        const slot = mark.getBoundingClientRect();
        to = { left: slot.left - stage.left, top: slot.top - stage.top, width: slot.width };
        fly.style.transform = "none";
        fly.style.left = from.left + "px";
        fly.style.top = from.top + "px";
        fly.style.width = from.width + "px";
        fly.style.margin = "0";
      }
      if (settling && from && to && fly) {
        const p = ease(span(u, 0.72, 0.98));
        fly.style.left = (from.left + (to.left - from.left) * p) + "px";
        fly.style.top = (from.top + (to.top - from.top) * p) + "px";
        fly.style.width = (from.width + (to.width - from.width) * p) + "px";
        if (figure) figure.style.clipPath = "inset(0 " + ((1 - p) * 100) + "% 0 0)";
      }
      if (u >= 1) { finish(); return; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  const form = $("#contato-form");
  const status = $("#form-status");
  if (form) form.addEventListener("submit", (event) => {
    event.preventDefault();
    const nome = form.nome.value.trim();
    const email = form.email.value.trim();
    const telefone = form.telefone.value.trim();
    const mensagem = form.mensagem.value.trim();
    if (!nome || !email || !mensagem) {
      status.textContent = "Preencha nome, e-mail e mensagem.";
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      status.textContent = "Confira o e-mail antes de enviar.";
      form.email.focus();
      return;
    }
    const lines = ["Nome: " + nome, "E-mail: " + email];
    if (telefone) lines.push("Telefone: " + telefone);
    lines.push("", mensagem);
    const href = "mailto:adriellysoutoarquitetura@gmail.com?subject=" +
      encodeURIComponent("Pedido de orçamento: " + nome) +
      "&body=" + encodeURIComponent(lines.join("\n"));
    status.textContent = "Abrindo o seu programa de e-mail com a mensagem pronta.";
    window.location.href = href;
  });
})();
