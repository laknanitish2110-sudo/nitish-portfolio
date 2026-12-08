// =============================================================
//  NITISH v2 — interactions. Content comes from js/data.js.
// =============================================================
(() => {
  // ---------- guardrails ----------
  // 1. Don't run inside someone else's frame (clickjacking).
  if (window.top !== window.self) {
    try { window.top.location = window.self.location.href; } catch (_) { document.documentElement.innerHTML = ""; }
    return;
  }
  // 2. Only allow safe link and image targets from the data file.
  const safeUrl = (u) => {
    if (!u || typeof u !== "string") return null;
    if (/^(#|assets\/)/.test(u)) return u;
    try { const x = new URL(u); return ["https:", "mailto:"].includes(x.protocol) ? x.href : null; } catch (_) { return null; }
  };
  const RAW = window.PORTFOLIO;
  RAW.links.email = RAW.links.emailUser + "@" + RAW.links.emailDomain;
  ["github", "agency", "whatsapp"].forEach((k) => (RAW.links[k] = safeUrl(RAW.links[k]) || "#"));
  RAW.agency.url = safeUrl(RAW.agency.url) || "#";
  RAW.projects.forEach((p) => ["live", "repo", "image"].forEach((k) => (p[k] = safeUrl(p[k]))));
  // 3. Freeze content so nothing else on the page can rewrite it.
  const deepFreeze = (o) => { Object.values(o).forEach((v) => v && typeof v === "object" && deepFreeze(v)); return Object.freeze(o); };
  const D = deepFreeze(RAW);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;
  const CAT = { ai: "AI & agents", automation: "Automation", fullstack: "Full-stack", research: "Research", web: "Web" };
  const initials = (t) => t.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean).map((w) => w[0]).join("").slice(0, 3).toUpperCase();
  const hue = (i) => ["rgba(200,255,46,.35)", "rgba(255,90,31,.35)", "rgba(124,231,255,.3)"][i % 3];
  const artStyle = (p, i) => `--gc:${hue(i)};--gx:${20 + ((i * 37) % 60)}%;--gy:${20 + ((i * 53) % 60)}%`;

  // =========================================================
  // 1. CONTENT
  // =========================================================
  $("#firstName").textContent = D.first;
  $("#lastName").textContent = D.last;
  $("#intro").textContent = D.intro;
  $("#ctaAgency").href = D.links.agency;
  $("#mailBtn").href = "mailto:" + D.links.email;
  $("#mailText").textContent = D.links.email;
  $("#waBtn").href = D.links.whatsapp;
  $("#ghBtn").href = D.links.github;
  $("#agBtn").href = D.links.agency;
  $("#year").textContent = new Date().getFullYear();

  $("#stats").innerHTML = D.stats
    .map((s) => `<div class="stat"><b data-count="${s.value}" data-suffix="${esc(s.suffix)}">0</b><span>${esc(s.label)}</span></div>`)
    .join("");

  const tickWords = ["AI systems", "that remember", "WhatsApp automation", "that sells", "Agents", "that ship", "Memory infrastructure", "user-owned", "Stories", "in pure code"];
  $("#ticker").innerHTML = [...tickWords, ...tickWords].map((w, i) => `<span>${esc(w)}</span>${i % 2 ? "<span aria-hidden>✦</span>" : ""}`).join("");

  // statement → words (scroll-lit)
  const HL = /^(ship|durable|honest|real|production|doesn't|Evidence|Working)/i;
  $("#statement").innerHTML = D.statement
    .split(" ")
    .map((w) => `<span class="w${HL.test(w) ? " hl" : ""}">${esc(w)}</span>`)
    .join(" ");
  $("#facts").innerHTML = D.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");

  // split text into chars for reveal
  $$("[data-split]").forEach((el) => {
    const t = el.textContent;
    el.innerHTML = [...t].map((c, i) => `<span class="char" style="transition-delay:${i * 45}ms">${c === " " ? "&nbsp;" : esc(c)}</span>`).join("");
  });

  // =========================================================
  // 2. SELECTED WORK — sticky stack
  // =========================================================
  const featured = D.projects.filter((p) => p.featured);
  $("#stack").innerHTML = featured
    .map((p, i) => {
      const visual = p.image
        ? `<div class="img" style="background-image:url('${p.image}')"></div>`
        : `<canvas class="flow" data-seed="${i}"></canvas>`;
      const actions = [
        `<button class="btn btn-acid" data-open="${p.id}" data-cursor="Open"><span>Case details</span><b>+</b></button>`,
        p.live ? `<a class="btn btn-line" href="${p.live}" target="_blank" rel="noopener"><span>Live</span><b>↗</b></a>` : "",
        p.repo ? `<a class="btn btn-line" href="${p.repo}" target="_blank" rel="noopener"><span>Code</span><b>↗</b></a>` : "",
      ].join("");
      return `
      <article class="panel" style="z-index:${i + 1}">
        <div class="panel-visual">${visual}<span class="panel-num">${String(i + 1).padStart(2, "0")}</span></div>
        <div class="panel-body">
          <span class="kicker">${esc(p.kicker)}</span>
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.summary)}</p>
          <div class="tags">${p.stack.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
          <div class="panel-actions">${actions}</div>
          <div class="metrics">${(p.metrics || []).map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join("")}</div>
        </div>
      </article>`;
    })
    .join("");

  // generative "signal" art for panels without a photo
  const flows = $$("canvas.flow").map((c) => {
    const seed = +c.dataset.seed;
    const ctx = c.getContext("2d");
    const st = { c, ctx, seed, visible: false, w: 0, h: 0 };
    const fit = () => {
      const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      st.w = r.width; st.h = r.height; c.width = r.width * d; c.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    fit(); addEventListener("resize", fit);
    return st;
  });
  const flowIO = new IntersectionObserver((es) => es.forEach((e) => (flows.find((f) => f.c === e.target).visible = e.isIntersecting)));
  flows.forEach((f) => flowIO.observe(f.c));
  function drawFlow(f, t) {
    const { ctx, w, h, seed } = f;
    ctx.fillStyle = "#17171b"; ctx.fillRect(0, 0, w, h);
    const lines = 26, colA = seed % 2 ? "255,90,31" : "200,255,46";
    for (let i = 0; i < lines; i++) {
      const y0 = (h / lines) * i + h / lines / 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const n = Math.sin(x * 0.012 + t * 0.6 + i * 0.35 + seed) * Math.cos(x * 0.004 - t * 0.3 + i * 0.2) ;
        const amp = 18 + 22 * Math.sin(i * 0.4 + seed);
        const y = y0 + n * amp;
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      const a = 0.08 + 0.5 * Math.pow(Math.sin((i / lines) * Math.PI), 3);
      ctx.strokeStyle = `rgba(${i % 5 === 0 ? colA : "237,235,230"},${a})`;
      ctx.lineWidth = i % 5 === 0 ? 1.4 : 0.8;
      ctx.stroke();
    }
  }

  // =========================================================
  // 3. INDEX
  // =========================================================
  const list = $("#indexList");
  list.innerHTML = D.projects
    .map(
      (p, i) => `
      <li class="row-i" tabindex="0" data-id="${p.id}" data-cat="${p.category}"
          data-q="${esc((p.title + " " + p.stack.join(" ") + " " + p.summary + " " + p.kicker).toLowerCase())}">
        <span class="r-no">${String(i + 1).padStart(2, "0")}</span>
        <span class="r-title">${esc(p.title)}</span>
        <span class="r-dim r-type">${esc(CAT[p.category])}</span>
        <span class="r-dim r-stack">${esc(p.stack.slice(0, 3).join(" · "))}</span>
        <span class="r-dim r-status">${esc(p.status)}</span>
        <span class="r-dim r-year">${esc(p.year)}</span>
      </li>`
    )
    .join("");
  let curFilter = "all";
  function applyFilter() {
    const q = $("#search").value.trim().toLowerCase();
    let shown = 0;
    $$(".row-i", list).forEach((r) => {
      const ok = (curFilter === "all" || r.dataset.cat === curFilter) && (!q || r.dataset.q.includes(q));
      r.classList.toggle("gone", !ok);
      shown += ok;
    });
    $("#emptyState").hidden = shown > 0;
  }
  $$(".chip").forEach((b) =>
    b.addEventListener("click", () => {
      $$(".chip").forEach((c) => c.classList.toggle("on", c === b));
      curFilter = b.dataset.f;
      applyFilter();
    })
  );
  $("#search").addEventListener("input", applyFilter);

  // hover preview following the cursor
  const prev = $("#hoverPreview");
  let pvx = 0, pvy = 0, pvtx = 0, pvty = 0;
  $$(".row-i", list).forEach((r) => {
    const p = D.projects.find((x) => x.id === r.dataset.id);
    const i = D.projects.indexOf(p);
    r.addEventListener("pointerenter", () => {
      if (!finePointer) return;
      prev.innerHTML = p.image ? "" : `<div class="gen-art" style="${artStyle(p, i)}">${initials(p.title)}</div>`;
      prev.style.backgroundImage = p.image ? `url('${p.image}')` : "none";
      prev.classList.add("on");
    });
    r.addEventListener("pointerleave", () => prev.classList.remove("on"));
    r.addEventListener("click", () => openProject(p.id));
    r.addEventListener("keydown", (e) => e.key === "Enter" && openProject(p.id));
    r.dataset.cursor = "Open";
  });

  // =========================================================
  // 4. MODAL
  // =========================================================
  const modal = $("#modal");
  let lastFocus = null;
  function openProject(id) {
    const p = D.projects.find((x) => x.id === id);
    if (!p) return;
    const i = D.projects.indexOf(p);
    lastFocus = document.activeElement;
    const v = $("#mVisual");
    v.className = "m-visual" + (p.image ? "" : " gen-art");
    v.style.cssText = p.image ? `background-image:url('${p.image}')` : artStyle(p, i);
    v.textContent = p.image ? "" : initials(p.title);
    $("#mKicker").textContent = `${p.kicker} · ${p.year} · ${p.status}`;
    $("#mTitle").textContent = p.title;
    $("#mSummary").textContent = p.summary;
    $("#mDetails").innerHTML = p.details.map((d) => `<li>${esc(d)}</li>`).join("");
    $("#mStack").innerHTML = p.stack.map((t) => `<span class="tag">${esc(t)}</span>`).join("");
    const links = [];
    if (p.live) links.push(`<a class="btn btn-acid" href="${p.live}" target="_blank" rel="noopener"><span>Live</span><b>↗</b></a>`);
    if (p.repo) links.push(`<a class="btn btn-line" href="${p.repo}" target="_blank" rel="noopener"><span>Source on GitHub</span><b>↗</b></a>`);
    if (!links.length) links.push(`<span class="none">// private build — ask me for a walkthrough</span>`);
    $("#mLinks").innerHTML = links.join("");
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    $(".modal-card").scrollTop = 0;
    setTimeout(() => $("#modalClose").focus(), 50);
  }
  function closeModal() {
    if (!modal.classList.contains("open")) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }
  $("#modalClose").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => e.target === modal && closeModal());
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-open]");
    if (b) openProject(b.dataset.open);
  });

  // =========================================================
  // 5. AGENCY
  // =========================================================
  const A = D.agency;
  $("#agencyHeadline").textContent = A.headline;
  $("#agencyPitch").textContent = A.pitch;
  $("#agencyLink").href = A.url;
  $("#services").innerHTML = A.services.map((s) => `<li><span>${s.n}</span><b>${esc(s.title)}</b><small>${esc(s.text)}</small></li>`).join("");
  $("#steps").innerHTML = A.steps.map((s, i) => `<span class="s">${i + 1} · ${esc(s)}</span>`).join("<span>→</span>");
  $("#pricing").innerHTML = A.pricing.map((p) => `<div><small>${esc(p.tier)}</small><b>${esc(p.price)}</b><p>${esc(p.note)}</p></div>`).join("");
  $("#agencyStats").innerHTML = A.stats.map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join("");
  let stepI = 0;
  setInterval(() => {
    $$("#steps .s").forEach((el, i) => el.classList.toggle("lit", i === stepI));
    stepI = (stepI + 1) % A.steps.length;
  }, 1300);

  const script = [
    ["in", "Namaste 👋 I'm ARIA. Looking for a job or hiring?"],
    ["out", "Job. I'm an electrician"],
    ["in", "Great. Send a 30-sec voice note: name, area, years of work 🎙️"],
    ["out", "🎤 0:27"],
    ["typing"],
    ["in", "Quick scenario ⚡ A breaker keeps tripping when the AC starts. First thing you check?"],
    ["out", "Load on the circuit, then the breaker rating"],
    ["typing"],
    ["in", "✅ Skill score 82/100\n3 jobs near you match. Apply to Sri Ram Industries?"],
    ["out", "Yes"],
    ["in", "Applied 🎉 The employer was notified on WhatsApp."],
  ];
  const chat = $("#chat");
  let ci = 0, chatStarted = false;
  function nextMsg() {
    if (ci >= script.length) return setTimeout(() => { chat.innerHTML = ""; ci = 0; nextMsg(); }, 4000);
    const [who, text] = script[ci++];
    $$(".typing", chat).forEach((t) => t.remove());
    const m = document.createElement("div");
    if (who === "typing") {
      m.className = "msg in typing"; m.innerHTML = "<i></i><i></i><i></i>";
      $("#chatStatus").textContent = "typing…";
    } else {
      m.className = "msg " + who; m.textContent = text;
      $("#chatStatus").textContent = "online";
    }
    chat.appendChild(m);
    while (chat.children.length > 7) chat.firstChild.remove();
    setTimeout(nextMsg, who === "typing" ? 1300 : 1100 + (text || "").length * 22);
  }

  // =========================================================
  // 6. JOURNEY / STUDIO / SKILLS
  // =========================================================
  $("#wins").innerHTML = D.wins.map((w) => `<div class="win reveal"><span class="when">${esc(w.when)}</span><div><h4>${esc(w.title)}</h4><p>${esc(w.text)}</p></div></div>`).join("");
  $("#timeline").innerHTML = `<span class="fill"></span>` + D.timeline.map((t) => `<li class="reveal"><span class="when">${esc(t.when)}</span><h4>${esc(t.title)}</h4><p>${esc(t.text)}</p></li>`).join("");
  $("#channels").innerHTML = D.channels
    .map((c) => `<div class="channel reveal"><span class="st ${c.hot ? "hot" : ""}">${esc(c.status)}</span><h4>${esc(c.name)}</h4><p>${esc(c.format)}</p><p class="look">${esc(c.look)}</p></div>`)
    .join("");
  $("#skillGroups").innerHTML = Object.entries(D.skills).map(([g, l]) => `<div class="skill-group reveal"><h4>${esc(g)}</h4><ul>${l.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>`).join("");

  // =========================================================
  // 7. HERO ORB — 3D constellation of projects (canvas)
  // =========================================================
  const orb = (() => {
    const c = $("#orb"), ctx = c.getContext("2d");
    let W = 0, H = 0, R = 0, cx = 0, cy = 0, visible = true;
    const N = innerWidth < 700 ? 420 : 900;
    const pts = [];
    for (let i = 0; i < N; i++) { // fibonacci sphere
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = Math.PI * (3 - Math.sqrt(5)) * i;
      pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    const nodes = D.projects.map((p, i) => {
      const ring = i % 2, k = i / D.projects.length;
      return { p, a: k * Math.PI * 2 * (ring ? 1 : 1) + ring * 0.4, ring, r: ring ? 1.42 : 1.22, tilt: ring ? 0.5 : -0.35, sx: 0, sy: 0, z: 0, s: 1 };
    });
    let rx = -0.25, ry = 0, vx = 0, vy = 0.0025, drag = null, mx = -1, my = -1, hover = null, t0 = performance.now();
    function size() {
      const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height; c.width = W * d; c.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      R = Math.min(W, H) * (W < 700 ? 0.33 : 0.3); cx = W * 0.55; cy = H * 0.46;
    }
    function rot([x, y, z]) {
      let c1 = Math.cos(ry), s1 = Math.sin(ry);
      let x1 = x * c1 - z * s1, z1 = x * s1 + z * c1;
      let c2 = Math.cos(rx), s2 = Math.sin(rx);
      let y1 = y * c2 - z1 * s2, z2 = y * s2 + z1 * c2;
      return [x1, y1, z2];
    }
    function proj([x, y, z]) { const f = 3 / (3 - z); return [cx + x * R * f, cy + y * R * f, f]; }
    function frame(now) {
      requestAnimationFrame(frame);
      if (!visible) return;
      const t = (now - t0) / 1000;
      if (!drag) { ry += vy; rx += vx; vx *= 0.95; vy = lerp(vy, 0.0025, 0.02); rx = lerp(rx, -0.25 + (my > 0 ? (my / H - 0.5) * 0.3 : 0), 0.02); }
      ctx.clearRect(0, 0, W, H);
      // glow
      const g = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.6);
      g.addColorStop(0, "rgba(200,255,46,0.07)"); g.addColorStop(1, "rgba(200,255,46,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // sphere points with a travelling wave
      for (let i = 0; i < pts.length; i++) {
        const b = pts[i], wv = 1 + 0.035 * Math.sin(b[1] * 6 + t * 1.6);
        const [x, y, z] = rot([b[0] * wv, b[1] * wv, b[2] * wv]);
        const [sx, sy, f] = proj([x, y, z]);
        const a = 0.08 + 0.55 * ((z + 1) / 2);
        let s = 0.6 + f * 0.6;
        if (mx > 0) { const d = Math.hypot(sx - mx, sy - my); if (d < 90) s += (1 - d / 90) * 1.6; }
        ctx.fillStyle = z > 0.6 && i % 17 === 0 ? `rgba(200,255,46,${a})` : `rgba(237,235,230,${a})`;
        ctx.fillRect(sx - s / 2, sy - s / 2, s, s);
      }
      // orbit rings
      [[1.22, -0.35], [1.42, 0.5]].forEach(([rr, tl]) => {
        ctx.beginPath();
        for (let k = 0; k <= 96; k++) {
          const a = (k / 96) * Math.PI * 2;
          let p3 = [Math.cos(a) * rr, Math.sin(a) * rr * Math.sin(tl), Math.sin(a) * rr * Math.cos(tl)];
          const [sx, sy] = proj(rot(p3));
          k ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy);
        }
        ctx.strokeStyle = "rgba(237,235,230,0.08)"; ctx.lineWidth = 1; ctx.stroke();
      });
      // project nodes
      hover = null;
      nodes.forEach((n) => {
        const a = n.a + t * (n.ring ? 0.06 : -0.05);
        const p3 = [Math.cos(a) * n.r, Math.sin(a) * n.r * Math.sin(n.tilt), Math.sin(a) * n.r * Math.cos(n.tilt)];
        const r3 = rot(p3), [sx, sy, f] = proj(r3);
        n.sx = sx; n.sy = sy; n.z = r3[2]; n.f = f;
      });
      const sorted = [...nodes].sort((a, b) => a.z - b.z);
      sorted.forEach((n) => { if (mx > 0 && Math.hypot(n.sx - mx, n.sy - my) < 16 && n.z > -0.3) hover = n; });
      sorted.forEach((n) => {
        const front = (n.z + 1.5) / 3, on = hover === n;
        n.s = lerp(n.s, on ? 2.2 : 1, 0.2);
        const r = (2.4 + front * 2.6) * n.s;
        ctx.beginPath(); ctx.arc(n.sx, n.sy, r, 0, 7);
        ctx.fillStyle = n.p.featured ? `rgba(200,255,46,${0.25 + front * 0.75})` : `rgba(255,90,31,${0.2 + front * 0.7})`;
        ctx.fill();
        if (on || (n.p.featured && n.z > 0.35)) {
          ctx.font = `${on ? 600 : 500} ${on ? 13 : 11}px "JetBrains Mono", monospace`;
          ctx.fillStyle = on ? "#c8ff2e" : `rgba(237,235,230,${0.35 + n.z * 0.5})`;
          ctx.fillText((on ? "→ " : "") + n.p.title.toUpperCase(), n.sx + r + 8, n.sy + 4);
          ctx.beginPath(); ctx.moveTo(n.sx, n.sy); ctx.lineTo(cx, cy);
          ctx.strokeStyle = on ? "rgba(200,255,46,.35)" : "rgba(237,235,230,.05)"; ctx.stroke();
        }
      });
      c.style.cursor = hover ? "pointer" : "grab";
      document.querySelector(".cursor")?.classList.toggle("label", !!hover);
      if (hover) $("#cursorLabel").textContent = "Open";
    }
    const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener("pointermove", (e) => {
      [mx, my] = pos(e);
      if (drag) { const dx = mx - drag[0], dy = my - drag[1]; vy = dx * 0.0009; vx = dy * 0.0009; ry += dx * 0.006; rx = clamp(rx + dy * 0.006, -1.2, 1.2); drag = [mx, my, drag[2] + Math.abs(dx) + Math.abs(dy)]; }
    });
    c.addEventListener("pointerdown", (e) => { const [x, y] = pos(e); drag = [x, y, 0]; });
    addEventListener("pointerup", () => {
      if (drag && drag[2] < 6 && hover) openProject(hover.p.id);
      drag = null;
    });
    c.addEventListener("pointerleave", () => { mx = my = -1; document.querySelector(".cursor")?.classList.remove("label"); });
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(c);
    size(); addEventListener("resize", size);
    return { start: () => requestAnimationFrame(frame), drawOnce: () => frame(performance.now()) };
  })();

  // =========================================================
  // 8. TERMINAL
  // =========================================================
  const body = $("#termBody"), input = $("#termInput");
  const print = (html, cls = "") => { const d = document.createElement("div"); if (cls) d.className = cls; d.innerHTML = html; body.appendChild(d); body.scrollTop = body.scrollHeight; };
  const pad = (s, n) => s + " ".repeat(Math.max(1, n - s.length));
  const cmds = {
    help: () => [
      ["whoami", "who is this"], ["projects", "list every build"], ["open <id>", "open one, e.g. open sentinel"], ["featured", "the six I'd show first"],
      ["agency", "what VAG Agency does"], ["channels", "the YouTube studio"], ["lab", "side experiments"], ["stack", "tools I use"],
      ["contact", "reach me"], ["github", "open GitHub"], ["clear", "clear the screen"],
    ].map(([c, d]) => `<span class="k">${esc(pad(c, 13))}</span>${d}`).join("\n"),
    whoami: () => D.facts.map(([k, v]) => `<span class="k">${esc(pad(k.toLowerCase(), 10))}</span>${esc(v)}`).join("\n") + `\n<span class="m">// evidence over hype. working code over slide decks.</span>`,
    projects: () => D.projects.map((p) => `<span class="k">${esc(pad(p.id, 22))}</span>${esc(p.title)} <span class="m">· ${esc(p.status)}</span>`).join("\n") + `\n<span class="m">// open &lt;id&gt; to see one</span>`,
    featured: () => featured.map((p, i) => `<span class="v">0${i + 1}</span> ${esc(p.title)} <span class="m">— ${esc(p.kicker)}</span>`).join("\n"),
    agency: () => `<span class="k">${esc(A.name)}</span> — ${esc(A.headline)}\n${A.services.map((s) => `  ${s.n} ${esc(s.title)}`).join("\n")}\n${A.pricing.map((p) => `  ${esc(pad(p.tier, 14))}${esc(p.price)}`).join("\n")}\n<a href="${A.url}" target="_blank" rel="noopener">${A.url}</a>`,
    channels: () => D.channels.map((c) => `<span class="k">${esc(pad(c.name, 22))}</span>${esc(c.format)} <span class="m">· ${esc(c.status)}</span>`).join("\n"),
    lab: () => D.lab.map((l) => `  <span class="v">⚗</span> ${esc(l)}`).join("\n"),
    stack: () => Object.entries(D.skills).map(([g, l]) => `<span class="k">${esc(pad(g, 18))}</span>${l.map(esc).join(", ")}`).join("\n"),
    contact: () => `<span class="k">email     </span><a href="mailto:${D.links.email}">${D.links.email}</a>\n<span class="k">whatsapp  </span><a href="${D.links.whatsapp}" target="_blank" rel="noopener">chat on WhatsApp</a>\n<span class="k">github    </span><a href="${D.links.github}" target="_blank" rel="noopener">${D.links.github}</a>`,
    github: () => { open(D.links.github, "_blank", "noopener"); return "opening GitHub…"; },
    ls: () => "about/  work/  index/  agency/  journey/  studio/  stack/  contact/",
    date: () => new Date().toString(),
    sudo: (a) => (a.join(" ") === "hire" ? `<span class="v">permission granted ✓</span> great choice — <a href="mailto:${D.links.email}">send the offer here</a>` : "nice try."),
    clear: () => { body.innerHTML = ""; return null; },
    open: (a) => {
      const q = a.join(" ").toLowerCase();
      const p = q && D.projects.find((x) => x.id === q || x.title.toLowerCase().includes(q));
      if (!p) return `no project "${esc(q)}". try <span class="k">projects</span>`;
      openProject(p.id); return `opening ${esc(p.title)}…`;
    },
  };
  const hist = []; let hi = 0;
  function run(line) {
    print(esc(line), "cmd");
    const [c, ...args] = line.trim().split(/\s+/);
    if (!c) return;
    const fn = cmds[c.toLowerCase()];
    const out = fn ? fn(args) : `command not found: ${esc(c)} — type <span class="k">help</span>`;
    if (out) print(out);
  }
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { const v = input.value; if (v.trim()) hist.push(v); hi = hist.length; input.value = ""; run(v); }
    else if (e.key === "ArrowUp") { if (hi > 0) input.value = hist[--hi]; e.preventDefault(); }
    else if (e.key === "ArrowDown") { input.value = hi < hist.length - 1 ? hist[++hi] : ((hi = hist.length), ""); }
    else if (e.key === "Tab") { e.preventDefault(); const m = Object.keys(cmds).find((k) => k.startsWith(input.value.trim())); if (m) input.value = m + " "; }
  });
  $("#terminal").addEventListener("click", (e) => { if (!e.target.closest("a")) input.focus({ preventScroll: true }); });
  print(`<span class="m">nitish-os v2 · type</span> <span class="k">help</span>`);
  run("whoami");

  // =========================================================
  // 9. SCROLL CHOREOGRAPHY
  // =========================================================
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
  $$(".reveal").forEach((el, i) => { el.style.transitionDelay = (i % 4) * 70 + "ms"; io.observe(el); });
  $$(".mega [data-split]").forEach((el) => io.observe(el));

  function countUp(el) {
    const end = +el.dataset.count, suf = el.dataset.suffix || "", t0 = performance.now(), dur = reduced ? 0 : 1800;
    (function f(t) {
      const k = dur ? Math.min(1, (t - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 4);
      el.textContent = Math.round(end * e).toLocaleString("en-IN") + suf;
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  }
  const once = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    if (e.target.id === "stats") $$("[data-count]").forEach(countUp);
    if (e.target.id === "chat" && !chatStarted) { chatStarted = true; nextMsg(); }
    once.unobserve(e.target);
  }), { threshold: 0.3 });

  const nav = $("#nav"), progress = $(".progress"), words = $$("#statement .w"), panels = $$(".panel");
  const sections = $$("main section[id]"), navLinks = $$(".nav-links a");
  const tl = $("#timeline"), fill = $(".fill", tl);
  let lastY = scrollY;
  function onScroll() {
    const y = scrollY, h = document.documentElement;
    progress.style.width = (y / (h.scrollHeight - innerHeight)) * 100 + "%";
    nav.classList.toggle("solid", y > 40);
    nav.classList.toggle("hide", y > lastY && y > 400 && !$(".palette.open"));
    lastY = y;
    let cur = "";
    sections.forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) cur = s.id; });
    navLinks.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + cur));
    // statement words light up as it scrolls through
    const st = $("#statement").getBoundingClientRect();
    const k = clamp((innerHeight * 0.85 - st.top) / (st.height + innerHeight * 0.35), 0, 1);
    const lit = Math.floor(k * words.length);
    words.forEach((w, i) => w.classList.toggle("lit", i < lit));
    // stacking panels: shrink + dim as the next one covers
    panels.forEach((p, i) => {
      const next = panels[i + 1];
      if (!next) return;
      const pr = p.getBoundingClientRect(), nr = next.getBoundingClientRect();
      const cover = clamp(1 - (nr.top - pr.top) / pr.height, 0, 1);
      p.style.transform = reduced ? "" : `scale(${1 - cover * 0.06})`;
      p.style.filter = `brightness(${1 - cover * 0.55})`;
    });
    // timeline fill
    const r = tl.getBoundingClientRect();
    fill.style.height = clamp((innerHeight * 0.7 - r.top) / r.height, 0, 1) * (r.height - 16) + "px";
  }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);

  // =========================================================
  // 10. CURSOR, MAGNETIC, SCRAMBLE, CLOCK, TYPING
  // =========================================================
  const cur = $(".cursor"), dot = $(".cursor-dot"), ring = $(".cursor-ring");
  let cx = innerWidth / 2, cy = innerHeight / 2, rx = cx, ry = cy;
  addEventListener("pointermove", (e) => {
    cx = e.clientX; cy = e.clientY;
    dot.style.transform = `translate(${cx}px, ${cy}px) translate(-50%,-50%)`;
    pvtx = e.clientX; pvty = e.clientY;
  });
  document.addEventListener("pointerover", (e) => {
    const t = e.target.closest("a, button, [data-cursor], input, .row-i");
    cur.classList.toggle("hover", !!t && !t.dataset.cursor);
    const lab = t && t.dataset.cursor;
    if (!e.target.closest("#orb")) cur.classList.toggle("label", !!lab);
    if (lab) $("#cursorLabel").textContent = lab;
  });
  (function loop() {
    rx = lerp(rx, cx, 0.18); ry = lerp(ry, cy, 0.18);
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
    pvx = lerp(pvx, pvtx, 0.12); pvy = lerp(pvy, pvty, 0.12);
    prev.style.left = pvx + "px"; prev.style.top = pvy + "px";
    const t = performance.now() / 1000;
    flows.forEach((f) => f.visible && drawFlow(f, reduced ? 0 : t));
    requestAnimationFrame(loop);
  })();

  if (!reduced && finePointer)
    $$(".magnetic").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.3}px, ${(e.clientY - r.top - r.height / 2) * 0.4}px)`;
      });
      b.addEventListener("pointerleave", () => (b.style.transform = ""));
    });

  const GLYPHS = "!<>-_\\/[]{}—=+*^?#01";
  $$("[data-scramble]").forEach((a) => {
    const orig = a.textContent;
    a.addEventListener("pointerenter", () => {
      if (reduced) return;
      let f = 0;
      clearInterval(a._t);
      a._t = setInterval(() => {
        a.textContent = [...orig].map((ch, i) => (i < f / 2 ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join("");
        if (++f > orig.length * 2) { clearInterval(a._t); a.textContent = orig; }
      }, 28);
    });
  });

  const clock = $("#clock");
  const tickClock = () => (clock.textContent = "IST " + new Date().toLocaleTimeString("en-US", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true }));
  tickClock(); setInterval(tickClock, 15000);

  (function typeNow() {
    const el = $("#nowBuilding");
    let r = 0, i = 0, del = false;
    (function tick() {
      const p = D.nowBuilding[r % D.nowBuilding.length];
      el.textContent = p.slice(0, i) || " ";
      if (!del && i < p.length) i++;
      else if (!del) { del = true; return setTimeout(tick, 2200); }
      else if (i > 0) i -= 2;
      else { del = false; r++; i = 0; }
      setTimeout(tick, del ? 18 : 40);
    })();
  })();

  // toast + copy
  const toast = (m) => { const t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2200); };
  $("#copyMail").addEventListener("click", () => navigator.clipboard.writeText(D.links.email).then(() => toast("Email copied ✓"), () => toast(D.links.email)));

  // =========================================================
  // 11. COMMAND PALETTE
  // =========================================================
  const pal = $("#palette"), pin = $("#paletteInput"), plist = $("#paletteList");
  const nice = (id) => ({ top: "Top", about: "About", work: "Selected work", index: "Full index", agency: "Agency", journey: "Wins & journey", studio: "Story studio", skills: "Stack", contact: "Contact" }[id] || id);
  const items = [
    ...sections.map((s) => ({ label: "Go to " + nice(s.id), hint: "section", act: () => s.scrollIntoView({ behavior: reduced ? "auto" : "smooth" }) })),
    ...D.projects.map((p) => ({ label: p.title, hint: CAT[p.category], act: () => openProject(p.id) })),
    { label: "Open GitHub", hint: "link", act: () => open(D.links.github, "_blank", "noopener") },
    { label: "Open VAG Agency", hint: "link", act: () => open(D.links.agency, "_blank", "noopener") },
    { label: "Chat on WhatsApp", hint: "link", act: () => open(D.links.whatsapp, "_blank", "noopener") },
    { label: "Copy email", hint: "action", act: () => $("#copyMail").click() },
  ];
  let shown = [], sel = 0;
  function renderPal() {
    const q = pin.value.toLowerCase();
    shown = items.filter((i) => (i.label + " " + i.hint).toLowerCase().includes(q));
    sel = clamp(sel, 0, Math.max(0, shown.length - 1));
    plist.innerHTML = shown.map((i, k) => `<li role="option" aria-selected="${k === sel}" class="${k === sel ? "sel" : ""}" data-k="${k}">${esc(i.label)}<small>${esc(i.hint)}</small></li>`).join("") || `<li>No results</li>`;
    plist.querySelector(".sel")?.scrollIntoView({ block: "nearest" });
  }
  const openPal = () => { pal.classList.add("open"); pal.setAttribute("aria-hidden", "false"); pin.value = ""; sel = 0; renderPal(); setTimeout(() => pin.focus(), 30); };
  const closePal = () => { pal.classList.remove("open"); pal.setAttribute("aria-hidden", "true"); };
  const choose = (k) => { const it = shown[k]; closePal(); it && it.act(); };
  $("#openPalette").addEventListener("click", openPal);
  pal.addEventListener("click", (e) => { if (e.target === pal) closePal(); const li = e.target.closest("li[data-k]"); if (li) choose(+li.dataset.k); });
  pin.addEventListener("input", () => { sel = 0; renderPal(); });
  pin.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { sel = Math.min(shown.length - 1, sel + 1); renderPal(); e.preventDefault(); }
    if (e.key === "ArrowUp") { sel = Math.max(0, sel - 1); renderPal(); e.preventDefault(); }
    if (e.key === "Enter") choose(sel);
  });
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.classList.contains("open") ? closePal() : openPal(); }
    if (e.key === "Escape") { closePal(); closeModal(); }
  });

  // =========================================================
  // 12. BOOT — loader then hero reveal
  // =========================================================
  function boot() {
    document.body.classList.remove("loading");
    const ld = $(".loader");
    ld.classList.add("done");
    // remove it after the exit animation even if the animation never runs (background tab)
    setTimeout(() => ld.remove(), 1100);
    setTimeout(() => $$(".hero-name .row").forEach((r) => r.classList.add("in")), reduced ? 0 : 250);
    once.observe($("#stats"));
    once.observe($("#chat"));
    onScroll();
    reduced ? orb.drawOnce() : orb.start();
  }
  if (reduced) { $("#loader").remove(); boot(); return; }
  const num = $("#loadNum"), bar = $("#loadBar"), L0 = performance.now(), LD = 1300;
  (function load(t) {
    const k = Math.min(1, (t - L0) / LD), e = 1 - Math.pow(1 - k, 3);
    num.textContent = String(Math.round(e * 100)).padStart(3, "0");
    bar.style.width = e * 100 + "%";
    if (k < 1) requestAnimationFrame(load);
    else setTimeout(boot, 150);
  })(L0);
})();
