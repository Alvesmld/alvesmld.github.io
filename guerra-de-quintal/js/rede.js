/* Salas em tempo real, sem servidor próprio.
   Cada celular é dono do seu estado (vida, placar, efeitos) e publica ele inteiro.
   Os eventos (acertei fulano, caí, usei habilidade) vão numa listinha numerada dentro do
   estado: se uma mensagem se perder, a próxima ainda traz o evento.

   Dois caminhos: dentro do Claude usa a sala da própria página; fora dele, corretores MQTT
   públicos por WebSocket seguro, com as mensagens cifradas com o código da sala. */

/* ---- cliente MQTT 3.1.1 mínimo (QoS 0) ---- */
class MiniMqtt {
  constructor(url, topico, filtro, testamento, aoMsg, aoStatus) {
    Object.assign(this, { url, topico, filtro, testamento, aoMsg, aoStatus, vivo: true, ok: false, espera: 800 });
    this.abrir();
  }
  static txt(s) { const b = new TextEncoder().encode(s); return [b.length >> 8, b.length & 255, ...b]; }
  static pacote(tipo, corpo) {
    const tam = []; let n = corpo.length; do { let d = n % 128; n = n / 128 | 0; if (n) d |= 128; tam.push(d); } while (n);
    const p = new Uint8Array(1 + tam.length + corpo.length); p[0] = tipo; p.set(tam, 1); p.set(corpo, 1 + tam.length); return p;
  }
  abrir() {
    if (!this.vivo) return; let ws;
    try { ws = new WebSocket(this.url, 'mqtt'); } catch (e) { return this.refazer(); }
    this.ws = ws; ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0);
    const limite = setTimeout(() => { if (!this.ok) ws.close(); }, 9000);
    ws.onopen = () => {
      const t = MiniMqtt.txt, w = this.testamento, id = 'gdq' + Math.random().toString(36).slice(2, 12);
      ws.send(MiniMqtt.pacote(0x10, [...t('MQTT'), 4, 0x06, 0, 30, ...t(id), ...t(this.topico), w.length >> 8, w.length & 255, ...w]));
    };
    ws.onmessage = e => {
      const novo = new Uint8Array(e.data), b = new Uint8Array(this.buf.length + novo.length); b.set(this.buf); b.set(novo, this.buf.length);
      let i = 0;
      while (i + 2 <= b.length) {
        let j = i + 1, tam = 0, mul = 1, d; do { if (j >= b.length) { d = -1; break; } d = b[j++]; tam += (d & 127) * mul; mul *= 128; } while (d & 128);
        if (d < 0 || j + tam > b.length) break;
        this.pacote(b[i], b.subarray(j, j + tam)); i = j + tam;
      }
      this.buf = b.slice(i);
    };
    ws.onclose = () => { clearTimeout(limite); clearInterval(this.ping); const era = this.ok; this.ok = false; if (era) this.aoStatus(); this.refazer(); };
    ws.onerror = () => {};
  }
  pacote(cab, c) {
    const tipo = cab >> 4;
    if (tipo === 2 && c[1] === 0) {
      this.ws.send(MiniMqtt.pacote(0x82, [0, 1, ...MiniMqtt.txt(this.filtro), 0]));
      this.ok = true; this.espera = 800; this.ping = setInterval(() => { try { this.ws.send(new Uint8Array([0xC0, 0])); } catch (e) {} }, 20000); this.aoStatus();
    } else if (tipo === 3) {
      const n = c[0] << 8 | c[1], q = cab >> 1 & 3; this.aoMsg(c.slice(2 + n + (q ? 2 : 0)));
    }
  }
  refazer() { if (this.vivo) setTimeout(() => this.abrir(), this.espera = Math.min(this.espera * 1.7, 12000)); }
  enviar(bytes) {
    if (!this.ok || this.ws.readyState !== 1 || this.ws.bufferedAmount > 60000) return;
    const t = MiniMqtt.txt(this.topico), c = new Uint8Array(t.length + bytes.length); c.set(t); c.set(bytes, t.length); this.ws.send(MiniMqtt.pacote(0x30, c));
  }
  fechar() { this.vivo = false; clearInterval(this.ping); try { this.ws.send(new Uint8Array([0xE0, 0])); this.ws.close(); } catch (e) {} }
}

const CORRETORES = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt']; // os dois ao mesmo tempo: se um cair, o outro segura

async function caminhoMqtt(sala, id, aoReceber, aoStatus) {
  if (!self.crypto || !crypto.subtle) throw new Error('https');
  const enc = new TextEncoder(), dec = new TextDecoder();
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('guerra-de-quintal/sala/' + sala)));
  const base = 'gdq1/' + [...h.slice(0, 9)].map(x => x.toString(16).padStart(2, '0')).join('');
  const chave = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode('guerra-de-quintal/chave/' + sala)), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const cifrar = async o => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, enc.encode(JSON.stringify(o)))); const r = new Uint8Array(12 + c.length); r.set(iv); r.set(c, 12); return r; };
  const abrir = async b => { try { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, chave, b.slice(12)))); } catch (e) { return null; } };
  const adeus = await cifrar({ id, tchau: 1 });
  const outro = new URLSearchParams(location.search).get('rede'); // ?rede=wss://meu-servidor/mqtt usa um corretor seu
  const urls = outro ? outro.split(',') : CORRETORES;
  let fila = Promise.resolve();
  const cs = urls.map(u => new MiniMqtt(u, `${base}/${id}`, `${base}/+`, adeus, b => { fila = fila.then(async () => { const o = await abrir(b); if (o) aoReceber(o); }); }, () => aoStatus(cs.some(c => c.ok))));
  return {
    tipo: 'mqtt', pulso: 900,
    async enviar(o) { const b = await cifrar(o); cs.forEach(c => c.enviar(b)); },
    async fechar() { cs.forEach(c => c.enviar(adeus)); setTimeout(() => cs.forEach(c => c.fechar()), 150); },
  };
}

async function caminhoClaude(sala, id, aoReceber, aoStatus) {
  const room = await Promise.race([self.claude.use('room'), new Promise(r => setTimeout(r, 12000, null))]);
  if (!room) throw new Error('sem-sala');
  const r = await room.join('gdq-' + sala.toLowerCase());
  const ids = new Map(); // peer da plataforma -> id do jogo
  r.onPeers(({ joined, updated, left }) => {
    for (const p of [...joined, ...updated]) { const s = p.presence && p.presence.s; if (!p.sameTab && s && typeof s === 'object') { ids.set(p.peer, s.id); aoReceber(s); } }
    for (const p of left) if (ids.has(p.peer)) { aoReceber({ id: ids.get(p.peer), tchau: 1 }); ids.delete(p.peer); }
  }, () => aoStatus(false));
  r.onConnection(ok => aoStatus(ok), () => aoStatus(false));
  return { tipo: 'claude', pulso: 2500, enviar: o => r.presence({ s: o }).catch(() => {}), fechar: () => r.leave().catch(() => {}) };
}

/* ---- sala ---- */
class Sala {
  /* eu: objeto vivo com o meu estado; aoEvento(de, ev); aoMudar() quando a lista de gente muda */
  constructor(codigo, eu, { aoEvento, aoMudar, aoEstado, aoStatus }) {
    Object.assign(this, { codigo, eu, aoEvento, aoMudar, aoEstado, aoStatus, pares: new Map(), seq: 0, ev: [], q: 0, ligada: false, ultimo: 0 });
  }
  async entrar() {
    const via = self.claude && self.claude.use ? caminhoClaude : caminhoMqtt;
    this.via = await via(this.codigo, this.eu.id, o => this.receber(o), ok => { this.ligada = ok; this.aoStatus(ok); if (ok) this.publicar(true); });
    this.relogio = setInterval(() => {
      if (Date.now() - this.ultimo > this.via.pulso) this.publicar(true);
      if (this.via.tipo === 'mqtt') for (const [id, p] of this.pares) if (Date.now() - p._visto > 9000) this.tirar(id);
    }, 300);
    this.publicar(true);
  }
  /* junta várias mudanças seguidas num envio só */
  publicar(ja) {
    if (!this.via || this.mudo) return; clearTimeout(this.agendado); this.agendado = null;
    const falta = 60 - (Date.now() - this.ultimo);
    if (!ja && falta > 0) { this.agendado = setTimeout(() => this.publicar(true), falta); return; }
    this.ultimo = Date.now(); this.via.enviar({ ...this.eu, m: this.partida ? this.partida() : null, q: ++this.q, ev: this.ev });
  }
  emitir(ev) { this.ev = [...this.ev.slice(-9), { ...ev, i: ++this.seq }]; this.publicar(true); }
  receber(o) {
    if (!o || typeof o.id !== 'string' || o.id === this.eu.id || o.id.length > 24) return;
    const p = this.pares.get(o.id);
    if (o.tchau) { if (p) { if (this.via && this.via.tipo === 'claude') this.tirar(o.id); else p._visto = Math.min(p._visto, Date.now() - 6500); } return; }
    if (p && o.q <= p.q) { return; }
    if (!p && this.pares.size >= 23) return;
    const evs = Array.isArray(o.ev) ? o.ev : [], topo = evs.reduce((m, e) => Math.max(m, e.i | 0), 0);
    const n = {
      id: o.id, n: String(o.n || 'Sem nome').slice(0, 14), tm: o.tm ? 1 : 0, cl: CLASSES.some(c => c.id === o.cl) ? o.cl : 'muralha',
      sig: Array.isArray(o.sig) && o.sig.length === 15 ? o.sig.map(Number) : null, cor: /^#[0-9a-f]{6}$/i.test(o.cor) ? o.cor : null,
      hp: limita(+o.hp || 0, 0, VIDA_MAX), es: limita(+o.es || 0, 0, 600), nv: limita(o.nv | 0, 1, 99), ow: o.ow | 0, pw: limita(+o.pw || 0, 0, 99999), viv: o.viv ? 1 : 0, k: o.k | 0, d: o.d | 0,
      st: Array.isArray(o.st) ? o.st.slice(0, 5).map(x => x | 0) : [0, 0, 0, 0, 0], inv: o.inv ? 1 : 0, pro: o.pro ? 1 : 0,
      mira: typeof o.mira === 'string' ? o.mira : null, h: o.h ? 1 : 0, jt: +o.jt || 0, q: +o.q || 0, _visto: Date.now(), _seq: p ? Math.max(p._seq, topo) : topo,
    };
    this.pares.set(o.id, n);
    if (!p) this.publicar(); // gente nova: já se apresenta
    if (o.m && typeof o.m === 'object') this.aoEstado(o.m);
    if (p) for (const e of evs) if ((e.i | 0) > p._seq) this.aoEvento(n, e);
    if (!p || ['n', 'tm', 'cl', 'cor', 'h', 'viv', 'k', 'nv'].some(c => p[c] !== n[c])) this.aoMudar(!p ? 'entrou' : 'mudou', n);
  }
  tirar(id) { const p = this.pares.get(id); if (p) { this.pares.delete(id); this.aoMudar('saiu', p); } }
  todos() { return [this.eu, ...this.pares.values()]; }
  dono() { return this.todos().sort((a, b) => (b.h - a.h) || (a.jt - b.jt) || (a.id < b.id ? -1 : 1))[0]; }
  sair() { clearInterval(this.relogio); clearTimeout(this.agendado); if (this.via) this.via.fechar(); this.via = null; }
}

const novoCodigo = () => Array.from({ length: 5 }, () => sorteia('ABCDEFGHJKLMNPQRSTUVWXYZ23456789')).join('');
