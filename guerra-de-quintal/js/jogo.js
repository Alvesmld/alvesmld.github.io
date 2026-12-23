{ /* O jogo: telas, partida, combate, treino. */
const $ = s => document.querySelector(s), agora = () => performance.now();
const h = (tag, a = {}, ...f) => { const e = document.createElement(tag); for (const k in a) k === 'html' ? e.innerHTML = a[k] : k.startsWith('on') ? e[k] = a[k] : k === 'style' ? e.style.cssText = a[k] : a[k] != null && a[k] !== false && e.setAttribute(k, a[k]); e.append(...f.filter(x => x != null)); return e; };
const guarda = { ler(k, s = localStorage) { try { return JSON.parse(s.getItem('gdq.' + k)); } catch (e) { return null; } }, por(k, v, s = localStorage) { try { s.setItem('gdq.' + k, JSON.stringify(v)); } catch (e) {} } };
const noClaude = !!(self.claude && self.claude.use), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, temMouse = matchMedia('(hover:hover) and (pointer:fine)').matches;

/* ===== estado ===== */
const eu = { id: Math.random().toString(36).slice(2, 12), n: guarda.ler('nome') || '', tm: 0, cl: guarda.ler('classe') || 'muralha', sig: null, cor: null, hp: 100, es: 0, viv: 1, k: 0, d: 0, st: [0, 0, 0, 0, 0], inv: 0, pro: 0, mira: null, h: 0, jt: Date.now(), nv: 1, ow: 0, pw: 0 };
if (!CLASSES.some(c => c.id === eu.cl)) eu.cl = 'muralha';
let part = { v: 0, ph: 'sala', md: 'times', du: 300, by: '', vc: null, z: null, on: 0, i: 0 }, t0 = 0, faseVista = '';
let sala = null, fase = 'fora', treino = null; const fantasmas = new Map(); // pontos de quem saiu continuam valendo
let arma = 0, mun = {}, recIni = 0, recFim = 0, ultTiro = 0, gatilho = false, habEm = 0, ult = 0, ef = {}, seguidas = 0, voltaEm = 0, primeira = true, avisou = {};
const nums = [], sims = {}, album = []; let chEm = 0, ultAlvo = null, cxEm = 0, tmSala = null, xp = Math.max(0, guarda.ler('xp') | 0), voltarPra = 'inicio', recadoEm = 0; eu.nv = nivelDe(xp);
let leva = (guarda.ler('leva') || []).filter(id => ARMAS.some(a => a.id === id)).slice(0, 3); if (!leva.length) leva = ['pipoca', 'vespa', 'agulha'];
const lados = () => LADOS[part.md] || TIMES, indice = id => ARMAS.findIndex(a => a.id === id), CLAROS = { '#1c8cff': '#7cc0ff', '#e5203f': '#ff9aa8', '#ff7a1a': '#ffb27a', '#3fae3a': '#9be58f', '#8a3ffc': '#c9a6ff', '#ffcf1f': '#ffe27a' };
const pintura = () => { const p = PINTURAS.find(x => x.id === guarda.ler('pintura')); return p && p.nv <= nivelDe(xp) ? p : PINTURAS[0]; };
const solo = () => !!treino && !treino.coop; // treino sem ser em equipe
const classe = () => CLASSES.find(c => c.id === eu.cl), modo = () => MODOS[part.md], corDe = p => part.md === 'livre' && !treino ? (p.id === eu.id ? '#ffcf1f' : '#e5203f') : lados()[p.tm].cor;
const aliado = p => part.md !== 'livre' && p.tm === eu.tm, emCombate = () => (fase === 'jogo' && part.ph === 'jogo' && decorrido() >= 0) || (fase === 'treino' && treino.on);
const decorrido = () => agora() - t0;

/* ===== telas ===== */
function tela(id) { document.querySelectorAll('.tela').forEach(t => t.classList.toggle('on', t.id === id)); $('#c2d').style.display = id === 'hud' ? '' : 'none'; }
function caixa(tit, corpo, ok = 'Entendi', aoOk) { $('#cxTit').textContent = tit; $('#cxCorpo').replaceChildren(...[].concat(corpo).map(c => typeof c === 'string' ? h('p', {}, c) : c)); $('#cxOk').textContent = ok; $('#cxOk').onclick = () => { $('#caixa').close(); aoOk && aoOk(); }; if (!$('#caixa').open) $('#caixa').showModal(); $('#caixa').scrollTop = 0; }
let tGrita; function grita(t, voz) { const g = $('#grita'); g.textContent = t; g.classList.remove('vai'); void g.offsetWidth; g.classList.add('vai'); clearTimeout(tGrita); tGrita = setTimeout(() => { g.textContent = ''; }, 1500); if (voz) Som.narrar(voz === true ? t : voz); }
let tDiz; function diz(t, ms = 1300) { const d = $('#diz'); d.textContent = t; d.classList.add('on'); clearTimeout(tDiz); tDiz = setTimeout(() => d.classList.remove('on'), ms); }
function noFeed(...partes) { const f = $('#feed'); f.append(h('li', {}, ...partes)); while (f.children.length > 4) f.firstChild.remove(); const l = f.lastChild; setTimeout(() => l.remove(), 5500); }
const nomeCor = p => h('b', { style: 'color:' + (CLAROS[corDe(p)] || '#ffffff') }, p.n);

/* ===== entrada ===== */
$('#nome').value = eu.n;
const doLink = (location.hash.match(/^#([A-Za-z0-9]{5})$/) || [])[1]; if (doLink) $('#codigo').value = doLink.toUpperCase();
$('#criar').onclick = () => entrarSala(novoCodigo(), true);
$('#entrada').onsubmit = e => { e.preventDefault(); const c = $('#codigo').value.trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(c)) { $('#codigo').focus(); return caixa('Qual é o código?', 'O código tem 5 letras ou números e aparece na tela de quem criou a sala.'); } entrarSala(c, false); };
$('#treinar').onclick = comecarTreino;
$('#ajuda').onclick = () => caixa('Como se joga', [h('ol', {}, ...['Um cria a sala e os outros entram com o código. Cada um usa o próprio celular.', 'Escolha time e classe e escaneie sua camiseta. É pela cor que o jogo reconhece quem levou o tiro, então cada pessoa precisa de uma cor bem diferente.', 'Aponte a câmera de trás pra alguém do outro time e atire. Cabeça vale 1,75x, braço e perna 0,7x.', 'Para recarregar, toque no botão ou aponte o celular pro chão.', 'De perto, dê uma chinelada: toque no chinelo ou balance o celular com força, sem soltar.', 'De vez em quando cai uma caixa surpresa em volta de você. Gire, ache e atire nela pra ganhar o prêmio.', 'Aliado caído? Fique perto e segure a mira nele pra levantar.', 'Cada classe tem uma habilidade que recarrega sozinha e um especial que enche quando você acerta.'].map(t => h('li', {}, t))), h('p', { class: 'av' }, 'Jogue em quintal, quadra ou parque, longe da rua. Olhe por onde anda e só mire em quem está jogando. As imagens da câmera e as fotos do álbum ficam só no seu aparelho.')]);

function pegarNome() { const n = $('#nome').value.trim().slice(0, 14); if (!n) { $('#nome').focus(); caixa('Falta seu nome', 'É ele que aparece em cima da sua cabeça na tela dos outros.'); return false; } eu.n = n; guarda.por('nome', n); return true; }

async function ligarSensores() {
  Som.ligar();
  try { const pd = [self.DeviceOrientationEvent, self.DeviceMotionEvent].filter(E => E && E.requestPermission).map(E => E.requestPermission()); await Promise.all(pd); } catch (e) {}
  telaAcesa();
}
function telaAcesa() { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {} }
async function ligarCamera() {
  try { await Visao.ligarCamera($('#video')); $('#palco').classList.toggle('cam', Visao.temCamera()); carregarMira(); Visao.iniciar(); return true; }
  catch (e) { $('#palco').classList.remove('cam'); return e.name || e.message || 'erro'; }
}
function explicarCamera(erro) {
  const l = []; if (!self.isSecureContext) l.push('O navegador só libera a câmera em endereço https. Abra o jogo pelo link https dele.');
  else if (erro === 'NotFoundError') l.push('Não achei nenhuma câmera neste aparelho. Abra o jogo no celular.');
  else if (erro === 'NotReadableError') l.push('Outro aplicativo está usando a câmera. Feche ele e tente de novo.');
  else { l.push('A câmera não foi liberada. Toque no cadeado ao lado do endereço, permita a câmera e recarregue a página.'); if (noClaude) l.push('Se você está no aplicativo do Claude, abra este link no Chrome ou no Safari do celular: dentro do aplicativo a câmera não funciona.'); }
  l.push('Sem câmera você pode ficar na sala e treinar, mas não consegue mirar em ninguém.'); caixa('Sem câmera por enquanto', l);
}
async function carregarMira() {
  if (Visao.pronto) return; const c = $('#carga'); c.hidden = false;
  try { await Visao.carregar(p => { c.lastElementChild.style.transform = `scaleX(${p})`; }); c.hidden = true; }
  catch (e) { console.error(e); c.firstElementChild.textContent = 'A mira não carregou. Recarregue a página.'; }
}

/* ===== sala ===== */
async function entrarSala(codigo, criando) {
  if (!pegarNome()) return; guarda.por('volta', { codigo, criando, t: Date.now() }, sessionStorage);
  $('#criar').disabled = $('#entrar').disabled = true; await ligarSensores();
  const cam = await ligarCamera(); if (cam !== true) setTimeout(explicarCamera, 300, cam);
  $('#criar').disabled = $('#entrar').disabled = false;
  Object.assign(eu, { h: criando ? 1 : 0, jt: Date.now(), k: 0, d: 0, viv: 1, hp: 100, tm: 0 }); part = { v: criando ? 1 : 0, ph: 'sala', md: 'times', du: 300, by: criando ? eu.id : '', vc: null, z: null, on: 0, i: 0 }; tmSala = null; faseVista = 'sala'; let arrumei = criando;
  sala = new Sala(codigo, eu, {
    aoEvento, aoStatus: ok => { $('#rede').textContent = ok ? 'Conectado. Mande o código pra galera.' : 'Reconectando…'; }, aoEstado: receberPartida,
    aoMudar(tipo, p) {
      if (!arrumei && tipo === 'entrou') { arrumei = true; setTimeout(() => { const c = [0, 0]; sala && sala.pares.forEach(q => c[q.tm]++); eu.tm = c[0] <= c[1] ? 0 : 1; sala && sala.publicar(); pintarSala(); }, 500); }
      if (tipo === 'entrou') fantasmas.delete(p.id); if (tipo === 'saiu' && fase === 'jogo') { fantasmas.set(p.id, p); noFeed(nomeCor(p), ' saiu'); }
      if (fase === 'sala') pintarSala();
    },
  });
  sala.partida = () => ({ ...part, el: part.ph === 'jogo' ? Math.round(decorrido()) : 0 });
  $('#cod').textContent = codigo; $('#rede').textContent = 'Conectando…'; fazerConvite(codigo); abrirSala();
  try { await sala.entrar(); } catch (e) { console.warn(e); $('#rede').textContent = e.message === 'https' ? 'O multiplayer precisa de um endereço https.' : noClaude ? 'Sem conexão de sala aqui. Entre com sua conta e com acesso à página, ou use a versão hospedada.' : 'Não consegui conectar. Veja a internet e tente de novo.'; }
}
let convite = '';
function fazerConvite(c) {
  const q = $('#qr'); q.hidden = true; convite = c; if (noClaude || !/^https?:/.test(location.protocol)) return;
  convite = location.origin + location.pathname + '#' + c; history.replaceState(null, '', '#' + c);
  carregarScript('libs/qrcode.js').then(() => { const k = qrcode(0, 'M'); k.addData(convite); k.make(); q.innerHTML = k.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); q.hidden = false; }).catch(() => {});
}
$('#copiar').onclick = async () => {
  const t = convite.length > 5 ? `Bora jogar Guerra de Quintal? ${convite}` : `Guerra de Quintal: entre na sala ${convite}`;
  if (!noClaude && navigator.share && !temMouse) { try { await navigator.share({ title: 'Guerra de Quintal', text: 'Bora jogar Guerra de Quintal?', url: convite }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(t); $('#copiar').textContent = 'Copiado!'; } catch (e) { $('#copiar').textContent = 'Código: ' + sala.codigo; } setTimeout(() => $('#copiar').textContent = 'Copiar convite', 1800);
};
$('#mudarTime').onclick = () => { eu.tm = 1 - eu.tm; sala.publicar(); pintarSala(); };
$('#deixar').onclick = sairDeTudo;
function sairDeTudo() { Som.ritmo(0); $('#dica').hidden = true; clearInterval(tlRel); if (sala) { sala.sair(); sala = null; } guarda.por('volta', null, sessionStorage); treino = null; fase = 'fora'; tmSala = null; $('#palco').classList.remove('zumbi'); Visao.parar(); Visao.desligarCamera(); $('#palco').classList.remove('cam', 'inverte'); $('#carga').hidden = true; $('#video').style.transform = ''; abertura(); if (!noClaude && location.hash) history.replaceState(null, '', location.pathname + location.search); tela('inicio'); }

function abrirSala() { fase = 'sala'; Som.ritmo(0); Cena.tirarCaixa(); if (tmSala != null) { eu.tm = tmSala; tmSala = null; } $('#palco').classList.remove('zumbi'); Cena.limparPombos(); Object.assign(eu, { viv: 1, hp: 100, es: 0, inv: 0, pro: 0, mira: null }); $('#palco').classList.remove('inverte'); $('#video').style.transform = ''; tela('sala'); pintarSala(); sala.publicar(); }
const parecidos = () => { const t = sala.todos().filter(p => p.sig), r = []; t.forEach((a, i) => t.slice(i + 1).forEach(b => { if (parecidas(a.sig, b.sig) > .82) r.push([a.n, b.n]); })); return r; };
function pintarSala() {
  if (fase !== 'sala' || !sala) return; const T = sala.todos().sort((a, b) => a.jt - b.jt), dono = sala.dono(), souDono = dono.id === eu.id, livre = !!modo().lista;
  const linha = p => h('li', { class: 'jg' + (p.id === eu.id ? ' eu' : '') }, h('i', { style: 'background:' + CLASSES.find(c => c.id === p.cl).cor, html: icone(p.cl, 18) }), h('span', {}, p.n), livre ? h('small', {}, `Nv ${p.nv || 1}`) : null, p.id === dono.id ? h('span', { style: 'flex:none', title: 'Dono da sala', html: icone('coroa', 18) }) : null, h('b', { class: p.cor ? '' : 'n', style: p.cor ? 'background:' + p.cor : '', title: p.cor ? 'Camiseta escaneada' : 'Falta escanear a camiseta' }));
  $('#times').className = 'tts' + (livre ? ' um' : '');
  $('#times').replaceChildren(...(livre ? [h('div', { class: 'tt', style: 'background:var(--tinta)' }, h('h3', {}, modo().lista, h('span', {}, T.length)), h('ul', {}, ...T.map(linha)))] : TIMES.map((t, i) => { const g = T.filter(p => p.tm === i); return h('div', { class: 'tt', style: 'background:' + t.cor }, h('h3', {}, t.nome, h('span', {}, g.length)), h('ul', {}, ...g.map(linha)), g.length ? null : h('p', { style: 'font-weight:700' }, 'Ninguém ainda')); })));
  $('#mudarTime').hidden = livre;
  $('#minhaCor').style.cssText = eu.cor ? `background:${eu.cor};border-style:solid;border-color:var(--tinta)` : ''; $('#escanear').textContent = eu.cor ? 'Refazer' : 'Escanear'; $('#escanear').classList.toggle('p', !eu.cor);
  const igual = parecidos(); $('#camisTxt').textContent = igual.length ? `Atenção: ${igual[0][0]} e ${igual[0][1]} estão com cores parecidas. Um dos dois precisa trocar.` : eu.cor ? 'Escaneada. Se trocar de roupa, refaça.' : T.length <= 2 ? 'Em dois não precisa. De três pra cima, é pela cor que o jogo sabe quem é quem.' : 'É pela cor dela que o jogo sabe quem levou o tiro.';
  $('#minhasArmas').textContent = leva.map(id => ARMAS[indice(id)].nome).join(', ');
  document.querySelectorAll('.cl').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === eu.cl));
  $('#ajustes').style.opacity = souDono ? 1 : .75; document.querySelectorAll('#modos button,#tempos button').forEach(b => { b.disabled = !souDono; b.setAttribute('aria-pressed', b.dataset.v === String(b.parentNode.id === 'modos' ? part.md : part.du)); }); $('#modoDesc').textContent = modo().desc; $('#tempos').hidden = $('#cxCamisa').hidden = !!modo().coop;
  const falta = T.length < 2 && !modo().coop ? 'Esperando mais alguém entrar' : !livre && modo().times && new Set(T.map(p => p.tm)).size < 2 ? 'Precisa de gente nos dois times' : '';
  $('#comecar').hidden = !souDono; $('#comecar').disabled = !!falta; $('#comecar').textContent = falta || 'Começar'; $('#espera').hidden = souDono; $('#espera').textContent = `${dono.n} começa a partida`;
}
$('#classes').append(...CLASSES.map(c => h('button', { class: 'cl', 'data-id': c.id, type: 'button', onclick: () => { eu.cl = c.id; guarda.por('classe', c.id); sala && sala.publicar(); pintarSala(); } }, h('span', { class: 'n' }, h('i', { style: 'background:' + c.cor, html: icone(c.id) }), c.nome), h('p', {}, h('b', {}, c.hab.nome + ': '), c.hab.desc), h('p', {}, h('b', {}, 'Especial, ' + c.ult.nome + ': '), c.ult.desc), h('p', {}, h('b', {}, 'Sempre ativa: '), c.passiva))));
$('#modos').append(...Object.entries(MODOS).map(([k, m]) => h('button', { 'data-v': k, onclick: () => { mudarPartida({ md: k }); } }, m.nome)));
$('#tempos').append(...[[120, '2 min'], [300, '5 min'], [600, '10 min']].map(([v, t]) => h('button', { 'data-v': v, onclick: () => { mudarPartida({ du: v }); } }, t)));
$('#comecar').onclick = () => { const s = sala.todos().filter(p => !p.sig); if (sala.pares.size > 1 && s.length && !avisou.sig) { avisou.sig = 1; return caixa('Falta escanear camiseta', `${s.map(p => p.n).join(', ')} ainda não escaneou. Sem isso o jogo pode não saber quem levou o tiro.`, 'Vou avisar'); } mudarPartida({ ph: 'jogo', vc: null, z: modo().sorteia ? sorteia(sala.todos()).id : null }); };

/* escanear camiseta */
$('#escanear').onclick = () => { if (!Visao.temCamera()) return explicarCamera(''); if (!Visao.pronto) return caixa('Só um instante', 'A mira ainda está carregando. Tente de novo em alguns segundos.'); fase = 'scan'; tela('scan'); $('#scanTxt').textContent = 'Vire a câmera pra você ou peça pra alguém apontar.'; };
$('#scanNao').onclick = abrirSala;
$('#scanSim').onclick = async () => {
  if (fase !== 'scan' || !Visao.temCamera()) return abrirSala(); const v = $('#video'), l = Math.min(innerWidth * .42, 190) / escalaVideo(1), L = []; $('#scanSim').disabled = true; $('#scanSim').textContent = 'Capturando…';
  for (let i = 0; i < 4; i++) { L.push(Visao.lerArea(v.videoWidth / 2 - l / 2, v.videoHeight / 2 - l / 2, l, l)); await new Promise(r => setTimeout(r, 70)); }
  $('#scanSim').disabled = false; $('#scanSim').textContent = 'Capturar'; eu.sig = L[0].sig.map((_, i) => +(L.reduce((s, x) => s + x.sig[i], 0) / L.length).toFixed(3)); eu.cor = L[2].cor; Som.acerto(true); vibrar(30); abrirSala();
};

/* ===== partida: a versão mais nova (v) sempre vence, então qualquer um pode assumir se o dono cair ===== */
function mudarPartida(m) { part = { ...part, ...m, v: part.v + 1, by: eu.id }; if (m.ph === 'jogo') { t0 = agora() + 5000; part.i = part.v; part.on = 1; } sala && sala.publicar(true); aoMudarFase(); }
function receberPartida(m) {
  const v = m.v | 0; if (v < part.v || (v === part.v && !(String(m.by) > part.by)) || !MODOS[m.md] || !['sala', 'jogo', 'fim'].includes(m.ph)) return;
  part = { v, ph: m.ph, md: m.md, du: limita(m.du | 0, 60, 1800), by: String(m.by).slice(0, 24), vc: typeof m.vc === 'number' || typeof m.vc === 'string' ? m.vc : null, z: typeof m.z === 'string' ? m.z.slice(0, 24) : null, on: limita(m.on | 0, 0, 99), i: m.i | 0 }; if (m.ph === 'jogo') t0 = agora() - limita(+m.el || 0, -6000, 1.9e6); aoMudarFase();
}
function aoMudarFase() {
  const f = part.ph === 'sala' ? 'sala' : part.ph + (part.ph === 'jogo' ? part.i : ''); if (part.ph === 'sala' && faseVista === 'sala') return pintarSala(); if (f === faseVista) return; faseVista = f;
  if (part.ph === 'sala') abrirSala(); else if (part.ph === 'jogo') iniciarPartida(); else mostrarFim();
}
function iniciarPartida() {
  fase = 'jogo'; treino = modo().coop ? { coop: true, on: true, onda: 0, pontos: 0, prox: 0 } : null; eu.ow = eu.pw = 0; fantasmas.clear(); if ($('#caixa').open) $('#caixa').close(); const tarde = decorrido() > 8000 && !modo().volta; if (modo().coop) { if (tmSala == null) tmSala = eu.tm; eu.tm = 0; } if (modo().sorteia) { if (tmSala == null) tmSala = eu.tm; eu.tm = part.z === eu.id || (part.md === 'contagio' && decorrido() > 8000) ? 1 : 0; } prepararJogador(); album.length = 0; ganhouXp = null; Object.assign(eu, { k: 0, d: 0, st: [0, 0, 0, 0, 0], viv: tarde ? 0 : 1 }); ult = 0; primeira = true; avisou = { sig: avisou.sig };
  if (modo().sorteia) setTimeout(() => { if (fase !== 'jogo') return; const z = part.z === eu.id, q = z ? eu : sala && sala.pares.get(part.z); if (part.md === 'chefe') diz(z ? 'Você é o chefão! Acabe com todos' : `${q ? q.n : 'Alguém'} é o chefão. Derrubem ele!`, 3600); else diz(z ? 'Você é o zumbi! Contamine todo mundo' : `${q ? q.n : 'Alguém'} é o zumbi. Fuja!`, 3600); }, 700);
  Cena.modo = treino ? 'treino' : 'camera'; Cena.limparPombos(); Cena.zerar(); tela('hud'); $('#feed').replaceChildren(); hudFixo(); sala.publicar(true); if (tarde) { $('#quem').textContent = 'A partida já tinha começado.'; voltaEm = 0; }
  if (treino) diz(Cena.pronta ? 'Defendam o quintal juntos!' : 'Este navegador não tem 3D: os pombos não vão aparecer', 3500); else if (!Visao.temCamera()) diz('Sem câmera: você pode ser atingido, mas não consegue mirar.', 5000);
}
function prepararJogador() { ef = {}; eu.hp = 100; eu.es = 0; eu.viv = 1; eu.inv = 0; eu.pro = 0; eu.mira = null; gatilho = false; recFim = 0; habEm = agora() + 3000; seguidas = 0; nums.length = 0; ARMAS.forEach(a => mun[a.id] = a.pente); trocarArma(indice(leva[0])); chEm = 0; ultAlvo = null; cxEm = 0; Cena.tirarCaixa(); $('#manchas').replaceChildren(); $('#hud').classList.remove('sabe');
  if (sala && part.md === 'chefe' && eu.tm === 1) { eu.es = esMax = 100 * limita(sala.pares.size, 1, 5); ef.es = Infinity; } else esMax = 60; $('#palco').classList.toggle('zumbi', !!sala && part.md === 'contagio' && eu.tm === 1); }
let esMax = 60, ganhouXp = null;
const placar = i => [...sala.todos(), ...fantasmas.values()].filter(p => p.tm === i).reduce((s, p) => s + p.k, 0);
function conferirFim() { // roda a cada 250 ms; o dono decide, os outros só se ele sumir
  if (fase !== 'jogo' || part.ph !== 'jogo' || !sala) return; const el = decorrido(), dono = sala.dono().id === eu.id, T = sala.todos(); let fim = !treino && el > part.du * 1000;
  if (treino && el > 1500) { const cota = cotaDaOnda(part.on, T.length); if (el > 2500 && !T.some(p => p.viv)) fim = true; else if (somaOnda() >= cota) { if (part.on >= ONDAS) fim = true; else if (dono) return mudarPartida({ on: part.on + 1 }); } }
  if (part.md === 'contagio' && el > 2500 && (!T.some(p => !p.tm && p.viv) || !T.some(p => p.tm))) fim = true; if (part.md === 'chefe' && el > 2500 && !T.some(p => p.tm && p.viv)) fim = true;
  if (!modo().volta && el > 3000) { const vivos = new Set(T.filter(p => p.viv).map(p => p.tm)); if (vivos.size < 2) fim = true; }
  if (!fim) { conferirFim.d = 0; return; } conferirFim.d = conferirFim.d || agora(); if (!dono && agora() - conferirFim.d < 3000) return; if (dono && agora() - conferirFim.d < 350) return;
  let vc; if (part.md === 'livre') { const o = [...T].sort((a, b) => b.k - a.k || a.d - b.d); vc = o.length > 1 && o[0].k === o[1].k && o[0].d === o[1].d ? -1 : o[0].id; }
  else if (treino) vc = T.some(p => p.viv) ? 0 : 1; else if (part.md === 'contagio') vc = T.some(p => !p.tm && p.viv) ? 0 : 1; else if (part.md === 'chefe') vc = T.some(p => p.tm && p.viv) ? 1 : 0;
  else { let a = placar(0), b = placar(1); if (part.md === 'ultimo') { const v = i => T.filter(p => p.tm === i && p.viv).length; if (v(0) !== v(1)) { a = v(0); b = v(1); } } vc = a === b ? -1 : a > b ? 0 : 1; }
  conferirFim.d = 0; mudarPartida({ ph: 'fim', vc });
}
function mostrarFim() {
  fase = 'fim'; Som.ritmo(0); Cena.tirarCaixa(); $('#palco').classList.remove('zumbi'); const coop = !!(treino && treino.coop); if (coop) treino = null; $('#palco').classList.remove('inverte'); $('#video').style.transform = ''; const T = sala ? sala.todos() : [eu], livre = part.md === 'livre', vc = part.vc, venceu = livre ? vc === eu.id : vc === eu.tm, g = livre && T.find(p => p.id === vc);
  $('#fimTit').textContent = vc === -1 ? 'Deu empate!' : livre ? (venceu ? 'Você ganhou!' : `${g ? g.n : 'Alguém'} ganhou!`) : coop || part.md === 'invasao' ? (vc ? 'Os pombos venceram!' : 'Quintal salvo!') : part.md === 'contagio' ? (vc ? 'Os zumbis venceram!' : 'Sobreviveram!') : part.md === 'chefe' ? (vc ? 'O chefão venceu!' : 'O chefão caiu!') : `Time ${TIMES[vc === 1 ? 1 : 0].nome} ganhou!`; $('#fim').style.setProperty('--c', vc === -1 || livre ? 'var(--fundo)' : part.md === 'invasao' ? (vc ? '#7d1512' : '#1d6a1f') : lados()[vc === 1 ? 1 : 0].escura); abertura();
  $('#fimSub').textContent = livre ? '' : part.md === 'invasao' ? `${vc ? `O time caiu na onda ${part.on} de ${ONDAS}` : `As ${ONDAS} ondas foram vencidas`}. ${T.reduce((s, p) => s + p.k, 0)} pombos derrubados.` : part.md === 'contagio' ? (vc ? 'Não sobrou ninguém sem mordida.' : `Resistiram: ${T.filter(p => !p.tm && p.viv).map(p => p.n).join(', ')}.`) : part.md === 'chefe' ? `${(sala && [...T].find(p => p.id === part.z) || { n: 'O chefão' }).n} ${vc ? 'resistiu até o fim.' : 'não aguentou a pressão.'}` : part.md === 'ultimo' ? (vc === -1 ? 'Os dois times terminaram iguais.' : venceu ? 'Vocês foram os últimos de pé.' : 'O outro time sobrou de pé.') : `Manga ${placar(0)} x ${placar(1)} Piscina`; listar(T); if (!ganhouXp && eu.st[0] + eu.d) ganhouXp = somarXp(30 + eu.k * 25 + eu.st[3] * .15 + (venceu ? 60 : 0)); mostrarXp(); mostrarAlbum(); Som.fim(venceu); if (venceu) Som.narrar('Vitória!');
  $('#deNovo').textContent = sala && sala.dono().id === eu.id ? 'Voltar pra sala' : `Esperando ${sala ? sala.dono().n : ''}`; $('#deNovo').disabled = !(sala && sala.dono().id === eu.id); tela('fim');
}
function listar(T) {
  const melhor = (f, min) => { const o = [...T].sort((a, b) => f(b) - f(a)); return o.length && f(o[0]) >= min ? o[0].id : null; }, pr = (p) => p.st[0] ? p.st[1] / p.st[0] : 0;
  const tit = [[melhor(p => p.st[2], 2), 'Só na cabeça'], [melhor(p => p.st[0] >= 15 ? pr(p) : 0, .5), 'Olho de gavião'], [melhor(p => p.st[4], 150), 'Ímã de tiro'], [melhor(p => p.st[0] >= 20 ? 1 - pr(p) : 0, .75), 'Atira no vento'], [melhor(p => p.st[3], 120), 'Mão pesada']];
  $('#rank').replaceChildren(...[...T].sort((a, b) => b.k - a.k || b.st[3] - a.st[3]).map(p => { const t = tit.filter(x => x[0] === p.id).slice(0, 2).map(x => x[1]); return h('li', { class: p.id === eu.id ? 'eu' : '' }, h('i', { style: 'background:' + corDe(p) }), h('div', {}, p.n, h('small', {}, `${p.st[3]} de dano, ${Math.round(pr(p) * 100)}% de acerto, ${p.st[2]} na cabeça`), t.length ? h('em', {}, t.join(' e ')) : null), h('div', { class: 'kd' }, String(p.k), h('small', {}, `caiu ${p.d}x`))); }));
}
$('#deNovo').onclick = () => { if (solo()) comecarTreino(); else mudarPartida({ ph: 'sala' }); }; $('#sairFim').onclick = sairDeTudo;

/* ===== quem está na mira ===== */
const escalaVideo = z => { const v = $('#video'); return v.videoWidth ? Math.max(innerWidth / v.videoWidth, innerHeight / v.videoHeight) * z : 1; };
const zoomAtual = () => fase === 'jogo' || fase === 'treino' ? ARMAS[arma].zoom : 1;
function naTela(x, y) { const v = $('#video'), k = escalaVideo(zoomAtual()), s = inverteu() ? -1 : 1; return [innerWidth / 2 + (x - v.videoWidth / 2) * k * s, innerHeight / 2 + (y - v.videoHeight / 2) * k * s]; }
const inverteu = () => ef.inverte > agora();
let alvo = null, vistoEm = 0;
function calcularAlvo(t) {
  let p = Visao.pose; alvo = null; if (treino && treino.coop) return; if (!p || t - p.t > Visao.validade() || (fase !== 'jogo' && fase !== 'treino')) { if (!p) for (const k in sims) delete sims[k]; return; }
  p = adiantar(p, t); const v = $('#video'), z = parteAtingida(p, v.videoWidth / 2, v.videoHeight / 2, 1), q = identificar(p, t);
  alvo = { pose: p, zona: z, quem: q, dist: p.dist }; const pe = alvoPerto(); if (pe) ultAlvo = { al: pe, t };
}
/* a mira está em cima ou quase em cima de alguém? (golpe de perto e explosão perdoam mais) */
function alvoPerto() { if (!alvo || alvo.zona) return alvo; const v = $('#video'), p = alvo.pose; return Math.hypot(p.centro[0] - v.videoWidth / 2, p.centro[1] - v.videoHeight / 2) < p.T * 1.5 ? alvo : null; }
function identificar(p, t) {
  if (fase === 'treino') return treino.boneco; const G = [...sala.pares.values()]; if (!G.length) return null; if (G.length === 1) return G[0]; // em dois, qualquer pessoa na mira é o adversário
  if (Visao.pose.nova) { for (const k in sims) delete sims[k]; Visao.pose.nova = false; }
  if (Visao.assinatura && vistoEm !== Visao.tAssinatura) { vistoEm = Visao.tAssinatura; for (const g of G) { const s = g.sig ? parecidas(Visao.assinatura, g.sig) : .3; sims[g.id] = sims[g.id] == null ? s : sims[g.id] * .6 + s * .4; } }
  let m = null; for (const g of G) if ((sims[g.id] || 0) > (m ? sims[m.id] : .5)) m = g;
  if (!m && Visao.assinatura) { const s = G.filter(g => !g.sig); if (s.length === 1) m = s[0]; } // não parece com ninguém e só um não escaneou: é ele
  return m;
}

/* ===== combate ===== */
function trocarArma(i) { arma = (i + ARMAS.length) % ARMAS.length; recFim = 0; Cena.usarArma(ARMAS[arma].id); $('#video').style.transform = ARMAS[arma].zoom > 1 ? `scale(${ARMAS[arma].zoom})` : ''; diz(`${ARMAS[arma].nome}, ${ARMAS[arma].tipo.toLowerCase()}`, 900); }
function recarregar() { const a = ARMAS[arma]; if (recFim || mun[a.id] >= a.pente || !eu.viv) return; recIni = agora(); recFim = recIni + a.recarga * (eu.cl === 'faisca' ? .65 : 1); Som.recarga(recFim - recIni); }
function tentarAtirar(t, toque) {
  const a = ARMAS[arma]; if (!emCombate() || !eu.viv || recFim) return; if (ef.gelo > t) { if (toque) { Som.seco(); diz('Sua arma está congelada'); } return; }
  const turbo = ef.turbo > t; if (t - ultTiro < a.cadencia * (turbo ? .5 : 1)) return; if (!turbo && mun[a.id] <= 0) { Som.seco(); return recarregar(); }
  ultTiro = t; if (!turbo) mun[a.id]--; eu.st[0]++; Som.tiro(a.id); vibrar(a.id === 'vespa' ? 8 : 18); if (ef.pro > t) ef.pro = 0;
  const f = (ef.cacador > t ? 2 : 1), pb = treino && mirarPombo(), cxa = !pb && mirarCaixa(); if (!turbo && mun[a.id] <= 0) setTimeout(recarregar, a.lento ? 500 : 160);
  if (cxa) return Cena.atirar(a, cxa.dist, abrirCaixa);
  if (a.lento) return Cena.atirar(a, pb ? pb.p.dist : alvo && alvo.zona ? limita(alvo.dist, 1.5, 12) : 8, pos => explodir(a, f, pos));
  const queda = d => a.queda ? mistura(1, .15, limita((d - a.queda[0]) / (a.queda[1] - a.queda[0]), 0, 1)) : 1, dano = (z, d) => Math.max(1, Math.round(a.dano * ZONAS[z].x * queda(d) * f));
  if (pb) { const dn = dano(pb.zona, pb.p.dist * .6); Cena.atirar(a, pb.p.dist, pos => acertarPombo(pb.p, dn, pb.zona, pos)); }
  else if (alvo && alvo.zona) { const al = alvo, dn = dano(al.zona, al.dist); Cena.atirar(a, limita(al.dist, 1.5, 12), pos => { if (pos) Cena.confete(pos, [al.quem && !treino ? corDe(al.quem) : '#ffcf1f', '#ffffff', '#ffcf1f'], al.zona === 'cabeca' ? 26 : 14, 1.7, limita(al.dist / 2.5, .8, 3)); }); acertarPessoa(al, dn, a, t); }
  else Cena.atirar(a, 14);
}
function explodir(a, f, pos) { // quem estiver na mira quando a manga chega leva cheio; perto, de raspão
  Som.splat(); if (pos) Cena.confete(pos, ['#ff8a1f', '#ffcf1f', '#ffffff', '#57b846'], 42, 3.2, 1.5); if (!emCombate() || !eu.viv) return; const dn = Math.round(a.dano * f);
  if (treino && pos) { let n = 0; const d0 = pos.clone().sub(Cena.cam.position), m = mirarPombo(); for (const p of [...Cena.pombos]) { if (!p.viva) continue; const v = p.g.getWorldPosition(new THREE.Vector3()); if (v.angleTo(d0) < .2 + Math.atan(p.raio / v.length())) { n++; acertarPombo(p, m && m.p === p ? dn : Math.round(dn * .6), 'tronco', null); } } if (n > 1) diz(`${n} de uma vez!`); if (n) return; }
  const al = alvoPerto(); if (al) acertarPessoa({ ...al, zona: al.zona || 'tronco' }, al.zona ? dn : Math.round(dn * .6), a, agora());
}
/* chinelada: botão ou balançada forte do celular */
function chinelada() {
  const t = agora(); if (!emCombate() || !eu.viv || t < chEm || ef.gelo > t) return; chEm = t + CHINELO.rec; eu.st[0]++; Som.chinelo(); vibrar(40); const f = ef.cacador > t ? 2 : 1;
  if (treino) { const fr = Cena.frente(); let m = null; for (const p of Cena.pombos) { if (!p.viva) continue; const v = p.g.getWorldPosition(new THREE.Vector3()), d = v.length(), g = v.angleTo(fr); if (d < 5.2 && g < .42 && (!m || g < m.g)) m = { p, g, d }; } if (m) return Cena.chinelar(m.d, pos => { Som.paf(); acertarPombo(m.p, CHINELO.dano * f, 'tronco', pos); }); }
  const al = alvoPerto() || (ultAlvo && t - ultAlvo.t < 900 ? ultAlvo.al : null), perto = al && al.dist <= CHINELO.alc, zumbi = !treino && part.md === 'contagio' && eu.tm === 1;
  Cena.chinelar(perto ? limita(al.dist, 1, 3.4) : 3.2, pos => { if (perto) { Som.paf(); if (pos) Cena.confete(pos, ['#1c62d6', '#ffffff', '#ffcf1f'], 22, 2.4); } });
  if (perto) acertarPessoa({ ...al, zona: 'tronco' }, zumbi ? 110 : CHINELO.dano * f, CHINELO, t); else diz(al ? 'Longe demais pro chinelo' : 'Chinelada no vento');
}
/* caixas surpresa */
function rodarCaixa(t) {
  if (!emCombate() || !Cena.pronta) return; const c = Cena.presente; if (c) { if (c.vida <= 0) Cena.tirarCaixa(); return; } if (!cxEm) cxEm = t + (treino ? 13000 : 17000) + Math.random() * 9000; if (t < cxEm || !eu.viv) return;
  cxEm = 0; const g = Cena.temGiro(); Cena.novaCaixa(treino || g ? { yaw: (Math.random() - .5) * (g ? 5 : 1.5), alt: .1 + Math.random() * .8, dist: 3.6 } : { yaw: .42, alt: 0, dist: 3.4, deriva: -.085 }); Som.caixa(); diz(g ? 'Caixa surpresa! Gire e procure' : 'Caixa surpresa! Atire nela', 2400);
}
function mirarCaixa() { const c = Cena.presente; if (!c || c.vida < .4) return null; const v = c.g.getWorldPosition(new THREE.Vector3()), d = v.length(); return v.angleTo(Cena.frente()) < Math.atan(.46 / d) ? { dist: d, c } : null; }
function darPremio() { const k = sorteia(['vida', 'escudo', 'dobro', 'turbo', 'especial']); aplicarPremio(k); diz(`Pipa premiada! ${PREMIOS[k]}`, 2400); }
function abrirCaixa(pos) {
  if (!Cena.presente || !emCombate()) return; if (pos) Cena.confete(pos, ['#ff4fa0', '#ffd21f', '#ffffff', '#1c8cff'], 46, 3, 1.6); Cena.tirarCaixa(); if (!eu.viv) return; const ops = Object.keys(PREMIOS).filter(k => (k !== 'azar' || (Visao.temCamera() && Math.random() < .5)) && (k !== 'vida' || eu.hp < 90)), k = sorteia(ops); aplicarPremio(k);
  grita(k === 'azar' ? 'Pegadinha!' : 'Prêmio!'); diz(PREMIOS[k], 2400); }
function aplicarPremio(k) {
  const t = agora(); if (k === 'vida') eu.hp = Math.min(100, eu.hp + 50); else if (k === 'escudo') { if (ef.es !== Infinity) { eu.es = Math.max(eu.es, 50); ef.es = t + 12000; } else eu.es += 50; } else if (k === 'dobro') ef.cacador = t + 8000; else if (k === 'turbo') { ef.turbo = t + 6000; recFim = 0; } else if (k === 'especial') ganharUlt(60); else ef.inverte = t + 5000;
  Som.premio(k !== 'azar'); vibrar([20, 30, 20]); sala && sala.publicar(true);
}
function acertarPessoa(al, dn, a, t) {
  const p = al.quem, cab = al.zona === 'cabeca'; if (treino) { const b = treino.boneco; eu.st[1]++; if (cab) eu.st[2]++; eu.st[3] += dn; b.hp -= dn; numero(dn, cab); Som.acerto(cab); ganharUlt(dn * .5); if (b.hp <= 0) { fotografar('Pessoa', a, al.zona); b.hp = 100; b.k++; grita('Derrubou!', true); Som.derrubou(); } return; }
  if (!p) return diz('Não reconheci a camiseta'); if (aliado(p)) { Som.aliado(); return diz(`${p.n} é do seu time`); } if (!p.viv) return diz(`${p.n} já caiu`); if (p.inv) return diz('Sumiu!'); if (p.pro) return diz(`${p.n} acabou de voltar, espere`);
  const tinta = a.lento || ef.bexiga || (eu.cl === 'pestinha' && Math.random() < .2); if (ef.bexiga) { ef.bexiga = false; diz('Splash! Tela suja'); }
  eu.st[1]++; if (cab) eu.st[2]++; numero(dn, cab); Som.acerto(cab); ganharUlt(dn * .55); sala.emitir({ t: 'tiro', to: p.id, dn, z: al.zona, a: a.id, tn: tinta ? 1 : 0 });
}
const numero = (v, cab, x = innerWidth / 2, y = innerHeight / 2) => nums.push({ v, cab, x: x + (Math.random() - .5) * 50, y: y - 30, t: agora() });
function ganharUlt(v) { const a = ult; ult = limita(ult + v, 0, 100); if (a < 100 && ult >= 100) { Som.habilidade(); diz(`${classe().ult.nome} pronto!`, 1600); } }

function levarTiro(dn, { de = null, zona = 'tronco', arma: a = '', tinta = 0 } = {}) {
  const t = agora(); if (!emCombate() || !eu.viv || eu.inv || ef.pro > t) return; if (zona === 'cabeca' && eu.cl === 'muralha') dn = Math.round(dn / ZONAS.cabeca.x);
  const m = a === 'mangueira' ? 2 : 1, abs = Math.min(eu.es, dn * m); eu.es -= abs; const antes = eu.hp; eu.hp = Math.max(0, Math.round(eu.hp - (dn - abs / m))); eu.st[4] += dn; ef.dor = t;
  Som.dano(); vibrar([40, 30, 60]); const d = $('#dor'); d.classList.remove('vai'); void d.offsetWidth; d.classList.add('vai'); if (tinta) sujar();
  if (antes > 30 && eu.hp <= 30 && eu.hp > 0) diz('Vida baixa!'); if (eu.hp <= 0) cair(de, zona, a, dn); else if (de) sala.emitir({ t: 'dn', to: de.id, dn });
}
function cair(de, zona, a, dn) {
  eu.viv = 0; eu.d++; eu.es = 0; seguidas = 0; gatilho = false; Som.caiu(); vibrar([120, 60, 200]); const w = ARMAS.find(x => x.id === a);
  if (solo()) return setTimeout(fimTreino, 1500); if (treino) { sala.emitir({ t: 'caiu' }); $('#quem').textContent = 'Os pombos te derrubaram.'; voltaEm = agora() + 8000; return; } sala.emitir({ t: 'morte', to: de.id, z: zona, a, dn }); $('#quem').textContent = a === 'chinelo' ? `${de.n} te deu uma chinelada.` : `${de.n} te acertou ${zona === 'tronco' ? 'no tronco' : zona === 'perna' ? 'na perna' : zona === 'braco' ? 'no braço' : 'na cabeça'}${w ? ' com a ' + w.nome : ''}.`;
  voltaEm = !modo().volta || (part.md === 'chefe' && eu.tm === 1) ? 0 : agora() + (part.md === 'contagio' ? 4000 : 6000); noFeed(nomeCor(de), ' derrubou você');
}
function levantar(vida = 100) { if (vida === 100 && part.md === 'contagio' && !eu.tm) { eu.tm = 1; $('#palco').classList.add('zumbi'); setTimeout(() => { grita('Você virou zumbi!', true); hudFixo(); }, 60); }  eu.viv = 1; eu.hp = vida; eu.es = 0; ef = { ...ef, pro: agora() + 3000, gelo: 0 }; voltaEm = 0; ARMAS.forEach(a => mun[a.id] = a.pente); recFim = 0; Som.voltou(); diz('De volta! 3 s de proteção', 1800); sala && sala.publicar(true); }

function aoEvento(p, e) { // tudo que chega é dado de outra pessoa: só valores conhecidos passam
  if (fase !== 'jogo') return; const meu = e.to === eu.id, zona = ZONAS[e.z] ? e.z : 'tronco', a = e.a === 'chinelo' || ARMAS.some(x => x.id === e.a) ? e.a : '';
  if (e.t === 'tiro' && meu && !aliado(p)) levarTiro(limita(e.dn | 0, 1, 210), { de: p, zona, arma: a, tinta: e.tn });
  else if (e.t === 'dn' && meu) eu.st[3] += limita(e.dn | 0, 0, 210);
  else if (e.t === 'morte') {
    const m = meu ? eu : sala.pares.get(e.to), cab = zona === 'cabeca'; if (m) noFeed(nomeCor(m), a === 'chinelo' ? ' deu chinelada em ' : cab ? ' na cabeça de ' : ' derrubou ', nomeCor(p));
    if (meu) { eu.k++; eu.st[3] += limita(e.dn | 0, 0, 210); seguidas++; ganharUlt(25); Som.derrubou(); vibrar([30, 40, 30]); const t = ['', '', 'Dupla!', 'Tripla!', 'Imparável!'][Math.min(seguidas, 4)]; fotografar(p.n, a === 'chinelo' ? CHINELO : ARMAS.find(x => x.id === a), zona); grita(a === 'chinelo' ? 'Chinelada!' : primeira ? 'Primeira queda!' : t || (cab ? 'Na cabeça!' : `Derrubou ${p.n}`), true); sala.publicar(true); }
    primeira = false;
  } else if (e.t === 'caiu' && treino) { noFeed(nomeCor(p), ' caiu! Aguentem'); Som.recado(); } else if (e.t === 'lev' && meu && aliado(p) && !eu.viv) { levantar(50); diz(`${p.n} te levantou!`, 2200); } else if (e.t === 'fx') efeito(e.k, p); else if (e.t === 'msg' && RECADOS[e.r | 0]) { noFeed(nomeCor(p), ': ' + RECADOS[e.r | 0]); Som.recado(); }
}

/* ===== habilidades ===== */
function usarHabilidade() {
  const t = agora(), c = classe(); if (!emCombate() || !eu.viv || t < habEm) return; const k = c.hab.id;
  if (k === 'curativo' && eu.hp >= 100) return diz('Sua vida já está cheia'); if (k === 'bexiga' && ef.bexiga) return;
  habEm = t + c.hab.rec; Som.habilidade(); vibrar(20);
  if (k === 'escudo') { if (ef.es === Infinity) eu.es += 50; else { eu.es = Math.max(eu.es, 50); ef.es = t + 8000; } diz('Escudo ligado'); } else if (k === 'curativo') { eu.hp = Math.min(100, eu.hp + 40); diz('+40 de vida'); }
  else if (k === 'sumir') { eu.inv = 1; ef.inv = t + 4000; diz('Ninguém te acerta por 4 s', 2000); } else if (k === 'bexiga') { ef.bexiga = true; diz('Próximo acerto vai sujar a tela', 1800); } else if (k === 'turbo') { ef.turbo = t + 5000; recFim = 0; diz('Turbo!'); }
  sala && sala.publicar(true);
}
function usarUlt() { const c = classe(); if (!emCombate() || !eu.viv || ult < 100) return; ult = 0; Som.ult(); vibrar([20, 30, 60]); grita(c.ult.nome + '!', true); efeito(c.ult.id, eu); if (sala) sala.emitir({ t: 'fx', k: c.ult.id }); }
function efeito(k, p) {
  const t = agora(), meu = p.id === eu.id, time = meu || (!solo() && aliado(p)), feitos = { fortaleza: 1, chance: 1, cacador: 1, inverter: 1, gelo: 1 }; if (!feitos[k]) return;
  if (!meu) noFeed(nomeCor(p), ' usou ' + CLASSES.find(c => c.ult.id === k).ult.nome);
  if (k === 'fortaleza' && time && eu.viv) { eu.es = Math.max(eu.es, Math.min(120, eu.es + 60)); if (ef.es !== Infinity) ef.es = t + 12000; if (!meu) { diz('Escudo pro time todo!'); Som.habilidade(); } }
  else if (k === 'chance' && time) { if (!eu.viv) levantar(60); else { eu.hp = Math.min(100, eu.hp + 60); if (!meu) { diz('+60 de vida pro time!'); Som.voltou(); } } }
  else if (k === 'cacador' && meu) ef.cacador = t + 8000;
  else if (k === 'inverter' || k === 'gelo') { if (treino) treino[k === 'gelo' ? 'gelo' : 'tonto'] = t + (k === 'gelo' ? 4000 : 6000); else if (!time) { if (k === 'gelo') ef.gelo = t + 4000; else { ef.inverte = t + 6000; diz('Mundo invertido!', 2000); } Som.ult(); vibrar(200); } }
}
function sujar() {
  Som.splat(); const M = $('#manchas'), cores = ['#d63bb0', '#ffcf1f', '#22b8a6', '#7a4ff0']; if (M.children.length > 14) return;
  for (let i = 0; i < 6; i++) { const r = 60 + Math.random() * 90, n = 11; let d = ''; for (let j = 0; j < n; j++) { const a = j / n * 6.283, b = (j + .5) / n * 6.283, R = r * (.72 + Math.random() * .5), q = r * 1.12; d += (j ? 'Q' : 'M') + (j ? `${Math.cos(a - .28) * q} ${Math.sin(a - .28) * q} ` : '') + `${Math.cos(a) * R} ${Math.sin(a) * R}`; } const s = h('span', { html: `<svg width="1" height="1" style="left:${8 + Math.random() * 84}%;top:${12 + Math.random() * 62}%"><path d="${d}Z" fill="${sorteia(cores)}"/><circle cx="${r * 1.2}" cy="${-r * .5}" r="${r * .16}" fill="${cores[i % 4]}"/><ellipse cx="${-r * .3}" cy="${-r * .3}" rx="${r * .22}" ry="${r * .12}" fill="#fff" opacity=".5"/></svg>` }).firstChild; M.append(s); setTimeout(() => s.style.transform = 'translateY(70px)', 60); setTimeout(() => s.style.opacity = 0, 4000 + i * 150); setTimeout(() => s.remove(), 5400 + i * 150); }
}

/* ===== álbum: uma foto de cada queda, guardada só na memória ===== */
function fotografar(nome, a, zona) {
  const v = $('#video'); if (!Visao.temCamera() || album.length >= 12) return; const c = document.createElement('canvas'), x = c.getContext('2d'), W = v.videoWidth, H = v.videoHeight, p = alvo && alvo.pose; c.width = 480; c.height = 590;
  const s = limita(p ? p.T * 4 : Math.min(W, H), 120, Math.min(W, H)), px = limita((p ? p.centro[0] : W / 2) - s / 2, 0, W - s), py = limita((p ? p.centro[1] - p.T * .3 : H / 2) - s / 2, 0, H - s);
  x.fillStyle = '#fff'; x.fillRect(0, 0, 480, 590); x.drawImage(v, px, py, s, s, 22, 22, 436, 436); x.save(); x.translate(382, 104); x.rotate(.18); x.fillStyle = '#ffcf1f'; x.strokeStyle = '#0f2236'; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i < 24; i++) { const an = i / 24 * 6.283, r = i % 2 ? 58 : 82; x.lineTo(Math.cos(an) * r, Math.sin(an) * r); } x.closePath(); x.stroke(); x.fill(); x.fillStyle = '#0f2236'; x.textAlign = 'center'; x.font = `400 30px ${FT}`; x.fillText(a && a.id === 'chinelo' ? 'PAF!' : zona === 'cabeca' ? 'TOIM!' : 'PÁ!', 0, 11); x.restore();
  x.fillStyle = '#0f2236'; x.textAlign = 'left'; let f = 40; do { x.font = `400 ${f}px ${FT}`; f -= 2; } while (x.measureText(nome + ' caiu!').width > 430 && f > 16); x.fillText(nome + ' caiu!', 24, 518); x.font = `500 21px ${FB}`; x.fillText(`${a ? (a.id === 'chinelo' ? 'Chinelada' : a.nome) : 'Tiro'}, por ${eu.n}`, 24, 556);
  album.push({ url: c.toDataURL('image/jpeg', .86), nome });
}
function mostrarAlbum() {
  $('#album').hidden = !album.length; $('#fotos').replaceChildren(...album.map((f, i) => h('button', { type: 'button', 'aria-label': `Foto: ${f.nome} caiu`, style: `transform:rotate(${[-2.5, 1.8, -1, 2.6][i % 4]}deg)`, onclick: () => verFoto(f, i) }, h('img', { src: f.url, alt: `${f.nome} caiu` }))));
}
function verFoto(f, i) {
  const nome = `guerra-de-quintal-${i + 1}.jpg`, corpo = [h('img', { src: f.url, alt: `${f.nome} caiu`, style: 'width:100%;border-radius:8px;box-shadow:0 0 0 1px #ccd8e0;display:block;margin-bottom:12px' })];
  if (!noClaude) corpo.push(h('button', { class: 'bt', type: 'button', style: 'width:100%;margin-bottom:12px', onclick: async () => { const b = await (await fetch(f.url)).blob(), arq = new File([b], nome, { type: 'image/jpeg' }); if (navigator.canShare && navigator.canShare({ files: [arq] }) && !temMouse) { try { await navigator.share({ files: [arq] }); } catch (e) {} } else h('a', { href: f.url, download: nome }).click(); } }, 'Salvar ou mandar')); caixa(`${f.nome} caiu!`, corpo, 'Fechar');
}

/* ===== níveis, pinturas e arsenal ===== */
function somarXp(v) { const antes = xp, a = nivelDe(xp); xp = Math.round(xp + Math.max(0, v)); guarda.por('xp', xp); eu.nv = nivelDe(xp); return { antes, ganho: xp - antes, subiu: eu.nv > a }; }
const patente = n => PATENTES[Math.min(PATENTES.length - 1, (n - 1) / 2 | 0)], fracao = () => { const n = nivelDe(xp), a = xpDoNivel(n); return (xp - a) / (xpDoNivel(n + 1) - a); };
function mostrarXp() {
  const g = ganhouXp; $('#xpFim').hidden = !g; if (!g) return; const n = nivelDe(xp), novas = PINTURAS.filter(p => p.nv > nivelDe(g.antes) && p.nv <= n).map(p => p.nome);
  $('#xpFim b').textContent = g.subiu ? `Subiu pro nível ${n}!` : `Nível ${n}, ${patente(n)}`; $('#xpFim span').textContent = `+${g.ganho} de experiência${novas.length ? `. Pintura liberada: ${novas.join(', ')}` : ''}`; const u = $('#xpFim u'); u.style.transition = 'none'; u.style.transform = `scaleX(${g.subiu ? 0 : (g.antes - xpDoNivel(n)) / (xpDoNivel(n + 1) - xpDoNivel(n))})`; void u.offsetWidth; u.style.transition = ''; u.style.transform = `scaleX(${fracao()})`; if (g.subiu) setTimeout(() => Som.premio(true), 1300);
}
let vendo = 'pipoca';
function abrirArsenal() { voltarPra = fase === 'sala' ? 'sala' : 'inicio'; Som.ligar(); fase = 'arsenal'; vendo = leva[0]; Cena.limparPombos(); Cena.zerar(); Cena.modo = 'arsenal'; tela('arsenal'); pintarArsenal(); }
$('#irArsenal').onclick = abrirArsenal; $('#trocarArmas').onclick = abrirArsenal; $('#arsVoltar').onclick = () => { if (voltarPra === 'sala' && sala) abrirSala(); else { fase = 'fora'; abertura(); tela('inicio'); } };
function pintarArsenal() {
  const n = nivelDe(xp), a = ARMAS[indice(vendo)], tem = leva.includes(a.id), pt = pintura(); Cena.usarArma(a.id); Cena.pintar(pt); $('#nivel b').textContent = `Nível ${n}`; $('#nivel span').textContent = patente(n); $('#nivel u').style.transform = `scaleX(${fracao()})`;
  $('#abas').replaceChildren(...ARMAS.map(w => h('button', { type: 'button', 'aria-pressed': w.id === a.id, class: leva.includes(w.id) ? 'tem' : '', onclick: () => { vendo = w.id; Som.seco(); pintarArsenal(); } }, w.nome)));
  $('#aNome').textContent = a.nome; $('#aDesc').textContent = `${a.tipo}. ${a.desc}`; const cad = 1000 / a.cadencia;
  $('#aBarras').replaceChildren(...[['Dano', a.dano / 72], ['Velocidade', Math.log(1 + cad) / Math.log(15)], ['Alcance', a.alc]].map(([t, v]) => h('div', {}, h('span', {}, t), h('i', {}, h('u', { style: `transform:scaleX(${limita(v, .06, 1)})` })))));
  const b = $('#aLeva'); b.textContent = tem ? (leva.length > 1 ? 'Tirar da mochila' : 'Sua única arma') : leva.length < 3 ? 'Levar pra partida' : `Trocar por ${ARMAS[indice(leva[2])].nome}`; b.disabled = tem && leva.length < 2; b.classList.toggle('p', !tem);
  b.onclick = () => { if (tem) leva = leva.filter(x => x !== a.id); else leva = [...leva.slice(0, 2), a.id]; guarda.por('leva', leva); Som.recarga(500); pintarArsenal(); }; $('#aMochila').textContent = `Na mochila (${leva.length} de 3): ${leva.map(id => ARMAS[indice(id)].nome).join(', ')}`;
  $('#peles').replaceChildren(...PINTURAS.map(p => { const ok = p.nv <= n; return h('button', { type: 'button', 'aria-pressed': p.id === pt.id, disabled: ok ? null : '', onclick: () => { guarda.por('pintura', p.id); Som.habilidade(); pintarArsenal(); } }, h('i', { style: 'background:' + (p.arco ? 'conic-gradient(#ff3352,#ffcf1f,#3fd36a,#1c8cff,#d63bb0,#ff3352)' : p.cor || a.cor), html: ok ? '' : icone('cadeado', 20) }), h('span', {}, ok ? p.nome : `Nível ${p.nv}`)); }));
}

/* ===== telão: acompanha a sala numa TV ou notebook, sem jogar ===== */
let tlRel = 0; if (innerWidth >= 760 || temMouse) $('#verTelao').hidden = false;
$('#verTelao').onclick = async () => {
  const c = $('#codigo').value.trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(c)) { $('#codigo').focus(); return caixa('Telão da partida', 'Digite o código da sala e abra o telão numa TV ou notebook. Ele mostra a vida de todo mundo, as quedas e o placar ao vivo.'); }
  Som.ligar(); telaAcesa(); part = { v: 0, ph: 'sala', md: 'times', du: 300, by: '', vc: null, z: null, on: 0, i: 0 }; fase = 'telao'; abertura(); tela('telao'); $('#tlFeed').replaceChildren(); $('#tlCod').textContent = c; fazerConvite(c); setTimeout(() => { $('#tlQr').innerHTML = $('#qr').innerHTML; $('#tlQr').hidden = noClaude || !$('#qr').innerHTML; }, 900);
  let vista = ''; const conta = (...x) => { const f = $('#tlFeed'); f.prepend(h('li', {}, ...x)); while (f.children.length > 7) f.lastChild.remove(); };
  sala = new Sala(c, { id: eu.id + 't', n: 'Telão', jt: 9e15, h: 0, tm: 0, k: 0, viv: 0 }, {
    aoStatus: ok => { $('#tlEstado').textContent = ok ? '' : 'Reconectando…'; }, aoMudar() {},
    aoEstado(m) { const v = m.v | 0; if (v < part.v || !MODOS[m.md] || !['sala', 'jogo', 'fim'].includes(m.ph)) return; part = { ...part, v, ph: m.ph, md: m.md, du: m.du | 0, vc: m.vc, z: typeof m.z === 'string' ? m.z : null, on: m.on | 0 }; if (m.ph === 'jogo') t0 = agora() - (+m.el || 0); const k = m.ph + (m.ph === 'jogo' ? m.i : ''); if (k !== vista) { vista = k; if (m.ph === 'jogo') { $('#tlFeed').replaceChildren(); Som.narrar('Preparem-se!'); } } },
    aoEvento(p, e) { const a = e.a === 'chinelo', cab = e.z === 'cabeca'; if (e.t === 'morte') { const q = sala.pares.get(e.to); if (!q) return; conta(nomeCor(q), a ? ' deu chinelada em ' : cab ? ' acertou na cabeça de ' : ' derrubou ', nomeCor(p)); Som.derrubou(); Som.narrar(`${q.n} ${a ? 'deu uma chinelada em' : 'derrubou'} ${p.n}`); } else if (e.t === 'caiu') conta(nomeCor(p), ' caiu'); else if (e.t === 'fx') { const u = CLASSES.find(c => c.ult.id === e.k); if (u) conta(nomeCor(p), ' usou ' + u.ult.nome); } else if (e.t === 'msg' && RECADOS[e.r | 0]) conta(nomeCor(p), ': ' + RECADOS[e.r | 0]); },
  }); sala.mudo = true; clearInterval(tlRel); tlRel = setInterval(pintarTelao, 250); pintarTelao(); try { await sala.entrar(); } catch (e) { $('#tlEstado').textContent = 'Não consegui conectar nessa sala.'; }
};
$('#tlSair').onclick = sairDeTudo;
function pintarTelao() {
  if (fase !== 'telao' || !sala) return; const T = [...sala.pares.values()].sort((a, b) => b.k - a.k || a.d - b.d), m = modo(), el = decorrido() / 1000, jogando = part.ph === 'jogo', L = part.md === 'livre' || m.coop ? null : lados(), soma = i => T.filter(p => p.tm === i).reduce((s, p) => s + p.k, 0), de = i => T.filter(p => p.tm === i);
  $('#tlModo').textContent = m.nome; const s = Math.max(0, Math.ceil(part.du - Math.max(0, el)));
  $('#tlRelogio').textContent = !T.length ? 'Esperando jogadores' : part.ph === 'sala' ? `${T.length} na sala` : part.ph === 'fim' ? (part.vc === -1 ? 'Empate!' : m.coop ? (part.vc ? 'Os pombos venceram!' : 'Quintal salvo!') : part.md === 'livre' ? `${(T.find(p => p.id === part.vc) || { n: 'Alguém' }).n} ganhou!` : `${L[part.vc ? 1 : 0].nome}: vitória!`) : el < 0 ? String(Math.ceil(-el)) : m.coop ? `Onda ${part.on} de ${ONDAS}` : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`;
  const cartao = p => h('li', { class: jogando && !p.viv ? 'fora' : '' }, h('i', { style: 'background:' + CLASSES.find(c => c.id === p.cl).cor, html: icone(p.cl, 26) }), h('div', {}, h('b', {}, p.n), h('span', { class: 'v' }, h('u', { style: `transform:scaleX(${p.hp / 100})` }), p.es > 0 ? h('s', { style: `transform:scaleX(${Math.min(1, p.es / (part.md === 'chefe' ? 300 : 60))})` }) : null)), h('em', {}, String(p.k)));
  $('#tlTimes').className = L ? '' : 'um'; $('#tlTimes').replaceChildren(...(L ? L.map((l, i) => h('div', { style: 'background:' + l.cor }, h('h3', {}, l.nome, h('span', {}, String(part.md === 'contagio' || part.md === 'ultimo' ? de(i).filter(p => p.viv || !jogando).length : soma(i)))), h('ul', {}, ...de(i).map(cartao)))) : [h('div', { style: 'background:var(--tinta)' }, h('h3', {}, m.coop ? 'Defensores' : 'Placar', m.coop && jogando ? h('span', {}, part.on % 4 ? `${Math.min(cotaDaOnda(part.on, T.length), Math.floor(T.reduce((s, p) => s + (p.ow === part.on ? p.pw : 0), 0)))} de ${cotaDaOnda(part.on, T.length)}` : `Chefe: ${Math.max(0, Math.ceil(100 - T.reduce((s, p) => s + (p.ow === part.on ? p.pw : 0), 0) / cotaDaOnda(part.on, T.length) * 100))}%`) : null), h('ul', {}, ...T.map(cartao)))]));
}

/* ===== instalar no celular (só fora do Claude) ===== */
if (!noClaude && location.protocol.startsWith('http')) {
  document.head.append(h('link', { rel: 'manifest', href: 'manifest.webmanifest' }), h('link', { rel: 'apple-touch-icon', href: 'icones/192.png' }), h('link', { rel: 'icon', href: 'icones/192.png' }));
  if (self.isSecureContext && navigator.serviceWorker) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  let conv = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); conv = e; $('#instalar').hidden = false; }); $('#instalar').onclick = async () => { if (!conv) return; conv.prompt(); await conv.userChoice; conv = null; $('#instalar').hidden = true; };
}

/* recados pra mandar enquanto espera voltar */
$('#recados').append(...RECADOS.map((r, i) => h('button', { type: 'button', onclick: () => { if (!sala || agora() - recadoEm < 1500) return; recadoEm = agora(); sala.emitir({ t: 'msg', r: i }); noFeed(nomeCor(eu), ': ' + r); Som.recado(); } }, r)));
setInterval(() => { if (fase !== 'sala') return; const m = $('#miraTxt'), f = Visao.fps; m.textContent = !Visao.temCamera() ? 'Câmera desligada' : !Visao.pronto ? 'Carregando a mira…' : f >= 9 ? `Mira pronta (${Math.round(f)} leituras por segundo)` : f > 0 ? `Mira lenta (${Math.round(f)} por segundo). Feche outros aplicativos.` : 'Mira pronta'; }, 1000);

/* ===== treino: pombos-robô ===== */
async function comecarTreino() {
  if ($('#nome').value.trim()) pegarNome(); else eu.n = 'Você'; await ligarSensores(); if (!Visao.temCamera()) await ligarCamera();
  if (!Cena.pronta) { await cenaPronta; if (!Cena.pronta) return caixa('Treino indisponível', 'Este navegador não tem 3D (WebGL). A partida com amigos ainda funciona.'); }
  treino = { on: false, onda: 0, pontos: 0, ini: agora() + 3000, tuto: guarda.ler('tuto') ? null : 0, boneco: { id: 'boneco', n: 'Pessoa', hp: 100, viv: 1, k: 0, tm: 1 } }; fase = 'treino'; eu.tm = 0; Object.assign(eu, { k: 0, d: 0, st: [0, 0, 0, 0, 0] }); album.length = 0; $('#palco').classList.remove('zumbi'); prepararJogador(); ult = 40; Cena.modo = 'treino'; Cena.limparPombos(); Cena.zerar(); tela('hud'); $('#feed').replaceChildren(); hudFixo();
  if (treino.tuto === null) diz(Visao.temCamera() ? 'Procure os pombos em volta de você' : temMouse ? 'Mova o mouse pra mirar e clique pra atirar' : 'Arraste o dedo pra mirar', 3000);
}
function novaOnda() {
  const T = treino, n = ++T.onda, chefe = n % 4 === 0, larg = Cena.temGiro() ? 1.7 : .75; Som.ritmo(chefe ? 142 : Math.min(108 + n * 3, 136)); grita(chefe ? 'Pombo chefe!' : `Onda ${n}`, true); Som.pombo(); T.espera = 0;
  const qtd = chefe ? 1 + (n / 4 | 0) : Math.min(2 + n, 8); for (let i = 0; i < qtd; i++) Cena.novoPombo({ yaw: ((i + .5) / qtd - .5) * larg * 2 * (.5 + Math.random() * .5), alt: -.2 + Math.random() * 1.5, dist: (chefe && !i ? 5 : 3.4) + Math.random() * 2.6, vida: chefe && !i ? 160 + n * 25 : 30 + n * 6, chefe: chefe && !i, tipo: chefe && !i ? 'pombo' : sortearTipo(n) });
}
const sortearTipo = n => { const r = Math.random(); return n >= 2 && r < .22 ? 'bomba' : n >= 3 && r > .88 ? 'pipa' : 'pombo'; };
/* ===== invasão: cada um vê os seus pombos, mas a onda e a vida do chefe são do time ===== */
const somaOnda = () => [...sala.todos(), ...fantasmas.values()].reduce((s, p) => s + (p.ow === part.on ? p.pw : 0), 0);
function rodarInvasao(t, dt) {
  const T = treino, n = part.on, chefe = n % 4 === 0, el = decorrido(); if (el < 0 || !Cena.pronta) return; const larg = Cena.temGiro() ? 1.7 : .75, novo = o => Cena.novoPombo({ yaw: (Math.random() - .5) * 2 * larg, alt: -.2 + Math.random() * 1.5, dist: 3.4 + Math.random() * 2.4, vida: 28 + n * 6, tipo: sortearTipo(n), ...o });
  if (T.onda !== n) {
    const primeira = !T.onda; T.onda = n; eu.ow = n; eu.pw = 0; sala.publicar(true); Cena.pombos.forEach(p => { if (p.viva) { p.viva = false; Cena.confete(p.g.getWorldPosition(new THREE.Vector3()), ['#8fa3b5', '#ffffff'], 10, 2); } });
    if (!primeira && eu.viv) eu.hp = Math.min(100, eu.hp + 25); if (!primeira || chefe) { grita(chefe ? (n >= ONDAS ? 'Chefe final!' : 'Pombo chefe!') : `Onda ${n}!`, true); Som.pombo(); } if (chefe) { const c = novo({ alt: .7, dist: 5, vida: cotaDaOnda(n, sala.todos().length), chefe: true, tipo: 'pombo', yaw: 0 }); c.max = c.vida; } T.prox = t + 600;
  }
  const vivos = Cena.pombos.filter(p => p.viva), quer = chefe ? 3 : Math.min(2 + Math.ceil(n / 2), 6); if (vivos.length < quer && t > T.prox) { T.prox = t + 850; novo({}); }
  const b = vivos.find(p => p.chefe); if (b) { b.max = cotaDaOnda(n, sala.todos().length); b.vida = Math.max(1, b.max - somaOnda()); }
  if (eu.viv) moverPombos(vivos, t, dt);
}
/* ===== resgate: segurar a mira num aliado caído ===== */
let resg = { id: null, p: 0, ate: 0 };
const temAliado = () => !!sala && !treino && [...sala.pares.values()].some(p => p.viv && aliado(p)), podeResgatar = () => part.md !== 'contagio' && !(part.md === 'chefe' && eu.tm === 1);
function rodarResgate(t, dt) {
  const q = alvo && alvo.zona && alvo.quem; if (q && eu.viv && !q.viv && aliado(q) && podeResgatar() && alvo.dist < 6 && emCombate() && t > resg.ate) { if (resg.id !== q.id) resg = { id: q.id, p: 0, ate: 0 }; resg.p += dt / 2.6; if (resg.p >= 1) { resg = { id: null, p: 0, ate: t + 2500 }; sala.emitir({ t: 'lev', to: q.id }); Som.voltou(); vibrar(60); ganharUlt(20); grita('Resgate!', true); } }
  else resg.p = Math.max(0, resg.p - dt * 1.5);
}
/* ===== tutorial do primeiro treino ===== */
const TUTO = [
  ['Coloque o pombo bem no meio da mira', () => !!mirarPombo()],
  [temMouse ? 'Clique pra atirar nele' : 'Toque no botão vermelho pra atirar', () => eu.st[1] >= 3],
  [temMouse ? 'Aperte R pra recarregar' : 'Recarregue: botão da seta redonda, ou aponte o celular pro chão', () => recFim > 0],
  [temMouse ? 'Aperte Q pra usar sua habilidade' : 'Use sua habilidade: botão colorido na esquerda', () => habEm > agora()],
  [temMouse ? 'Aperte F pra dar uma chinelada' : 'Agora dê uma chinelada: botão do chinelo', () => chEm > agora()],
];
function rodarTutorial(t) {
  const T = treino; if (!Cena.pombos.some(p => p.viva)) { const p = Cena.novoPombo({ yaw: .22, alt: .25, dist: 2.7, vida: 9999 }); p.manso = true; }
  const p = Cena.pombos.find(x => x.viva); if (p) { p.yawAlvo = Math.sin(t / 2600) * .25; p.altAlvo = .2 + Math.sin(t / 1900) * .2; p.vida = p.max = 9999; }
  if (T.passo !== T.tuto) { T.passo = T.tuto; T.ok = 0; if (T.tuto === 3) { habEm = 0; if (eu.cl === 'doutora') eu.hp = 60; } if (T.tuto === 4) chEm = 0; $('#dica').hidden = false; $('#dica b').textContent = `${T.tuto + 1} de ${TUTO.length}`; $('#dica span').textContent = TUTO[T.tuto][0]; $('#dica').classList.remove('feito'); }
  if (!T.ok && TUTO[T.tuto][1]()) { T.ok = t + 750; Som.premio(true); $('#dica').classList.add('feito'); } if (T.ok && t > T.ok) { if (++T.tuto >= TUTO.length) fimTutorial(); }
}
function fimTutorial() { if (!treino) return; guarda.por('tuto', 1); treino.tuto = null; $('#dica').hidden = true; Cena.pombos.forEach(p => { p.viva = false; }); ult = Math.max(ult, 40); diz('Agora é pra valer!', 1800); treino.espera = agora() + 1500; }
$('#pular').onclick = fimTutorial;
function mirarPombo() {
  const f = Cena.frente(); let m = null; for (const p of Cena.pombos) { if (!p.viva) continue; const v = p.g.getWorldPosition(new THREE.Vector3()), d = v.length(), ang = v.angleTo(f), r = Math.atan((p.raio * 1.25 + .05) / d) * (1); if (ang < r && (!m || d < m.p.dist)) { const c = new THREE.Vector3(0, .28, .3).applyMatrix4(p.g.matrixWorld); m = { p, zona: p.tipo !== 'pipa' && c.angleTo(f) < Math.atan(p.raio * .52 / d) ? 'cabeca' : 'tronco' }; } } return m;
}
function acertarPombo(p, dn, z, pos) {
  if (!treino || !p.viva) return; const cab = z === 'cabeca', s = Cena.naTela(p.g.getWorldPosition(new THREE.Vector3())); eu.st[1]++; if (cab) eu.st[2]++; eu.st[3] += dn; p.dor = 1; if (treino.coop && p.chefe) { eu.pw += dn; sala.publicar(); p.vida = Math.max(1, p.max - somaOnda()); } else p.vida -= dn; numero(dn, cab, s ? s.x : undefined, s ? s.y : undefined); Som.acerto(cab); ganharUlt(dn * .4); if (pos) Cena.confete(pos, ['#8fa3b5', '#ffffff', '#3fd0a0', '#ffcf1f'], 12);
  if (eu.cl === 'pestinha' && (ef.bexiga || Math.random() < .2)) { ef.bexiga = false; p.prox += 3; Cena.confete(p.g.getWorldPosition(new THREE.Vector3()), ['#d63bb0', '#7a4ff0'], 20, 2); }
  if (p.vida <= 0) { p.viva = false; eu.k++; treino.pontos += (p.chefe ? 500 : p.tipo === 'pipa' ? 300 : p.tipo === 'bomba' ? 150 : 100) + (cab ? 50 : 0); if (treino.coop) { if (part.on % 4) eu.pw++; sala.publicar(); } if (p.tipo === 'pipa') darPremio(); seguidas++; Som.derrubou(); Cena.confete(p.g.getWorldPosition(new THREE.Vector3()), ['#ff8a1f', '#ffffff', '#5d7184', '#ffcf1f'], 34, 2.6, 1.5); if (seguidas % 5 === 0) grita(`${seguidas} seguidos!`, true); }
}
function rodarTreino(t, dt) {
  const T = treino; if (!T.on) { const s = Math.ceil((T.ini - t) / 1000); if (s !== T.c) { T.c = s; if (s > 0) { grita(String(s)); Som.bip(); } else { T.on = true; Som.bip(true); Som.ritmo(112); if (T.tuto == null) novaOnda(); } } return; }
  if (T.tuto != null) return rodarTutorial(t); if (!eu.viv) return; const vivos = Cena.pombos.filter(p => p.viva);
  if (!vivos.length) { if (!T.espera) { T.espera = t + 2200; if (T.onda) { eu.hp = Math.min(100, eu.hp + 25); diz('Onda limpa! +25 de vida', 1800); } } else if (t > T.espera) novaOnda(); return; }
  moverPombos(vivos, t, dt);
}
function moverPombos(vivos, t, dt) {
  const T = treino, gelo = T.gelo > t;
  for (const p of vivos) {
    if (gelo) continue;
    if (p.tipo === 'pipa') { p.sai -= dt; if (p.sai <= 0) { p.viva = false; p.cai = .9; continue; } p.muda = (p.muda || .5) - dt; if (p.muda <= 0) { p.muda = .7 + Math.random() * .6; const l = Cena.temGiro() ? 1.8 : .75; p.yawAlvo = limita(p.yaw + (Math.random() - .5) * 2.8, -l, l); p.altAlvo = Math.random() * 1.5; } continue; }
    if (p.tipo === 'bomba') { // vem pra cima de você: derrube antes que chegue
      p.pavio = (p.pavio ?? 1.8) - dt; if (p.pavio > 0) continue; p.distAlvo = p.dist - (T.tonto > t || eu.inv ? .2 : 1); p.altAlvo = 0; p.alerta = .5; p.bipe = (p.bipe || 0) - dt; if (p.bipe <= 0) { p.bipe = limita(p.dist * .16, .12, .7); Som.tom(1250, 1250, .05, { tipo: 'square', vol: .13 }); }
      if (p.dist < 1.2) { p.viva = false; p.cai = 1; Cena.confete(p.g.getWorldPosition(new THREE.Vector3()), ['#ff8a1f', '#e5203f', '#ffcf1f', '#22242c'], 40, 3, 1.4); Som.tiro('trovao'); levarTiro(22); } continue;
    }
    p.muda = (p.muda || 1.5) - dt; if (p.muda <= 0) { p.muda = 1.6 + Math.random() * 2.2; const l = Cena.temGiro() ? 1.8 : .8; p.yawAlvo = limita(p.yaw + (Math.random() - .5) * 1.5, -l, l); p.altAlvo = -.35 + Math.random() * 1.7; p.distAlvo = (p.chefe ? 4 : 2.8) + Math.random() * 3; }
    if (p.alerta > 0) { p.alerta -= dt; if (p.alerta <= 0) { Som.pombo(); Cena.cuspir(p, () => { if (treino && treino.tonto > agora()) return; levarTiro(p.chefe ? 14 : 7); }); } } else { p.prox -= dt * (T.tonto > t || eu.inv ? .15 : 1); if (p.prox <= 0) { p.alerta = .75; p.prox = Math.max(1.6, 4 - T.onda * .15) + Math.random() * 2.5; } }
  }
}
function fimTreino() { if (!treino) return; fase = 'fim'; Som.ritmo(0); Cena.tirarCaixa(); ganhouXp = somarXp(treino.pontos * .07); mostrarXp(); mostrarAlbum(); const T = treino, rec = guarda.ler('recorde') || 0; if (T.pontos > rec) guarda.por('recorde', T.pontos); $('#fim').style.setProperty('--c', 'var(--fundo)'); $('#fimTit').textContent = `${T.pontos} pontos`; $('#fimSub').textContent = T.pontos > rec ? `Novo recorde! Você chegou na onda ${T.onda}.` : `Onda ${T.onda}. Seu recorde é ${rec}.`; listar([eu]); $('#deNovo').disabled = false; $('#deNovo').textContent = 'De novo'; Som.fim(T.pontos > rec); abertura(); tela('fim'); }

/* ===== HUD ===== */
$('#fugir').innerHTML = icone('sair'); $('#btRec').innerHTML = icone('recarregar', 28); $('#btChin').innerHTML = icone('chinelo', 34); $('#btArma').innerHTML = icone('trocar', 28); $('#atirar').innerHTML = icone('cacador', 46); const pintaMudo = () => { $('#mudo').innerHTML = icone(Som.mudo ? 'mudo' : 'som'); }; Som.mudo = !!guarda.ler('mudo'); pintaMudo();
$('#mudo').onclick = () => { Som.silenciar(!Som.mudo); guarda.por('mudo', Som.mudo); pintaMudo(); };
let fugir = 0; $('#fugir').onclick = () => { if (agora() - fugir < 2500) return sairDeTudo(); fugir = agora(); diz('Toque de novo pra sair da partida', 2400); };
function hudFixo() { const c = classe(); $('#btHab').innerHTML = icone(c.hab.id, 32) + `<span>${c.hab.nome}</span>`; $('#btHab').style.setProperty('--cor', c.cor); $('#btUlt').innerHTML = icone(c.ult.id, 38) + `<span>${c.ult.nome}</span>`; const amar = treino || part.md === 'livre'; $('.pts .a').style.background = amar ? 'var(--sol)' : lados()[0].cor; $('.pts .b').style.background = amar ? 'var(--perigo)' : lados()[1].cor; setTimeout(() => $('#hud').classList.add('sabe'), 12000); $('.pts .a').style.color = treino || part.md === 'livre' ? 'var(--tinta)' : ''; $('.pts .b').hidden = !!treino; $('#morto').hidden = true; }
const vis = {}; const poe = (s, k, v) => { if (vis[s + k] === v) return; vis[s + k] = v; const e = $(s); k === 't' ? e.textContent = v : k === 'h' ? e.hidden = v : k[0] === '.' ? e.classList.toggle(k.slice(1), v) : e.style.setProperty(k, v); };
function hud(t) {
  const a = ARMAS[arma], c = classe(), rec = recFim ? limita((t - recIni) / (recFim - recIni), 0, 1) : 0;
  poe('#vida b', 't', String(Math.ceil(eu.hp))); poe('#barra i', 'transform', `scaleX(${eu.hp / 100})`); poe('#barra u', 'transform', `scaleX(${Math.min(1, eu.es / esMax)})`); poe('#vida', '.baixa', eu.hp <= 30);
  poe('#muni b', 't', recFim ? '…' : ef.turbo > t ? '∞' : String(mun[a.id])); poe('#muni span', 't', a.nome); poe('#muni', '.v', mun[a.id] <= a.pente * .25); poe('#btRec', '--p', rec.toFixed(2));
  const hp = limita(1 - (habEm - t) / c.hab.rec, 0, 1); poe('#btHab', '--p', hp.toFixed(2)); poe('#btHab', '.ok', hp >= 1); poe('#btUlt', '--p', (ult / 100).toFixed(2)); poe('#btUlt', '.ok', ult >= 100); const cq = limita(1 - (chEm - t) / CHINELO.rec, 0, 1); poe('#btChin', '--p', cq.toFixed(2)); poe('#btChin', '.ok', cq >= 1); poe('#btChin', '.perto', cq >= 1 && !!alvo && alvo.dist <= CHINELO.alc && !!alvoPerto());
  if (treino && treino.coop) { const n = Math.max(1, part.on), c = cotaDaOnda(n, sala.todos().length), s = Math.min(c, somaOnda()); poe('#pA', 't', n % 4 ? `${Math.floor(s)}/${c}` : `${Math.ceil((1 - s / c) * 100)}%`); poe('#rel', 't', `Onda ${n}`); }
  else if (treino) { poe('#pA', 't', String(treino.pontos)); poe('#rel', 't', `Onda ${Math.max(1, treino.onda)}`); }
  else { const s = Math.max(0, Math.ceil(part.du - Math.max(0, decorrido()) / 1000)); poe('#rel', 't', `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`); if (part.md === 'livre') { poe('#pA', 't', String(eu.k)); poe('#pB', 't', String(Math.max(0, ...[...sala.pares.values()].map(p => p.k)))); } else if (part.md === 'chefe') { const b = sala.todos().find(p => p.id === part.z); poe('#pA', 't', String(sala.todos().filter(p => !p.tm && p.viv).length)); poe('#pB', 't', b ? String(Math.round(b.hp + b.es)) : '0'); } else if (part.md === 'contagio') { const v = i => sala.todos().filter(p => p.tm === i).length; poe('#pA', 't', String(v(0))); poe('#pB', 't', String(v(1))); } else if (part.md === 'ultimo') { const v = i => sala.todos().filter(p => p.tm === i && p.viv).length; poe('#pA', 't', String(v(0))); poe('#pB', 't', String(v(1))); } else { poe('#pA', 't', String(placar(0))); poe('#pB', 't', String(placar(1))); } }
  poe('#morto', 'h', !!eu.viv || solo()); if (!eu.viv && !solo()) { poe('#volta', 't', voltaEm ? String(Math.max(0, Math.ceil((voltaEm - t) / 1000))) : ''); poe('#voltaTxt', 't', voltaEm ? (part.md === 'contagio' && !eu.tm ? 'Você vai voltar como zumbi.' : treino ? 'O time precisa aguentar até você voltar.' : temAliado() ? 'Fique parado: um aliado pode te levantar.' : 'Afaste-se antes de voltar.') : temAliado() ? 'Um aliado de pé ainda pode te levantar.' : 'Torça pelo seu time.'); }
  poe('#gelo', 'h', !(ef.gelo > t)); poe('#palco', '.inverte', inverteu()); poe('#sexto', '.on', !treino && eu.cl === 'sombra' && !!eu.viv && emCombate() && [...sala.pares.values()].some(p => p.mira === eu.id && p.viv && !aliado(p)));
}

/* desenho 2D por cima: mira, etiquetas, números */
const c2 = $('#c2d'), x2 = c2.getContext('2d'); let dpr = 1; if (!x2.roundRect) x2.roundRect = x2.rect;
function tamanho() { dpr = Math.min(devicePixelRatio || 1, 2); c2.width = innerWidth * dpr; c2.height = innerHeight * dpr; Cena.tamanho(); } addEventListener('resize', tamanho);
const FT = '"Bowlby One","Arial Black",sans-serif', FB = 'Rubik,system-ui,sans-serif';
function txt(s, x, y, cor, f, al = 'center') { x2.font = f; x2.textAlign = al; x2.lineJoin = 'round'; x2.lineWidth = 5; x2.strokeStyle = '#0f2236'; x2.strokeText(s, x, y); x2.fillStyle = cor; x2.fillText(s, x, y); }
function etiqueta(x, y, nome, vida, cor, sub) { const w = 92; txt(nome, x, y - 14, '#fff', `700 16px ${FB}`); if (vida != null) { x2.fillStyle = '#0f2236'; x2.beginPath(); x2.roundRect(x - w / 2 - 2, y - 8, w + 4, 12, 6); x2.fill(); x2.fillStyle = cor; x2.beginPath(); x2.roundRect(x - w / 2, y - 6, Math.max(6, w * vida), 8, 4); x2.fill(); } if (sub) txt(sub, x, y + 22, '#fff', `700 13px ${FB}`); }
function coroa(x, y, r) { x2.save(); x2.translate(x, y); x2.lineJoin = 'round'; x2.fillStyle = '#ffcf1f'; x2.strokeStyle = '#0f2236'; x2.lineWidth = Math.max(2, r * .1); x2.beginPath(); for (const [a, b] of [[-1, 0], [-1.15, -.95], [-.5, -.45], [0, -1.2], [.5, -.45], [1.15, -.95], [1, 0]]) x2.lineTo(a * r, b * r); x2.closePath(); x2.stroke(); x2.fill(); x2.fillStyle = '#e5203f'; x2.beginPath(); x2.arc(0, -r * .28, r * .15, 0, 7); x2.fill(); x2.restore(); }
function caraZumbi(x, y, r) {
  x2.save(); x2.translate(x, y); x2.lineJoin = x2.lineCap = 'round'; x2.strokeStyle = '#0f2236'; x2.lineWidth = Math.max(2, r * .08); x2.fillStyle = '#7cc95a'; x2.beginPath(); x2.ellipse(0, 0, r, r * 1.18, 0, 0, 7); x2.fill(); x2.stroke();
  x2.fillStyle = '#2b3a1c'; x2.beginPath(); for (const [a, b] of [[-1, -.35], [-.9, -1.1], [-.5, -.85], [-.2, -1.35], [.15, -.9], [.55, -1.25], [.75, -.8], [1, -.35], [.5, -.62], [0, -.55], [-.5, -.62]]) x2.lineTo(a * r, b * r); x2.closePath(); x2.fill();
  for (const [a, s, c] of [[-.4, .3, '#fff'], [.42, .22, '#ffe95a']]) { x2.fillStyle = c; x2.beginPath(); x2.arc(a * r, -.1 * r, s * r, 0, 7); x2.fill(); x2.stroke(); x2.fillStyle = '#0f2236'; x2.beginPath(); x2.arc(a * r + r * .05, -.06 * r, s * r * .35, 0, 7); x2.fill(); }
  x2.fillStyle = '#4a1020'; x2.beginPath(); x2.ellipse(.05 * r, .55 * r, .45 * r, .24 * r, .1, 0, 7); x2.fill(); x2.stroke(); x2.fillStyle = '#fff'; x2.fillRect(-.22 * r, .36 * r, .16 * r, .16 * r); x2.fillRect(.14 * r, .6 * r, .15 * r, .14 * r); x2.beginPath(); x2.moveTo(.55 * r, .1 * r); x2.lineTo(.85 * r, .35 * r); x2.moveTo(.62 * r, .32 * r); x2.lineTo(.78 * r, .12 * r); x2.stroke(); x2.restore();
}
const lider = () => { if (!sala || LADOS[part.md]) return null; const o = sala.todos().sort((a, b) => b.k - a.k); return o[0].k >= 2 && o[0].k > (o[1] ? o[1].k : 0) ? o[0].id : null; };
function desenhar(t) {
  const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2, a = ARMAS[arma]; x2.setTransform(dpr, 0, 0, dpr, 0, 0); x2.clearRect(0, 0, W, H); if (!eu.viv && !solo()) return;
  let cor = '#ffffff', cheio = false;
  if (a.zoom > 1) { const R = Math.min(W, H) * .43, g = x2.createRadialGradient(cx, cy, R * .97, cx, cy, R * 1.05); g.addColorStop(0, 'rgba(8,16,28,0)'); g.addColorStop(1, 'rgba(8,16,28,.82)'); x2.fillStyle = g; x2.fillRect(0, 0, W, H); }
  if (alvo && !(inverteu())) {
    const p = alvo.pose, q = alvo.quem, inv = q && q.inv, [x, y] = naTela(p.cab[0], p.topo), k = escalaVideo(zoomAtual());
    if (!inv) { const c = !q ? '#ffffff' : treino ? '#ffcf1f' : corDe(q), m = Math.min(p.T * k * .72, W * .4), [mx, my] = naTela(...p.centro), l = m * .35; if (!treino || Cena.pombos.every(z => !z.viva) || alvo.zona) {
      x2.lineWidth = 4; x2.lineCap = 'round'; x2.strokeStyle = c; x2.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { x2.moveTo(mx + sx * m, my + sy * (m - l)); x2.lineTo(mx + sx * m, my + sy * m); x2.lineTo(mx + sx * (m - l), my + sy * m); } x2.stroke();
      const [hx, hy] = naTela(p.cab[0], p.cab[1]), hr = p.cab[2] * k; if (q && !treino && q.viv) { if (q.es > 0) { x2.fillStyle = 'rgba(120,200,255,.2)'; x2.strokeStyle = 'rgba(190,230,255,.9)'; x2.lineWidth = 3; x2.beginPath(); x2.ellipse(mx, my + m * .25, Math.min(m * 1.15, W * .47), Math.min(m * 1.9, H * .4), 0, 0, 7); x2.fill(); x2.stroke(); } if (part.md === 'contagio' && q.tm === 1) caraZumbi(hx, hy, hr * 1.05); if (q.id === (part.md === 'chefe' ? part.z : lider())) coroa(hx, hy - hr * 1.05, hr * .95); }
      etiqueta(limita(x, 60, W - 60), limita(y - 8, 118, H * .7), q ? q.n : 'Quem é?', q ? (q.viv ? q.hp / 100 : 0) : null, c, `${q && !treino && !q.viv && aliado(q) && podeResgatar(q) ? 'segure a mira pra levantar, ' : q && !q.viv ? 'caiu, ' : q && !treino && aliado(q) ? 'aliado, ' : ''}${alvo.dist.toFixed(alvo.dist < 10 ? 1 : 0).replace('.', ',')} m`); } }
    if (alvo.zona && !inv) { const bom = q && (treino || (!aliado(q) && q.viv)); cor = bom ? (alvo.zona === 'cabeca' ? '#ffcf1f' : '#ff3352') : '#9fd0ff'; cheio = bom; if (bom && alvo.zona !== 'tronco') txt(ZONAS[alvo.zona].nome, cx, cy + (a.zoom > 1 ? Math.min(W, H) * .33 : 58), cor, `700 14px ${FB}`); }
  }
  if (treino) {
    const m = mirarPombo(); if (m) { cor = m.zona === 'cabeca' ? '#ffcf1f' : '#ff3352'; cheio = true; }
    for (const p of Cena.pombos) { if (!p.viva) continue; const v = p.g.getWorldPosition(new THREE.Vector3()), s = Cena.naTela(v), r = 60 / Math.max(1, v.length()) * p.raio * 8; if (s && s.x > 0 && s.x < W && s.y > 0 && s.y < H) { if (p.vida < p.max || p.chefe) etiqueta(s.x, s.y - r - 10, p.chefe ? 'Chefe' : '', Math.max(0, p.vida / p.max), '#ff3352'); }
      else { const l = v.clone().applyQuaternion(Cena.cam.quaternion.clone().invert()), an = Math.atan2(-l.y, l.x), R = Math.min(W, H) * .4; x2.save(); x2.translate(cx + Math.cos(an) * R, cy + Math.sin(an) * R * .95); x2.rotate(an); x2.fillStyle = p.alerta > 0 ? '#ff3352' : '#ffcf1f'; x2.strokeStyle = '#0f2236'; x2.lineWidth = 3; x2.beginPath(); x2.moveTo(16, 0); x2.lineTo(-8, -11); x2.lineTo(-3, 0); x2.lineTo(-8, 11); x2.closePath(); x2.stroke(); x2.fill(); x2.restore(); } }
  }
  const cx3 = Cena.presente; if (cx3 && emCombate()) { const v = cx3.g.getWorldPosition(new THREE.Vector3()), s = Cena.naTela(v); if (s && s.x > 0 && s.x < W && s.y > 0 && s.y < H) { if (mirarCaixa()) { cor = '#ff8ac4'; cheio = true; } } else { const l = v.clone().applyQuaternion(Cena.cam.quaternion.clone().invert()), an = Math.atan2(-l.y, l.x), R = Math.min(W, H) * .4; x2.save(); x2.translate(cx + Math.cos(an) * R, cy + Math.sin(an) * R); x2.rotate(an); x2.fillStyle = '#ff4fa0'; x2.strokeStyle = '#fff'; x2.lineWidth = 4; x2.beginPath(); x2.moveTo(24, 0); x2.lineTo(-11, -17); x2.lineTo(-4, 0); x2.lineTo(-11, 17); x2.closePath(); x2.stroke(); x2.fill(); x2.restore(); } }
  if (resg.p > 0) { x2.lineCap = 'round'; x2.lineWidth = 14; x2.strokeStyle = 'rgba(15,34,54,.7)'; x2.beginPath(); x2.arc(cx, cy, 62, 0, 7); x2.stroke(); x2.lineWidth = 9; x2.strokeStyle = '#3fd36a'; x2.beginPath(); x2.arc(cx, cy, 62, -Math.PI / 2, -Math.PI / 2 + Math.min(1, resg.p) * 6.283); x2.stroke(); txt('Levantando…', cx, cy - 78, '#fff', `700 17px ${FB}`); }
  /* mira */
  const ab = 1 + Cena.coice * .5; x2.lineCap = 'round';
    const tr = (f) => { x2.lineWidth = 6; x2.strokeStyle = 'rgba(15,34,54,.75)'; x2.beginPath(); f(); x2.stroke(); x2.lineWidth = 3; x2.strokeStyle = cor; x2.stroke(); };
  if (a.id === 'agulha') { const R = Math.min(W, H) * .43; tr(() => { x2.arc(cx, cy, R, 0, 7); }); tr(() => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { x2.moveTo(cx + dx * 16, cy + dy * 16); x2.lineTo(cx + dx * R * .55, cy + dy * R * .55); } }); }
  else if (a.id === 'mangazuca') tr(() => { x2.arc(cx, cy, 46 * ab, 0, 7); for (const b of [0, 1, 2, 3]) { const q = b * Math.PI / 2; x2.moveTo(cx + Math.cos(q) * 46 * ab, cy + Math.sin(q) * 46 * ab); x2.lineTo(cx + Math.cos(q) * 58 * ab, cy + Math.sin(q) * 58 * ab); } });
  else if (a.id === 'trovao') tr(() => { for (let i = 0; i < 4; i++) { const b = i * Math.PI / 2 + .35; x2.moveTo(cx + Math.cos(b) * 38 * ab, cy + Math.sin(b) * 38 * ab); x2.arc(cx, cy, 38 * ab, b, b + .87); } });
  else { const r = (a.id === 'vespa' ? 13 : 15) * ab, l = a.id === 'vespa' ? 9 : 12; tr(() => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { x2.moveTo(cx + dx * r, cy + dy * r); x2.lineTo(cx + dx * (r + l), cy + dy * (r + l)); } }); }
  x2.fillStyle = cor; x2.strokeStyle = 'rgba(15,34,54,.75)'; x2.lineWidth = 2; x2.beginPath(); x2.arc(cx, cy, cheio ? 5 : 3, 0, 7); x2.stroke(); x2.fill();
  for (let i = nums.length; i--;) { const n = nums[i], q = (t - n.t) / 800; if (q >= 1) { nums.splice(i, 1); continue; } x2.globalAlpha = 1 - q * q; txt(String(n.v), n.x, n.y - q * 60, n.cab ? '#ffcf1f' : '#fff', `400 ${n.cab ? 36 : 26}px ${FT}`); x2.globalAlpha = 1; }
}

/* ===== laço ===== */
let ta = agora(), cont = null, ultConf = 0, ultRegen = 0;
function quadro(t) {
  requestAnimationFrame(quadro); t = agora(); const dt = Math.min(.06, (t - ta) / 1000); ta = t;
  try {
    const joga = fase === 'jogo' || fase === 'treino';
    if (joga) {
      calcularAlvo(t); if (solo()) rodarTreino(t, dt); else if (sala) { if (treino) rodarInvasao(t, dt); else rodarResgate(t, dt);
        const s = Math.ceil(-decorrido() / 1000); if (decorrido() < 0) { if (s !== cont && s <= 3) { cont = s; grita(String(s), String(s)); Som.bip(); } } else if (cont !== null) { cont = null; grita('Valendo!', true); Som.bip(true); } if (decorrido() > 0 && fase === 'jogo') { const rt = treino ? (part.on % 4 ? 110 + part.on * 3 : 146) : part.du - decorrido() / 1000 < 60 ? 140 : 114; if (Som.bpm !== rt) Som.ritmo(rt); }
        const r = part.du - decorrido() / 1000; if (!treino && r < 60 && r > 55 && !avisou.min && part.du > 60) { avisou.min = 1; diz('Falta 1 minuto', 2000); Som.narrar('Falta um minuto'); }
        if (voltaEm && !eu.viv && t > voltaEm) levantar(); const m = alvo && alvo.zona && alvo.quem && !aliado(alvo.quem) ? alvo.quem.id : null; if (m !== eu.mira) { eu.mira = m; sala.publicar(); }
      }
      rodarCaixa(t); if (recFim && t >= recFim) { mun[ARMAS[arma].id] = ARMAS[arma].pente; recFim = 0; vibrar(15); } if (gatilho && ARMAS[arma].auto) tentarAtirar(t);
      if (Cena.temGiro() && Cena.inclina < -.86 && mun[ARMAS[arma].id] < ARMAS[arma].pente && emCombate()) recarregar(); // apontou pro chão: recarrega
      const inv = ef.inv > t ? 1 : 0, pro = ef.pro > t ? 1 : 0; if (inv !== eu.inv || pro !== eu.pro) { if (eu.inv && !inv) diz('Você voltou a aparecer'); eu.inv = inv; eu.pro = pro; sala && sala.publicar(true); } if (eu.es > 0 && ef.es < t) { eu.es = 0; sala && sala.publicar(); }
      if (emCombate() && eu.viv) { ganharUlt(dt * .7); if (t - ultRegen > 500) { ultRegen = t; if (eu.cl === 'doutora' && eu.hp < 100 && t - (ef.dor || 0) > 6000) { eu.hp = Math.min(100, eu.hp + 1); sala && sala.publicar(); } } }
      hud(t); desenhar(t); if (t - ultConf > 250) { ultConf = t; conferirFim(); }
    }
    const cam = $('#palco').classList.contains('cam');
    const ars = fase === 'arsenal', vit = fase === 'fora' || fase === 'fim' || fase === 'telao' || ars; if (vit || joga || fase === 'scan') Cena.quadro(dt, { vazia: joga && (recFim > 0 || mun[ARMAS[arma].id] <= 0), quintal: vit || (!cam && fase !== 'scan'), arma: fase === 'fora' || ars || (joga && (eu.viv || solo()) && ARMAS[arma].zoom === 1), recarga: recFim ? limita((t - recIni) / (recFim - recIni), 0, 1) : 0, zoom: treino && joga ? ARMAS[arma].zoom : 1, gelo: treino && treino.gelo > t, tonto: treino && treino.tonto > t });
  } catch (e) { if (!quadro.e) { quadro.e = 1; console.error(e); } }
}

/* ===== controles ===== */
let dedo = null; const G = $('#atirar'), aperta = e => { e.preventDefault(); dedo = e.pointerId; gatilho = true; G.classList.add('ap'); tentarAtirar(agora(), true); }, solta = e => { if (e && e.pointerId != null && e.pointerId !== dedo) return; gatilho = false; G.classList.remove('ap'); };
G.addEventListener('pointerdown', aperta); addEventListener('pointerup', solta); addEventListener('pointercancel', solta); addEventListener('blur', solta);
$('#btHab').addEventListener('pointerdown', usarHabilidade); $('#btUlt').addEventListener('pointerdown', usarUlt); $('#btRec').addEventListener('pointerdown', recarregar); $('#btArma').addEventListener('pointerdown', proximaArma); $('#btChin').addEventListener('pointerdown', chinelada);
let arr = null, yaw = 0, pit = 0; const P = $('#palco');
P.addEventListener('pointerdown', e => { if (fase !== 'jogo' && fase !== 'treino') return; if (e.pointerType === 'mouse' || Cena.temGiro() || !treino) aperta(e); else arr = { x: e.clientX, y: e.clientY, yaw, pit, t: agora(), m: 0 }; });
addEventListener('pointermove', e => { if (!treino || Cena.temGiro()) return; if (e.pointerType === 'mouse') { yaw = (.5 - e.clientX / innerWidth) * 2.2; pit = (.5 - e.clientY / innerHeight) * 1.1; } else if (arr) { yaw = limita(arr.yaw + (e.clientX - arr.x) * .005, -1.6, 1.6); pit = limita(arr.pit + (e.clientY - arr.y) * .005, -.8, .8); arr.m = Math.max(arr.m, Math.hypot(e.clientX - arr.x, e.clientY - arr.y)); } else return; Cena.olharPor(yaw, pit); });
addEventListener('pointerup', () => { if (arr && arr.m < 8 && agora() - arr.t < 250) tentarAtirar(agora(), true); arr = null; });
addEventListener('deviceorientation', e => { Cena.orientar(e); }); /* balançada forte: aceleração e giro altos ao mesmo tempo, pra não confundir com corrida */
addEventListener('devicemotion', e => { if (fase !== 'jogo' && fase !== 'treino') return; const a = e.acceleration, r = e.rotationRate; if (!a || a.x == null || !r) return; if (Math.hypot(a.x, a.y, a.z) > 15 && Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0) > 320) chinelada(); });
function proximaArma() { const i = leva.indexOf(ARMAS[arma].id); trocarArma(indice(leva[(i + 1) % leva.length])); }
addEventListener('contextmenu', e => { if (fase === 'jogo' || fase === 'treino') e.preventDefault(); });
addEventListener('keydown', e => { if (fase !== 'jogo' && fase !== 'treino') return; const k = e.key.toLowerCase(); if (k === ' ') { e.preventDefault(); if (!e.repeat) { gatilho = true; tentarAtirar(agora(), true); } } else if (k === 'r') recarregar(); else if (k === 'q') usarHabilidade(); else if (k === 'e') usarUlt(); else if (k === 'f') chinelada(); else if (/^[1-3]$/.test(k) && leva[k - 1]) trocarArma(indice(leva[k - 1])); }); addEventListener('keyup', e => { if (e.key === ' ') solta(); });
addEventListener('pagehide', () => { if (sala) sala.sair(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden && (sala || treino)) telaAcesa(); if (!document.hidden && sala) sala.publicar(true); if (!document.hidden && Visao.video && Visao.fluxo) Visao.video.play().catch(() => {}); });

/* ===== arranque ===== */
function abertura() { if (!Cena.pronta) return; Cena.modo = 'abertura'; Cena.zerar(); Cena.limparPombos(); Cena.pintar(pintura()); Cena.usarArma(leva[0]); const p = Cena.novoPombo({ yaw: -.22, alt: 1.12, dist: 4.4, vida: 1 }); p.dist = 4.4; p.pousado = .62; }
Cena.calmo = calmo; tela('inicio'); if (!noClaude) $('#partilha').remove();
const cenaPronta = carregarScript('libs/three.min.js').then(() => { if (Cena.iniciar($('#c3d')) && fase === 'fora') abertura(); tamanho(); }).catch(e => console.warn(e));
tamanho(); requestAnimationFrame(quadro);
/* permitir a câmera no Claude recarrega a página: devolve a pessoa pro ponto em que estava */
const volta = guarda.ler('volta', sessionStorage); if (volta && Date.now() - volta.t < 120000 && /^[A-Z0-9]{5}$/.test(volta.codigo)) { caixa('Voltar pra sala?', `Você estava na sala ${volta.codigo}.`, 'Continuar', () => entrarSala(volta.codigo, volta.criando)); }
self.GDQ = { eu, get part() { return part; }, get sala() { return sala; }, get alvo() { return alvo; }, get fase() { return fase; }, get treino() { return treino; }, get ef() { return ef; }, tentarAtirar, trocarArma, usarHabilidade, usarUlt, ganharUlt, sims, mun, chinelada, abrirCaixa, mirarCaixa, album, somarXp, abrirArsenal, somaOnda, get resg() { return resg; }, get leva() { return leva; } };
}
