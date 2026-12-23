/* Cena 3D: armas de brinquedo na mão, projéteis, confete, pombos-robô e o quintal
   (o quintal aparece na abertura e quando não há câmera). */
const Cena = {
  pronta: false, olhar: null, yaw0: null, pombos: [], tiros: [], arma: null, coice: 0, balanco: 0, modo: 'nada', t: 0,

  iniciar(canvas) {
    const T = self.THREE; if (!T || this.pronta) return this.pronta;
    try { this.r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return false; }
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6)); this.r.outputEncoding = T.sRGBEncoding;
    this.c = new T.Scene(); this.cam = new T.PerspectiveCamera(62, 1, .02, 120); this.c.add(this.cam);
    this.c.add(new T.HemisphereLight(0xdff3ff, 0xb98a5a, .85)); const sol = new T.DirectionalLight(0xfff1d0, .95); sol.position.set(-4, 9, 5); this.c.add(sol);
    this.mundo = new T.Group(); this.c.add(this.mundo); this.mao = new T.Group(); this.cam.add(this.mao);
    this.mats = {}; this.quintal = this.fazerQuintal(); this.mundo.add(this.quintal);
    this.fazerConfete(); this.fazerClarao();
    this.modelos = {}; for (const a of ARMAS) { const g = this['fazer_' + a.id](); g.visible = false; this.mao.add(g); this.modelos[a.id] = g; g.esc = { mangazuca: .6, mangueira: .8 }[a.id] || 1; const base = this.mat(a.cor); g.pele = base.clone(); g.original = base; g.traverse(m => { if (m.material === base) m.material = g.pele; }); }
    this.pintar(this.pintura || PINTURAS[0]); this.presente = null;
    this.alvo = new T.Quaternion(); this.pronta = true; this.tamanho(); return true;
  },
  tamanho() { if (!this.pronta) return; const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.fov = w > h ? 52 : 64; this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); },

  /* ---------- peças ---------- */
  mat(cor, o = {}) { const ch = cor + JSON.stringify(o); return this.mats[ch] || (this.mats[ch] = new THREE.MeshPhongMaterial({ color: new THREE.Color(cor).convertSRGBToLinear(), shininess: 70, specular: 0x444444, ...o })); },
  fosco(cor, o = {}) { const ch = 'f' + cor + JSON.stringify(o); return this.mats[ch] || (this.mats[ch] = new THREE.MeshLambertMaterial({ color: new THREE.Color(cor).convertSRGBToLinear(), ...o })); },
  forma(pts, r) {
    const s = new THREE.Shape(), n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], v = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, k = Math.min(b[2] ?? r, l / 2) / l; return [p[0] + dx * k, p[1] + dy * k]; }, e = v(b, a), f = v(b, c);
      i ? s.lineTo(...e) : s.moveTo(...e); s.quadraticCurveTo(b[0], b[1], ...f);
    }
    s.closePath(); return s;
  },
  placa(pts, esp, mat, z = 0, r = .02, bv = .01) { const g = new THREE.ExtrudeGeometry(this.forma(pts, r), { depth: esp, bevelEnabled: bv > 0, bevelSize: bv, bevelThickness: bv, bevelSegments: 3, curveSegments: 5 }); g.translate(0, 0, z - esp / 2); return new THREE.Mesh(g, mat); },
  cano(r1, r2, comp, mat, x, y, z = 0, seg = 20) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, comp, seg), mat); m.rotation.z = -Math.PI / 2; m.position.set(x, y, z); return m; },
  bola(r, mat, x, y, z = 0, sx = 1, sy = 1, sz = 1) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; },
  /* as armas são desenhadas de perfil, apontando pra +x, e viradas pra frente aqui */
  montar(boca, ...pecas) { const p = new THREE.Group(), g = new THREE.Group(); p.add(...pecas); p.rotation.y = Math.PI / 2; g.add(p); g.boca = new THREE.Vector3(0, boca[1], -boca[0]); g.dentro = p; return g; },

  /* Pipoca: pistola com um saquinho de pipoca em cima */
  fazer_pipoca() {
    const ver = this.mat('#e8262a'), bra = this.mat('#fff6e6'), ama = this.mat('#ffc61a'), milho = this.mat('#fff1c2', { shininess: 10 });
    const g = this.montar([.3, .035],
      this.placa([[-.17, .075], [.17, .075], [.2, .05], [.2, -.01], [.02, -.03], [-.17, -.03]], .06, ver),
      this.placa([[-.16, -.02], [-.05, -.02], [-.085, -.21], [-.2, -.21]], .05, bra), this.placa([[-.14, -.05], [-.075, -.05], [-.1, -.18], [-.17, -.18]], .066, ver, 0, .015, .004),
      this.cano(.034, .042, .1, ama, .245, .035), this.cano(.024, .024, .02, this.mat('#7a1410'), .292, .035));
    const saco = new THREE.Mesh(new THREE.CylinderGeometry(.062, .044, .1, 10), bra); saco.position.set(-.03, .135, 0); g.dentro.add(saco);
    for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(.017, .1, .006), ver), a = i / 5 * 6.283; f.position.set(-.03 + Math.cos(a) * .054, .135, Math.sin(a) * .054); f.rotation.y = -a + Math.PI / 2; g.dentro.add(f); }
    for (let i = 0; i < 15; i++) { const a = i * 2.4, r = .046 * Math.sqrt(i / 15); g.dentro.add(this.bola(.02 + (i % 3) * .004, milho, -.03 + Math.cos(a) * r, .197 + (.05 - r) * .5, Math.sin(a) * r)); }
    return g;
  },
  /* Vespa: metralhadora listrada, com asas que batem ao atirar */
  fazer_vespa() {
    const ama = this.mat('#ffc400'), pre = this.mat('#22242c'), asa = this.mat('#d6f3ff', { transparent: true, opacity: .55, side: 2, depthWrite: false });
    const g = this.montar([.42, .03], this.placa([[-.2, .08], [.2, .08], [.24, .03], [.2, -.03], [-.2, -.03]], .07, ama),
      ...[-.13, -.03, .07].map(x => this.placa([[x, .088], [x + .045, .088], [x + .045, -.038], [x, -.038]], .078, pre, 0, .008, .006)),
      this.placa([[-.17, -.02], [-.07, -.02], [-.1, -.2], [-.2, -.2]], .05, pre), this.placa([[.09, -.02], [.15, -.02], [.14, -.13], [.09, -.13]], .045, pre),
      this.cano(.026, .02, .16, pre, .31, .03), this.cano(.022, .004, .07, ama, .415, .03), this.bola(.045, pre, -.22, .035));
    const tambor = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .06, 22), ama); tambor.rotation.x = Math.PI / 2; tambor.position.set(.015, -.1, 0); g.dentro.add(tambor); const eixo = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .072, 16), pre); eixo.rotation.x = Math.PI / 2; eixo.position.copy(tambor.position); g.dentro.add(eixo); g.tambor = tambor;
    g.asas = [1, -1].map(l => { const p = new THREE.Group(), m = this.placa([[0, 0], [-.06, .05], [-.2, .07], [-.23, .03], [-.16, -.005]], .003, asa, 0, .04, 0); m.rotation.x = -Math.PI / 2 * l; p.add(m); p.position.set(.02, .085, .03 * l); g.dentro.add(p); p.l = l; return p; });
    return g;
  },
  /* Trovão: escopeta com nuvem de carga */
  fazer_trovao() {
    const rox = this.mat('#6a3df0'), nuv = this.mat('#f4f7ff', { shininess: 12 }), ama = this.mat('#ffd21f'), esc = this.mat('#2c1c66');
    return this.montar([.42, .045], this.placa([[-.2, .07], [.1, .08], [.1, -.03], [-.2, -.035]], .08, rox), this.placa([[-.17, -.02], [-.06, -.02], [-.1, -.2], [-.21, -.2]], .055, esc),
      ...[.036, -.036].flatMap(z => [this.cano(.034, .038, .32, rox, .25, .045, z), this.cano(.042, .042, .035, ama, .4, .045, z), this.cano(.026, .026, .004, esc, .42, .045, z)]),
      this.placa([[.14, .01], [.29, .01], [.27, -.045], [.16, -.045]], .1, ama, 0, .02),
      ...[[-.17, .1, 0, .055], [-.1, .125, .02, .06], [-.03, .1, -.01, .05], [-.12, .1, -.045, .045], [-.07, .1, .05, .042]].map(([x, y, z, r]) => this.bola(r, nuv, x, y, z)),
      ...[.049, -.049].map(z => this.placa([[-.02, .065], [.035, .065], [.01, .03], [.045, .03], [-.03, -.03], [-.005, .012], [-.045, .012]], .004, ama, z, .003, .002)));
  },
  /* Agulha: rifle de precisão de costura, com carretel de linha */
  fazer_agulha() {
    const ro = this.mat('#e01f7a'), aco = this.mat('#dfe7ef', { shininess: 140, specular: 0xffffff }), cr = this.mat('#fbe9d2'), esc = this.mat('#5c0f36'), vidro = this.mat('#39c6ff', { emissive: 0x0a4a66 });
    const g = this.montar([.66, .03], this.placa([[-.24, .06], [.12, .065], [.16, .03], [.1, -.02], [-.05, -.025], [-.24, -.07]], .055, cr), this.placa([[-.12, -.015], [-.03, -.015], [-.06, -.18], [-.16, -.18]], .048, ro),
      this.cano(.015, .011, .42, aco, .35, .03), this.cano(.011, .001, .11, aco, .61, .03), this.cano(.03, .03, .05, ro, .16, .03),
      this.cano(.026, .026, .17, esc, -.02, .125), this.cano(.026, .036, .04, esc, .08, .125), this.cano(.031, .026, .03, esc, -.115, .125), this.cano(.031, .031, .004, vidro, .102, .125), this.cano(.023, .023, .004, vidro, -.132, .125),
      this.placa([[-.04, .11], [.02, .11], [.03, .055], [-.05, .055]], .02, esc));
    const ca = new THREE.Group(); const mk = (r, h, m, y) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 22), m); c.position.y = y; ca.add(c); }; mk(.045, .05, ro, 0); mk(.055, .012, cr, .032); mk(.055, .012, cr, -.032); ca.rotation.x = Math.PI / 2; ca.position.set(.03, -.075, 0); g.dentro.add(ca); g.tambor = ca; return g;
  },

  /* Mangueira: esguicho de jardim com galão de água */
  fazer_mangueira() {
    const cor = this.mat('#0fb5a6'), ama = this.mat('#ffd21f'), pre = this.mat('#23343a'), agua = this.mat('#58c8ff', { transparent: true, opacity: .72 }), vrd = this.mat('#2f9e44');
    const g = this.montar([.4, .035], this.placa([[-.18, .07], [.14, .07], [.19, .035], [.14, -.025], [-.18, -.025]], .062, cor), this.placa([[-.15, -.015], [-.05, -.015], [-.08, -.2], [-.18, -.2]], .05, pre), this.placa([[-.03, -.02], [0, -.02], [-.02, -.12], [-.045, -.12]], .02, ama, 0, .01, .005),
      this.cano(.024, .02, .12, pre, .24, .035), this.cano(.034, .046, .07, ama, .33, .035), this.cano(.03, .03, .004, pre, .367, .035));
    const gal = new THREE.Mesh(new THREE.CylinderGeometry(.062, .062, .19, 20), agua); gal.rotation.z = Math.PI / 2; gal.position.set(-.05, .14, 0); g.dentro.add(gal, this.cano(.066, .066, .016, cor, .05, .14), this.cano(.066, .066, .016, cor, -.15, .14));
    const tubo = new THREE.Mesh(new THREE.TorusGeometry(.12, .017, 8, 26, Math.PI * 1.25), vrd); tubo.position.set(-.2, -.085, 0); tubo.rotation.z = .6; g.dentro.add(tubo); return g;
  },
  /* Mangazuca: tubo de ombro que lança manga */
  fazer_mangazuca() {
    const cor = this.mat('#2b8a3e'), ama = this.mat('#ffd21f'), pre = this.mat('#1d2a20'), man = this.mat('#ff8a1f'), fol = this.mat('#57b846');
    const g = this.montar([.42, .06], this.cano(.072, .072, .56, cor, .06, .06, 0, 26), this.cano(.082, .088, .05, ama, .34, .06), this.cano(.084, .084, .03, ama, .02, .06), this.cano(.1, .074, .08, cor, -.25, .06), this.cano(.076, .076, .004, pre, .366, .06),
      this.placa([[-.06, 0], [.03, 0], [0, -.17], [-.09, -.17]], .05, pre), this.placa([[.13, 0], [.19, 0], [.18, -.12], [.13, -.12]], .045, pre), this.placa([[-.03, .125], [.06, .125], [.05, .2], [-.02, .2]], .02, pre));
    const m = this.bola(.062, man, .37, .06, 0, 1.25, 1, 1), f = this.placa([[0, 0], [.03, .035], [.075, .03], [.045, -.005]], .004, fol, 0, .012, .002); f.position.set(.41, .1, 0); g.dentro.add(m, f); g.carga = [m, f]; return g;
  },
  /* chinelo de dedo */
  fazerChinelo() {
    const g = new THREE.Group(), sola = this.placa([[-.05, -.15], [.05, -.15], [.055, -.02], [.075, .08], [.05, .16], [-.03, .17], [-.065, .09], [-.05, -.02]], .02, this.mat('#1c62d6'), 0, .035, .006), cima = this.placa([[-.044, -.14], [.044, -.14], [.049, -.02], [.068, .08], [.045, .152], [-.027, .162], [-.058, .09], [-.044, -.02]], .006, this.mat('#ffffff'), .02, .03, .003);
    g.add(sola, cima); for (const l of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .15, 7), this.mat('#ffcf1f')); t.position.set(.005 + l * .032, .055, .045); t.rotation.set(.35, 0, l * .5); g.add(t); } g.scale.setScalar(1.5); return g;
  },
  chinelar(dist, aoChegar) {
    if (!this.pronta) { setTimeout(aoChegar, 180, null); return; } const m = this.fazerChinelo(), T = THREE; this.cam.updateMatrixWorld(true);
    const a = new T.Vector3(.35, -.25, -.5).applyMatrix4(this.cam.matrixWorld), b = new T.Vector3(0, 0, -dist).applyMatrix4(this.cam.matrixWorld); m.position.copy(a); this.c.add(m); this.tiros.push({ m, a, b, t: 0, dur: .12 + dist * .045, fim: aoChegar, gira: 22, arco: .25 });
  },
  pintar(p) {
    this.pintura = p; if (!this.modelos) return; for (const k in this.modelos) { const g = this.modelos[k]; if (!g.pele) continue; if (p.cor) g.pele.color.set(p.cor).convertSRGBToLinear(); else g.pele.color.copy(g.original.color); g.pele.shininess = p.brilho ? 160 : 70; g.pele.specular.set(p.brilho ? 0xfff0b0 : 0x444444); }
  },

  /* ---------- caixa surpresa ---------- */
  novaCaixa({ yaw, alt, dist, deriva = 0, vida = 14 }) {
    this.tirarCaixa(); const T = THREE, g = new T.Group(), ma = this.mat('#ff4fa0'), am = this.mat('#ffd21f'), B = (x, y, z, m, px = 0, py = 0, pz = 0) => { const k = new T.Mesh(new T.BoxGeometry(x, y, z), m); k.position.set(px, py, pz); g.add(k); };
    B(.46, .38, .46, ma); B(.5, .1, .5, ma, 0, .2, 0); B(.1, .5, .51, am, 0, .02, 0); B(.51, .5, .1, am, 0, .02, 0); for (const l of [-1, 1]) { const k = new T.Mesh(new T.TorusGeometry(.08, .025, 8, 16), am); k.position.set(l * .08, .31, 0); k.rotation.z = l * .6; g.add(k); }
    const pq = new T.Mesh(new T.SphereGeometry(.62, 16, 7, 0, 6.283, 0, 1.25), this.mat('#ffffff', { side: 2 })); pq.position.y = .62; g.add(pq); for (let i = 0; i < 4; i++) { const f = new T.Mesh(new T.SphereGeometry(.625, 4, 7, i * 1.571, .785, 0, 1.25), this.mat('#1c8cff', { side: 2 })); f.position.y = .62; g.add(f); }
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785, c = new T.Mesh(new T.CylinderGeometry(.006, .006, .72, 4), am); c.position.set(Math.cos(a) * .4, .52, Math.sin(a) * .4); c.rotation.set(-Math.sin(a) * .62, 0, Math.cos(a) * -.62); g.add(c); }
    this.mundo.add(g); this.presente = { g, yaw, alt, dist, deriva, vida, desce: 2.6 };
  },
  tirarCaixa() { if (this.presente) { this.mundo.remove(this.presente.g); this.presente = null; } },

  /* ---------- quintal ---------- */
  fazerQuintal() {
    const T = THREE, q = new T.Group(), F = (c, o) => this.fosco(c, o), add = (geo, m, x, y, z, pai = q) => { const k = new T.Mesh(geo, m); k.position.set(x, y, z); pai.add(k); return k; };
    const ceu = document.createElement('canvas'); ceu.width = 4; ceu.height = 256; const cx = ceu.getContext('2d'), gr = cx.createLinearGradient(0, 0, 0, 256); [[0, '#1595dc'], [.42, '#63c8f0'], [.52, '#d8f2f4'], [1, '#d8f2f4']].forEach(p => gr.addColorStop(...p)); cx.fillStyle = gr; cx.fillRect(0, 0, 4, 256);
    const tc = new T.CanvasTexture(ceu); tc.encoding = T.sRGBEncoding; add(new T.SphereGeometry(60, 24, 16), new T.MeshBasicMaterial({ map: tc, side: T.BackSide }), 0, 0, 0);
    /* chão em grade: um vértice bem embaixo da câmera quebra o recorte em algumas placas de vídeo */
    const chao = add(new T.PlaneGeometry(76, 76, 15, 15), F('#5aa83a'), 0, -1.55, 0); chao.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 14; i++) { const a = i * 2.39, r = 2 + (i % 5) * 1.1, m = add(new T.CircleGeometry(.5 + (i % 3) * .3, 12), F('#6cbb45'), Math.cos(a) * r, -1.54, Math.sin(a) * r); m.rotation.x = -Math.PI / 2; m.scale.y = .6; }
    /* muro de tijolinho */
    const b = document.createElement('canvas'); b.width = 256; b.height = 128; const bx = b.getContext('2d'); bx.fillStyle = '#c9a288'; bx.fillRect(0, 0, 256, 128);
    for (let l = 0; l < 8; l++) for (let c = -1; c < 8; c++) { bx.fillStyle = ['#c4552d', '#b94a26', '#cf6338', '#ad4422'][(l * 7 + c * 5 + 40) % 4]; bx.fillRect(c * 36 + (l % 2) * 18 + 1, l * 16 + 1, 33, 13); }
    const tb = new T.CanvasTexture(b); tb.encoding = T.sRGBEncoding; tb.wrapS = tb.wrapT = T.RepeatWrapping; tb.repeat.set(26, 2.6);
    add(new T.CylinderGeometry(8, 8, 2.4, 48, 1, true), new T.MeshLambertMaterial({ map: tb, side: T.BackSide }), 0, -.4, 0); const topo = add(new T.TorusGeometry(8, .1, 6, 60), F('#e9dcc8'), 0, .82, 0); topo.rotation.x = Math.PI / 2;
    /* casas com caixa d'água */
    [[-7, -15, '#ffd98a', 3.4], [1, -18, '#f2f0ea', 4.4], [9, -15, '#8fd0c0', 3.2], [16, -3, '#f7b2a0', 3.8], [-16, -2, '#f2f0ea', 3.6], [-10, 13, '#8fd0c0', 3.6], [3, 17, '#ffd98a', 3.8], [13, 11, '#f2f0ea', 3.4]].forEach(([x, z, c, h], i) => {
      const g = new T.Group(); g.position.set(x, 0, z); g.lookAt(0, 0, 0); q.add(g); add(new T.BoxGeometry(5, h, 4), F(c), 0, h / 2 - 1.55, 0, g);
      if (i % 2) { const t = add(new T.CylinderGeometry(.01, 3.9, 1.3, 4), F('#b9532f'), 0, h - .9, 0, g); t.rotation.y = Math.PI / 4; } else { add(new T.BoxGeometry(5.3, .22, 4.3), F('#d9d2c4'), 0, h - 1.45, 0, g); add(new T.CylinderGeometry(.75, .62, .95, 18), F('#1f74d1'), 1, h - .85, 0, g); add(new T.CylinderGeometry(.8, .8, .12, 18), F('#2f8bee'), 1, h - .33, 0, g); }
      [-1.2, 1.2].forEach(k => add(new T.BoxGeometry(1, 1, .1), F('#3f6f86'), k, h - 2.7, 2, g));
    });
    /* mangueira carregada */
    const arv = new T.Group(); arv.position.set(3.6, -1.55, -5.4); q.add(arv); add(new T.CylinderGeometry(.16, .28, 2.6, 9), F('#7a4b2a'), 0, 1.3, 0, arv);
    [[0, 3.3, 0, 1.5], [-1.1, 2.9, .3, 1], [1.2, 3, .1, 1.1], [.2, 4.2, -.2, 1]].forEach(([x, y, z, r], i) => { const m = add(new T.IcosahedronGeometry(r, 1), F(i % 2 ? '#3b9440' : '#2f8238', { flatShading: true }), x, y, z, arv); m.scale.y = .85; });
    for (let i = 0; i < 13; i++) { const a = i * 2.4; add(new T.SphereGeometry(.13, 10, 8), F('#ff8a1f'), Math.cos(a) * (1 + (i % 3) * .45), 2.15 + (i % 4) * .28, Math.sin(a) * .5 + 1.02, arv).scale.y = 1.25; }
    /* piscina de plástico */
    const pi = new T.Group(); pi.position.set(-3.2, -1.55, -4); q.add(pi); [0, .17, .34].forEach((y, i) => { const m = add(new T.TorusGeometry(1.25, .11, 10, 34), F(i % 2 ? '#ffffff' : '#1c8cff'), 0, .1 + y, 0, pi); m.rotation.x = Math.PI / 2; }); const ag = add(new T.CircleGeometry(1.2, 30), this.mat('#6fe0ff'), 0, .34, 0, pi); ag.rotation.x = -Math.PI / 2; add(new T.SphereGeometry(.2, 14, 10), F('#ffd21f'), .3, .45, .2, pi); add(new T.SphereGeometry(.12, 12, 10), F('#ffd21f'), .3, .7, .24, pi); const bi = add(new T.ConeGeometry(.05, .12, 8), F('#ff7a1a'), .3, .68, .38, pi); bi.rotation.x = Math.PI / 2;
    /* varal com as camisetas dos times */
    const va = new T.Group(); va.position.set(-.1, 0, -4.4); q.add(va); [-2.3, 2.3].forEach(x => add(new T.CylinderGeometry(.045, .05, 2.6, 8), F('#e9dcc8'), x, -.28, 0, va)); add(new T.CylinderGeometry(.01, .01, 4.6, 5), F('#ffffff'), 0, .96, 0, va).rotation.z = Math.PI / 2;
    const camisa = [[-.16, .5], [-.3, .46], [-.46, .24], [-.33, .15], [-.27, .22], [-.27, -.38], [.27, -.38], [.27, .22], [.33, .15], [.46, .24], [.3, .46], [.16, .5], [.08, .43], [-.08, .43]];
    this.roupas = [['#ffffff', -1.5], ['#ff7a1a', -.5], ['#1c8cff', .5], ['#ffd21f', 1.5]].map(([c, x], i) => { const p = new T.Group(); p.position.set(x, .97, 0); const m = this.placa(camisa, .02, F(c, { side: 2 }), 0, .04, .008); m.position.y = -.47; p.add(m); [-.22, .22].forEach(k => add(new T.BoxGeometry(.04, .1, .06), F('#e0b070'), k, 0, 0, p)); va.add(p); p.f = i * 1.3; return p; });
    /* bola e nuvens */
    add(new T.SphereGeometry(.18, 16, 12), F('#ffffff'), .9, -1.37, -2.9); this.nuvens = [[-20, 14, 26, 2.4], [19, 12, -32, 2.8], [26, 14, -8, 2.6], [-26, 16, 4, 3], [4, 17, 30, 2.8]].map(([x, y, z, s]) => { const g = new T.Group(); [[0, 0, 1], [1.2, -.1, .75], [-1.2, -.15, .7], [.45, .45, .75]].forEach(([a, b2, r]) => add(new T.SphereGeometry(r, 26, 18), new T.MeshBasicMaterial({ color: 0xffffff }), a, b2, 0, g)); g.position.set(x, y, z); g.scale.set(s, s * .7, s); q.add(g); return g; });
    return q;
  },

  /* ---------- pombos-robô ---------- */
  novoPombo({ yaw, alt, dist, vida, chefe, tipo = 'pombo' }) {
    if (tipo === 'pipa') return this.novaPipa({ yaw, alt, dist, vida });
    const T = THREE, g = new T.Group(), bo = tipo === 'bomba', cz = this.mat(chefe ? '#5b3fae' : bo ? '#d8342c' : '#8fa3b5'), es = this.mat(chefe ? '#2e1c6b' : bo ? '#7d1512' : '#5d7184'), la = this.mat('#ff8a1f'), br = this.mat('#ffffff'), pr = this.mat('#14161c'), vd = this.mat('#3fd0a0');
    const corpo = this.bola(.24, cz, 0, 0, 0, 1, .92, 1.35); g.add(corpo, this.bola(.13, vd, 0, .12, .2, 1, .8, 1), this.bola(.15, cz, 0, .27, .27));
    const bico = new T.Mesh(new T.ConeGeometry(.045, .14, 8), la); bico.rotation.x = Math.PI / 2; bico.position.set(0, .25, .46); g.add(bico);
    g.olhos = [-1, 1].map(l => { const o = this.bola(.055, br, .08 * l, .31, .37), p = this.bola(.028, new T.MeshBasicMaterial({ color: 0x14161c }), .085 * l, .31, .42); g.add(o, p); return p; });
    g.asas = [-1, 1].map(l => { const p = new T.Group(), m = this.placa([[0, .12], [.42, .06], [.5, -.06], [.3, -.16], [0, -.14]], .02, es, 0, .05, .008); m.rotation.x = Math.PI / 2; if (l < 0) m.scale.x = -1; p.add(m); p.position.set(.2 * l, .06, 0); g.add(p); p.l = l; return p; });
    const rabo = this.placa([[-.09, 0], [.09, 0], [.15, -.26], [-.15, -.26]], .02, es, 0, .03, .006); rabo.rotation.x = Math.PI / 2 + .2; rabo.position.set(0, .02, -.28); g.add(rabo);
    const ant = new T.Mesh(new T.CylinderGeometry(.008, .008, .16, 6), pr); ant.position.set(0, .47, .24); g.add(ant, this.bola(.03, this.mat('#ff2f3a', { emissive: 0x990000 }), 0, .56, .24));
    if (bo) { g.add(this.bola(.17, pr, 0, -.27, .05)); const pv = new T.Mesh(new T.CylinderGeometry(.012, .012, .14, 6), la); pv.position.set(.1, -.14, .14); pv.rotation.z = -.6; g.add(pv); }
    if (chefe) { const co = this.placa([[-.11, 0], [-.13, .15], [-.05, .08], [0, .18], [.05, .08], [.13, .15], [.11, 0]], .1, this.mat('#ffcf1f'), 0, .008, .004); co.position.set(0, .4, .24); g.add(co); }
    g.scale.setScalar(chefe ? 2 : 1); this.mundo.add(g);
    const p = { g, yaw, yawAlvo: yaw, alt, altAlvo: alt, dist: dist + 5, distAlvo: dist, vida, max: vida, chefe, raio: chefe ? .62 : .33, fase: Math.random() * 6, prox: 1.8 + Math.random() * 2.5, alerta: 0, viva: true, dor: 0, tipo }; this.pombos.push(p); return p;
  },
  /* pipa premiada: rápida, não ataca, vale muito e solta prêmio */
  novaPipa({ yaw, alt, dist, vida }) {
    const T = THREE, g = new T.Group(), a = this.mat('#ffcf1f', { side: 2 }), b = this.mat('#e5203f', { side: 2 }), q = (pts, m, z) => g.add(this.placa(pts, .008, m, z, .004, .002));
    q([[0, .4], [.3, .06], [0, -.38], [-.3, .06]], a, 0); q([[0, .39], [.29, .06], [0, .06]], b, .008); q([[0, -.37], [-.29, .06], [0, .06]], b, .008); g.rabo = Array.from({ length: 6 }, (_, i) => { const m = this.placa([[-.07, -.03], [.07, .03], [.07, -.03], [-.07, .03]], .006, i % 2 ? a : b, 0, .003, .001); g.add(m); return m; });
    g.olhos = []; g.asas = []; this.mundo.add(g); const p = { g, yaw, yawAlvo: yaw, alt, altAlvo: alt, dist: dist + 2, distAlvo: dist, vida, max: vida, chefe: false, raio: .36, fase: Math.random() * 6, prox: 99, alerta: 0, viva: true, dor: 0, tipo: 'pipa', sai: 13 }; this.pombos.push(p); return p;
  },
  limparPombos() { this.pombos.forEach(p => this.mundo.remove(p.g)); this.pombos = []; },

  /* ---------- efeitos ---------- */
  fazerConfete() {
    const T = THREE, n = 150, m = this.conf = new T.InstancedMesh(new T.PlaneGeometry(.045, .03), new T.MeshBasicMaterial({ side: 2 }), n); m.frustumCulled = false; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.gr = Array.from({ length: n }, () => ({ v: 0 })); this.ig = 0; this.aux = new T.Object3D(); this.aux.scale.setScalar(0); this.aux.updateMatrix(); for (let i = 0; i < n; i++) m.setMatrixAt(i, this.aux.matrix); this.c.add(m);
  },
  confete(pos, cores, n = 18, forca = 1.6, esc = 1) {
    if (!this.pronta) return; const cor = new THREE.Color();
    for (let k = 0; k < n; k++) { const i = this.ig++ % this.gr.length, a = Math.random() * 6.28, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), f = forca * (.4 + Math.random()); this.gr[i] = { v: .7 + Math.random() * .4, x: pos.x, y: pos.y, z: pos.z, vx: Math.cos(a) * r * f, vy: u * f + 1, vz: Math.sin(a) * r * f, ra: Math.random() * 6, rb: Math.random() * 6, e: esc }; this.conf.setColorAt(i, cor.set(sorteia(cores)).convertSRGBToLinear()); }
    this.conf.instanceColor.needsUpdate = true;
  },
  fazerClarao() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.translate(32, 32); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = i % 2 ? 12 : 31; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); x.fillStyle = '#ffe27a'; x.beginPath(); x.arc(0, 0, 12, 0, 7); x.fill();
    this.clarao = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); this.clarao.visible = false; this.mao.add(this.clarao);
  },

  usarArma(id) { if (!this.pronta) return; for (const k in this.modelos) this.modelos[k].visible = k === id; this.arma = this.modelos[id]; this.armaId = id; this.saque = 1; },
  /* dispara o projétil até um ponto à frente (dist em metros) e chama aoChegar(posição) */
  atirar(arma, dist, aoChegar) {
    if (!this.pronta || !this.arma) { aoChegar && setTimeout(() => aoChegar(null), 60); return; }
    this.coice = Math.min(2.2, this.coice + arma.coice); const T = THREE;
    this.cam.updateMatrixWorld(true); const boca = this.arma.localToWorld(this.arma.boca.clone());
    const fim = new T.Vector3(0, 0, -dist).applyMatrix4(this.cam.matrixWorld), n = arma.id === 'trovao' ? 7 : 1;
    for (let i = 0; i < n; i++) {
      const f = fim.clone(); if (i) f.add(new T.Vector3((Math.random() - .5), (Math.random() - .5), 0).multiplyScalar(dist * .13).applyQuaternion(this.cam.quaternion));
      const m = this.projetil(arma.id); m.position.copy(boca); m.lookAt(f); this.c.add(m); this.tiros.push({ m, a: boca.clone(), b: f, t: 0, dur: arma.lento ? .3 + dist * .05 : arma.id === 'agulha' ? .05 : .06 + dist * .008, arco: arma.lento ? .35 : 0, gira: arma.lento ? 7 : 0, fim: i ? null : aoChegar });
    }
    this.clarao.visible = true; this.clarao.position.copy(this.mao.worldToLocal(boca)); this.clarao.scale.setScalar(arma.id === 'mangueira' ? .001 : arma.id === 'trovao' || arma.lento ? .3 : .16); this.clarao.material.rotation = Math.random() * 6; this.tc = .05;
  },
  projetil(id) {
    const T = THREE, g = new T.Group(); if (id === 'pipoca') for (let i = 0; i < 4; i++) g.add(this.bola(.022, this.mat('#fff1c2', { shininess: 10 }), (i % 2 - .5) * .025, (i > 1 ? .5 : -.5) * .025, i * .006));
    else if (id === 'mangazuca') g.add(this.bola(.075, this.mat('#ff8a1f'), 0, 0, 0, 1, 1, 1.25)); else if (id === 'mangueira') for (let i = 0; i < 3; i++) g.add(this.bola(.02 - i * .004, this.mat('#8fe0ff'), (Math.random() - .5) * .03, (Math.random() - .5) * .03, i * .07));
    else { const [c, r, l] = { vespa: ['#ffc400', .012, .16], trovao: ['#ffe14a', .02, .12], agulha: ['#ff5cab', .009, .9] }[id], m = new T.Mesh(new T.CylinderGeometry(r, r * .3, l, 6), new T.MeshBasicMaterial({ color: new T.Color(c).convertSRGBToLinear() })); m.rotation.x = Math.PI / 2; g.add(m); } return g;
  },
  /* grão de milho vindo de um pombo até o jogador */
  cuspir(p, aoChegar) { const m = this.bola(.05, this.mat('#ffc61a', { emissive: 0x553300 }), 0, 0, 0), a = new THREE.Vector3(0, .25, .45).applyMatrix4(p.g.matrixWorld); this.c.add(m); this.tiros.push({ m, a, b: this.cam.position.clone().add(new THREE.Vector3(0, -.05, 0)), t: 0, dur: .55, fim: aoChegar }); },

  /* ---------- olhar ---------- */
  orientar(e) {
    if (e.beta == null || e.gamma == null) return; const T = THREE, r = Math.PI / 180, ang = ((screen.orientation && screen.orientation.angle) || self.orientation || 0) * r;
    if (!this._q) { this._q = new T.Quaternion(); this._q1 = new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2); this._q2 = new T.Quaternion(); this._e = new T.Euler(); this._z = new T.Vector3(0, 0, 1); }
    this._e.set(e.beta * r, (e.alpha || 0) * r, -e.gamma * r, 'YXZ'); this._q.setFromEuler(this._e).multiply(this._q1).multiply(this._q2.setFromAxisAngle(this._z, -ang)); this.gira = performance.now();
    if (this.pronta) { this.alvo.copy(this._q); if (this.yaw0 === null) { const f = new T.Vector3(0, 0, -1).applyQuaternion(this._q); if (Math.hypot(f.x, f.z) > .3) { this.yaw0 = Math.atan2(-f.x, -f.z); this.mundo.rotation.y = this.yaw0; this.cam.quaternion.copy(this._q); } } }
    this.inclina = new T.Vector3(0, 0, -1).applyQuaternion(this._q).y;
  },
  temGiro() { return this.gira && performance.now() - this.gira < 1500; },
  olharPor(yaw, pitch) { if (this.pronta) this.alvo.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')); },
  zerar() { this.yaw0 = null; if (!this.pronta) return; this.mundo.rotation.y = 0; this.alvo.identity(); this.cam.quaternion.identity(); this.tiros.forEach(t => this.c.remove(t.m)); this.tiros = []; },

  /* onde um ponto do mundo aparece na tela; null se estiver atrás */
  naTela(v) { const p = v.clone().project(this.cam); return p.z > 1 ? null : { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; },
  frente() { return new THREE.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion); },

  quadro(dt, o) {
    if (!this.pronta) return; const t = this.t += dt; const calmo = this.calmo;
    if (this.modo === 'abertura') { this.cam.quaternion.setFromEuler(new THREE.Euler(.0, (this.cam.aspect > 1.1 ? .3 : 0) + Math.sin(t * .12) * (calmo ? 0 : .06), 0)); this.mundo.rotation.y = 0; }
    else if (this.modo === 'treino' || (this.modo === 'camera' && this.temGiro())) this.cam.quaternion.slerp(this.alvo, 1 - Math.exp(-dt * 22)); else this.cam.quaternion.identity();
    const fv = 2 * Math.atan(Math.tan(this.fov * Math.PI / 360) / (o.zoom || 1)) * 180 / Math.PI; if (Math.abs(fv - this.cam.fov) > .05) { this.cam.fov += (fv - this.cam.fov) * Math.min(1, dt * 14); this.cam.updateProjectionMatrix(); }
    this.quintal.visible = o.quintal; if (o.quintal) { this.roupas.forEach(p => p.rotation.x = calmo ? 0 : Math.sin(t * 1.6 + p.f) * .16 + .05); if (!calmo) this.nuvens.forEach((n, i) => n.position.x += dt * .12 * (i % 2 ? 1 : -1)); }
    /* arma na mão */
    this.coice *= Math.exp(-dt * 13); this.saque = Math.max(0, (this.saque || 0) - dt * 4.5); const A = this.arma, ret = this.cam.aspect < .8;
    if (A) {
      A.visible = o.arma; if (A.carga) A.carga.forEach(m => m.visible = !o.vazia); if (this.pintura.arco) A.pele.color.setHSL(t * .25 % 1, .9, .5); const ars = this.modo === 'arsenal', ab = this.modo === 'abertura', k = this.coice, rec = o.recarga ? Math.sin(o.recarga * Math.PI) : 0, passo = calmo ? 0 : 1, F = Math.tan(this.cam.fov * Math.PI / 360);
      if (ars) { this.mao.position.set(ret ? .02 : .34 * this.cam.aspect * F, ret ? .27 : .04, -1.05); A.scale.setScalar((ret ? .7 : 1.25) * (A.esc < .7 ? .8 : 1)); A.rotation.set(.18, 1.35 + Math.sin(t * .7) * (calmo ? 0 : .75), .06); }
      else if (ab) { this.mao.position.set(ret ? .13 : .45 * this.cam.aspect * F, ret ? -.1 : -.2, ret ? -1.15 : -.95); A.scale.setScalar(ret ? .8 : 1.15); A.rotation.set(.16 + Math.sin(t * .9) * .03 * passo, ret ? .95 : .8, .08); }
      else { A.scale.setScalar((ret ? .72 : .9) * A.esc); this.mao.position.set((ret ? .105 : .3) + Math.sin(t * 1.7) * .004 * passo, (ret ? -.16 : -.27) + Math.sin(t * 3.1) * .004 * passo - this.saque * .3 - rec * .13, -.86 + k * .07); A.rotation.set(.1 + k * .16 - rec * .9 - this.saque * .5, .1 + rec * .2, -.05 + rec * .35); }
      if (A.asas) A.asas.forEach(p => p.rotation.x = (.25 + Math.abs(Math.sin(t * (k > .1 ? 60 : 5))) * .5) * p.l * passo); if (A.tambor) { if (A.asas) A.tambor.rotation.y += dt * k * 14; else A.tambor.rotation.y += dt * k * 9; }
    }
    if (this.tc > 0) { this.tc -= dt; if (this.tc <= 0) this.clarao.visible = false; }
    /* pombos */
    for (const p of this.pombos) {
      const g = p.g; if (!p.viva) { p.cai = (p.cai || 0) + dt; g.position.y -= dt * p.cai * 9; g.rotation.x += dt * 9; g.rotation.z += dt * 6; if (p.cai > 1.1) { this.mundo.remove(g); p.fora = true; } continue; }
      if (!o.gelo) { p.yaw += (p.yawAlvo - p.yaw) * dt * .9; p.alt += (p.altAlvo - p.alt) * dt * 1.1; p.dist += (p.distAlvo - p.dist) * dt * 1.2; p.fase += dt * (p.pousado ? .22 : 1); }
      const bob = p.pousado ? 0 : Math.sin(p.fase * 2.4) * .12; g.position.set(-Math.sin(p.yaw) * p.dist, p.alt + bob, -Math.cos(p.yaw) * p.dist); g.lookAt(this.mundo.localToWorld(new THREE.Vector3(0, p.alt * .5, 0))); g.rotation.z += o.tonto ? t * 9 : Math.sin(p.fase * 1.7) * .15; g.updateMatrixWorld();
      if (g.rabo) g.rabo.forEach((m, i) => m.position.set(Math.sin(t * 7 - i * .8) * .05 * (i + 1) * .6, -.46 - i * .11, 0));
      const ba = o.gelo ? 0 : Math.sin(p.fase * 15) * .75; g.asas.forEach(a => a.rotation.z = ba * a.l); p.dor = Math.max(0, p.dor - dt * 5); g.scale.setScalar((p.chefe ? 2 : p.pousado || 1) * (1 + p.dor * .18)); g.olhos.forEach(e => { e.material.color.set(p.alerta > 0 ? 0xff2020 : 0x14161c); e.scale.setScalar(p.alerta > 0 ? 1.7 : 1); });
    }
    if (this.pombos.some(p => p.fora)) this.pombos = this.pombos.filter(p => !p.fora);
    const cx = this.presente; if (cx) { cx.vida -= dt; cx.yaw += cx.deriva * dt; cx.desce *= Math.exp(-dt * 1.5); cx.g.position.set(-Math.sin(cx.yaw) * cx.dist, cx.alt + cx.desce + Math.sin(t * 1.8) * .07, -Math.cos(cx.yaw) * cx.dist); cx.g.rotation.set(Math.sin(t * 1.3) * .1, t * .8, Math.sin(t * 1.7) * .1); cx.g.scale.setScalar(Math.min(1, Math.max(.01, cx.vida * 1.5))); }
    /* projéteis e confete */
    for (const s of this.tiros) { s.t += dt / s.dur; s.m.position.lerpVectors(s.a, s.b, Math.min(1, s.t)); if (s.arco) s.m.position.y += Math.sin(Math.min(1, s.t) * Math.PI) * s.arco; if (s.gira) s.m.rotation.x -= dt * s.gira; if (s.t >= 1) { this.c.remove(s.m); s.fim && s.fim(s.b); } } this.tiros = this.tiros.filter(s => s.t < 1);
    const a = this.aux; this.gr.forEach((g, i) => { if (g.v <= 0 && !g.on) return; g.v -= dt; g.on = g.v > 0; g.vy -= 5 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; g.ra += dt * 8; g.rb += dt * 6; a.position.set(g.x, g.y, g.z); a.rotation.set(g.ra, g.rb, 0); a.scale.setScalar(g.on ? g.e * Math.min(1, g.v * 3) : 0); a.updateMatrix(); this.conf.setMatrixAt(i, a.matrix); }); this.conf.instanceMatrix.needsUpdate = true;
    this.r.render(this.c, this.cam);
  },
};
