/* =========================================================
   Lumina — site + app de agendamento
   ========================================================= */
(() => {
  "use strict";
  const C = CONFIG;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (v) => (v == null ? (C.textoSemPreco || "Sob consulta") : v === 0 ? "Gratuito" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }));
  const PROS = C.mostrarProfissionais !== false;
  const SV = C.palavraServico || "serviço";
  const svcById = (id) => C.servicos.find((s) => s.id === id);
  const proById = (id) => C.profissionais.find((p) => p.id === id);
  const durTxt = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}` : `${m} min`);
  const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const toHHMM = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const dateOf = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
  const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const fmtDateLong = (k) => cap(dateOf(k).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }));
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
  };
  const K_CLIENT = "lumina_cliente", K_APPTS = "lumina_agendamentos";

  /* ---------------- configuração no HTML ---------------- */
  document.title = `${C.nome} — ${C.subtitulo}`;
  $$("[data-cfg]").forEach((el) => { if (C[el.dataset.cfg] != null) el.textContent = C[el.dataset.cfg]; });
  const waLink = (msg = "") => `https://wa.me/${C.whatsapp}${msg ? `?text=${encodeURIComponent(msg)}` : ""}`;
  $$("[data-cfg-href]").forEach((el) => {
    const t = el.dataset.cfgHref;
    el.href = t === "tel" ? `tel:+${C.whatsapp}` : t === "mail" ? `mailto:${C.email}` : t === "insta" ? C.instagram : t === "mapa" ? C.mapa : waLink();
  });
  $("#ano").textContent = new Date().getFullYear();

  // imagem quebrada -> mostra só o fundo bege
  document.addEventListener("error", (e) => { if (e.target.tagName === "IMG") e.target.classList.add("img-fallback"); }, true);

  /* ---------------- home ---------------- */
  const homeCards = $("#homeCards"), homeChips = $("#homeChips");
  let homeCat = "Populares";
  function renderHome() {
    const cats = ["Populares", ...C.categorias];
    homeChips.innerHTML = cats.map((c) => `<button class="chip ${c === homeCat ? "is-active" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
    const list = homeCat === "Populares" ? C.servicos.filter((s) => s.popular) : C.servicos.filter((s) => s.categoria === homeCat);
    homeCards.innerHTML = list.slice(0, 8).map((s) => `
      <article class="card" data-svc="${s.id}" tabindex="0">
        <div class="card__img"><img src="${s.foto}" alt="${esc(s.nome)}" loading="lazy" /><span class="card__tag">${esc(s.categoria)}</span></div>
        <div class="card__body">
          <h3>${esc(s.nome)}</h3>
          <p>${esc(s.descricao)}</p>
          <div class="card__foot"><span>${s.preco ? "a partir de " : ""}<strong>${money(s.preco)}</strong></span><span class="card__go"><i class="ico ico-arrow"></i></span></div>
        </div>
      </article>`).join("");
  }
  homeChips.addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (!b) return; homeCat = b.dataset.cat; renderHome(); });
  homeCards.addEventListener("click", (e) => { const c = e.target.closest("[data-svc]"); if (c) openBooking("detalhe", { sid: c.dataset.svc }); });
  homeCards.addEventListener("keydown", (e) => { if (e.key === "Enter") { const c = e.target.closest("[data-svc]"); if (c) openBooking("detalhe", { sid: c.dataset.svc }); } });

  if ($("#homeTeam")) $("#homeTeam").innerHTML = C.profissionais.map((p) => `
    <article class="pro" data-pro="${p.id}">
      <img src="${p.foto}" alt="${esc(p.nome)}" loading="lazy" />
      <h3>${esc(p.nome)}</h3>
      <p>${esc(p.cargo)}</p>
      <span class="rating"><i class="ico ico-star"></i>${p.nota.toFixed(1)} <small>(${p.avaliacoes})</small></span>
    </article>`).join("");
  $("#homeTeam")?.addEventListener("click", (e) => { const p = e.target.closest("[data-pro]"); if (p) openBooking("servicos", { pro: p.dataset.pro }); });

  $("#footerServices").innerHTML = C.categorias.map((c) => `<li><a href="#procedimentos" data-footcat="${esc(c)}">${esc(c)}</a></li>`).join("");
  $("#footerServices").addEventListener("click", (e) => { const a = e.target.closest("[data-footcat]"); if (a) { homeCat = a.dataset.footcat; renderHome(); } });

  renderHome();

  // especialidades (categorias) na home
  const homeCats = $("#homeCats");
  if (homeCats) {
    homeCats.innerHTML = C.categorias.map((c) => {
      const n = C.servicos.filter((s) => s.categoria === c).length;
      return `<button class="cat reveal" data-cat-open="${esc(c)}">
        <img src="${(C.fotosCategoria || {})[c] || ""}" alt="" loading="lazy" />
        <span class="cat__txt"><b>${esc(c)}</b><small>${n} ${SV}${n > 1 ? "s" : ""}</small></span>
        <span class="cat__go"><i class="ico ico-arrow"></i></span></button>`;
    }).join("");
    homeCats.addEventListener("click", (e) => {
      const b = e.target.closest("[data-cat-open]"); if (!b) return;
      S.cat = b.dataset.catOpen; S.query = ""; S.proFilter = null; openBooking("servicos");
    });
  }
  if ($("#svcCount")) $("#svcCount").textContent = C.servicos.length;
  if ($("#statSvc")) $("#statSvc").textContent = `${Math.floor(C.servicos.length / 10) * 10}+`;

  // header com borda ao rolar + reveal
  const header = $(".header");
  addEventListener("scroll", () => header.classList.toggle("is-scrolled", scrollY > 10), { passive: true });
  const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } }), { threshold: 0.15 });
  $$(".reveal").forEach((el) => io.observe(el));

  /* ---------------- toast ---------------- */
  let toastT;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("is-show");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("is-show"), 2600);
  }

  /* =========================================================
     AGENDAMENTO
     ========================================================= */
  const S = {
    cart: [],            // { sid, mode: 'horario'|'profissional', pid, time, autoPid }
    date: null,
    stack: [],           // pilha de telas
    query: "",
    cat: "Todos",
    proFilter: null,
    first: false,
    obs: "",
    apptTab: "prox",
    lastBooked: [],
  };
  const bk = $("#booking"), body = $("#bkBody"), foot = $("#bkFoot"), title = $("#bkTitle"), backBtn = $("#bkBack"), progress = $("#bkProgress");
  let isOpen = false, closing = false, lastRendered = null;

  /* ---------- datas e horários ---------- */
  function openDays() {
    const out = [], today = new Date(); today.setHours(0, 0, 0, 0);
    for (let i = 0; i < C.diasAgenda; i++) {
      const d = new Date(today); d.setDate(today.getDate() + i);
      out.push({ key: keyOf(d), d, open: !!C.funcionamento[d.getDay()] });
    }
    return out;
  }
  function firstOpenDay() {
    const days = openDays().filter((x) => x.open);
    return (days.find((x) => daySlots(x.key).length) || days[0])?.key;
  }
  // pseudo-aleatório determinístico p/ simular agenda ocupada
  function hash(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }
  function bookedIntervals(date, pid) {
    return store.get(K_APPTS, []).filter((a) => a.date === date && a.pid === pid && a.status !== "Cancelado")
      .map((a) => [toMin(a.time), toMin(a.time) + a.duracao]);
  }
  function overlaps(a0, a1, b0, b1) { return a0 < b1 && b0 < a1; }
  // horários livres de um profissional para um serviço
  function proSlots(date, pid, svc, ignoreIdx) {
    const hours = C.funcionamento[dateOf(date).getDay()];
    if (!hours) return [];
    const [o, c] = hours.map(toMin), out = [];
    const now = new Date(), isToday = date === keyOf(now);
    const minStart = isToday ? now.getHours() * 60 + now.getMinutes() + C.antecedenciaMin : -1;
    const booked = bookedIntervals(date, pid);
    // outros serviços do carrinho (cliente não pode estar em dois lugares)
    const mine = S.cart.map((it, i) => (i !== ignoreIdx && it.time ? [toMin(it.time), toMin(it.time) + svcById(it.sid).duracao] : null)).filter(Boolean);
    for (let t = o; t + svc.duracao <= c; t += C.intervaloMin) {
      if (t < minStart) continue;
      if (hash(`${date}|${pid}|${t}`) < 0.32) continue; // simulação de horário ocupado
      if (booked.some(([a, b]) => overlaps(t, t + svc.duracao, a, b))) continue;
      if (mine.some(([a, b]) => overlaps(t, t + svc.duracao, a, b))) continue;
      out.push(toHHMM(t));
    }
    return out;
  }
  // horários livres com qualquer profissional
  function anySlots(date, svc, idx) {
    const map = new Map();
    svc.profissionais.forEach((pid) => proSlots(date, pid, svc, idx).forEach((t) => { if (!map.has(t)) map.set(t, pid); }));
    return [...map.entries()].sort((a, b) => toMin(a[0]) - toMin(b[0]));
  }
  function daySlots(date) { return C.servicos.length ? anySlots(date, C.servicos[0], -1) : []; }

  /* ---------- carrinho ---------- */
  function inCart(sid) { return S.cart.some((i) => i.sid === sid); }
  function addToCart(sid, pid = null) {
    if (inCart(sid)) return;
    S.cart.push({ sid, mode: pid ? "profissional" : "horario", pid, time: null, autoPid: null });
    updateCount();
  }
  function removeFromCart(sid) { S.cart = S.cart.filter((i) => i.sid !== sid); updateCount(); }
  function updateCount() {
    $$(".cart-count").forEach((b) => { b.textContent = S.cart.length; b.hidden = !S.cart.length; });
  }
  const cartTotal = () => S.cart.reduce((t, i) => t + (svcById(i.sid).preco || 0), 0);
  const cartHasConsult = () => S.cart.some((i) => svcById(i.sid).preco == null);
  const allConsult = () => S.cart.length && S.cart.every((i) => svcById(i.sid).preco == null);
  const totalTxt = () => allConsult() ? money(null) : money(cartTotal()) + (cartHasConsult() ? " + " + money(null).toLowerCase() : "");

  /* ---------- navegação do painel ---------- */
  function openBooking(view, params = {}) {
    if (!isOpen) {
      isOpen = true;
      bk.classList.add("is-open"); bk.setAttribute("aria-hidden", "false");
      document.body.classList.add("no-scroll");
      history.pushState({ bk: true }, "");
      S.stack = [];
    }
    if (params.pro !== undefined) S.proFilter = params.pro;
    if (view === "agendar" && !S.cart.length) view = "servicos";
    go(view, params);
  }
  function hide() {
    isOpen = false; closing = false;
    bk.classList.remove("is-open", "is-wide"); bk.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    setTimeout(() => { if (!isOpen) body.innerHTML = ""; }, 350);
  }
  function close() {
    if (history.state && history.state.bk) { closing = true; history.back(); } else hide();
  }
  addEventListener("popstate", () => {
    if (!isOpen) return;
    if (!closing && S.stack.length > 1) { back(); history.pushState({ bk: true }, ""); } else hide();
  });
  function go(view, params = {}) { S.stack.push({ view, params }); render(); }
  function back() {
    if (S.stack.length > 1) { S.stack.pop(); render(); } else close();
  }
  function replace(view, params = {}) { S.stack[S.stack.length - 1] = { view, params }; render(); }
  backBtn.addEventListener("click", back);
  $$("[data-close]", bk).forEach((b) => b.addEventListener("click", close));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen) close(); });

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-open]");
    if (!t || bk.contains(t)) return;
    e.preventDefault();
    if (t.dataset.open === "sistema" && C.sistemaEmbutido === false) { window.open(C.sistemaAgendamento, "_blank", "noopener"); return; }
    if (t.dataset.open === "servicos") S.proFilter = null;
    openBooking(t.dataset.open);
  });

  const VIEWS = {};
  function render() {
    const { view, params } = S.stack[S.stack.length - 1];
    body.classList.remove("is-frame");
    bk.classList.toggle("is-wide", view === "sistema");
    const v = VIEWS[view](params);
    title.textContent = v.title;
    backBtn.hidden = S.stack.length < 2;
    progress.hidden = !v.step;
    $$("span", progress).forEach((s) => s.classList.toggle("is-done", +s.dataset.step <= (v.step || 0)));
    const changed = lastRendered !== S.stack[S.stack.length - 1];
    lastRendered = S.stack[S.stack.length - 1];
    body.innerHTML = `<div class="${changed ? "view-anim" : ""}">${v.html}</div>`;
    foot.innerHTML = v.foot || "";
    if (changed) body.scrollTop = 0;
    v.bind && v.bind();
  }

  /* ---------- 1. Serviços ---------- */
  VIEWS.servicos = () => {
    const q = S.query.trim().toLowerCase();
    let list = C.servicos;
    if (S.proFilter) list = list.filter((s) => s.profissionais.includes(S.proFilter));
    if (S.cat !== "Todos") list = list.filter((s) => s.categoria === S.cat);
    if (q) list = list.filter((s) => (s.nome + " " + s.descricao + " " + s.categoria).toLowerCase().includes(q));
    const pro = S.proFilter && proById(S.proFilter);
    const groups = {};
    list.forEach((s) => (groups[s.categoria] ||= []).push(s));
    const item = (s) => `
      <div class="svc ${inCart(s.id) ? "is-in" : ""}" data-svc="${s.id}">
        <img class="svc__img" src="${s.foto}" alt="" data-detail="${s.id}" loading="lazy" />
        <div class="svc__info" data-detail="${s.id}">
          <h4>${esc(s.nome)}</h4>
          <p>${durTxt(s.duracao)} · ${s.preco ? "a partir de " : ""}<strong>${money(s.preco)}</strong></p>
        </div>
        <button class="svc__add" data-toggle="${s.id}" aria-label="${inCart(s.id) ? "Remover" : "Adicionar"} ${esc(s.nome)}">
          <i class="ico ${inCart(s.id) ? "ico-tick" : "ico-plus"}"></i></button>
      </div>`;
    return {
      title: cap(SV) + "s", step: 1,
      html: `
        <div class="search"><i class="ico ico-search"></i><input id="q" type="search" placeholder="Buscar procedimento…" value="${esc(S.query)}" autocomplete="off" /></div>
        ${pro ? `<div class="who"><span>Serviços com <b>${esc(pro.nome)}</b></span><button id="clearPro">Ver todos</button></div>` : ""}
        <div class="chips">${["Todos", ...C.categorias].map((c) => `<button class="chip ${c === S.cat ? "is-active" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>
        <div id="svcList">${Object.keys(groups).length ? Object.entries(groups).map(([g, arr]) => `<div class="bk-section-title">${esc(g)}</div><div class="svc-list">${arr.map(item).join("")}</div>`).join("")
          : `<div class="empty"><i class="ico ico-search"></i>Nenhum ${SV} encontrado.</div>`}</div>
        ${C.sistemaAgendamento ? `<p class="notice" style="margin-top:22px"><i class="ico ico-info"></i><span>Prefere o sistema da clínica? <a href="#" class="link-sm" id="goSys" style="margin:0">Abrir agenda online</a></span></p>` : ""}`,
      foot: S.cart.length
        ? `<div class="bk-foot__sum">${S.cart.length} ${SV}${S.cart.length > 1 ? "s" : ""}<strong>${totalTxt()}</strong></div><button class="btn btn--dark" id="toAgendar">Agendar (${S.cart.length}) <i class="ico ico-arrow"></i></button>`
        : `<button class="btn btn--dark" disabled>Selecione um ${SV}</button>`,
      bind() {
        const inp = $("#q");
        inp.addEventListener("input", () => { S.query = inp.value; const pos = inp.selectionStart; render(); const n = $("#q"); n.focus(); n.setSelectionRange(pos, pos); });
        $$(".chip", body).forEach((b) => b.addEventListener("click", () => { S.cat = b.dataset.cat; render(); }));
        $$("[data-toggle]", body).forEach((b) => b.addEventListener("click", () => {
          const id = b.dataset.toggle;
          if (inCart(id)) { removeFromCart(id); toast(cap(SV) + " removido"); } else { addToCart(id, S.proFilter); toast(cap(SV) + " adicionado"); }
          render();
        }));
        $$("[data-detail]", body).forEach((el) => el.addEventListener("click", () => go("detalhe", { sid: el.dataset.detail })));
        $("#clearPro")?.addEventListener("click", () => { S.proFilter = null; render(); });
        $("#goSys")?.addEventListener("click", (e) => { e.preventDefault(); if (C.sistemaEmbutido === false) window.open(C.sistemaAgendamento, "_blank", "noopener"); else go("sistema"); });
        $("#toAgendar")?.addEventListener("click", () => go("agendar"));
      },
    };
  };

  /* ---------- Detalhe do serviço ---------- */
  VIEWS.detalhe = ({ sid }) => {
    const s = svcById(sid);
    const sel = S.cart.find((i) => i.sid === sid);
    let chosen = sel ? sel.pid : S.proFilter && s.profissionais.includes(S.proFilter) ? S.proFilter : null;
    return {
      title: s.categoria,
      html: `
        <div class="detail__hero"><img src="${s.foto.replace("w=800", "w=1200")}" alt="${esc(s.nome)}" /></div>
        <div class="detail__card">
          <h3>${esc(s.nome)}</h3>
          <div class="detail__price"><strong>${s.preco ? "a partir de " : ""}${money(s.preco)}</strong><span>· ${durTxt(s.duracao)}</span></div>
          <p>${esc(s.descricao)}</p>
          ${PROS ? `<div class="bk-section-title">Profissionais</div>
          <div class="pros-row" id="prosRow">
            <button class="pro-pick ${!chosen ? "is-active" : ""}" data-pid=""><span class="pro-pick__any"><i class="ico ico-sparkle"></i></span><b>Sem preferência</b><small>Primeiro horário livre</small></button>
            ${s.profissionais.map((pid) => { const p = proById(pid); return `
              <button class="pro-pick ${chosen === pid ? "is-active" : ""}" data-pid="${pid}"><img src="${p.foto}" alt="" /><b>${esc(p.nome)}</b>
              <span class="rating"><i class="ico ico-star"></i>${p.nota.toFixed(1)} <small>(${p.avaliacoes})</small></span></button>`; }).join("")}
          </div>` : `<div class="notice" style="margin-top:18px"><i class="ico ico-user"></i><span>Atendimento com nossas profissionais especializadas. Escolha o dia e o horário no próximo passo.</span></div>`}
        </div>`,
      foot: `<button class="btn btn--dark" id="bookThis">${sel ? "Continuar agendamento" : "Agendar"} <i class="ico ico-arrow"></i></button>`,
      bind() {
        $$("#prosRow .pro-pick").forEach((b) => b.addEventListener("click", () => {
          chosen = b.dataset.pid || null;
          $$("#prosRow .pro-pick").forEach((x) => x.classList.toggle("is-active", x === b));
        }));
        $("#bookThis").addEventListener("click", () => {
          if (!inCart(sid)) addToCart(sid, chosen);
          const it = S.cart.find((i) => i.sid === sid);
          if (it.pid !== chosen) { it.pid = chosen; it.mode = chosen ? "profissional" : "horario"; it.time = null; }
          go("agendar");
        });
      },
    };
  };

  /* ---------- 2. Data e horário ---------- */
  VIEWS.agendar = () => {
    if (!S.date || !openDays().some((d) => d.key === S.date && d.open)) S.date = firstOpenDay();
    const days = openDays();
    const month = cap(dateOf(S.date).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }));
    const itemHtml = (it, idx) => {
      const s = svcById(it.sid);
      let inner = "";
      if (it.mode === "profissional") {
        inner += `<div class="sub-label">Selecione o profissional</div><div class="pros-row">${s.profissionais.map((pid) => { const p = proById(pid); return `
          <button class="pro-pick ${it.pid === pid ? "is-active" : ""}" data-idx="${idx}" data-pick-pro="${pid}"><img src="${p.foto}" alt="" /><b>${esc(p.nome)}</b><small>${esc(p.cargo)}</small></button>`; }).join("")}</div>`;
        if (it.pid) {
          const slots = proSlots(S.date, it.pid, s, idx);
          inner += `<div class="sub-label">Horários com ${esc(proById(it.pid).nome.split(" ").slice(0, 2).join(" "))}</div>` + (slots.length
            ? `<div class="slots">${slots.map((t) => `<button class="slot ${it.time === t ? "is-active" : ""}" data-idx="${idx}" data-time="${t}">${t}</button>`).join("")}</div>`
            : `<div class="notice"><i class="ico ico-calendar"></i>Não há horário disponível, tente outro profissional ou outra data.</div>`);
        }
      } else {
        const slots = anySlots(S.date, s, idx);
        inner += `<div class="sub-label">Horários disponíveis</div>` + (slots.length
          ? `<div class="slots">${slots.map(([t, pid]) => `<button class="slot ${it.time === t ? "is-active" : ""}" data-idx="${idx}" data-time="${t}" data-auto="${pid}">${t}</button>`).join("")}</div>`
          : `<div class="notice"><i class="ico ico-calendar"></i>Não há horário disponível, tente outro profissional ou outra data.</div>`);
      }
      const who = it.mode === "profissional" ? it.pid : it.autoPid;
      if (it.time) inner += `<div class="picked"><i class="ico ico-tick"></i>${it.time} – ${toHHMM(toMin(it.time) + s.duracao)}${PROS ? ` · ${esc(proById(who)?.nome || "")}` : ""}</div>`;
      return `
        <div class="cart-item">
          <div class="cart-item__top"><img src="${s.foto}" alt="" /><div><h4>${esc(s.nome)}</h4><p>${durTxt(s.duracao)} · ${money(s.preco)}</p></div>
            <button class="remove" data-remove="${it.sid}"><i class="ico ico-close"></i>Remover</button></div>
          ${PROS ? `<div class="seg"><button class="${it.mode === "horario" ? "is-active" : ""}" data-idx="${idx}" data-mode="horario">Por horário</button><button class="${it.mode === "profissional" ? "is-active" : ""}" data-idx="${idx}" data-mode="profissional">Por profissional</button></div>` : ""}
          ${inner}
        </div>`;
    };
    const ready = S.cart.length && S.cart.every((i) => i.time);
    return {
      title: "Data e horário", step: 2,
      html: `
        <div class="month-label">${month}</div>
        <div class="dates">
          <button class="dates__nav" data-scroll="-1" aria-label="Dias anteriores"><i class="ico ico-chev-l"></i></button>
          <div class="dates__track" id="dates">${days.map((d) => `
            <button class="date ${d.key === S.date ? "is-active" : ""}" data-date="${d.key}" ${d.open ? "" : "disabled"}>
              <small>${WD[d.d.getDay()]}</small><b>${d.d.getDate()}</b><span>${d.d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</span></button>`).join("")}</div>
          <button class="dates__nav" data-scroll="1" aria-label="Próximos dias"><i class="ico ico-chev-r"></i></button>
        </div>
        ${S.cart.map(itemHtml).join("")}
        <button class="add-more" id="addMore"><i class="ico ico-plus"></i>Adicionar ${SV}</button>`,
      foot: `<div class="bk-foot__sum">${S.cart.filter((i) => i.time).length}/${S.cart.length} horários<strong>${totalTxt()}</strong></div>
             <button class="btn btn--dark" id="toId" ${ready ? "" : "disabled"}>Concluir <i class="ico ico-arrow"></i></button>`,
      bind() {
        const track = $("#dates");
        const act = $(".date.is-active", track);
        if (act) track.scrollLeft = act.offsetLeft - track.offsetLeft - 8;
        $$("[data-scroll]", body).forEach((b) => b.addEventListener("click", () => track.scrollBy({ left: +b.dataset.scroll * 260 })));
        $$("[data-date]", body).forEach((b) => b.addEventListener("click", () => {
          if (b.dataset.date === S.date) return;
          S.date = b.dataset.date; S.cart.forEach((i) => { i.time = null; i.autoPid = null; });
          const sl = track.scrollLeft; render(); $("#dates").scrollLeft = sl;
        }));
        const keep = (fn) => () => { const sl = track.scrollLeft, st = body.scrollTop; fn(); $("#dates").scrollLeft = sl; body.scrollTop = st; };
        $$("[data-mode]", body).forEach((b) => b.addEventListener("click", keep(() => {
          const it = S.cart[+b.dataset.idx]; if (it.mode === b.dataset.mode) return;
          it.mode = b.dataset.mode; it.time = null; it.autoPid = null; if (it.mode === "horario") it.pid = null; render();
        })));
        $$("[data-pick-pro]", body).forEach((b) => b.addEventListener("click", keep(() => {
          const it = S.cart[+b.dataset.idx]; it.pid = b.dataset.pickPro; it.time = null; render();
        })));
        $$("[data-time]", body).forEach((b) => b.addEventListener("click", keep(() => {
          const it = S.cart[+b.dataset.idx];
          it.time = it.time === b.dataset.time ? null : b.dataset.time;
          it.autoPid = b.dataset.auto || null; render();
        })));
        $$("[data-remove]", body).forEach((b) => b.addEventListener("click", () => {
          removeFromCart(b.dataset.remove);
          if (!S.cart.length) { replace("servicos"); } else render();
        }));
        $("#addMore").addEventListener("click", () => go("servicos"));
        $("#toId").addEventListener("click", () => {
          if (!S.cart.every((i) => i.time)) { const miss = S.cart.find((i) => !i.time); toast(`Selecione um horário em: ${svcById(miss.sid).nome}`); return; }
          go("identificar");
        });
      },
    };
  };

  /* ---------- 3. Identificação (WhatsApp) ---------- */
  function maskBR(v) {
    const d = v.replace(/\D/g, "").slice(0, 11);
    if (d.length <= 2) return d.length ? `(${d}` : "";
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }
  function identityForm(opts) {
    const c = store.get(K_CLIENT, {});
    const foreign = !!c.estrangeiro;
    return `
      <div class="id-hero"><i class="ico ico-wa"></i><h3>${opts.heading}</h3><p>${opts.sub}</p></div>
      <form class="form" id="idForm" novalidate>
        <div class="field" id="fPhone">
          <label for="phone">WhatsApp</label>
          <div class="phone-row">
            ${foreign ? `<input id="ddi" inputmode="numeric" placeholder="+ DDI" value="${esc(c.ddi || "")}" style="width:96px;flex:none" />` : ""}
            <input id="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="${foreign ? "Número" : "(34) 99999-9999"}" value="${esc(foreign ? c.telefone || "" : maskBR(c.telefone || ""))}" />
          </div>
          <div class="field__err">Informe um número de WhatsApp válido.</div>
          <a href="#" class="link-sm" id="toggleForeign">${foreign ? "Meu número é do Brasil" : "Seu número é estrangeiro? Toque aqui"}</a>
        </div>
        ${opts.full ? `
        <div class="field" id="fName"><label for="name">Nome completo</label><input id="name" autocomplete="name" placeholder="Como podemos te chamar?" value="${esc(c.nome || "")}" /><div class="field__err">Informe seu nome.</div></div>
        <div class="field"><label for="obs">Observação (opcional)</label><textarea id="obs" placeholder="Alergias, dúvidas ou preferências…">${esc(S.obs)}</textarea></div>
        ${C.promoPrimeiraVisita ? `<label class="check-row"><input type="checkbox" id="first" ${S.first ? "checked" : ""} /> É minha primeira visita (10% de desconto no primeiro procedimento)</label>` : ""}` : ""}
      </form>`;
  }
  function bindIdentity(onOk, full) {
    const phone = $("#phone");
    const foreign = () => !!store.get(K_CLIENT, {}).estrangeiro;
    phone.addEventListener("input", () => { if (!foreign()) phone.value = maskBR(phone.value); $("#fPhone").classList.remove("has-error"); });
    $("#toggleForeign").addEventListener("click", (e) => {
      e.preventDefault(); const c = store.get(K_CLIENT, {}); c.estrangeiro = !c.estrangeiro; c.telefone = ""; store.set(K_CLIENT, c); render();
    });
    const submit = (e) => {
      e && e.preventDefault();
      const digits = phone.value.replace(/\D/g, "");
      const isF = foreign();
      let ok = true;
      if (isF ? digits.length < 6 : digits.length < 10) { $("#fPhone").classList.add("has-error"); ok = false; }
      let nome = "";
      if (full) { nome = $("#name").value.trim(); if (nome.length < 2) { $("#fName").classList.add("has-error"); ok = false; } }
      if (!ok) { toast("Confira os dados destacados"); return; }
      const c = store.get(K_CLIENT, {});
      c.telefone = digits; if (isF) c.ddi = ($("#ddi")?.value || "").replace(/\D/g, ""); if (full) c.nome = nome;
      store.set(K_CLIENT, c);
      if (full) { S.obs = $("#obs").value.trim(); S.first = !!$("#first")?.checked; }
      onOk();
    };
    $("#idForm").addEventListener("submit", submit);
    $("#name")?.addEventListener("input", () => $("#fName").classList.remove("has-error"));
    return submit;
  }
  VIEWS.identificar = () => ({
    title: "Identificação", step: 3,
    html: identityForm({ heading: "Quase lá!", sub: "Agora vamos fazer a sua identificação. Digite o número do seu WhatsApp.", full: true }),
    foot: `<button class="btn btn--dark" id="toConfirm">Revisar agendamento <i class="ico ico-arrow"></i></button>`,
    bind() { const submit = bindIdentity(() => go("confirmar"), true); $("#toConfirm").addEventListener("click", submit); },
  });

  /* ---------- 4. Confirmação ---------- */
  function phoneTxt(c) { return c.estrangeiro ? `+${c.ddi || ""} ${c.telefone}` : maskBR(c.telefone || ""); }
  function itemCard(it, date) {
    const s = svcById(it.sid), p = proById(it.pid || it.autoPid);
    return `
      <div class="sum-card">
        <div class="sum-card__svc"><img src="${s.foto}" alt="" /><div><h4>${esc(s.nome)}</h4><p>${money(s.preco)} · ${durTxt(s.duracao)}</p></div></div>
        <div class="sum-line"><i class="ico ico-calendar"></i><span>${fmtDateLong(date)}</span></div>
        <div class="sum-line"><i class="ico ico-clock"></i>${it.time} – ${toHHMM(toMin(it.time) + s.duracao)}</div>
        ${PROS ? `<div class="sum-line"><i class="ico ico-user"></i>${esc(p ? p.nome : "")}</div>` : ""}
      </div>`;
  }
  function discount() { if (!S.first) return 0; const m = Math.max(...S.cart.map((i) => svcById(i.sid).preco || 0)); return Math.round(m * 0.1); }
  VIEWS.confirmar = () => {
    const c = store.get(K_CLIENT, {});
    const sorted = [...S.cart].sort((a, b) => toMin(a.time) - toMin(b.time));
    const d = discount();
    return {
      title: "Confirmar agendamento", step: 4,
      html: `
        ${sorted.map((it) => itemCard(it, S.date)).join("")}
        <div class="sum-card">
          <div class="sum-line"><i class="ico ico-user"></i><b>${esc(c.nome)}</b></div>
          <div class="sum-line"><i class="ico ico-wa"></i>${esc(phoneTxt(c))}</div>
          ${S.obs ? `<div class="sum-line"><i class="ico ico-info"></i>${esc(S.obs)}</div>` : ""}
        </div>
        ${d ? `<div class="total" style="padding-bottom:0"><span>Desconto primeira visita</span><span>− ${money(d)}</span></div>` : ""}
        <div class="total"><span>Total estimado</span><strong>${allConsult() ? money(null) : money(cartTotal() - d) + (cartHasConsult() ? ` <small style="font-size:12px;font-weight:500">+ ${money(null).toLowerCase()}</small>` : "")}</strong></div>
        <div class="notice"><i class="ico ico-info"></i><span>${C.avisoConfirmacao || "Pagamento na clínica. Para remarcar ou cancelar, avise com 24h de antecedência."}</span></div>`,
      foot: `<button class="btn btn--gold" id="confirm">Confirmar agendamento</button>`,
      bind() { $("#confirm").addEventListener("click", confirmBooking); },
    };
  };
  function summaryMsg(items, c, header) {
    const lines = items.map((a) => `• ${a.servico} — ${dateOf(a.date).toLocaleDateString("pt-BR")} às ${a.time}${PROS ? ` com ${a.profissional}` : ""}`);
    return `${header}\n\n${lines.join("\n")}\n\nNome: ${c.nome || ""}\nWhatsApp: ${phoneTxt(c)}${S.obs ? `\nObs.: ${S.obs}` : ""}${S.first ? "\nPrimeira visita (10% off)" : ""}`;
  }
  function confirmBooking() {
    const c = store.get(K_CLIENT, {});
    const all = store.get(K_APPTS, []);
    const created = [...S.cart].sort((a, b) => toMin(a.time) - toMin(b.time)).map((it) => {
      const s = svcById(it.sid), pid = it.pid || it.autoPid;
      return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), sid: s.id, servico: s.nome, foto: s.foto, preco: s.preco,
        duracao: s.duracao, date: S.date, time: it.time, pid, profissional: proById(pid).nome, telefone: c.telefone, status: "Aguardando confirmação", criado: Date.now() };
    });
    store.set(K_APPTS, [...all, ...created]);
    S.lastBooked = created;
    const msg = summaryMsg(created, c, C.msgConfirmacao || `Olá! Gostaria de confirmar meu agendamento na ${C.nome}:`);
    S.lastMsg = msg; S.first = false; S.obs = "";
    if (C.finalizarVia === "sistema") window.open(C.sistemaAgendamento, "_blank", "noopener");
    else window.open(waLink(msg), "_blank", "noopener");
    S.cart = []; updateCount();
    S.stack = [];
    go("sucesso");
  }

  /* ---------- Sucesso ---------- */
  VIEWS.sucesso = () => {
    const msg = S.lastMsg || "";
    return {
      title: "Agendamento",
      html: `
        <div class="success">
          <div class="success__badge"><i class="ico ico-tick"></i></div>
          <h3>Pedido enviado!</h3>
          <p>Seu agendamento foi registrado. A clínica vai confirmar pelo WhatsApp. Te esperamos!</p>
          ${S.lastBooked.map((a) => itemCard({ sid: a.sid, pid: a.pid, time: a.time }, a.date)).join("")}
          <a class="btn btn--ghost btn--block" href="${waLink(msg)}" target="_blank" rel="noopener" style="margin-top:4px"><i class="ico ico-wa"></i>Enviar novamente pelo WhatsApp</a>
        </div>`,
      foot: `<button class="btn btn--ghost" id="home">Início</button><button class="btn btn--dark" id="mine">Meus agendamentos</button>`,
      bind() {
        $("#home").addEventListener("click", close);
        $("#mine").addEventListener("click", () => { S.stack = []; go("agendamentos"); });
      },
    };
  };

  /* ---------- Meus agendamentos ---------- */
  VIEWS.agendamentos = () => {
    const c = store.get(K_CLIENT, {});
    if (!c.telefone) {
      return {
        title: "Meus agendamentos",
        html: identityForm({ heading: "Seus agendamentos", sub: "Olá! Para ver seus agendamentos, digite o número do seu WhatsApp.", full: false }),
        foot: `<button class="btn btn--dark" id="idOk">Continuar</button>`,
        bind() { const submit = bindIdentity(() => render(), false); $("#idOk").addEventListener("click", submit); },
      };
    }
    const now = new Date();
    const mine = store.get(K_APPTS, []).filter((a) => a.telefone === c.telefone);
    const isFuture = (a) => { const d = dateOf(a.date); const m = toMin(a.time); d.setHours(Math.floor(m / 60), m % 60); return d >= now; };
    const prox = mine.filter((a) => isFuture(a) && a.status !== "Cancelado").sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const hist = mine.filter((a) => !isFuture(a) || a.status === "Cancelado").sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    const list = S.apptTab === "prox" ? prox : hist;
    const card = (a) => `
      <div class="appt">
        <img src="${a.foto}" alt="" />
        <div class="appt__info">
          <h4>${esc(a.servico)}</h4>
          ${PROS ? `<p>${esc(a.profissional)}</p>` : ""}
          <p>${dateOf(a.date).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}, ${a.time}</p>
          <span class="badge ${a.status === "Cancelado" ? "badge--off" : a.status === "Confirmado" ? "badge--ok" : ""}">${esc(a.status)}</span>
        </div>
        ${S.apptTab === "prox" ? `<div class="appt__actions"><button class="remove" data-cancel="${a.id}"><i class="ico ico-trash"></i>Cancelar</button></div>` : ""}
      </div>`;
    return {
      title: "Meus agendamentos",
      html: `
        <div class="who"><span>${esc(c.nome ? c.nome.split(" ")[0] + " · " : "")}${esc(phoneTxt(c))}</span><button id="switch">Trocar número</button></div>
        <div class="tabs"><button class="${S.apptTab === "prox" ? "is-active" : ""}" data-tab="prox">Próximos (${prox.length})</button><button class="${S.apptTab === "hist" ? "is-active" : ""}" data-tab="hist">Histórico</button></div>
        ${list.length ? list.map(card).join("") : `<div class="empty"><i class="ico ico-calendar"></i>Nenhum agendamento encontrado.</div>`}`,
      foot: `<button class="btn btn--dark" id="newB"><i class="ico ico-plus"></i>Novo agendamento</button>`,
      bind() {
        $$("[data-tab]", body).forEach((b) => b.addEventListener("click", () => { S.apptTab = b.dataset.tab; render(); }));
        $("#switch").addEventListener("click", () => { store.set(K_CLIENT, {}); render(); });
        $("#newB").addEventListener("click", () => go("servicos"));
        $$("[data-cancel]", body).forEach((b) => b.addEventListener("click", () => {
          const all = store.get(K_APPTS, []);
          const a = all.find((x) => x.id === b.dataset.cancel);
          if (!a || !confirm(`Cancelar ${a.servico} em ${dateOf(a.date).toLocaleDateString("pt-BR")} às ${a.time}?`)) return;
          a.status = "Cancelado"; store.set(K_APPTS, all);
          window.open(waLink(`Olá! Preciso cancelar meu agendamento: ${a.servico} — ${dateOf(a.date).toLocaleDateString("pt-BR")} às ${a.time}${PROS ? ` com ${a.profissional}` : ""}. Nome: ${c.nome || ""}`), "_blank", "noopener");
          toast("Agendamento cancelado"); render();
        }));
      },
    };
  };

  /* ---------- Agenda online oficial (GestorSim) ---------- */
  VIEWS.sistema = () => ({
    title: "Agenda online",
    html: `<iframe class="sys-frame" src="${C.sistemaAgendamento}" title="Agenda online da clínica" loading="lazy"></iframe>`,
    foot: `<a class="btn btn--ghost" href="${C.sistemaAgendamento}" target="_blank" rel="noopener"><i class="ico ico-ext"></i>Abrir em nova aba</a>`,
    bind() { body.classList.add("is-frame"); body.firstElementChild.style.height = "100%"; },
  });

  updateCount();
})();
