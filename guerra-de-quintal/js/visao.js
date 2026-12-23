/* Visão: acha a pessoa que está na mira, descobre em que parte do corpo a mira está
   e lê a cor da camiseta pra saber quem é. Tudo roda no aparelho; nenhuma imagem sai dele. */
const Visao = {
  video: null, fluxo: null, modelo: null, pronto: false, rodando: false,
  pose: null,          // {k:[[x,y,conf]x17], t, S, H, T, cab:[x,y,r], dist, conf}
  fps: 0, passo: 0, alvoRecorte: null, semNada: 0, assinatura: null, tAssinatura: 0,
  escalas: [1, .5, 1.6, .28, .72],

  async carregar(aoAndar = () => {}) {
    if (this.pronto) return; if (this.carregando) return this.carregando;
    return this.carregando = (async () => {
      const arqs = ['libs/tf.min.js', 'libs/movenet-1.js', 'libs/movenet-2.js'];
      for (let i = 0; i < arqs.length; i++) { aoAndar(i / 4); await carregarScript(arqs[i]); }
      aoAndar(.75);
      const { json, pesos } = self.MOVENET, partes = pesos.map(p => { const s = atob(p), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; });
      const tudo = new Uint8Array(partes.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of partes) { tudo.set(p, o); o += p.length; }
      self.MOVENET = null;
      try { await tf.setBackend('webgl'); } catch (e) { await tf.setBackend('cpu'); }
      await tf.ready();
      this.modelo = await tf.loadGraphModel({ load: async () => ({ format: json.format, modelTopology: json.modelTopology, signature: json.signature, weightSpecs: json.weightsManifest[0].weights, weightData: tudo.buffer }) });
      this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = 192; this.cx = this.cv.getContext('2d', { willReadFrequently: false });
      this.cc = document.createElement('canvas'); this.cc.width = this.cc.height = 16; this.ccx = this.cc.getContext('2d', { willReadFrequently: true });
      this.cx.fillRect(0, 0, 192, 192); await this.inferir(); // aquece os shaders
      this.pronto = true; aoAndar(1);
    })().catch(e => { this.carregando = null; throw e; });
  },

  async ligarCamera(video) {
    this.video = video;
    if (this.fluxo && this.fluxo.active) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('sem-camera');
    this.fluxo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
    video.srcObject = this.fluxo; video.muted = true; video.playsInline = true;
    await video.play().catch(() => {});
    if (!video.videoWidth) await new Promise(r => { video.onloadedmetadata = r; setTimeout(r, 4000); });
  },
  desligarCamera() { if (this.fluxo) this.fluxo.getTracks().forEach(t => t.stop()); this.fluxo = null; if (this.video) this.video.srcObject = null; this.pose = null; },
  temCamera() { return !!(this.fluxo && this.fluxo.active && this.video && this.video.videoWidth); },

  async inferir() {
    const saida = tf.tidy(() => this.modelo.execute(tf.expandDims(tf.browser.fromPixels(this.cv), 0)));
    const d = await saida.data(); saida.dispose(); return d;
  },

  async iniciar() {
    if (this.rodando) return; this.rodando = true; let t0 = performance.now(), n = 0;
    while (this.rodando) {
      if (this.pronto && this.temCamera() && !document.hidden) {
        try { await this.olhar(); } catch (e) { console.warn('visão', e); await new Promise(r => setTimeout(r, 500)); }
        n++; const t = performance.now(); if (t - t0 > 1000) { this.fps = n * 1000 / (t - t0); n = 0; t0 = t; }
      } else await new Promise(r => setTimeout(r, 120));
      await new Promise(r => requestAnimationFrame(r));
    }
  },
  parar() { this.rodando = false; this.pose = null; },

  /* um olhar: recorta um quadrado do vídeo e procura uma pessoa ali */
  async olhar() {
    const v = this.video, W = v.videoWidth, H = v.videoHeight, min = Math.min(W, H); let r = this.alvoRecorte;
    if (!r) r = { x: W / 2, y: H / 2, s: min * this.escalas[this.passo++ % this.escalas.length], busca: true };
    const tq = performance.now(); // hora em que a imagem foi vista, antes da conta
    this.cx.fillStyle = '#000'; this.cx.fillRect(0, 0, 192, 192);
    this.cx.drawImage(v, r.x - r.s / 2, r.y - r.s / 2, r.s, r.s, 0, 0, 192, 192);
    const d = await this.inferir(), k = [];
    for (let i = 0; i < 17; i++) k.push([r.x - r.s / 2 + d[i * 3 + 1] * r.s, r.y - r.s / 2 + d[i * 3] * r.s, d[i * 3 + 2]]);
    const p = montarPose(k), t = performance.now();
    if (!p) { if (!r.busca && ++this.semNada > 2) { this.alvoRecorte = null; this.assinatura = null; } if (this.pose && t - this.pose.t > Math.max(450, this.validade())) this.pose = null; return; }
    this.semNada = 0;
    /* a mira saiu de cima dessa pessoa: volta a procurar no centro, pode ter outra ali */
    const longe = Math.hypot(p.centro[0] - W / 2, p.centro[1] - H / 2) > p.T * 1.9;
    p.t = tq; p.nova = !this.pose || Math.hypot(p.centro[0] - this.pose.centro[0], p.centro[1] - this.pose.centro[1]) > p.T * 1.2;
    p.dist = limita(.5 * .8 * Math.max(W, H) / p.T, .5, 40); // tronco de ~50 cm, abertura típica de celular
    p.v = [0, 0]; const ant = this.pose, dq = ant ? tq - ant.t : 0; if (!p.nova && dq > 8 && dq < 320) for (const i of [0, 1]) p.v[i] = ant.v[i] * .45 + (p.centro[i] - ant.centro[i]) / dq * .55;
    this.pose = p; if (p.nova) this.assinatura = null;
    if (t - this.tAssinatura > 140) { this.tAssinatura = t; const a = this.lerCamiseta(p); if (a) { this.assinatura = this.assinatura ? this.assinatura.map((x, i) => x * .7 + a.sig[i] * .3) : a.sig; this.corLida = a.cor; } }
    this.alvoRecorte = longe ? null : { x: p.caixa[0], y: p.caixa[1], s: limita(p.caixa[2] * 1.3, 90, min * 1.9) };
  },

  /* por quanto tempo uma leitura ainda vale: mais em aparelho lento */
  validade() { return limita(1900 / (this.fps || 5), 380, 1700); },

  lerCamiseta(p) {
    const xs = [p.k[5], p.k[6], p.k[11], p.k[12]].filter(c => c[2] > .2).map(c => c[0]); if (xs.length < 2) return null;
    let x0 = Math.min(...xs), x1 = Math.max(...xs), m = (x0 + x1) / 2, l = Math.max((x1 - x0) * .55, p.T * .22);
    return this.lerArea(m - l / 2, p.S[1] + p.T * .16, l, p.T * .6);
  },
  lerArea(x, y, l, a) {
    this.ccx.drawImage(this.video, x, y, l, a, 0, 0, 16, 16);
    return assinar(this.ccx.getImageData(0, 0, 16, 16).data);
  },
};

/* transforma os 17 pontos do corpo em algo que dá pra acertar; null se não parece gente */
function montarPose(k) {
  const c = i => k[i][2], meio = (a, b) => [(k[a][0] + k[b][0]) / 2, (k[a][1] + k[b][1]) / 2], ombros = (c(5) + c(6)) / 2, quadril = (c(11) + c(12)) / 2, rosto = Math.max(c(0), c(1), c(2), c(3), c(4));
  const bons = k.filter(p => p[2] > .3).length, corpo = (ombros + quadril) / 2;
  if (!((corpo > .36 && bons >= 6) || (ombros > .45 && rosto > .45 && bons >= 5))) return null;
  const S = meio(5, 6), lo = Math.hypot(k[5][0] - k[6][0], k[5][1] - k[6][1]); let H = meio(11, 12), T = Math.hypot(H[0] - S[0], H[1] - S[1]);
  if (quadril < .25) { T = Math.max(lo * 1.35, 8); H = [S[0], S[1] + T]; }
  if (T < 8) return null;
  const cara = [0, 1, 2, 3, 4].filter(i => c(i) > .25), u = [(S[0] - H[0]) / T, (S[1] - H[1]) / T];
  const cab = cara.length ? [cara.reduce((s, i) => s + k[i][0], 0) / cara.length, cara.reduce((s, i) => s + k[i][1], 0) / cara.length, T * .3] : [S[0] + u[0] * T * .45, S[1] + u[1] * T * .45, T * .28];
  const vis = k.filter(p => p[2] > .22), xs = vis.map(p => p[0]), ys = vis.map(p => p[1]).concat(cab[1] - cab[2]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { k, S, H, T, cab, conf: corpo, centro: [(S[0] + H[0]) / 2, (S[1] + H[1]) / 2], caixa: [(x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0, y1 - y0, T * 1.6)], topo: cab[1] - cab[2] * 1.25 };
}

/* a pessoa anda enquanto a conta é feita: leva a leitura pra onde ela deve estar agora */
function adiantar(p, t) {
  const d = limita(t - p.t, 0, 170), lim = p.T * .8, dx = limita(p.v[0] * d, -lim, lim), dy = limita(p.v[1] * d, -lim, lim); if (Math.abs(dx) + Math.abs(dy) < 1.5) return p;
  const m = q => [q[0] + dx, q[1] + dy, q[2]]; return { ...p, k: p.k.map(m), S: m(p.S), H: m(p.H), cab: m(p.cab), centro: m(p.centro), caixa: m(p.caixa), topo: p.topo + dy };
}

/* em que parte do corpo o ponto (x,y) do vídeo está? folga = ajuda de mira */
function parteAtingida(p, x, y, folga = 1) {
  const seg = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, t = q ? limita(((x - a[0]) * dx + (y - a[1]) * dy) / q, 0, 1) : 0; return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
  if (Math.hypot(x - p.cab[0], (y - p.cab[1]) * .85) < p.cab[2] * (.85 + .15 * folga)) return 'cabeca';
  const k = p.k, T = p.T, larg = Math.max(Math.hypot(k[5][0] - k[6][0], k[5][1] - k[6][1]) * .5, T * .2);
  if (seg(p.S, p.H) < larg + T * .1 * folga) return 'tronco';
  const osso = (a, b, g) => k[a][2] > .25 && k[b][2] > .25 && seg(k[a], k[b]) < T * g * (.6 + .4 * folga);
  if (osso(5, 7, .17) || osso(7, 9, .16) || osso(6, 8, .17) || osso(8, 10, .16)) return 'braco';
  if (osso(11, 13, .22) || osso(13, 15, .19) || osso(12, 14, .22) || osso(14, 16, .19)) return 'perna';
  return null;
}

/* assinatura da cor: 12 tons + escuro/médio/claro, com pesos suaves pra aguentar mudança de luz */
function assinar(d) {
  const s = new Array(15).fill(0); let r = 0, g = 0, b = 0, n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    const R = d[i], G = d[i + 1], B = d[i + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B), c = mx - mn; r += R; g += G; b += B;
    const cor = limita((c - 16) / 40, 0, 1) * limita((c / (mx + 1) - .14) / .2, 0, 1);
    if (cor > 0) { let h = mx === R ? ((G - B) / c + 6) % 6 : mx === G ? (B - R) / c + 2 : (R - G) / c + 4; h *= 2; const a = Math.floor(h), f = h - a; s[a % 12] += cor * (1 - f); s[(a + 1) % 12] += cor * f; }
    if (cor < 1) { const L = (.3 * R + .59 * G + .11 * B) / 127.5, w = 1 - cor; if (L < 1) { s[12] += w * (1 - L); s[13] += w * L; } else { s[13] += w * (2 - L); s[14] += w * (L - 1); } }
  }
  const hx = v => Math.round(v / n).toString(16).padStart(2, '0');
  return { sig: s.map(v => +(v / n).toFixed(3)), cor: '#' + hx(r) + hx(g) + hx(b) };
}
/* 0 = nada a ver, 1 = igual */
function parecidas(a, b) {
  if (!a || !b) return 0; const borra = s => s.map((v, i) => i < 12 ? v * .6 + (s[(i + 1) % 12] + s[(i + 11) % 12]) * .2 : v), A = borra(a), B = borra(b);
  return A.reduce((t, v, i) => t + Math.sqrt(Math.max(0, v) * Math.max(0, B[i])), 0);
}

const _scripts = {};
function carregarScript(src) {
  return _scripts[src] || (_scripts[src] = new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete _scripts[src]; erro(new Error('não baixou ' + src)); }; document.head.append(s); }));
}
