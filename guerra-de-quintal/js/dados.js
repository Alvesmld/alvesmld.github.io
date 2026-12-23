/* Tudo que dá pra balancear no jogo mora aqui: armas, classes, modos, times. */
const VIDA_MAX = 100;

const TIMES = [
  { nome: 'Manga',   cor: '#ff7a1a', escura: '#b84700' },
  { nome: 'Piscina', cor: '#1c8cff', escura: '#0a51a8' },
];

/* multiplicador de dano por parte do corpo */
const ZONAS = {
  cabeca: { nome: 'cabeça', x: 1.75 },
  tronco: { nome: 'tronco', x: 1 },
  braco:  { nome: 'braço',  x: 0.7 },
  perna:  { nome: 'perna',  x: 0.7 },
};

const ARMAS = [
  { id: 'pipoca', nome: 'Pipoca', tipo: 'Pistola', dano: 16, cadencia: 260, pente: 12, recarga: 1100, auto: false, zoom: 1, alc: .8, cor: '#e8262a',
    coice: .7, desc: 'Leve e rápida. Boa em qualquer distância.' },
  { id: 'vespa', nome: 'Vespa', tipo: 'Metralhadora', dano: 7, cadencia: 95, pente: 32, recarga: 1900, auto: true, zoom: 1, alc: .65, cor: '#ffc400',
    coice: .35, desc: 'Segure o gatilho e mantenha a mira no alvo.' },
  { id: 'trovao', nome: 'Trovão', tipo: 'Escopeta', dano: 54, cadencia: 900, pente: 4, recarga: 2300, auto: false, zoom: 1, alc: .28, cor: '#6a3df0',
    coice: 1.6, queda: [2.5, 9], desc: 'Destrói de perto, quase nada de longe.' },
  { id: 'agulha', nome: 'Agulha', tipo: 'Precisão', dano: 58, cadencia: 1500, pente: 3, recarga: 2600, auto: false, zoom: 2.2, alc: 1, cor: '#fbe9d2',
    coice: 1.8, desc: 'Luneta com zoom. Na cabeça, derruba de uma vez.' },
  { id: 'mangueira', nome: 'Mangueira', tipo: 'Esguicho', dano: 4, cadencia: 70, pente: 60, recarga: 2300, auto: true, zoom: 1, alc: .4, cor: '#0fb5a6',
    coice: .12, queda: [3.5, 8], desc: 'Jato contínuo de água. Arranca escudo em dobro.' },
  { id: 'mangazuca', nome: 'Mangazuca', tipo: 'Bazuca', dano: 72, cadencia: 1200, pente: 1, recarga: 2500, auto: false, zoom: 1, alc: .6, cor: '#2b8a3e',
    coice: 2.1, lento: true, desc: 'A manga demora a chegar: siga o alvo até ela estourar. Pega de raspão e suja a tela.' },
];

/* golpe de perto: botão ou gesto de chinelada com o celular */
const CHINELO = { id: 'chinelo', nome: 'Chinelo', dano: 45, rec: 5000, alc: 3.4 };

/* o que sai das caixas que caem de paraquedas em volta de você */
const PREMIOS = {
  vida: '+50 de vida', escudo: 'Escudo de 50', dobro: 'Dano em dobro por 8 s', turbo: 'Turbo por 6 s', especial: 'Especial +60%', azar: 'Pegadinha! Mundo invertido',
};

/* pinturas liberadas por nível */
const PINTURAS = [
  { id: 'original', nome: 'Original', nv: 1, cor: null },
  { id: 'picole', nome: 'Picolé', nv: 2, cor: '#ff5fa8' },
  { id: 'piscinao', nome: 'Piscinão', nv: 3, cor: '#12a5ff' },
  { id: 'limao', nome: 'Limão', nv: 4, cor: '#b4e61a' },
  { id: 'noite', nome: 'Meia-noite', nv: 6, cor: '#20263a' },
  { id: 'ouro', nome: 'Ouro', nv: 8, cor: '#ffc21a', brilho: true },
  { id: 'arco', nome: 'Arco-íris', nv: 10, cor: '#ff3352', arco: true },
];
const PATENTES = ['Recruta do quintal', 'Terror do varal', 'Pontaria de estilingue', 'Capitão da calçada', 'Mestre da mangueira', 'General do churrasco', 'Lenda da rua', 'Dono do quintal'];
const nivelDe = xp => { let n = 1; while (60 * n * (n + 1) <= xp) n++; return n; };
const xpDoNivel = n => 60 * n * (n - 1);

const RECADOS = ['Sorte sua!', 'Boa mira!', 'Já volto!', 'Quero revanche!'];

/* rec = recarga da habilidade em ms */
const CLASSES = [
  { id: 'muralha', nome: 'Muralha', cor: '#7a4ff0', passiva: 'Tiro na cabeça não dá dano extra em você.',
    hab: { id: 'escudo', nome: 'Escudo', rec: 18000, desc: '+50 de escudo por 8 s.' },
    ult: { id: 'fortaleza', nome: 'Fortaleza', desc: '+60 de escudo pro time inteiro.' } },
  { id: 'doutora', nome: 'Doutora', cor: '#e8305f', passiva: 'Recupera 2 de vida por segundo se ficar 6 s sem levar tiro.',
    hab: { id: 'curativo', nome: 'Curativo', rec: 20000, desc: '+40 de vida na hora.' },
    ult: { id: 'chance', nome: 'Segunda chance', desc: 'Levanta quem caiu e cura 60 do time todo.' } },
  { id: 'sombra', nome: 'Sombra', cor: '#33475f', passiva: 'Sexto sentido: avisa quando alguém mira em você.',
    hab: { id: 'sumir', nome: 'Sumir', rec: 22000, desc: 'Por 4 s ninguém consegue te acertar.' },
    ult: { id: 'cacador', nome: 'Caçador', desc: 'Dano em dobro por 8 s.' } },
  { id: 'pestinha', nome: 'Pestinha', cor: '#d63bb0', passiva: 'Um a cada cinco acertos suja a tela do inimigo.',
    hab: { id: 'bexiga', nome: 'Bexiga de tinta', rec: 14000, desc: 'Seu próximo acerto cobre a tela do inimigo de tinta.' },
    ult: { id: 'inverter', nome: 'Mundo invertido', desc: 'Vira a câmera dos inimigos de cabeça pra baixo por 6 s.' } },
  { id: 'faisca', nome: 'Faísca', cor: '#e09a00', passiva: 'Recarrega 35% mais rápido.',
    hab: { id: 'turbo', nome: 'Turbo', rec: 16000, desc: 'Dobro da cadência e munição infinita por 5 s.' },
    ult: { id: 'gelo', nome: 'Congelar', desc: 'Trava as armas dos inimigos por 4 s.' } },
];

const MODOS = {
  times:  { nome: 'Times', desc: 'Manga contra Piscina. Caiu, volta em 6 s. Ganha quem derrubar mais.', times: true,  volta: true },
  ultimo: { nome: 'Último time', desc: 'Uma vida só. Ganha o time que sobrar.', times: true, volta: false },
  livre:  { nome: 'Cada um por si', desc: 'Todo mundo é inimigo. Caiu, volta em 6 s.', times: false, volta: true, lista: 'Todos contra todos' },
  contagio: { nome: 'Contágio', desc: 'Um de vocês começa zumbi. Quem cai vira zumbi também, e chinelada de zumbi derruba na hora. Sobreviventes ganham se alguém resistir até o fim. Melhor com 3 ou mais.', times: false, volta: true, sorteia: true, lista: 'Um de vocês vai ser o zumbi' },
  chefe:  { nome: 'Chefão', desc: 'Um contra todos. O chefão ganha 100 de escudo pra cada adversário. Os caçadores voltam quando caem, ele não.', times: false, volta: true, sorteia: true, lista: 'Um de vocês vai ser o chefão' },
  invasao: { nome: 'Invasão', desc: 'Todo mundo junto contra os pombos-robô, 8 ondas e dois chefes. Dá pra jogar cada um na sua casa. Só perde se o time inteiro cair ao mesmo tempo.', times: false, volta: true, coop: true, lista: 'Todos contra os pombos' },
};
const ONDAS = 8;
/* o que o time precisa fazer em cada onda: derrubar pombos, ou tirar a vida do chefe nas ondas 4 e 8 */
const cotaDaOnda = (n, jogadores) => n % 4 === 0 ? Math.round((180 + 150 * jogadores) * (n > 4 ? 1.9 : 1)) : (3 + n) * jogadores;

/* nome e cor dos lados em cada modo */
const LADOS = {
  contagio: [{ nome: 'Sobreviventes', cor: '#ff7a1a', escura: '#b84700' }, { nome: 'Zumbis', cor: '#3fae3a', escura: '#1d6a1f' }],
  chefe: [{ nome: 'Caçadores', cor: '#1c8cff', escura: '#0a51a8' }, { nome: 'Chefão', cor: '#8a3ffc', escura: '#4f1aa0' }],
};

const ICONES = {
  escudo: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
  fortaleza: '<path d="M4 21V8h3V5h3v3h4V5h3v3h3v13zM10 21v-5h4v5"/>',
  curativo: '<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>',
  chance: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11zM12 16v-5M9.500 13L12 10.500l2.500 2.500"/>',
  sumir: '<path d="M4 4l16 16M9 6.500A9 9 0 0 1 21 12a14 14 0 0 1-2 2.700M6 8a14 14 0 0 0-3 4 9.500 9.500 0 0 0 12 5"/>',
  cacador: '<circle cx="12" cy="12" r="7"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>',
  bexiga: '<path d="M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11z"/>',
  inverter: '<path d="M7 4v14M3.500 14.500L7 18l3.500-3.500M17 20V6M13.500 9.500L17 6l3.500 3.500"/>',
  turbo: '<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>',
  gelo: '<path d="M12 2v20M3.500 7l17 10M20.500 7l-17 10M9.500 3.500L12 6l2.500-2.500M9.500 20.500L12 18l2.500 2.500"/>',
  muralha: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
  doutora: '<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>',
  sombra: '<path d="M5 20V11a7 7 0 0 1 14 0v9l-2.500-2-2 2-2.500-2-2.500 2-2-2zM9.500 10.500v1.500M14.500 10.500v1.500"/>',
  pestinha: '<path d="M12 5c4.500 0 7.500 3 7.500 7.500S16.500 20 12 20s-7.500-3-7.500-7.500S7.500 5 12 5zM6 7L4 3l5 2M18 7l2-4-5 2M9 11v1M15 11v1M9 15c2 1.500 4 1.500 6 0"/>',
  faisca: '<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>',
  recarregar: '<path d="M19 12a7 7 0 1 1-2-5M19 3v5h-5"/>',
  trocar: '<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',
  som: '<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>',
  mudo: '<path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/>',
  sair: '<path d="M6 6l12 12M18 6L6 18"/>',
  camiseta: '<path d="M8 4L3 7l2 5 2-1v9h10v-9l2 1 2-5-5-3c-1 2-7 2-8 0z"/>',
  chinelo: '<path d="M8 3c3-1 6 1 7 5l3 8c1 3-1 5-4 5s-4-2-5-5L5 9c-1-3 0-5 3-6zM11 6l-2 6M11 6l4 5"/>',
  cadeado: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',
  coroa: '<path d="M4 18V8l4.500 4L12 6l3.500 6L20 8v10z"/>',
};
const icone = (n, t = 24) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[n] || ''}</svg>`;

const limita = (v, a, b) => Math.max(a, Math.min(b, v));
const mistura = (a, b, t) => a + (b - a) * t;
const sorteia = a => a[Math.random() * a.length | 0];
