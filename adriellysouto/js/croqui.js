(function () {
  const canvas = document.getElementById("croqui");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobileQuery = window.matchMedia("(max-width: 760px)");
  const names = ["planta", "fachada", "perspectiva", "detalhe"];
  const ink = "rgba(123, 113, 99, 0.26)";
  const hair = "rgba(139, 128, 113, 0.12)";

  const studies = {
    planta: [
      { w: 4.5, d: 3.2, scale: "1:50", angle: 90 },
      { w: 6, d: 4.2, scale: "1:75", angle: 90 },
      { w: 5.4, d: 3.6, scale: "1:100", angle: 90 }
    ],
    fachada: [
      { w: 12.4, h: 2.8, scale: "1:50", angle: 27 },
      { w: 8.4, h: 3, scale: "1:75", angle: 32 },
      { w: 9.6, h: 2.7, scale: "1:100", angle: 24 }
    ],
    perspectiva: [
      { w: 8, d: 5, scale: "1:100", angle: 30 },
      { w: 10, d: 6.4, scale: "1:100", angle: 35 },
      { w: 7.2, d: 4.5, scale: "1:75", angle: 28 }
    ],
    detalhe: [
      { w: 2.4, d: 0.6, scale: "1:25", angle: 45 },
      { w: 1.8, d: 0.55, scale: "1:20", angle: 90 },
      { w: 3.2, d: 0.7, scale: "1:25", angle: 30 }
    ]
  };

  function round2(n) {
    return Math.round(n * 100) / 100;
  }
  function fmt(n) {
    return round2(n).toFixed(2).replace(".", ",");
  }
  function product(a, b) {
    return round2(a * b);
  }

  let width = 0;
  let height = 0;
  let dpr = 1;
  let mx = 0;
  let my = 0;
  let tx = 0;
  let ty = 0;
  let pos = 0;
  let targetName = "planta";
  let running = false;

  function resize() {
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    const nextW = window.innerWidth;
    const nextH = window.innerHeight;
    if (nextW === width && nextH === height && nextDpr === dpr) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return;
    }
    dpr = nextDpr;
    width = nextW;
    height = nextH;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function pickScene() {
    const nodes = document.querySelectorAll("[data-scene]");
    let best = null;
    let bestDist = Infinity;
    const mid = height * 0.46;
    nodes.forEach((node) => {
      const rect = node.getBoundingClientRect();
      if (rect.bottom < 80 || rect.top > height - 40) return;
      const center = (rect.top + Math.min(rect.bottom, height)) / 2;
      const dist = Math.abs(center - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = node.dataset.scene;
      }
    });
    if (best) targetName = best;
  }

  function trace(pts, amount) {
    if (amount <= 0 || pts.length < 2) return;
    const lens = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      lens.push(len);
      total += len;
    }
    if (!total) return;
    const budget = total * Math.min(1, amount);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    let used = 0;
    for (let i = 1; i < pts.length; i++) {
      const len = lens[i - 1];
      if (used + len <= budget + 0.01) {
        ctx.lineTo(pts[i][0], pts[i][1]);
        used += len;
      } else {
        const f = len ? (budget - used) / len : 0;
        ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f);
        break;
      }
    }
    ctx.stroke();
  }

  function drawLines(lines, t) {
    const n = lines.length;
    lines.forEach((pts, i) => {
      const local = (t - i / n) / (1 / n);
      trace(pts, local);
    });
  }

  function label(text, x, y, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ink;
    ctx.font = "300 12px Montserrat, sans-serif";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function origin(name) {
    const mobile = mobileQuery.matches;
    const spots = mobile
      ? { planta: [0.05, 0.1], fachada: [0.05, 0.14], perspectiva: [0.04, 0.12], detalhe: [0.04, 0.16] }
      : { planta: [0.56, 0.13], fachada: [0.62, 0.16], perspectiva: [0.58, 0.18], detalhe: [0.04, 0.7] };
    const spot = spots[name] || [0.1, 0.16];
    const y = mobile ? height * 0.68 : height * spot[1] + my * 8;
    return {
      x: width * (mobile ? 0.06 : spot[0]) + mx * (mobile ? 0 : 12) + Math.sin(performance.now() / 1600) * (reduce ? 0 : 4),
      y: y,
      mobile: mobile
    };
  }

  function drawPlan(spec, t, alpha, o) {
    const ppm = o.mobile ? 22 : 32;
    const W = spec.w * ppm;
    const D = spec.d * ppm;
    const x = o.x;
    const y = o.y;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    const lines = [
      [[x, y], [x + W, y], [x + W, y + D], [x, y + D], [x, y]],
      [[x + W * 0.38, y], [x + W * 0.38, y + D * 0.72]],
      [[x + W * 0.18, y + 7], [x + W * 0.34, y + 7]],
      [[x, y - 14], [x + W, y - 14]],
      [[x, y - 18], [x, y - 10]],
      [[x + W, y - 18], [x + W, y - 10]],
      [[x - 22, y], [x - 22, y + D]],
      [[x - 28, y], [x - 16, y]],
      [[x - 28, y + D], [x - 16, y + D]]
    ];
    if (!o.mobile) {
      lines.push([[x + W * 0.38, y + D], [x + W, y + D * 0.55]]);
    }
    drawLines(lines, t);
    if (t > 0.7 && alpha > 0.62) {
      const a = Math.min(1, (t - 0.7) / 0.2) * alpha;
      label(fmt(spec.w) + " m  ×  " + fmt(spec.d) + " m", x, y - 58, a);
      label("área = " + fmt(spec.w) + " × " + fmt(spec.d) + " = " + fmt(product(spec.w, spec.d)) + " m²", x, y - 40, a);
      label("escala " + spec.scale + "    " + spec.angle + "°", x, y - 22, a);
    }
    ctx.restore();
  }

  function drawFacade(spec, t, alpha, o) {
    const ppm = o.mobile ? 18 : 28;
    const W = spec.w * ppm;
    const H = spec.h * ppm * 2.1;
    const x = o.x;
    const y = o.y + 40;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    const win = (x0, y0, ww, hh) => [[x0, y0], [x0 + ww, y0], [x0 + ww, y0 + hh], [x0, y0 + hh], [x0, y0]];
    const lines = [
      [[x, y + H], [x + W, y + H], [x + W, y], [x, y], [x, y + H]],
      [[x, y + H + 8], [x + W, y + H + 8]],
      win(x + W * 0.08, y + H * 0.28, W * 0.18, H * 0.46),
      win(x + W * 0.34, y + H * 0.22, W * 0.22, H * 0.52),
      win(x + W * 0.64, y + H * 0.28, W * 0.22, H * 0.46),
      [[x, y - 20], [x + W, y - 20]],
      [[x - 18, y], [x - 18, y + H]]
    ];
    drawLines(lines, t);
    if (t > 0.7 && alpha > 0.62) {
      const a = Math.min(1, (t - 0.7) / 0.2) * alpha;
      label(fmt(spec.w) + " m", x + W * 0.4, y - 30, a);
      label("pé-direito " + fmt(spec.h) + " m", x - 8, y + H + 32, a);
      label("escala " + spec.scale + "    insolação " + spec.angle + "°", x, y + H + 52, a);
    }
    ctx.restore();
  }

  function drawPerspective(spec, t, alpha, o) {
    const s = o.mobile ? 16 : 22;
    const W = spec.w * s;
    const D = spec.d * s * 0.42;
    const H = s * 7;
    const x = o.x;
    const y = o.y + 30;
    const dx = D * 0.7;
    const dy = D * 0.45;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    const lines = [
      [[x, y + H], [x + W, y + H], [x + W, y], [x, y], [x, y + H]],
      [[x, y], [x + dx, y - dy], [x + W + dx, y - dy], [x + W, y]],
      [[x + W, y], [x + W + dx, y - dy], [x + W + dx, y + H - dy], [x + W, y + H]],
      [[x + W * 0.2, y + H * 0.35], [x + W * 0.42, y + H * 0.35], [x + W * 0.42, y + H * 0.78], [x + W * 0.2, y + H * 0.78], [x + W * 0.2, y + H * 0.35]]
    ];
    if (!o.mobile) {
      lines.push([[x - 40, y + H + 24], [x + W + dx + 30, y - dy - 16]]);
      lines.push([[x - 20, y + H + 46], [x + W + 20, y + H + 46]]);
    }
    drawLines(lines, t);
    if (t > 0.7 && alpha > 0.62) {
      const a = Math.min(1, (t - 0.7) / 0.2) * alpha;
      label("área = " + fmt(spec.w) + " × " + fmt(spec.d) + " = " + fmt(product(spec.w, spec.d)) + " m²", x, y + H + (o.mobile ? 28 : 70), a);
      label("escala " + spec.scale + "    " + spec.angle + "°", x, y + H + (o.mobile ? 48 : 90), a);
    }
    ctx.restore();
  }

  function drawDetail(spec, t, alpha, o) {
    const ppm = o.mobile ? 70 : 110;
    const W = spec.w * ppm;
    const D = Math.max(36, spec.d * ppm);
    const x = o.x;
    const y = o.y + 20;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    const lines = [
      [[x, y], [x + W, y], [x + W, y + D], [x, y + D], [x, y]],
      [[x, y + D + 16], [x + W, y + D + 16], [x + W, y + D + 54], [x, y + D + 54], [x, y + D + 16]],
      [[x, y - 18], [x + W, y - 18]],
      [[x, y - 24], [x, y - 12]],
      [[x + W, y - 24], [x + W, y - 12]]
    ];
    if (!o.mobile) {
      for (let i = 1; i < 6; i++) {
        lines.push([[x + i * 14, y + 4], [x + 4, y + D - i * 8]]);
      }
    }
    drawLines(lines, t);
    if (t > 0.7 && alpha > 0.62) {
      const a = Math.min(1, (t - 0.7) / 0.2) * alpha;
      label(fmt(spec.w) + " × " + fmt(spec.d) + " = " + fmt(product(spec.w, spec.d)) + " m²", x, y - 32, a);
      label("escala " + spec.scale + "    " + spec.angle + "°", x, y + D + 78, a);
    }
    ctx.restore();
  }

  const drawers = {
    planta: drawPlan,
    fachada: drawFacade,
    perspectiva: drawPerspective,
    detalhe: drawDetail
  };

  function grid(alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = hair;
    ctx.lineWidth = 1;
    const gap = mobileQuery.matches ? 56 : 72;
    const ox = (mx * 20) % gap;
    const oy = (my * 12) % gap;
    ctx.beginPath();
    for (let x = ox; x < width; x += gap) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = oy; y < height; y += gap) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function frame(now) {
    if (!running && !reduce) return;
    if (document.documentElement.classList.contains("play-hero")) {
      if (!reduce && running) requestAnimationFrame(frame);
      return;
    }
    resize();
    pickScene();
    const goal = Math.max(0, names.indexOf(targetName));
    pos += (goal - pos) * (reduce ? 1 : 0.05);
    const mobile = mobileQuery.matches;
    const cycle = mobile ? 6200 : 7600;
    const local = reduce ? 0.7 : (now % cycle) / cycle;
    let drawT = 1;
    let fade = 1;
    if (!reduce) {
      if (local < 0.34) drawT = local / 0.34;
      else if (local < 0.78) drawT = 1;
      else {
        drawT = 1;
        fade = 1 - (local - 0.78) / 0.22;
      }
    }
    const variant = reduce ? 0 : Math.floor(now / cycle);
    ctx.clearRect(0, 0, width, height);
    grid(mobile ? 0.35 : 0.55);
    const base = Math.floor(pos);
    const frac = pos - base;
    [base, base + 1].forEach((index, slot) => {
      if (index < 0 || index >= names.length) return;
      const weight = slot === 0 ? 1 - frac : frac;
      if (weight < 0.04) return;
      const name = names[index];
      const list = studies[name];
      const spec = list[variant % list.length];
      drawers[name](spec, drawT, fade * weight, origin(name));
    });
    if (!reduce && running) requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
  }

  window.addEventListener("resize", () => { if (reduce) frame(0); });
  if (!mobileQuery.matches) {
    window.addEventListener("pointermove", (event) => {
      tx = event.clientX / window.innerWidth - 0.5;
      ty = event.clientY / window.innerHeight - 0.5;
    }, { passive: true });
    (function glide() {
      mx += (tx - mx) * 0.08;
      my += (ty - my) * 0.08;
      if (!reduce) requestAnimationFrame(glide);
    })();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else if (!reduce) start();
  });

  if (reduce) frame(0);
  else start();
})();
