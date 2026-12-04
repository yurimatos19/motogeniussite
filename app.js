/* ==========================================================
   MotoGenius · interações do site
   ========================================================== */

// >>> CONFIGURAR: número do WhatsApp comercial (só dígitos, com DDI 55 e DDD).
// Exemplo: "5581999998888". Enquanto estiver vazio, o formulário leva
// para a página de agendamento da AutoGenius.
const WHATSAPP_NUMBER = "5581920097126";
const FALLBACK_URL = "https://useautogenius.com/#agendar";

// >>> CONFIGURAR (opcional). Tudo vazio = nada é carregado.
// LEAD_WEBHOOK_URL: endereço que recebe cada lead do formulário em JSON
//   (ex.: webhook do CRM AutoGenius). Assim nenhum lead se perde, mesmo
//   se a pessoa fechar o WhatsApp sem enviar.
// META_PIXEL_ID / GA4_ID: medição de anúncios. Só carregam depois que o
//   visitante aceita no aviso de cookies.
const LEAD_WEBHOOK_URL = "";
const META_PIXEL_ID = "";
const GA4_ID = "";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fmt = (n) => Math.round(n).toLocaleString("pt-BR");

/* ---------- nav ---------- */
const nav = document.querySelector(".nav");
const toggle = document.querySelector(".nav__toggle");
const fab = document.querySelector(".fab");
const contato = document.getElementById("contato");

function onScroll() {
  const y = window.scrollY;
  nav.classList.toggle("is-scrolled", y > 20);
  const ctaTop = contato.getBoundingClientRect().top;
  fab.classList.toggle("is-on", y > 700 && ctaTop > window.innerHeight * 0.6);
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
});
document.querySelectorAll(".nav__links a").forEach((a) =>
  a.addEventListener("click", () => {
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  })
);

/* ---------- reveal + contadores ---------- */
function countUp(el) {
  const target = Number(el.dataset.count);
  const suffix = el.dataset.suffix || "";
  if (reduceMotion) { el.textContent = fmt(target) + suffix; return; }
  const dur = 1400;
  const t0 = performance.now();
  const tick = (t) => {
    const p = Math.min((t - t0) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(target * eased) + suffix;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.classList.add("is-in");
      el.querySelectorAll("[data-count]").forEach(countUp);
      if (el.matches("[data-count]")) countUp(el);
      io.unobserve(el);
    });
  },
  { threshold: 0.18, rootMargin: "0px 0px -40px 0px" }
);

// atrasos em cascata para irmãos
document.querySelectorAll(".reveal").forEach((el) => {
  const sibs = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
  const i = sibs.indexOf(el);
  if (i > 0) el.style.transitionDelay = Math.min(i * 80, 400) + "ms";
  io.observe(el);
});
document.querySelectorAll(".curve, .steps, .funnel, .ring-card").forEach((el) => io.observe(el));

/* ---------- chat do hero ---------- */
const chat = document.getElementById("chat");
const status = document.querySelector(".typing-status");

const script = [
  { who: "in", text: "Boa noite! Quanto tá a 160 financiada? 🏍️", time: "22:47", wait: 900 },
  { who: "out", text: "Boa noite! Aqui é o Matheus, da loja 👋 Te mando o vídeo e a condição agora mesmo.", time: "22:47", wait: 1500, typing: true },
  { who: "out", video: true, text: "Olha ela de perto 👆", time: "22:47", wait: 1300 },
  { who: "out", text: "Pra simular nos bancos, me passa:<br>✅ CPF<br>✅ Data de nascimento<br>✅ Tem CNH?<br>✅ Vai dar entrada?", time: "22:48", wait: 1400, typing: true },
  { who: "in", text: "***.456.789-** · 15/06/1996<br>Tenho CNH, sem entrada", time: "22:51", wait: 1700 },
  { who: "out", text: "Perfeito! Já disparei sua simulação em 4 bancos. Te aviso em instantes 🙌", time: "22:51", wait: 1500, typing: true },
  { who: "sys", text: "✓ Crédito pré-aprovado · card enviado ao vendedor", wait: 2200 },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function bubble(step) {
  const el = document.createElement("div");
  el.className = "msg msg--" + step.who + (step.video ? " msg--video" : "");
  if (step.video) el.innerHTML = `<div class="vid"></div><div style="padding:6px 6px 0">${step.text}<small>${step.time}</small></div>`;
  else el.innerHTML = step.text + (step.time ? `<small>${step.time} ${step.who === "out" ? "✓✓" : ""}</small>` : "");
  return el;
}

function trim() {
  while (chat.scrollHeight > chat.clientHeight + 2 && chat.children.length > 1) {
    chat.firstElementChild.remove();
  }
}

async function runChat() {
  if (reduceMotion) {
    script.forEach((s) => chat.appendChild(bubble(s)));
    trim();
    return;
  }
  while (true) {
    chat.innerHTML = "";
    for (const step of script) {
      if (step.typing) {
        status.textContent = "digitando…";
        const t = document.createElement("div");
        t.className = "msg msg--typing";
        t.innerHTML = "<i></i><i></i><i></i>";
        chat.appendChild(t);
        trim();
        await sleep(900);
        t.remove();
        status.textContent = "online";
      }
      chat.appendChild(bubble(step));
      trim();
      await sleep(step.wait);
    }
    await sleep(2600);
  }
}

// só começa quando o hero está visível
new IntersectionObserver((entries, obs) => {
  if (entries[0].isIntersecting) { runChat(); obs.disconnect(); }
}).observe(chat);

/* ---------- calculadora ---------- */
const $ = (id) => document.getElementById(id);
const inputs = ["leads", "frio", "conv", "ticket"].map($);

function brl(v) {
  if (v >= 1e6) return "R$ " + (v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " milhões";
  if (v >= 1e3) return "R$ " + fmt(v / 1e3) + " mil";
  return "R$ " + fmt(v);
}

function calc() {
  inputs.forEach((i) => i.style.setProperty("--p", ((i.value - i.min) / (i.max - i.min)) * 100 + "%"));
  const leads = +$("leads").value, frio = +$("frio").value, conv = +$("conv").value, ticket = +$("ticket").value;
  $("o-leads").textContent = fmt(leads);
  $("o-frio").textContent = frio + "%";
  $("o-conv").textContent = conv + "%";
  $("o-ticket").textContent = "R$ " + fmt(ticket);

  const motos = leads * (frio / 100) * (conv / 100);
  const reais = Math.round(motos) * ticket;
  $("r-motos").textContent = fmt(motos);
  $("r-reais").textContent = brl(reais);
  $("r-ano").textContent = brl(reais * 12);
  const perdidos = leads * (frio / 100); // leads/mês que esfriam
  const horas = perdidos > 0 ? 720 / perdidos : 0;
  const cada = horas >= 24 ? `1 lead a cada ${fmt(horas / 24)} ${Math.round(horas / 24) === 1 ? "dia" : "dias"}`
    : horas >= 1.5 ? `1 lead a cada ${fmt(horas)} horas`
    : horas >= 1 ? "1 lead a cada hora"
    : `1 lead a cada ${Math.max(1, Math.round(horas * 60))} minutos`;
  const ev = $("r-every"); if (ev) ev.textContent = cada;
  const pct = Math.min(motos / 60, 1); // 60 motos = ponteiro no máximo
  $("calc-arc").style.strokeDashoffset = String(100 - Math.max(pct * 100, 3));
}
inputs.forEach((i) => i.addEventListener("input", calc));
calc();

/* ---------- origem do visitante (UTM do anúncio) ---------- */
const ORIGIN_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid"];
function readOrigin() {
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem("mg_origin") || "{}"); } catch (e) {}
  const q = new URLSearchParams(location.search);
  const fresh = {};
  ORIGIN_KEYS.forEach((k) => { if (q.get(k)) fresh[k] = q.get(k).slice(0, 120); });
  if (Object.keys(fresh).length) {
    saved = fresh;
    try { sessionStorage.setItem("mg_origin", JSON.stringify(saved)); } catch (e) {}
  }
  if (!saved.referrer && document.referrer && !document.referrer.startsWith(location.origin)) saved.referrer = document.referrer.slice(0, 200);
  return saved;
}
const origin = readOrigin();

/* ---------- medição (só com consentimento) ---------- */
function track(event, data) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...data });
  if (window.fbq) window.fbq("track", event === "generate_lead" ? "Lead" : "Contact", data);
  if (window.gtag) window.gtag("event", event, data);
}
function loadTrackers() {
  if (META_PIXEL_ID && !window.fbq) {
    const f = (window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); });
    f.push = f; f.loaded = true; f.version = "2.0"; f.queue = [];
    const sc = document.createElement("script"); sc.async = true; sc.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(sc);
    window.fbq("init", META_PIXEL_ID); window.fbq("track", "PageView");
  }
  if (GA4_ID && !window.gtag) {
    const sc = document.createElement("script"); sc.async = true; sc.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4_ID);
    document.head.appendChild(sc);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date()); window.gtag("config", GA4_ID);
  }
}
(function consent() {
  if (!META_PIXEL_ID && !GA4_ID) return;
  let choice = null;
  try { choice = localStorage.getItem("mg_consent"); } catch (e) {}
  if (choice === "yes") return loadTrackers();
  if (choice === "no") return;
  const bar = document.createElement("div");
  bar.className = "consent";
  bar.setAttribute("role", "dialog");
  bar.setAttribute("aria-label", "Aviso de cookies");
  bar.innerHTML = '<p>Usamos cookies para medir de qual anúncio cada visita veio. Veja a <a href="privacidade/">política de privacidade</a>.</p><div><button type="button" class="btn btn--sm btn--ghost" data-c="no">Recusar</button><button type="button" class="btn btn--sm btn--grad" data-c="yes">Aceitar</button></div>';
  document.body.appendChild(bar);
  bar.addEventListener("click", (e) => {
    const c = e.target.closest("[data-c]"); if (!c) return;
    try { localStorage.setItem("mg_consent", c.dataset.c); } catch (er) {}
    if (c.dataset.c === "yes") loadTrackers();
    bar.remove();
  });
})();

/* ---------- calculadora → formulário ---------- */
let calcUsed = false;
inputs.forEach((i) => i.addEventListener("change", () => (calcUsed = true), { once: true }));
$("calc-cta").addEventListener("click", () => {
  const leads = +$("leads").value;
  const vol = leads <= 300 ? "Até 300" : leads <= 1000 ? "300 a 1.000" : leads <= 3000 ? "1.000 a 3.000" : "Mais de 3.000";
  const radio = document.querySelector(`#lead-form input[name="volume"][value="${vol}"]`);
  if (radio) { radio.checked = true; formStep(2); }
  calcUsed = true;
  track("calculator_cta", { leads, motos: $("r-motos").textContent });
});

/* ---------- formulário ---------- */
const form = $("lead-form");
const note = $("form-note");
// formulário em 2 passos: primeiro um toque, depois os dados
const steps = [...form.querySelectorAll(".form__step")];
function formStep(n) {
  steps.forEach((st) => { const on = +st.dataset.step === n; st.hidden = !on; st.classList.toggle("is-on", on); });
  $("form-bar").style.width = n === 1 ? "50%" : "100%";
  if (n === 2) {
    const v = form.querySelector('input[name="volume"]:checked');
    $("step2-hint").textContent = v && v.value !== "Não sei"
      ? `Anotado: ${v.value} leads por mês. Agora é só dizer quem é você.`
      : "Leva menos de 30 segundos.";
  }
}
form.querySelectorAll('input[name="volume"]').forEach((r) => r.addEventListener("change", () => {
  track("form_step", { step: 1, volume: r.value });
  setTimeout(() => { formStep(2); form.querySelector('input[name="nome"]').focus({ preventScroll: true }); }, 220);
}));
$("form-back").addEventListener("click", () => formStep(1));
$("form-again").addEventListener("click", () => window.open(lastUrl, "_blank", "noopener"));
let lastUrl = FALLBACK_URL;

// sem número configurado, o botão não promete WhatsApp
if (!WHATSAPP_NUMBER) {
  const btn = form.querySelector('button[type="submit"]');
  if (btn && btn.firstChild && btn.firstChild.nodeType === 3) btn.firstChild.textContent = "Pedir demonstração ";
  note.firstChild.textContent = "Abre a agenda da AutoGenius para marcar a demonstração. Sem spam. Veja a ";
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  let ok = true;
  form.querySelectorAll("[required]").forEach((f) => {
    const bad = !f.value.trim();
    f.classList.toggle("invalid", bad);
    if (bad && ok) { f.focus(); ok = false; }
  });
  if (!ok) {
    note.textContent = "Preencha nome, loja e cidade para a gente te chamar.";
    note.classList.add("err");
    return;
  }
  note.classList.remove("err");
  const d = Object.fromEntries(new FormData(form));
  d.volume = d.volume || "Não informado";
  const calcLine = calcUsed
    ? `\nNa calculadora: ${$("r-motos").textContent} motos por mês perdidas (${$("r-reais").textContent})`
    : "";
  const msg =
    `Olá! Quero uma demonstração do MotoGenius.\n\n` +
    `Nome: ${d.nome}\nLoja: ${d.loja}\nCidade: ${d.cidade}\n` +
    `Leads por mês: ${d.volume}` +
    (d.marcas ? `\nMarcas: ${d.marcas}` : "") + calcLine +
    (origin.utm_campaign || origin.utm_source ? `\n(veio de: ${[origin.utm_source, origin.utm_campaign, origin.utm_content].filter(Boolean).join(" · ")})` : "");

  const payload = { ...d, calculadora: calcLine.trim() || null, origem: origin, pagina: location.href.split("?")[0], enviado_em: new Date().toISOString() };
  if (LEAD_WEBHOOK_URL) {
    try {
      const body = new Blob([JSON.stringify(payload)], { type: "application/json" });
      if (!navigator.sendBeacon || !navigator.sendBeacon(LEAD_WEBHOOK_URL, body))
        fetch(LEAD_WEBHOOK_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), keepalive: true }).catch(() => {});
    } catch (er) {}
  }
  track("generate_lead", { volume: d.volume, source: origin.utm_source || origin.referrer || "direto" });

  const url = WHATSAPP_NUMBER
    ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`
    : FALLBACK_URL;
  lastUrl = url;
  window.open(url, "_blank", "noopener");
  const first = d.nome.trim().split(/\s+/)[0];
  $("done-title").textContent = `Pronto, ${first}!`;
  $("done-text").textContent = WHATSAPP_NUMBER
    ? `Sua mensagem sobre a ${d.loja.trim()} abriu no WhatsApp. É só enviar. O que acontece depois:`
    : `Abrimos a agenda para você marcar a demonstração da ${d.loja.trim()}. O que acontece depois:`;
  $("form-again").textContent = WHATSAPP_NUMBER ? "Não abriu? Abrir o WhatsApp de novo" : "Não abriu? Abrir a agenda de novo";
  formStep(3);
  $("form-bar").style.width = "100%";
});
form.querySelectorAll("input").forEach((f) => f.addEventListener("input", () => f.classList.remove("invalid")));

/* ==========================================================
   v2 · ao vivo, jornada e conexões
   ========================================================== */

/* ---------- relógio ao vivo + mensagem pelo horário real ---------- */
const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const pad = (n) => String(n).padStart(2, "0");
const clockEl = $("live-clock");

function tickClock() {
  const d = new Date();
  clockEl.innerHTML = `${pad(d.getHours())}<span class="sep">:</span>${pad(d.getMinutes())}<span class="sep">:</span>${pad(d.getSeconds())}`;
}

function liveMessage(d = new Date()) {
  const day = d.getDay(), h = d.getHours();
  if (day === 0 || (day === 6 && h >= 13))
    return ["Fim de semana. Sua equipe está de folga. O cliente, não.",
            "É no sábado à noite e no domingo que ele tem tempo de ver vídeo de moto e chamar três lojas."];
  if (h < 7)
    return ["Madrugada. O cliente perdeu o sono, viu o vídeo da moto e chamou.",
            "Sua loja só vai ver essa mensagem amanhã cedo. Quem responder antes leva a venda."];
  if (h >= 18)
    return ["Sua loja fechou. Foi agora que o cliente saiu do trabalho e chamou.",
            "Ele mandou mensagem para três lojas ao mesmo tempo. Quem responder primeiro leva a moto."];
  if (h >= 12 && h < 14)
    return ["Hora do almoço. O vendedor saiu para comer, e o lead chegou.",
            "Em 30 minutos sem resposta, a chance de fechar cai mais de 20 vezes."];
  return ["Loja aberta. Mas o vendedor está no balcão com outro cliente.",
          "A mensagem que acabou de chegar entrou na fila. Quem responder primeiro leva a moto."];
}

const [lm, ls] = liveMessage();
$("live-day").textContent = DIAS[new Date().getDay()];
$("live-msg").textContent = lm;
$("live-sub").textContent = ls;
tickClock();
setInterval(tickClock, 1000);

/* ---------- corrida: loja comum x MotoGenius ---------- */
function fmtTimer(s) {
  s = Math.floor(s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
}

function setStatus(el, html, done) {
  if (el.dataset.html === html) return;
  el.dataset.html = html;
  el.innerHTML = html;
  el.classList.toggle("is-done", !!done);
}

function startRace() {
  const t0 = performance.now();
  const lane = document.querySelector(".race__lane--fast");
  const sSlow = $("s-slow"), sFast = $("s-fast");
  const spin = '<span class="spin"></span> ';
  const loop = () => {
    const s = (performance.now() - t0) / 1000;
    // loja comum: o relógio nunca para
    $("t-slow").textContent = fmtTimer(s);
    $("bar-slow").style.width = Math.min((s / 600) * 100, 100) + "%";
    if (s < 20) setStatus(sSlow, spin + "Mensagem entregue. Aguardando alguém da loja…");
    else if (s < 60) setStatus(sSlow, spin + "Cliente: “oi? alguém aí?”");
    else if (s < 120) setStatus(sSlow, spin + "Sem resposta. O cliente chamou outra loja…");
    else setStatus(sSlow, "✕ Ainda sem resposta. A moto provavelmente já foi vendida pelo concorrente.");

    // MotoGenius: responde em 15 s
    const f = Math.min(s, 15);
    $("t-fast").textContent = fmtTimer(f);
    $("bar-fast").style.width = (f / 15) * 100 + "%";
    if (s < 4) setStatus(sFast, spin + "Lendo a mensagem…");
    else if (s < 11) setStatus(sFast, spin + "Separando vídeo, preço e condição da moto…");
    else if (s < 15) setStatus(sFast, spin + "Digitando…");
    else { setStatus(sFast, "✓ Respondido em 15 s: vídeo, preço e pedido de dados para simular.", true); lane.classList.add("is-done"); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
new IntersectionObserver((entries, obs) => {
  if (entries[0].isIntersecting) { startRace(); obs.disconnect(); }
}, { threshold: 0.4 }).observe($("race"));

/* ---------- jornada interativa ---------- */
const STEPS = [
  { when: "sábado · 22:47", title: "Responde na hora", text: "O lead chega do anúncio direto no WhatsApp e recebe resposta em segundos, por texto ou áudio: de dia, de noite, no domingo.", metric: "<b>15 s</b> para a primeira resposta" },
  { when: "sábado · 22:48", title: "Mostra a moto certa", text: "Vídeo, preço e condição, direto do catálogo da sua loja. Ele entende “a 160 vermelha” e manda o modelo certo, de qualquer marca.", metric: "<b>Qualquer</b> marca e modelo do seu estoque" },
  { when: "sábado · 22:50", title: "Coleta os dados", text: "CPF, nascimento, CNH e entrada, um de cada vez e com conferência. Do jeito que um bom vendedor faria.", metric: "<b>2 min</b> para coletar tudo" },
  { when: "sábado · 22:51", title: "Simula em vários bancos", text: "A análise roda ao mesmo tempo nos bancos em que a sua loja já tem cadastro. Recusou? Ele pede o CPF de um familiar ou oferece o consórcio.", metric: "<b>1 min</b> da simulação ao resultado" },
  { when: "domingo · 09:12", title: "Não desiste do cliente", text: "Sumiu? Follow-up na hora certa, por texto ou áudio, só entre 7h e 22h e dentro da janela de 24 horas do WhatsApp.", metric: "<b>45%</b> dos que somem voltam a responder" },
  { when: "segunda · 08:00", title: "Entrega o cliente aprovado", text: "O card vai para o CRM da AutoGenius (ou o que a loja já usa) com a tarefa de ligar. Seu vendedor começa o dia falando só com quem já pode comprar.", metric: "<b>2 em 3</b> vendas vindas do digital na Moto Fácil" },
];
const STEP_MS = 6500;
const journey = $("journey");
const tabs = [...journey.querySelectorAll('[role="tab"]')];
const panels = [...journey.querySelectorAll(".jcard")];
const copy = journey.querySelector(".journey__copy");
const pauseBtn = $("j-pause");
let cur = 0, elapsed = 0, last = 0, hovering = false, userPaused = false, visible = false;

function goStep(i) {
  cur = (i + STEPS.length) % STEPS.length;
  elapsed = 0;
  const s = STEPS[cur];
  $("j-when").textContent = s.when;
  $("j-title").textContent = s.title;
  $("j-text").textContent = s.text;
  $("j-metric").innerHTML = s.metric;
  copy.classList.remove("swap"); void copy.offsetWidth; copy.classList.add("swap");
  tabs.forEach((t, k) => {
    t.setAttribute("aria-selected", String(k === cur));
    t.tabIndex = k === cur ? 0 : -1;
    t.classList.toggle("is-past", k < cur);
    t.style.setProperty("--prog", "0%");
  });
  panels.forEach((p, k) => p.classList.toggle("is-on", k === cur));
  const tab = tabs[cur];
  if (tab.parentElement.scrollWidth > tab.parentElement.clientWidth)
    tab.parentElement.scrollTo({ left: tab.offsetLeft - 20, behavior: "smooth" });
}

function journeyLoop(t) {
  const dt = last ? t - last : 0;
  last = t;
  if (visible && !hovering && !userPaused && !reduceMotion) {
    elapsed += dt;
    tabs[cur].style.setProperty("--prog", Math.min((elapsed / STEP_MS) * 100, 100) + "%");
    if (elapsed >= STEP_MS) goStep(cur + 1);
  }
  requestAnimationFrame(journeyLoop);
}

tabs.forEach((t, k) => {
  t.addEventListener("click", () => goStep(k));
  t.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      goStep(cur + (e.key === "ArrowRight" ? 1 : -1));
      tabs[cur].focus();
    }
  });
});
journey.querySelector(".journey__stage").addEventListener("mouseenter", () => (hovering = true));
journey.querySelector(".journey__stage").addEventListener("mouseleave", () => (hovering = false));
pauseBtn.addEventListener("click", () => {
  userPaused = !userPaused;
  pauseBtn.textContent = userPaused ? "Continuar" : "Pausar";
  pauseBtn.setAttribute("aria-pressed", String(userPaused));
});
if (reduceMotion) { pauseBtn.hidden = true; }
new IntersectionObserver((e) => (visible = e[0].isIntersecting), { threshold: 0.3 }).observe(journey);
goStep(0);
requestAnimationFrame(journeyLoop);

/* ---------- linhas das conexões ---------- */
const flowGrid = document.querySelector(".flow__grid");
const flowSvg = $("flow-lines");

function drawFlow() {
  if (getComputedStyle(flowSvg).display === "none") return;
  const g = flowGrid.getBoundingClientRect();
  const core = flowGrid.querySelector(".flow__core").getBoundingClientRect();
  const cy = core.top + core.height / 2 - g.top;
  const cl = core.left - g.left, cr = core.right - g.left;
  let d = "";
  flowGrid.querySelectorAll('[data-side="in"] .node').forEach((n) => {
    const r = n.getBoundingClientRect();
    const x = r.right - g.left, y = r.top + r.height / 2 - g.top, mx = (x + cl) / 2;
    d += `<path d="M${x} ${y} C${mx} ${y}, ${mx} ${cy}, ${cl} ${cy}"/>`;
  });
  flowGrid.querySelectorAll('[data-side="out"] .node').forEach((n) => {
    const r = n.getBoundingClientRect();
    const x = r.left - g.left, y = r.top + r.height / 2 - g.top, mx = (x + cr) / 2;
    d += `<path${n.classList.contains("node--hl") ? ' class="hl"' : ""} d="M${cr} ${cy} C${mx} ${cy}, ${mx} ${y}, ${x} ${y}"/>`;
  });
  flowSvg.setAttribute("viewBox", `0 0 ${g.width} ${g.height}`);
  flowSvg.innerHTML = d;
}
window.addEventListener("resize", drawFlow);
window.addEventListener("load", drawFlow);
document.fonts && document.fonts.ready.then(drawFlow);
drawFlow();

/* ---------- CRM: funil andando sozinho ---------- */
const CRM_MAIN = [
  { name: "Novo lead", items: ["Saudação em segundos, de dia ou de noite", "Etiqueta de origem: qual anúncio ou orgânico", "Distribuição automática entre os vendedores"] },
  { name: "Coletando dados", items: ["Envia vídeo, preço e cores do modelo", "Coleta CPF, nascimento, CNH e entrada e grava no card", "Sem resposta: follow-up no ponto em que a conversa parou"] },
  { name: "Aguardando simulação", items: ["Confere se o CPF é válido", "Envia a simulação aos bancos automaticamente", "Anota o resultado de cada banco no card"] },
  { name: "Proposta aprovada", tone: "ok", items: ["Cria a tarefa de ligação para o vendedor", "Histórico da conversa e dados prontos no card", "Ninguém ligou em 15 min? Passa para o próximo vendedor"] },
  { name: "Vendedor contactou", tone: "ok", items: ["O vendedor liga para quem já tem crédito aprovado", "Proposta enviada por link para assinatura digital", "Cada passo registrado no card"] },
  { name: "Venda ganha", tone: "ok", items: ["Contrato assinado digitalmente", "Origem da venda gravada no card", "O painel mostra qual anúncio vendeu moto"] },
];
const CRM_SIDE = [
  { name: "À vista / cartão", tone: "warn", items: ["Passa ao vendedor assim que o modelo está definido", "Cria a tarefa e avisa o cliente", "Pediu para falar com uma pessoa? A IA entrega na hora"] },
  { name: "Proposta recusada", tone: "no", items: ["Avisa com cuidado e pede o CPF de alguém de confiança", "Simula o novo CPF automaticamente", "Sem outro CPF: oferece o consórcio", "Depois de 45 a 90 dias, refaz a simulação"] },
  { name: "Venda perdida", tone: "off", items: ["48 horas sem resposta: o card vai para venda perdida", "Se o cliente voltar a escrever, a conversa reabre sozinha", "Nada se perde: tudo fica salvo no CRM"] },
];
const CRM_ALL = [...CRM_MAIN, ...CRM_SIDE];
const crmBoard = $("crm-board");
if (crmBoard) {
  const mainEl = $("crm-main"), sideEl = $("crm-side");
  const mk = (st, k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "stg" + (st.tone ? " stg--" + st.tone : "");
    b.textContent = st.name;
    b.addEventListener("click", () => { crmGo(k); crmHold = performance.now() + 12000; });
    return b;
  };
  const stgEls = CRM_ALL.map((st, k) => mk(st, k));
  stgEls.slice(0, CRM_MAIN.length).forEach((b) => mainEl.appendChild(b));
  stgEls.slice(CRM_MAIN.length).forEach((b) => sideEl.appendChild(b));
  let crmCur = 0, crmT = 0, crmLast = 0, crmVis = false, crmHover = false, crmHold = 0;
  function crmGo(k) {
    crmCur = k; crmT = 0;
    const st = CRM_ALL[k];
    stgEls.forEach((b, i) => {
      b.classList.toggle("is-on", i === k);
      b.classList.toggle("is-done", k < CRM_MAIN.length ? i < k : false);
      b.setAttribute("aria-pressed", String(i === k));
    });
    const auto = crmBoard.querySelector(".crm__auto");
    auto.dataset.tone = st.tone || "";
    $("crm-title").textContent = st.name;
    const ul = $("crm-list");
    ul.textContent = "";
    st.items.forEach((txt) => { const li = document.createElement("li"); li.textContent = txt; ul.appendChild(li); });
    auto.classList.remove("swap"); void auto.offsetWidth; auto.classList.add("swap");
  }
  function crmLoop(t) {
    const dt = crmLast ? t - crmLast : 0; crmLast = t;
    if (crmVis && !crmHover && !reduceMotion && t > crmHold) {
      crmT += dt;
      if (crmT > 3400) crmGo((crmCur + 1) % CRM_ALL.length);
    }
    requestAnimationFrame(crmLoop);
  }
  crmBoard.addEventListener("mouseenter", () => (crmHover = true));
  crmBoard.addEventListener("mouseleave", () => (crmHover = false));
  new IntersectionObserver((e) => (crmVis = e[0].isIntersecting), { threshold: 0.3 }).observe(crmBoard);
  // abas dos funis
  const ftabs = [...crmBoard.querySelectorAll("[data-funnel]")];
  const fpanels = [...crmBoard.querySelectorAll("[data-panel-funnel]")];
  ftabs.forEach((tb) => tb.addEventListener("click", () => {
    ftabs.forEach((x) => x.setAttribute("aria-selected", String(x === tb)));
    fpanels.forEach((p) => {
      const on = p.dataset.panelFunnel === tb.dataset.funnel;
      p.hidden = !on; p.classList.toggle("is-on", on);
    });
  }));
  crmGo(0);
  requestAnimationFrame(crmLoop);
}
