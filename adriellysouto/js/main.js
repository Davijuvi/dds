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

  $$(".reveal").forEach((el) => {
    if (reduce || !("IntersectionObserver" in window)) {
      el.classList.add("is-in");
      return;
    }
  });
  if (!reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    $$(".reveal").forEach((el) => io.observe(el));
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
    dialog.showModal();
    $("#modal-close").focus();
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

  (function drawHero() {
    const root = document.documentElement;
    const hero = $(".hero");
    const skip = $("#hero-skip");
    if (!hero || !root.classList.contains("play-hero")) {
      if (skip) skip.hidden = true;
      return;
    }
    const sheet = $(".sheet", hero);
    const cross = $("#crosshair");
    const paths = $$("[data-draw]", sheet);
    const anno = $(".anno", sheet);
    paths.forEach((path) => {
      path.style.strokeDasharray = "1";
      path.style.strokeDashoffset = "1";
    });
    const lengths = paths.map((path) => Math.max(path.getTotalLength(), 1));
    const total = lengths.reduce((sum, len) => sum + len, 0);
    const mobile = window.matchMedia("(max-width: 700px)").matches;
    const drawMs = mobile ? 4000 : 5400;
    const fadeMs = 1100;
    let started = 0;
    let stopped = false;

    function tip(path, t) {
      const len = path.getTotalLength();
      const pt = path.getPointAtLength(Math.max(0, Math.min(len, len * t)));
      const ctm = path.getScreenCTM();
      if (!ctm) return null;
      return new DOMPoint(pt.x, pt.y).matrixTransform(ctm);
    }

    function finish() {
      if (stopped) return;
      stopped = true;
      root.classList.remove("play-hero");
      hero.classList.add("is-ready");
      if (skip) skip.hidden = true;
      if (cross) cross.hidden = true;
    }

    if (skip) skip.addEventListener("click", finish);

    function frame(now) {
      if (stopped) return;
      if (!started) started = now;
      const elapsed = now - started;
      if (elapsed >= drawMs + fadeMs) { finish(); return; }
      if (elapsed >= drawMs) {
        hero.classList.add("is-fade");
        paths.forEach((path) => { path.style.strokeDashoffset = "0"; });
        if (anno) anno.style.opacity = "1";
        if (cross) cross.hidden = true;
        root.classList.remove("play-hero");
        requestAnimationFrame(frame);
        return;
      }
      const dist = (elapsed / drawMs) * total;
      let acc = 0;
      let current = paths[0];
      let local = 0;
      for (let i = 0; i < paths.length; i++) {
        if (dist <= acc + lengths[i] || i === paths.length - 1) {
          current = paths[i];
          local = lengths[i] ? Math.min(1, (dist - acc) / lengths[i]) : 1;
          for (let j = 0; j < i; j++) paths[j].style.strokeDashoffset = "0";
          paths[i].style.strokeDashoffset = String(1 - local);
          for (let j = i + 1; j < paths.length; j++) paths[j].style.strokeDashoffset = "1";
          break;
        }
        acc += lengths[i];
      }
      if (cross && current) {
        const pt = tip(current, local);
        if (pt) {
          cross.hidden = false;
          cross.style.left = pt.x + "px";
          cross.style.top = pt.y + "px";
        }
      }
      if (anno) anno.style.opacity = elapsed > drawMs * 0.8 ? "1" : "0";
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
