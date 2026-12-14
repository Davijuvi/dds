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
    }, { threshold: 0.08 });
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
      currentThumb.scrollIntoView({ inline: "center", block: "nearest", behavior: "auto" });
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


  const form = $("#contato-form");
  const status = $("#form-status");
  if (form && status) {
    const button = form.querySelector("button[type='submit']");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const honey = form.querySelector("[name='_honey']");
      if (honey && honey.value) return;
      const nome = form.nome.value.trim();
      const telefone = form.telefone.value.trim();
      const email = form.email.value.trim();
      const tipo = form.tipo.value;
      const mensagem = form.mensagem.value.trim();
      const consent = form.consentimento.checked;
      if (!nome) { status.textContent = "Falta o seu nome."; form.nome.focus(); return; }
      if (telefone.replace(/\D/g, "").length < 8) { status.textContent = "Confira o WhatsApp, com DDD."; form.telefone.focus(); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { status.textContent = "Confira o e-mail antes de enviar."; form.email.focus(); return; }
      if (!tipo) { status.textContent = "Escolha o tipo de projeto."; form.tipo.focus(); return; }
      if (mensagem.length < 4) { status.textContent = "Escreva um pouco sobre o que você imagina."; form.mensagem.focus(); return; }
      if (!consent) { status.textContent = "Marque o consentimento para seguir."; form.consentimento.focus(); return; }
      status.textContent = "Enviando sua mensagem.";
      button.disabled = true;
      try {
        const response = await fetch("https://formsubmit.co/ajax/adriellysoutoarquitetura@gmail.com", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            nome: nome,
            telefone: telefone,
            email: email,
            tipo: tipo,
            mensagem: mensagem,
            _subject: "Novo contato pelo site",
            _template: "table",
            _honey: ""
          })
        });
        if (!response.ok) throw new Error("envio");
        form.reset();
        status.textContent = "Mensagem a caminho. Adrielly responde em breve.";
      } catch (error) {
        status.textContent = "Algo impediu o envio. Fale direto no WhatsApp, se preferir.";
      } finally {
        button.disabled = false;
      }
    });
  }
})();
