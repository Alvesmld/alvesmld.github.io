"use strict";
{
const $ = id => document.getElementById(id);
const log = $("log"), q = $("q"), legenda = $("legenda");
const guardar = (k, v) => { try { localStorage.setItem("jarvis." + k, JSON.stringify(v)); } catch (e) {} };
const ler = (k, padrao) => { try { const v = localStorage.getItem("jarvis." + k); return v == null ? padrao : JSON.parse(v); } catch (e) { return padrao; } };

let estado = "idle", vozOn = ler("vozOn", true), maosLivres = false;
let chaves = ler("chaves", { gemini: "", groq: "", openrouter: "" });
let historico = ler("historico", []), memorias = ler("memorias", []);
const bloqueado = {}, esfriando = {}, modelos = {};

/* ---------------- holograma ---------------- */
const cv = $("holo"), cx = cv.getContext("2d");
const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
const pts = [];
for (let i = 0, N = 900; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = Math.PI * (3 - Math.sqrt(5)) * i; pts.push([Math.cos(th) * r, y, Math.sin(th) * r, Math.random()]); }
let W = 0, H = 0, dpr = 1, nivel = 0, entrada = 0;
function tamanho() { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; }
new ResizeObserver(tamanho).observe(cv); tamanho();
function quadro(t) {
  const s = t / 1000;
  const alvo = estado === "speaking" ? 0.55 + 0.45 * Math.abs(Math.sin(s * 7.3) * Math.sin(s * 3.1)) : estado === "thinking" ? 0.35 : estado === "listening" ? 0.2 + entrada * 0.8 : 0.06;
  nivel += (alvo - nivel) * 0.12;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
  const R = Math.min(W, H) * 0.34, cxm = W / 2, cym = H / 2 - 4;
  const g = cx.createRadialGradient(cxm, cym, 0, cxm, cym, R * 1.6);
  g.addColorStop(0, `rgba(127,231,255,${0.16 + nivel * 0.2})`); g.addColorStop(1, "rgba(127,231,255,0)");
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  const rot = reduz ? 0.4 : s * (estado === "thinking" ? 0.9 : 0.25), cr = Math.cos(rot), sr = Math.sin(rot);
  const ouvindo = estado === "listening";
  for (const [x, y, z, k] of pts) {
    const onda = 1 + nivel * 0.22 * Math.sin(y * 6 + s * 4 + k * 6) + 0.03 * Math.sin(x * 4 + s * 1.3);
    const X = (x * cr - z * sr) * onda, Z = (x * sr + z * cr) * onda, Y = y * onda;
    const p = 1.9 / (2.6 - Z), px = cxm + X * R * p, py = cym + Y * R * p, a = 0.18 + 0.65 * ((Z + 1) / 2);
    cx.fillStyle = ouvindo ? `rgba(125,255,178,${a})` : k > 0.82 ? `rgba(155,140,255,${a})` : `rgba(127,231,255,${a})`;
    cx.fillRect(px, py, 1.6 * p, 1.6 * p);
  }
  cx.strokeStyle = `rgba(127,231,255,${0.18 + nivel * 0.3})`; cx.lineWidth = 1;
  cx.beginPath(); cx.ellipse(cxm, cym + R * 1.12, R * 1.15, R * 0.18, 0, 0, Math.PI * 2); cx.stroke();
  if (!reduz || estado !== "idle") requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);
function mudar(e, txt) {
  estado = e;
  $("estadoTxt").textContent = txt || { idle: temCerebro() ? "Pronto" : "Sem chave", thinking: "Pensando…", speaking: "Falando", listening: "Ouvindo…" }[e];
  $("luz").className = temCerebro() || e !== "idle" ? "" : "off";
  if (reduz) requestAnimationFrame(quadro);
}

/* ---------------- cérebros grátis: Groq, Gemini e OpenRouter, direto do iPhone ---------------- */
const temCerebro = () => !!(chaves.gemini || chaves.groq || chaves.openrouter);
const comTempo = (ms) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
async function json(url, op) { const r = await fetch(url, op); if (!r.ok) { const t = await r.text().catch(() => ""); const e = new Error("HTTP " + r.status + " " + t.slice(0, 200)); e.status = r.status; throw e; } return r.json(); }

async function lerSSE(resp, aoPedaco) {
  const rd = resp.body.getReader(), dec = new TextDecoder(); let buf = "";
  for (;;) {
    const { value, done } = await rd.read(); if (done) break;
    buf += dec.decode(value, { stream: true });
    let i; while ((i = buf.indexOf("\n")) >= 0) {
      const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!l.startsWith("data:")) continue; const d = l.slice(5).trim(); if (d === "[DONE]") return;
      try { aoPedaco(JSON.parse(d)); } catch (e) {}
    }
  }
}

const versao = id => { const m = id.match(/(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
async function modelosGemini() {
  if (modelos.gemini) return modelos.gemini;
  const r = await json(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${encodeURIComponent(chaves.gemini)}`, { signal: comTempo(12000) });
  const ok = (r.models || []).filter(m => (m.supportedGenerationMethods || []).includes("generateContent")).map(m => m.name.replace("models/", ""))
    .filter(n => /^gemini-\d/.test(n) && !/image|tts|audio|live|embed|vision|robotics|computer|learnlm/.test(n));
  const ordem = (lista) => lista.sort((a, b) => versao(b) - versao(a) || (/preview|exp/.test(a) ? 1 : 0) - (/preview|exp/.test(b) ? 1 : 0));
  modelos.gemini = { rapido: ordem(ok.filter(n => /flash/.test(n) && !/lite/.test(n))).concat(ordem(ok.filter(n => /flash-lite/.test(n)))), forte: ordem(ok.filter(n => /pro/.test(n))).concat(ordem(ok.filter(n => /flash/.test(n) && !/lite/.test(n)))) };
  if (!modelos.gemini.rapido.length) modelos.gemini.rapido = ["gemini-2.5-flash"];
  return modelos.gemini;
}
async function modelosGroq() {
  if (modelos.groq) return modelos.groq;
  const r = await json("https://api.groq.com/openai/v1/models", { headers: { Authorization: "Bearer " + chaves.groq }, signal: comTempo(12000) });
  const ids = (r.data || []).map(m => m.id), tem = re => ids.filter(i => re.test(i));
  modelos.groq = { rapido: [...tem(/gpt-oss-120b/), ...tem(/llama-3\.3-70b/), ...tem(/kimi-k2/), ...tem(/qwen/), ...tem(/gpt-oss-20b/)], web: tem(/compound/), visao: tem(/llama-4|vision|scout|maverick/), ouvido: tem(/whisper-large-v3-turbo/).concat(tem(/whisper/)) };
  if (!modelos.groq.rapido.length) modelos.groq.rapido = ["llama-3.3-70b-versatile"];
  return modelos.groq;
}
async function modelosOpenrouter() {
  if (modelos.openrouter) return modelos.openrouter;
  const r = await json("https://openrouter.ai/api/v1/models", { signal: comTempo(15000) });
  const gratis = (r.data || []).filter(m => m.pricing && +m.pricing.prompt === 0 && +m.pricing.completion === 0 && !/router|auto/.test(m.id));
  const nota = id => [/deepseek/, /qwen3/, /gpt-oss/, /kimi|glm/, /llama-3\.3-70b|llama-4/, /gemini|gemma/].findIndex(re => re.test(id)) >>> 0;
  const ids = gratis.sort((a, b) => nota(a.id) - nota(b.id)).map(m => m.id);
  modelos.openrouter = { rapido: ids, codigo: [...ids.filter(i => /coder|deepseek|kimi|qwen3/.test(i)), ...ids], visao: gratis.filter(m => (m.architecture?.input_modalities || []).includes("image")).map(m => m.id) };
  return modelos.openrouter;
}

// msgs: [{role: "user"|"assistant", content, imagem?}] ; tipo: chat | codigo | web | visao
async function viaGemini(sistema, msgs, tipo, aoTexto, maxTokens) {
  const ms = await modelosGemini(), lista = (tipo === "codigo" ? ms.forte : ms.rapido).slice(0, 3);
  const contents = msgs.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [...(m.imagem ? [{ inline_data: { mime_type: m.imagem.tipo, data: m.imagem.dados } }] : []), ...(m.audio ? [{ inline_data: { mime_type: m.audio.tipo, data: m.audio.dados } }] : []), { text: m.content || "." }] }));
  let ultimo;
  for (const modelo of lista) {
    if (esfriando["gemini:" + modelo] > Date.now()) continue;
    for (const pensarPouco of [true, false]) {
      const corpo = { contents, systemInstruction: { parts: [{ text: sistema }] }, generationConfig: { maxOutputTokens: maxTokens, temperature: tipo === "codigo" ? 0.6 : 0.8 } };
      if (pensarPouco && tipo !== "codigo") corpo.generationConfig.thinkingConfig = /2\.5/.test(modelo) ? { thinkingBudget: 0 } : { thinkingLevel: "low" };
      if (tipo === "web") corpo.tools = [{ google_search: {} }];
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:streamGenerateContent?alt=sse&key=${encodeURIComponent(chaves.gemini)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo), signal: comTempo(tipo === "codigo" ? 300000 : 60000) });
        if (!r.ok) { const t = await r.text(); const e = new Error("Gemini " + r.status + " " + t.slice(0, 160)); e.status = r.status; throw e; }
        let texto = "", fontes = [];
        await lerSSE(r, d => {
          const c = d.candidates && d.candidates[0]; if (!c) return;
          for (const p of (c.content && c.content.parts) || []) if (p.text && !p.thought) { texto += p.text; aoTexto && aoTexto(texto); }
          for (const g of (c.groundingMetadata && c.groundingMetadata.groundingChunks) || []) if (g.web && g.web.uri) fontes.push({ url: g.web.uri, title: g.web.title });
        });
        if (!texto.trim()) throw new Error("Gemini sem texto");
        return { texto, fontes, quem: "Gemini" };
      } catch (e) {
        ultimo = e;
        if (e.status === 400 && pensarPouco) continue;        // modelo não aceita o ajuste de raciocínio: tenta sem
        if (e.status === 429) esfriando["gemini:" + modelo] = Date.now() + 60000;
        break;
      }
    }
  }
  throw ultimo || new Error("Gemini sem modelo");
}
async function viaOpenAI(nome, base, chave, lista, sistema, msgs, aoTexto, maxTokens, tipo) {
  let ultimo;
  for (const modelo of lista.slice(0, 4)) {
    if (esfriando[nome + ":" + modelo] > Date.now()) continue;
    const mensagens = [{ role: "system", content: sistema }, ...msgs.map(m => m.imagem ? { role: m.role, content: [{ type: "text", text: m.content || "O que é isto?" }, { type: "image_url", image_url: { url: `data:${m.imagem.tipo};base64,${m.imagem.dados}` } }] } : { role: m.role, content: m.content })];
    const corpo = { model: modelo, messages: mensagens, stream: true, max_tokens: maxTokens, temperature: tipo === "codigo" ? 0.6 : 0.8 };
    if (/gpt-oss/.test(modelo)) corpo.reasoning_effort = tipo === "codigo" ? "medium" : "low";
    const extra = nome === "openrouter" ? { "HTTP-Referer": location.origin, "X-Title": "Jarvis" } : {};
    try {
      const r = await fetch(base + "/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + chave, ...extra }, body: JSON.stringify(corpo), signal: comTempo(tipo === "codigo" ? 300000 : 60000) });
      if (!r.ok) { const t = await r.text(); const e = new Error(nome + " " + r.status + " " + t.slice(0, 160)); e.status = r.status; throw e; }
      let texto = "", fontes = [];
      await lerSSE(r, d => {
        const delta = d.choices && d.choices[0] && d.choices[0].delta;
        if (delta && delta.content) { texto += delta.content; aoTexto && aoTexto(texto); }
        for (const a of (delta && delta.annotations) || []) if (a.url_citation) fontes.push({ url: a.url_citation.url, title: a.url_citation.title });
      });
      texto = texto.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
      if (!texto) throw new Error(nome + " sem texto");
      return { texto, fontes, quem: { groq: "Groq", openrouter: "OpenRouter" }[nome] };
    } catch (e) { ultimo = e; if (e.status === 429 || e.status >= 500) esfriando[nome + ":" + modelo] = Date.now() + 60000; else if (e.status === 401 || e.status === 403) break; }
  }
  throw ultimo || new Error(nome + " sem modelo");
}

async function pensar(sistema, msgs, { tipo = "chat", aoTexto, maxTokens = 900 } = {}) {
  if (!temCerebro()) throw Object.assign(new Error("sem chave"), { semChave: true });
  const temImagem = msgs.some(m => m.imagem);
  const ordem = tipo === "codigo" ? ["gemini", "openrouter", "groq"] : tipo === "web" || temImagem ? ["gemini", "groq", "openrouter"] : ["groq", "gemini", "openrouter"];
  let ultimo;
  for (const p of ordem) {
    if (!chaves[p] || bloqueado[p]) continue;
    try {
      if (p === "gemini") return await viaGemini(sistema, msgs, tipo, aoTexto, maxTokens);
      if (p === "groq") {
        const ms = await modelosGroq(), lista = tipo === "web" && ms.web.length ? ms.web : temImagem ? ms.visao : ms.rapido;
        if (!lista.length) continue;
        return await viaOpenAI("groq", "https://api.groq.com/openai/v1", chaves.groq, lista, sistema, msgs, aoTexto, Math.min(maxTokens, 30000), tipo);
      }
      if (p === "openrouter") {
        const ms = await modelosOpenrouter(), lista = temImagem ? ms.visao : tipo === "codigo" ? ms.codigo : ms.rapido;
        if (!lista.length) continue;
        return await viaOpenAI("openrouter", "https://openrouter.ai/api/v1", chaves.openrouter, lista, sistema, msgs, aoTexto, maxTokens, tipo);
      }
    } catch (e) {
      ultimo = e;
      if (e instanceof TypeError && !e.status) bloqueado[p] = true;   // o navegador recusou (rede ou CORS): pula nesta sessão
    }
  }
  throw ultimo || new Error("nenhum cérebro respondeu");
}

/* ---------------- ouvido: reconhecimento do iPhone, ou gravação + Whisper (Groq) / Gemini ---------------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let reconhecendo = null, gravador = null, pedacos = [], analisador = null;
async function transcrever(blob) {
  const tipo = blob.type || "audio/mp4";
  if (chaves.groq && !bloqueado.groq) {
    try {
      const ms = await modelosGroq(), fd = new FormData();
      fd.append("file", blob, "fala." + (tipo.includes("webm") ? "webm" : "m4a")); fd.append("model", ms.ouvido[0] || "whisper-large-v3-turbo"); fd.append("language", "pt");
      const r = await json("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { Authorization: "Bearer " + chaves.groq }, body: fd, signal: comTempo(30000) });
      return (r.text || "").trim();
    } catch (e) { if (e instanceof TypeError) bloqueado.groq = true; }
  }
  if (chaves.gemini) {
    const dados = await paraBase64(blob);
    const r = await viaGemini("Transcreva exatamente o que a pessoa falou, em português. Responda só com a transcrição.", [{ role: "user", content: "Transcreva.", audio: { tipo: tipo.split(";")[0], dados } }], "chat", null, 300);
    return r.texto.trim();
  }
  throw new Error("sem ouvido");
}
const paraBase64 = blob => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(",")[1]); fr.onerror = rej; fr.readAsDataURL(blob); });

function ouvir() {
  if (estado === "listening") { pararDeOuvir(); return; }
  calar(); destravarVoz();
  if (SR) {
    const r = new SR(); reconhecendo = r; r.lang = "pt-BR"; r.interimResults = true; r.continuous = false;
    let final = "";
    r.onresult = e => { let t = ""; for (const x of e.results) t += x[0].transcript; legenda.textContent = t; final = t; entrada = 0.5; };
    r.onerror = e => { reconhecendo = null; if (e.error === "not-allowed" || e.error === "service-not-allowed") { gravarAudio(); } else { mudar("idle"); $("mic").classList.remove("on"); } };
    r.onend = () => { if (reconhecendo !== r) return; reconhecendo = null; $("mic").classList.remove("on"); entrada = 0; legenda.textContent = ""; if (final.trim()) enviar(final.trim()); else { mudar("idle"); if (maosLivres) msg("Não ouvi nada. Toque no microfone quando quiser falar.", "sis"); } };
    try { r.start(); mudar("listening"); $("mic").classList.add("on"); return; } catch (e) { reconhecendo = null; }
  }
  gravarAudio();
}
async function gravarAudio() {
  if (!navigator.mediaDevices || !window.MediaRecorder) { msg("Este navegador não deixa usar o microfone. Use o microfone do teclado.", "sis"); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const tipo = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find(t => MediaRecorder.isTypeSupported(t)) || "";
    gravador = new MediaRecorder(stream, tipo ? { mimeType: tipo } : {}); pedacos = [];
    gravador.ondataavailable = e => e.data.size && pedacos.push(e.data);
    gravador.onstop = async () => {
      stream.getTracks().forEach(t => t.stop()); $("mic").classList.remove("on"); analisador = null; entrada = 0;
      const blob = new Blob(pedacos, { type: gravador.mimeType || tipo || "audio/mp4" }); gravador = null;
      if (blob.size < 2500) { mudar("idle"); return; }
      mudar("thinking", "Entendendo…");
      try { const t = await transcrever(blob); if (t) enviar(t); else mudar("idle"); }
      catch (e) { mudar("idle"); msg("Não consegui entender o áudio. Confira a chave da Groq ou do Gemini nos ajustes.", "sis"); }
    };
    // para sozinho depois de 1,2 s de silêncio
    const ac = new (window.AudioContext || window.webkitAudioContext)(), src = ac.createMediaStreamSource(stream), an = ac.createAnalyser(); an.fftSize = 512; src.connect(an); analisador = an;
    const buf = new Uint8Array(an.fftSize); let falou = false, calado = 0, inicio = performance.now();
    const medir = () => {
      if (!gravador || analisador !== an) { ac.close(); return; }
      an.getByteTimeDomainData(buf); let s = 0; for (const v of buf) s += (v - 128) ** 2; const rms = Math.sqrt(s / buf.length) / 128;
      entrada = Math.min(1, rms * 6);
      if (rms > 0.06) { falou = true; calado = performance.now(); }
      const agora = performance.now();
      if ((falou && agora - calado > 1200) || agora - inicio > 30000 || (!falou && agora - inicio > 7000)) { gravador.stop(); return; }
      requestAnimationFrame(medir);
    };
    gravador.start(); mudar("listening"); $("mic").classList.add("on"); medir();
  } catch (e) { mudar("idle"); msg("Preciso da permissão do microfone. No iPhone: Ajustes > Safari > Microfone.", "sis"); }
}
function pararDeOuvir() { if (reconhecendo) reconhecendo.stop(); if (gravador && gravador.state === "recording") gravador.stop(); }

/* ---------------- voz: a voz do próprio iPhone, destravada no primeiro toque ---------------- */
const SS = window.speechSynthesis || null;
let vozes = [], destravado = false, filaVoz = 0;
function carregarVozes() {
  if (!SS) return; vozes = SS.getVoices().filter(v => /^pt/i.test(v.lang));
  const sel = $("vozSel"), escolhida = ler("voz", "");
  sel.textContent = "";
  vozes.sort((a, b) => (/BR/i.test(b.lang) - /BR/i.test(a.lang))).forEach(v => { const o = document.createElement("option"); o.value = v.name; o.textContent = `${v.name} (${v.lang})`; sel.append(o); });
  if (escolhida && vozes.some(v => v.name === escolhida)) sel.value = escolhida;
  else { const m = vozes.find(v => /felipe|daniel|ricardo|reed|eddy|rocko|male|mascul/i.test(v.name) && /BR/i.test(v.lang)); if (m) sel.value = m.name; }
}
if (SS) { carregarVozes(); SS.addEventListener && SS.addEventListener("voiceschanged", carregarVozes); }
function destravarVoz() { if (destravado || !SS) return; destravado = true; try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; SS.speak(u); } catch (e) {} }
for (const ev of ["pointerdown", "keydown"]) addEventListener(ev, destravarVoz, { capture: true, passive: true });
function calar() { filaVoz++; if (SS) SS.cancel(); if (estado === "speaking") mudar("idle"); }
function falar(texto) {
  return new Promise(res => {
    if (!vozOn || !SS || !texto) return res();
    const id = ++filaVoz;
    const limpo = texto.replace(/```[\s\S]*?```/g, " O código está na tela. ").replace(/[*_#`>|]/g, "").replace(/https?:\/\/\S+/g, "o link na tela").slice(0, 900);
    const partes = limpo.match(/[^.!?\n]+[.!?]*/g) || [limpo]; let i = 0;
    const v = vozes.find(x => x.name === $("vozSel").value);
    SS.cancel(); mudar("speaking");
    const prox = () => {
      if (id !== filaVoz) return res();
      if (i >= partes.length) { mudar("idle"); res(); return; }
      const t = partes[i++].trim(); if (!t) return prox();
      const u = new SpeechSynthesisUtterance(t); u.lang = "pt-BR"; if (v) u.voice = v; u.rate = +$("ritmo").value || 1.05; u.pitch = 0.92;
      u.onend = prox; u.onerror = () => { mudar("idle"); res(); };
      SS.speak(u);
    };
    prox();
  });
}

/* ---------------- conversa ---------------- */
function msg(texto, quem, fontes, imagem) {
  const d = document.createElement("div"); d.className = "m " + quem;
  if (imagem) { const im = document.createElement("img"); im.src = imagem; im.alt = "Foto enviada"; d.append(im); }
  const p = document.createElement("span"); p.textContent = texto; d.append(p);
  if (fontes && fontes.length) {
    const sm = document.createElement("small"); sm.append("Fontes: ");
    const vistos = new Set();
    fontes.filter(f => /^https:\/\//.test(f.url) && !vistos.has(f.url) && vistos.add(f.url)).slice(0, 4).forEach((f, i) => {
      const a = document.createElement("a"); a.href = f.url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = (f.title || new URL(f.url).hostname).slice(0, 40);
      if (i) sm.append(" · "); sm.append(a);
    });
    d.append(sm);
  }
  log.append(d); log.scrollTop = log.scrollHeight; return d;
}
const PERSONA = extra => `Você é o JARVIS, a IA pessoal do Senhor Alves, que é o seu criador: leal, elegante, espirituoso e muito competente, como um mordomo britânico genial. Você está no iPhone dele.
Ele estuda e trabalha com desenvolvimento de sistemas, cria jogos para celular (Unity e Godot, já publicou na Play Store) e está construindo você no PC dele.
Responda em português do Brasil, natural e direto, como quem fala: 1 a 4 frases, a não ser que ele peça passos, código ou detalhes. Sem emojis. Chame-o de Senhor Alves de vez em quando, não sempre.
Quando ele contar algo duradouro sobre si (projetos, gostos, pessoas, metas) ou pedir para lembrar, termine com uma linha [[lembrar: o fato em poucas palavras]]. Se pedir para esquecer algo, termine com [[esquecer: trecho]].
${memorias.length ? "O que você sabe dele:\n- " + memorias.map(m => m.t).join("\n- ") : ""}
Agora: ${new Date().toLocaleString("pt-BR", { dateStyle: "full", timeStyle: "short" })}.${extra ? "\n" + extra : ""}`;

const PRECISA_WEB = /\b(hoje|agora|not[ií]cias?|atual|[uú]ltim[oa]s?|pre[cç]os?|cota[cç][aã]o|d[oó]lar|bitcoin|placar|jogo d[oe]|resultado|lan[cç]amento|novidades?|quem (é|ganhou|venceu)|pesquis[ae]|procur[ae]|202\d)\b/i;
const CLIMA = /\b(clima|tempo (aqui|agora|hoje|amanh[aã])|vai chover|chuva|temperatura|frio|calor|previs[aã]o do tempo|guarda-chuva)\b/i;
const PEDE_SITE = /\b(cri[ae]|criar|faz|fa[çz]a|fazer|monta|montar|gera|gerar|constr[oó]i|construa)\b[^.?!]{0,40}\b(site|landing ?page|p[aá]gina (de|para|do|da)|portf[oó]lio)\b/i;

async function clima() {
  const pos = await new Promise((res, rej) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => res(p.coords), rej, { maximumAge: 600000, timeout: 10000 }) : rej(new Error("sem gps")));
  const lat = pos.latitude.toFixed(2), lon = pos.longitude.toFixed(2);
  const [m, lugar] = await Promise.all([
    json(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=2`),
    json(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=pt`).catch(() => ({}))]);
  return `Clima real agora em ${lugar.city || lugar.locality || "onde ele está"}: ${m.current.temperature_2m}°C (sensação ${m.current.apparent_temperature}°C), código do tempo WMO ${m.current.weather_code}, vento ${m.current.wind_speed_10m} km/h. Hoje: mín ${m.daily.temperature_2m_min[0]}°C, máx ${m.daily.temperature_2m_max[0]}°C, chance de chuva ${m.daily.precipitation_probability_max[0]}%. Amanhã: ${m.daily.temperature_2m_min[1]} a ${m.daily.temperature_2m_max[1]}°C, chuva ${m.daily.precipitation_probability_max[1]}%. Use só esses dados.`;
}
async function wikipedia(texto) {
  const termo = texto.replace(/^(o que é|quem (é|foi)|me fala sobre|pesquisa|procura)\s+/i, "").replace(/[?!.]/g, "").slice(0, 80);
  const r = await json(`https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(termo)}&srlimit=3&format=json&origin=*`);
  const itens = (r.query && r.query.search) || [];
  return { texto: itens.map(i => `${i.title}: ${i.snippet.replace(/<[^>]+>/g, "")}`).join("\n"), fontes: itens.map(i => ({ url: "https://pt.wikipedia.org/wiki/" + encodeURIComponent(i.title.replace(/ /g, "_")), title: i.title })) };
}

let ocupado = false;
async function enviar(texto, imagem) {
  texto = (texto || "").trim();
  if ((!texto && !imagem) || ocupado) return;
  if (maosLivres && /^(pode parar|para de ouvir|chega|tchau|obrigado,? (jarvis|é só isso)|é só isso)\b/i.test(texto)) {
    maosLivres = false; $("maos").setAttribute("aria-pressed", false); msg(texto, "eu"); msg("Às ordens. Desliguei a conversa sem as mãos.", "ele"); falar("Às ordens, Senhor Alves."); return;
  }
  calar(); msg(texto || "O que é isto?", "eu", null, imagem && imagem.url); q.value = ""; q.style.height = "";
  if (!temCerebro()) { msg("Para eu pensar sem gastar o Claude, cole uma chave grátis do Gemini ou da Groq nos ajustes (engrenagem lá em cima).", "sis"); $("dlg").showModal(); return; }
  if (PEDE_SITE.test(texto) && !imagem) { abrirAba("sites"); $("pedido").value = texto; msg("Abri o estúdio de sites e já comecei. Acompanhe na aba Sites.", "ele"); criarSite(); return; }
  ocupado = true; mudar("thinking");
  let extra = "", tipo = imagem ? "visao" : "chat", fontesExtra = [];
  try {
    if (CLIMA.test(texto)) { mudar("thinking", "Vendo o clima…"); try { extra = await clima(); } catch (e) { extra = "Não foi possível pegar a localização agora; diga isso e peça para ele permitir a localização."; } }
    else if (PRECISA_WEB.test(texto)) tipo = "web";
  } catch (e) {}
  const balao = msg("…", "ele"), span = balao.querySelector("span");
  const msgs = [...historico.slice(-14), { role: "user", content: texto || "O que você vê nesta foto? Seja útil.", imagem: imagem && { tipo: imagem.tipo, dados: imagem.dados } }];
  let r;
  try {
    r = await pensar(PERSONA(extra), msgs, { tipo, aoTexto: t => { span.textContent = t.replace(/\[\[[\s\S]*?(\]\]|$)/g, "").trim(); log.scrollTop = log.scrollHeight; }, maxTokens: 1200 });
  } catch (e) {
    if (tipo === "web") { try { const w = await wikipedia(texto); fontesExtra = w.fontes; r = await pensar(PERSONA("Resultados da Wikipédia:\n" + w.texto), msgs.map(m => ({ ...m })), { tipo: "chat", aoTexto: t => { span.textContent = t; } }); } catch (e2) {} }
    if (!r) {
      balao.remove(); ocupado = false; mudar("idle");
      msg(e.semChave ? "Falta uma chave de IA nos ajustes." : "Nenhum cérebro respondeu agora. Confira a internet e as chaves em Ajustes > Salvar e testar.", "sis"); return;
    }
  }
  let resposta = r.texto;
  for (const [, fato] of resposta.matchAll(/\[\[lembrar:\s*([^\]]+)\]\]/gi)) lembrar(fato.trim());
  for (const [, trecho] of resposta.matchAll(/\[\[esquecer:\s*([^\]]+)\]\]/gi)) esquecer(trecho.trim());
  resposta = resposta.replace(/\[\[[^\]]*\]\]/g, "").trim();
  span.textContent = resposta;
  const fontes = [...(r.fontes || []), ...fontesExtra];
  if (fontes.length) { balao.remove(); const b = msg(resposta, "ele", fontes); b.title = "Respondido por " + r.quem; } else balao.title = "Respondido por " + r.quem;
  historico.push({ role: "user", content: texto || "[foto]" }, { role: "assistant", content: resposta }); historico = historico.slice(-30); guardar("historico", historico);
  ocupado = false; mudar("idle");
  await falar(resposta);
  if (maosLivres && estado === "idle") setTimeout(() => { if (maosLivres && estado === "idle") ouvir(); }, 350);
}
function lembrar(t) { if (!t || memorias.some(m => m.t.toLowerCase() === t.toLowerCase())) return; memorias.push({ t, quando: Date.now() }); memorias = memorias.slice(-80); guardar("memorias", memorias); }
function esquecer(trecho) { const n = memorias.length; memorias = memorias.filter(m => !m.t.toLowerCase().includes(trecho.toLowerCase())); if (memorias.length !== n) guardar("memorias", memorias); }

/* câmera: a foto vai reduzida para economizar dados */
async function prepararFoto(arquivo) {
  const bmp = await createImageBitmap(arquivo), k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const url = c.toDataURL("image/jpeg", 0.82); return { url, tipo: "image/jpeg", dados: url.split(",")[1] };
}
$("cam").addEventListener("click", () => $("foto").click());
$("foto").addEventListener("change", async () => {
  const a = $("foto").files[0]; $("foto").value = ""; if (!a) return;
  try { const img = await prepararFoto(a); enviar(q.value.trim(), img); } catch (e) { msg("Não consegui ler essa foto.", "sis"); }
});

/* ---------------- estúdio de sites (mesmo do Jarvis Mobile, agora com as IAs grátis) ---------------- */
const ESTILOS = {
  auto: ["Automático", "o melhor para o assunto", "Escolha a direção de arte mais forte para o assunto, com cores, formas e tipografia tiradas do próprio mundo do negócio."],
  jogo: ["Jogo interativo", "tipo Casebook", "Como o menu de um jogo em tela cheia: um objeto ilustrado central em perspectiva 3D que se inclina seguindo o dedo ou o mouse, elementos flutuando em camadas de profundidade, uma lente ou luz que revela detalhes escondidos, título enorme e dramático, luz de cena quente."],
  fibras: ["Fibras de luz", "tipo Ambrel", "Palco fixo escuro e quente com milhares de fios de luz dourada desenhados no código que mudam de forma conforme a rolagem (leque, parede, feixe, túnel), contando a história do produto em 3 ou 4 momentos de texto. Tecnológico e premium."],
  espiral: ["Espiral 3D", "tipo Pitwall", "Cartões de trabalhos ou produtos numa espiral 3D que vem em direção à tela com a rolagem, contador grande, barra de progresso vertical, energia de velocidade e automobilismo; tocar num cartão abre o detalhe."],
  sabor: ["Sabor e loja", "comida, produtos", "Apetitoso e tátil: ilustrações grandes do produto, cores do próprio alimento ou produto, cardápio ou vitrine com preços, sensação artesanal e botões de pedido bem visíveis."],
  editorial: ["Editorial elegante", "marcas e luxo", "Revista de luxo: tipografia enorme e refinada, muito respiro, grade assimétrica, ilustrações em SVG com cortes elegantes, transições lentas e precisas."]
};
const IMERSIVO = "Modo imersivo: o hero tem uma cena 3D em three.js (ou canvas 2D com profundidade) ligada ao assunto, que reage ao dedo/mouse e à rolagem; as seções contam uma história com GSAP ScrollTrigger (pin, parallax, revelações); microinterações ao tocar. No celular, use uma versão mais leve da cena. Se o WebGL falhar, mostre um fundo SVG bonito no lugar.";
const CSP_SITE = "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://unpkg.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com; font-src 'self' data: https://fonts.gstatic.com https://cdnjs.cloudflare.com; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";
const ESPIAO = '<script>addEventListener("error",function(e){parent.postMessage({jarvisErro:String(e.message||"erro")+" (linha "+(e.lineno||"?")+")"},"*")});addEventListener("unhandledrejection",function(e){parent.postMessage({jarvisErro:"Promise: "+String(e.reason&&e.reason.message||e.reason)},"*")});<\/script>';
const SISTEMA_SITE = "Você é diretor de arte e desenvolvedor front-end sênior de um estúdio premiado, especialista em sites cinematográficos (nível MotionSites), acessibilidade e segurança. Responda SOMENTE com um documento HTML completo, de <!DOCTYPE html> até </html>, sem markdown e sem explicações.";
let siteAtual = null, versoes = [], gerando = false, verComo = "cel", errosSite = [], meus = [];

function promptSite(pedido, estilo, imersivo) {
  return `Crie um site completo para este pedido do Senhor Alves:
"${pedido}"

Direção de estilo: ${ESTILOS[estilo][2]}
${imersivo ? IMERSIVO : "Animações leves: uma entrada no carregamento e microinterações; sem 3D."}

Regras obrigatórias:
- Um arquivo só, com CSS e JS embutidos. Bibliotecas só destes endereços: https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js, https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js, https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js. Fontes do Google Fonts.
- Sem imagens nem vídeos de fora: crie o visual com SVG desenhado no código, gradientes, formas CSS, canvas ou three.js, ilustrando o assunto de forma reconhecível.
- Mobile first: perfeito em 390px de largura e bonito em 1440px. Menu vira botão no celular. Nada transborda para os lados.
- Acessível: contraste alto, foco visível, aria e alt, toques de 44px, respeite prefers-reduced-motion.
- Desempenho: pixelRatio no máximo 2, pause a animação fora da tela, menos partículas no celular.
- Segurança: nada de onclick/onerror no HTML (use addEventListener), nada de eval nem innerHTML com texto digitado (use textContent), links externos com rel="noopener noreferrer", formulários com validação em JS e preventDefault mostrando confirmação na página, nenhuma chave ou senha no código.
- Conteúdo em português do Brasil, específico do negócio, nada de lorem ipsum. Não invente prêmios, números ou depoimentos como se fossem reais; se usar depoimentos, marque como exemplo.
- Site inteiro: navegação, hero marcante na primeira tela, seções do negócio (serviços, cardápio ou produtos, sobre, diferenciais, contato com WhatsApp quando fizer sentido) e rodapé. Um <title> com o nome do site.
- Evite clichês: gradiente roxo, fundo creme com serifa e laranja, cards todos iguais com sombra cinza, rótulos em CAIXA ALTA espaçada.
- Código enxuto: sem comentários longos, no máximo cerca de 900 linhas.`;
}
function blindar(html) {
  html = html.replace(/```html?|```/g, "");
  const ini = html.search(/<!DOCTYPE|<html/i); if (ini > 0) html = html.slice(ini);
  const fim = html.search(/<\/html>/i); if (fim >= 0) html = html.slice(0, fim + 7);
  const d = new DOMParser().parseFromString(html, "text/html");
  d.querySelectorAll('a[target="_blank"]').forEach(a => a.rel = "noopener noreferrer");
  d.querySelectorAll('meta[http-equiv="Content-Security-Policy" i],meta[name=referrer]').forEach(m => m.remove());
  const csp = d.createElement("meta"); csp.httpEquiv = "Content-Security-Policy"; csp.content = CSP_SITE;
  const ref = d.createElement("meta"); ref.name = "referrer"; ref.content = "strict-origin-when-cross-origin";
  const cs = d.querySelector("meta[charset]");
  if (cs) cs.after(csp, ref); else { const c = d.createElement("meta"); c.setAttribute("charset", "utf-8"); d.head.prepend(c, csp, ref); }
  if (!d.querySelector("meta[name=viewport]")) { const v = d.createElement("meta"); v.name = "viewport"; v.content = "width=device-width,initial-scale=1"; ref.after(v); }
  return "<!DOCTYPE html>\n" + d.documentElement.outerHTML;
}
const comEspiao = h => h.replace(/<head([^>]*)>/i, m => m + ESPIAO);
const tituloDe = h => ((h.match(/<title[^>]*>([^<]{1,80})/i) || [])[1] || "").trim();
function status(txt, pct) { $("obraStatus").textContent = txt; if (pct != null) $("barra").style.width = Math.max(3, Math.min(100, pct)) + "%"; }

// a prévia roda em preview.html, isolada (sandbox): o site gerado não enxerga as suas chaves
const vezes = new WeakMap();
function carregarEm(fr, html) {
  const minha = (vezes.get(fr) || 0) + 1; vezes.set(fr, minha);
  return new Promise(res => {
    const aoPronto = e => {
      if (vezes.get(fr) !== minha) { removeEventListener("message", aoPronto); res(); return; }   // uma prévia mais nova tomou o lugar
      if (e.source === fr.contentWindow && e.data && e.data.previaPronta) { removeEventListener("message", aoPronto); fr.contentWindow.postMessage({ html }, "*"); res(); }
    };
    addEventListener("message", aoPronto); fr.src = "preview.html?" + Date.now();
  });
}
let ultimaPrevia = 0;
function mostrar(html, final) { return carregarEm($("previa"), final ? comEspiao(html) : html); }
function ajustarTela() {
  const fr = $("previa"), m = $("moldura");
  if (verComo === "pc") { const k = m.clientWidth / 1280; fr.style.width = "1280px"; fr.style.height = (m.clientHeight / k) + "px"; fr.style.transform = `scale(${k})`; }
  else { fr.style.width = "100%"; fr.style.height = "100%"; fr.style.transform = "none"; }
}
new ResizeObserver(ajustarTela).observe($("moldura"));
addEventListener("message", e => { if (e.source === $("previa").contentWindow && e.data && typeof e.data.jarvisErro === "string" && errosSite.length < 8) errosSite.push(e.data.jarvisErro.slice(0, 200)); });

async function pedirHTML(instrucao, rotulo, base) {
  let parcial = "";
  const r = await pensar(SISTEMA_SITE, [{ role: "user", content: instrucao }], { tipo: "codigo", maxTokens: 32000, aoTexto: t => {
    parcial = t; const kb = t.length / 1024; status(`${rotulo} ${kb.toFixed(0)} KB`, (base || 0) + kb / 32 * (90 - (base || 0)));
    if (Date.now() - ultimaPrevia > 4000 && /<body/i.test(t)) { ultimaPrevia = Date.now(); mostrar(t.replace(/```html?/g, ""), false); }
  } });
  if (!/<body/i.test(r.texto)) throw new Error("sem html");
  return blindar(r.texto);
}
async function finalizar(html) {
  errosSite = []; await mostrar(html, true);
  status("Revisando: testando o site…", 92); await new Promise(r => setTimeout(r, 4000));
  if (errosSite.length) {
    const lista = [...new Set(errosSite)].join("\n- ");
    status(`Achei ${errosSite.length} erro(s). Corrigindo…`, 93);
    try { html = await pedirHTML(`Este site deu estes erros de JavaScript no navegador:\n- ${lista}\n\nCorrija a causa sem mudar o design nem o conteúdo. Responda SOMENTE com o HTML completo corrigido.\n\n${html}`, "Corrigindo…", 93); errosSite = []; await mostrar(html, true); } catch (e) {}
  }
  return html;
}
async function criarSite() {
  const pedido = $("pedido").value.trim();
  if (!pedido) { $("pedido").focus(); return; }
  if (!temCerebro()) { $("dlg").showModal(); return; }
  if (gerando) return; gerando = true;
  const estilo = document.querySelector("#estilos [aria-pressed=true]").dataset.e, imersivo = $("imersivo").checked;
  $("obra").hidden = false; $("novo").hidden = true; $("obraTitulo").textContent = "Construindo…"; versoes = []; $("desfazer").disabled = true; siteAtual = null;
  mudar("thinking", "Criando site…"); status("Pensando no design…", 3);
  try {
    let html = await pedirHTML(promptSite(pedido, estilo, imersivo), "Escrevendo o código…", 0);
    html = await finalizar(html);
    siteAtual = { id: "s" + Date.now().toString(36), pedido, estilo, html, titulo: tituloDe(html) || pedido.slice(0, 40), quando: Date.now() };
    $("obraTitulo").textContent = siteAtual.titulo; await salvarSite(siteAtual);
    status("Pronto e salvo em Meus sites.", 100);
    falar(`Pronto, Senhor Alves. O site ${siteAtual.titulo} está na prévia.`);
  } catch (e) { status("Não consegui terminar o site. Confira as chaves nos ajustes e tente de novo.", 0); $("novo").hidden = false; }
  gerando = false; mudar("idle");
}
async function ajustarSite(pedidoAjuste) {
  pedidoAjuste = pedidoAjuste.trim(); if (!pedidoAjuste || !siteAtual || gerando) return;
  gerando = true; mudar("thinking", "Ajustando site…"); $("ajuste").value = ""; versoes.push(siteAtual.html);
  try {
    let html = await pedirHTML(`Abaixo está o HTML completo de um site. Aplique esta alteração pedida pelo Senhor Alves: "${pedidoAjuste}". Mantenha tudo o que não foi pedido para mudar e todas as regras de segurança, acessibilidade e celular. Responda SOMENTE com o HTML completo atualizado.\n\n${siteAtual.html}`, "Ajustando…", 5);
    html = await finalizar(html);
    Object.assign(siteAtual, { html, titulo: tituloDe(html) || siteAtual.titulo, quando: Date.now() }); $("obraTitulo").textContent = siteAtual.titulo;
    $("desfazer").disabled = false; await salvarSite(siteAtual); status("Ajuste feito e salvo.", 100);
  } catch (e) { versoes.pop(); mostrar(siteAtual.html, true); status("Não consegui fazer esse ajuste. Tente descrever de outro jeito.", 100); }
  gerando = false; mudar("idle");
}
/* sites guardados no próprio iPhone (IndexedDB) */
const banco = (() => { let p; const abrir = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open("jarvis", 1); r.onupgradeneeded = () => r.result.createObjectStore("sites", { keyPath: "id" }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = async (modo, fn) => { const d = await abrir(); return new Promise((res, rej) => { const t = d.transaction("sites", modo), r = fn(t.objectStore("sites")); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); };
  return { todos: () => tx("readonly", s => s.getAll()), por: v => tx("readwrite", s => s.put(v)), apagar: id => tx("readwrite", s => s.delete(id)) }; })();
async function salvarSite(s) { try { await banco.por({ ...s }); } catch (e) {} meus = [s, ...meus.filter(m => m.id !== s.id)]; desenharSites(); }
async function carregarSites() { try { meus = ((await banco.todos()) || []).sort((a, b) => b.quando - a.quando); } catch (e) { meus = []; } desenharSites(); }
function desenharSites() {
  const ul = $("meusSites"); ul.textContent = "";
  if (!meus.length) { const li = document.createElement("li"), s = document.createElement("span"); s.style.cssText = "color:var(--dim);font-size:14px"; s.textContent = "Nenhum site ainda. Descreva um acima."; li.append(s); ul.append(li); return; }
  for (const m of meus) {
    const li = document.createElement("li"), b = document.createElement("button"), sm = document.createElement("small"), x = document.createElement("button");
    b.className = "abrir"; b.textContent = m.titulo; sm.textContent = (ESTILOS[m.estilo] ? ESTILOS[m.estilo][0] + ", " : "") + new Date(m.quando).toLocaleDateString("pt-BR"); b.append(sm);
    b.onclick = () => { if (gerando) return; siteAtual = { ...m }; versoes = []; $("desfazer").disabled = true; $("obra").hidden = false; $("novo").hidden = true; $("obraTitulo").textContent = m.titulo; mostrar(m.html, true); status("Aberto. Peça ajustes, baixe ou compartilhe.", 100); $("estudio").scrollTop = 0; };
    x.className = "x"; x.textContent = "✕"; x.setAttribute("aria-label", "Apagar " + m.titulo); x.onclick = async () => { meus = meus.filter(o => o.id !== m.id); desenharSites(); try { await banco.apagar(m.id); } catch (e) {} };
    li.append(b, x); ul.append(li);
  }
}
Object.entries(ESTILOS).forEach(([k, [nome, dica]], i) => { const b = document.createElement("button"); b.type = "button"; b.dataset.e = k; b.setAttribute("aria-pressed", i === 0); b.textContent = nome; const sm = document.createElement("small"); sm.textContent = dica; b.append(sm); $("estilos").append(b); });
$("estilos").addEventListener("click", e => { const b = e.target.closest("button"); if (b) $("estilos").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); });
function abrirAba(qual) { const s = qual === "sites"; document.body.classList.toggle("sites", s); $("estudio").hidden = !s; $("abaSites").setAttribute("aria-selected", s); $("abaConversa").setAttribute("aria-selected", !s); if (s) ajustarTela(); }
$("abaConversa").addEventListener("click", () => abrirAba("conversa"));
$("abaSites").addEventListener("click", () => abrirAba("sites"));
$("criar").addEventListener("click", criarSite);
$("ajusteF").addEventListener("submit", e => { e.preventDefault(); ajustarSite($("ajuste").value); });
$("verCel").addEventListener("click", () => { verComo = "cel"; $("verCel").setAttribute("aria-pressed", true); $("verPc").setAttribute("aria-pressed", false); ajustarTela(); });
$("verPc").addEventListener("click", () => { verComo = "pc"; $("verPc").setAttribute("aria-pressed", true); $("verCel").setAttribute("aria-pressed", false); ajustarTela(); });
$("verCheia").addEventListener("click", () => { if (!siteAtual) return; $("cheia").hidden = false; carregarEm($("previaCheia"), siteAtual.html); $("fecharCheia").focus(); });
$("fecharCheia").addEventListener("click", () => { $("cheia").hidden = true; $("previaCheia").src = "about:blank"; });
$("desfazer").addEventListener("click", () => { if (!versoes.length || gerando) return; siteAtual.html = versoes.pop(); mostrar(siteAtual.html, true); $("desfazer").disabled = !versoes.length; salvarSite(siteAtual); status("Voltei para a versão anterior.", 100); });
$("novoSite").addEventListener("click", () => { if (gerando) return; siteAtual = null; $("obra").hidden = true; $("novo").hidden = false; $("pedido").value = ""; $("pedido").focus(); });
const nomeArquivo = () => ((siteAtual.titulo || "site").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase().slice(0, 60) || "site") + ".html";
$("baixar").addEventListener("click", () => { if (!siteAtual) return; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([siteAtual.html], { type: "text/html" })); a.download = nomeArquivo(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); status("Arquivo " + nomeArquivo() + " salvo.", 100); });
$("compartilhar").addEventListener("click", async () => {
  if (!siteAtual) return;
  const f = new File([siteAtual.html], nomeArquivo(), { type: "text/html" });
  try { if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: siteAtual.titulo }); else { await navigator.clipboard.writeText(siteAtual.html); status("Código copiado.", 100); } } catch (e) {}
});

/* ---------------- ajustes ---------------- */
function abrirAjustes() {
  $("kGemini").value = chaves.gemini; $("kGroq").value = chaves.groq; $("kOpenrouter").value = chaves.openrouter;
  $("pcUrl").value = ler("pc", ""); $("ritmo").value = ler("ritmo", 1.05); $("urlSiri").textContent = location.href.split("#")[0] + "#ouvir";
  desenharMems(); carregarVozes(); $("dlg").showModal();
}
function desenharMems() {
  const box = $("listaMem"); box.textContent = "";
  if (!memorias.length) { const p = document.createElement("p"); p.textContent = "Ainda nada. Diga, por exemplo: “lembra que meu jogo se chama Aetherfall”."; box.append(p); return; }
  memorias.forEach((m, i) => { const d = document.createElement("div"), s = document.createElement("span"), b = document.createElement("button"); d.className = "mem"; s.textContent = m.t; b.textContent = "✕"; b.setAttribute("aria-label", "Esquecer " + m.t); b.onclick = () => { memorias.splice(i, 1); guardar("memorias", memorias); desenharMems(); }; d.append(s, b); box.append(d); });
}
async function testar(nome, fn) {
  const st = $("st" + nome[0].toUpperCase() + nome.slice(1));
  if (!chaves[nome]) { st.textContent = ""; return; }
  st.className = "st"; st.textContent = "testando…";
  try { await fn(); st.className = "st ok"; st.textContent = "funcionando"; bloqueado[nome] = false; }
  catch (e) { st.className = "st erro"; st.textContent = e instanceof TypeError ? "o iPhone bloqueou a conexão" : e.status === 401 || e.status === 400 || e.status === 403 ? "chave recusada" : e.status === 429 ? "limite do momento, tente depois" : "não respondeu"; }
}
$("salvarChaves").addEventListener("click", async () => {
  chaves = { gemini: $("kGemini").value.trim(), groq: $("kGroq").value.trim(), openrouter: $("kOpenrouter").value.trim() };
  guardar("chaves", chaves); for (const k in modelos) delete modelos[k]; mudar("idle");
  await Promise.all([
    testar("gemini", () => viaGemini("Responda só: ok", [{ role: "user", content: "ok?" }], "chat", null, 20)),
    testar("groq", async () => { const ms = await modelosGroq(); await viaOpenAI("groq", "https://api.groq.com/openai/v1", chaves.groq, ms.rapido, "Responda só: ok", [{ role: "user", content: "ok?" }], null, 20, "chat"); }),
    testar("openrouter", async () => { const ms = await modelosOpenrouter(); await viaOpenAI("openrouter", "https://openrouter.ai/api/v1", chaves.openrouter, ms.rapido, "Responda só: ok", [{ role: "user", content: "ok?" }], null, 20, "chat"); })]);
});
$("vozSel").addEventListener("change", () => guardar("voz", $("vozSel").value));
$("ritmo").addEventListener("change", () => guardar("ritmo", +$("ritmo").value));
$("testarVoz").addEventListener("click", () => { const era = vozOn; vozOn = true; falar("Às suas ordens, Senhor Alves."); vozOn = era; });
$("pcUrl").addEventListener("change", () => { const v = $("pcUrl").value.trim(); if (!v || /^https:\/\//.test(v)) guardar("pc", v); else $("pcUrl").value = ler("pc", ""); });
$("abrirPc").addEventListener("click", e => { const u = ler("pc", ""); if (!/^https:\/\//.test(u)) { e.preventDefault(); $("pcUrl").focus(); } else e.currentTarget.href = u; });
$("exportar").addEventListener("click", () => {
  const dados = JSON.stringify({ app: "jarvis", versao: 1, memorias, historico, quando: new Date().toISOString() }, null, 1);
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([dados], { type: "application/json" })); a.download = "jarvis-backup.json"; a.click();
});
$("importar").addEventListener("change", async () => {
  const f = $("importar").files[0]; $("importar").value = ""; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (d.app !== "jarvis" || !Array.isArray(d.memorias)) throw 0; memorias = d.memorias.filter(m => m && typeof m.t === "string").map(m => ({ t: m.t.slice(0, 300), quando: +m.quando || Date.now() })); guardar("memorias", memorias); desenharMems(); } catch (e) { alert("Esse arquivo não é um backup do Jarvis."); }
});
$("limparConversa").addEventListener("click", () => { historico = []; guardar("historico", historico); log.textContent = ""; saudar(); });
$("ajustesBtn").addEventListener("click", abrirAjustes);
$("fechar").addEventListener("click", () => $("dlg").close());

/* ---------------- controles ---------------- */
$("f").addEventListener("submit", e => { e.preventDefault(); enviar(q.value); });
q.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviar(q.value); } });
q.addEventListener("input", () => { q.style.height = "auto"; q.style.height = Math.min(q.scrollHeight, innerHeight * 0.3) + "px"; });
$("mic").addEventListener("click", ouvir);
$("chips").addEventListener("click", e => { const b = e.target.closest("button"); if (b) enviar(b.dataset.q); });
$("vozBtn").setAttribute("aria-pressed", vozOn);
$("vozBtn").addEventListener("click", () => { vozOn = !vozOn; guardar("vozOn", vozOn); $("vozBtn").setAttribute("aria-pressed", vozOn); if (!vozOn) calar(); else falar("Voz ligada."); });
$("maos").addEventListener("click", () => {
  maosLivres = !maosLivres; $("maos").setAttribute("aria-pressed", maosLivres);
  msg(maosLivres ? "Conversa sem as mãos ligada: depois de cada resposta eu volto a ouvir. Diga “pode parar” para encerrar." : "Conversa sem as mãos desligada.", "sis");
  if (maosLivres && estado === "idle") ouvir();
});
$("toqueBtn").addEventListener("click", () => { $("toque").hidden = true; ouvir(); });

/* rotas: #conversa, #sites, #ouvir (Siri), #pc */
function rota() {
  const h = location.hash.slice(1);
  if (h === "sites") abrirAba("sites");
  else if (h === "conversa") abrirAba("conversa");
  else if (h === "ouvir") { abrirAba("conversa"); $("toque").hidden = false; }
  else if (h === "pc") { const u = ler("pc", ""); if (/^https:\/\//.test(u)) location.href = u; else abrirAjustes(); }
}
addEventListener("hashchange", rota);

function saudar() {
  const h = new Date().getHours(), oi = h < 5 || h >= 18 ? "Boa noite" : h < 12 ? "Bom dia" : "Boa tarde";
  msg(temCerebro() ? `${oi}, Senhor Alves. Pode falar ou digitar; também vejo pela câmera e crio sites.` : `${oi}, Senhor Alves. Para eu pensar de graça e sem gastar o Claude, toque na engrenagem e cole uma chave do Gemini ou da Groq.`, "ele");
}
for (let i = Math.max(0, historico.length - 8); i < historico.length; i++) msg(historico[i].content, historico[i].role === "user" ? "eu" : "ele");
if (!historico.length) saudar();
mudar("idle"); carregarSites(); rota();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
window.__jarvis = { enviar: t => enviar(t), get maos() { return maosLivres; } };
}
