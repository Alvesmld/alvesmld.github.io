/* Sons feitos na hora com WebAudio: nenhum arquivo de áudio pra baixar. */
const Som = {
  ctx: null, saida: null, ruido: null, mudo: false, voz: null,

  ligar() { // precisa vir de um toque
    try {
      if (!this.ctx) {
        this.ctx = new (self.AudioContext || self.webkitAudioContext)();
        const comp = this.ctx.createDynamicsCompressor();
        this.saida = this.ctx.createGain(); this.saida.gain.value = this.mudo ? 0 : .8;
        this.saida.connect(comp); comp.connect(this.ctx.destination);
        const n = this.ctx.sampleRate; this.ruido = this.ctx.createBuffer(1, n, n);
        const d = this.ruido.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      }
      this.ctx.resume();
      if (self.speechSynthesis) { this.acharVoz(); speechSynthesis.onvoiceschanged = () => this.acharVoz(); }
    } catch (e) { this.ctx = null; }
  },
  acharVoz() { try { this.voz = speechSynthesis.getVoices().find(v => /^pt[-_]BR/i.test(v.lang)) || null; } catch (e) {} },
  silenciar(m) { this.mudo = m; if (this.saida) this.saida.gain.value = m ? 0 : .8; if (m) try { speechSynthesis.cancel(); } catch (e) {} },

  tom(f0, f1, dur, { tipo = 'square', vol = .25, em = 0 } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + em, o = c.createOscillator(), g = c.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(this.saida); o.start(t); o.stop(t + dur + .02);
  },
  chiado(dur, freq, { vol = .3, em = 0, q = 1, tipo = 'bandpass', ate = freq } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + em, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.ruido; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.saida); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  },

  tiro(arma) {
    if (arma === 'pipoca') { this.tom(720, 180, .09, { vol: .22 }); this.chiado(.06, 2400, { vol: .35 }); }
    else if (arma === 'vespa') { this.tom(420, 260, .05, { tipo: 'sawtooth', vol: .16 }); this.chiado(.035, 3600, { vol: .22 }); }
    else if (arma === 'trovao') { this.tom(170, 40, .32, { tipo: 'sawtooth', vol: .4 }); this.chiado(.3, 900, { vol: .7, ate: 160, tipo: 'lowpass' }); }
    else if (arma === 'mangueira') this.chiado(.09, 1500 + Math.random() * 900, { vol: .2, ate: 700, q: .7 });
    else if (arma === 'mangazuca') { this.tom(120, 60, .3, { tipo: 'triangle', vol: .6 }); this.chiado(.25, 420, { vol: .6, ate: 1600 }); }
    else { this.tom(1900, 240, .22, { tipo: 'triangle', vol: .35 }); this.chiado(.16, 5200, { vol: .4, ate: 900 }); }
  },
  acerto(cabeca) { this.tom(cabeca ? 1500 : 980, cabeca ? 2100 : 1050, .07, { tipo: 'triangle', vol: .4 }); if (cabeca) this.tom(2300, 2350, .22, { tipo: 'sine', vol: .28, em: .06 }); },
  aliado() { this.tom(240, 200, .1, { tipo: 'sine', vol: .3 }); },
  seco() { this.chiado(.03, 1800, { vol: .3 }); },
  recarga(ms) { const s = ms / 1000; this.chiado(.05, 1400, { vol: .3 }); this.chiado(.04, 2600, { vol: .3, em: s * .55 }); this.tom(300, 620, .07, { em: s - .08, vol: .16 }); },
  dano() { this.tom(190, 70, .16, { tipo: 'sawtooth', vol: .4 }); this.chiado(.08, 500, { vol: .4 }); },
  caiu() { [440, 370, 294, 196].forEach((f, i) => this.tom(f, f * .9, .2, { em: i * .13, vol: .25 })); },
  voltou() { [330, 440, 660].forEach((f, i) => this.tom(f, f, .12, { em: i * .08, tipo: 'triangle', vol: .3 })); },
  habilidade() { this.tom(300, 900, .22, { tipo: 'triangle', vol: .3 }); },
  ult() { [262, 392, 523, 784].forEach((f, i) => this.tom(f, f * 1.02, .28, { em: i * .07, tipo: 'sawtooth', vol: .16 })); },
  bip(ultimo) { this.tom(ultimo ? 1040 : 520, ultimo ? 1040 : 520, ultimo ? .4 : .13, { tipo: 'square', vol: .2 }); },
  derrubou() { this.tom(660, 660, .09, { vol: .2 }); this.tom(990, 990, .16, { em: .09, vol: .2 }); },
  splat() { this.chiado(.22, 700, { vol: .7, ate: 200, tipo: 'lowpass' }); },
  fim(ganhou) { (ganhou ? [523, 659, 784, 1047, 784, 1047] : [392, 370, 349, 262]).forEach((f, i) => this.tom(f, f, .24, { em: i * .14, tipo: 'triangle', vol: .3 })); },
  chinelo() { this.chiado(.16, 500, { vol: .5, ate: 2600, q: 2 }); },
  paf() { this.chiado(.05, 1900, { vol: 1, tipo: 'lowpass', ate: 500 }); this.tom(230, 90, .09, { tipo: 'triangle', vol: .6 }); },
  caixa() { [784, 988, 1175].forEach((f, i) => this.tom(f, f, .12, { em: i * .1, tipo: 'sine', vol: .25 })); },
  premio(bom) { (bom ? [523, 659, 784, 1047, 1319] : [494, 415, 330, 247]).forEach((f, i) => this.tom(f, f, .14, { em: i * .06, tipo: 'triangle', vol: .3 })); },
  recado() { this.tom(620, 880, .09, { tipo: 'sine', vol: .25 }); },

  /* trilha: um baião de fundo. ritmo(0) para; ritmo mais alto acelera */
  ritmo(bpm) {
    if (!this.ctx || !bpm) { clearInterval(this.trilha); this.trilha = null; this.bpm = 0; return; }
    this.bpm = bpm; if (this.trilha) return; if (!this.bus) { this.bus = this.ctx.createGain(); this.bus.gain.value = .34; this.bus.connect(this.saida); }
    this.passo = 0; this.prox = this.ctx.currentTime + .08; this.trilha = setInterval(() => this.compor(), 60);
  },
  nota(f0, f1, dur, vol, tipo, t) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + dur + .02); },
  ferro(t, vol, dur) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; f.type = 'highpass'; f.frequency.value = 7500; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(g); g.connect(this.bus); s.start(t, Math.random() * .5); s.stop(t + dur + .02); },
  compor() {
    const c = this.ctx; if (c.state !== 'running') { this.prox = c.currentTime + .08; return; } if (this.prox < c.currentTime) this.prox = c.currentTime + .02;
    const baixo = [98, 98, 131, 110], mel = [0, 4, 7, 10, 9, 7, 4, 2, 0, 2, 4, 7, 6, 4, 2, 0];
    while (this.prox < c.currentTime + .16) {
      const p = this.passo++, s = p % 8, comp = (p / 8 | 0) % 4, raiz = baixo[comp], t = this.prox;
      if (s === 0 || s === 3) this.nota(s ? 120 : 150, 45, .16, s ? .5 : .8, 'sine', t); if (s === 6) this.nota(260, 150, .06, .35, 'triangle', t);
      this.ferro(t, s % 4 === 2 ? .3 : .11, s % 4 === 2 ? .13 : .03); if (s === 0 || s === 3 || s === 6) this.nota(raiz * (s === 6 ? 1.5 : 1), raiz * (s === 6 ? 1.5 : 1), .17, .4, 'triangle', t);
      if ((p % 64) >= 32 && s % 2 === 0) { const f = 392 * 2 ** (mel[(p / 2 | 0) % 16] / 12); this.nota(f, f, .12, .13, 'square', t); }
      this.prox += 60 / this.bpm / 4;
    }
  },
  pombo() { this.tom(330, 260, .12, { tipo: 'sine', vol: .2 }); this.tom(300, 240, .16, { tipo: 'sine', vol: .2, em: .13 }); },

  narrar(txt) {
    if (this.mudo || !this.voz) return;
    try { const u = new SpeechSynthesisUtterance(txt); u.voice = this.voz; u.lang = 'pt-BR'; u.rate = 1.15; u.pitch = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
  },
};
const vibrar = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
