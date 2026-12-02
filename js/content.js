// ─────────────────────────────────────────────────────────────
//  O NONO CÉU — conteúdo do jogo
//  Toda a ficção, números e sabores vivem aqui.
// ─────────────────────────────────────────────────────────────

export const MAX_LEVEL = 27;
export const STAGES = ['Inicial', 'Médio', 'Ápice'];

export const REALMS = [
  {
    name: 'Refinamento de Qi', short: 'Qi', zh: '練氣', color: '#8fd8b8', deep: '#3c8b6b',
    tagline: 'Aprender a respirar o mundo.',
    lore: 'O primeiro degrau. O corpo aprende que o ar também é uma forma de comida.',
  },
  {
    name: 'Fundação Espiritual', short: 'Fundação', zh: '築基', color: '#8cc6e8', deep: '#3a6f96',
    tagline: 'Construir um chão dentro de si.',
    lore: 'A alma ganha raízes. O que antes era sopro começa a sustentar peso.',
  },
  {
    name: 'Núcleo Dourado', short: 'Núcleo', zh: '金丹', color: '#e6c27a', deep: '#9a7430',
    tagline: 'Uma estrela pequena e teimosa.',
    lore: 'O Qi se condensa em um sol particular. Ele bate no compasso do coração.',
  },
  {
    name: 'Alma Nascente', short: 'Alma', zh: '元嬰', color: '#c49ae8', deep: '#76509a',
    tagline: 'Nascer de novo, dentro de si.',
    lore: 'Uma segunda alma abre os olhos. Ela se parece com você — mas sem cicatrizes.',
  },
  {
    name: 'Transformação Espiritual', short: 'Espírito', zh: '化神', color: '#e89a9a', deep: '#9a5050',
    tagline: 'O espírito veste o mundo.',
    lore: 'As fronteiras cedem. Pensamento e matéria começam a negociar.',
  },
  {
    name: 'Refino do Vazio', short: 'Vazio', zh: '煉虛', color: '#7fd8d8', deep: '#327e7e',
    tagline: 'Ouvir o silêncio entre as coisas.',
    lore: 'Não se aprende o vazio. Aprende-se a não preenchê-lo.',
  },
  {
    name: 'Corpo Imortal', short: 'Imortal', zh: '體仙', color: '#e8e0a8', deep: '#9c9250',
    tagline: 'A carne lembra que é passagem.',
    lore: 'O corpo deixa de ser uma prisão. Vira uma porta que se pode abrir e fechar.',
  },
  {
    name: 'Grande Ascensão', short: 'Ascensão', zh: '大乘', color: '#f0b8e0', deep: '#a05f8c',
    tagline: 'Carregar o céu sem ser esmagado.',
    lore: 'O peso de nove montanhas. A leveza de nenhuma expectativa.',
  },
  {
    name: 'Travessia do Céu', short: 'Céu', zh: '渡劫', color: '#ff9a70', deep: '#b24e2e',
    tagline: 'O último relâmpago é uma pergunta.',
    lore: 'O ápice não é um trono. É uma travessia. Do outro lado, existe uma manhã comum.',
  },
];

export const STORY_MEMORIES = [
  {
    id: 'chuva', title: 'A Chuva', zh: '雨', boon: { insight: 1 },
    body: 'Junho. O asfalto brilhava como um rio escuro. Você prometeu a Mei que chegaria a tempo do recital. O farol do outro carro abriu a noite como uma segunda lua. Depois, só o som da chuva.',
  },
  {
    id: 'irma', title: 'A Irmã', zh: '妹', boon: { insight: 1 },
    body: 'Mei tinha sete anos quando decidiu que seria violinista. Você ria dos dedos pequenos dela, sempre um tom acima do certo. No hospital, ela toca a mesma escala, baixinho, para você não se sentir sozinho.',
  },
  {
    id: 'livro', title: 'O Livro', zh: '書', boon: { qi: 12 },
    body: 'Seu avô lia “O Nono Céu” em voz alta, imitando trovões. Você dormia antes do fim. Ele deixava o livro na mesinha, com um marcador de bambu, para a história continuar amanhã.',
  },
  {
    id: 'trabalho', title: 'O Trabalho', zh: '勞', boon: { hp: 16 },
    body: 'Você aprendeu a chamar exaustão de disciplina. Café, tela, café. O corpo pedia pausa; você prometia férias no próximo mês. O próximo mês nunca chegava.',
  },
  {
    id: 'ligacao', title: 'A Ligação', zh: '鈴', boon: { insight: 1 },
    body: 'Naquela noite, Mei ligou. Você viu o nome dela na tela e deixou tocar. Estava dirigindo. Estava com pressa. Estava com medo de ouvir que ela precisava de você.',
  },
  {
    id: 'hospital', title: 'O Hospital', zh: '醫', boon: { insight: 1 },
    body: 'O quarto cheira a antisséptico. Há flores demais. Mei dorme na cadeira, o violino no colo. Sua mãe conta os dias em voz baixa, como se pudesse falar mais devagar que a morte.',
  },
  {
    id: 'medo', title: 'O Medo', zh: '懼', boon: { hp: 20 },
    body: 'Acordar é aceitar que o mundo continuou sem você. Que o tempo passou. Que talvez doa. O sonho oferece um caminho limpo, um céu que não cobra nada. É gentil. É uma mentira.',
  },
  {
    id: 'culpa', title: 'A Culpa', zh: '疚', boon: { qi: 18 },
    body: 'Você não atendeu. Não chegou. Não desacelerou. O Reflexo repete isso como uma lâmina. Mas a culpa não é uma porta; é só uma pedra no caminho. Você pode passar.',
  },
  {
    id: 'escolha', title: 'A Escolha', zh: '擇', boon: { insight: 1 },
    body: 'Ninguém pode cultivar por você. Ninguém pode viver por você. A nona porta não leva ao céu: leva ao chão frio do quarto, à mão de Mei, ao sol de uma manhã comum. Você escolhe voltar.',
  },
];

export const ECHO_MEMORIES = [
  {
    id: 'eco_verso', title: 'O Primeiro Verso', zh: '詩', secret: true, boon: { insight: 1 },
    body: 'Avô: “A água não luta com a pedra. Ela lembra do caminho.” Você repetia sem entender. Hoje entende.',
  },
  {
    id: 'eco_nota', title: 'A Última Nota', zh: '弦', secret: true, boon: { insight: 1 },
    body: 'Mei terminou o recital sozinha. O lugar vazio na plateia era seu. Depois, ela tocou a última nota outra vez — só para você.',
  },
  {
    id: 'eco_sol', title: 'O Sol de Domingo', zh: '日', secret: true, boon: { hp: 24 },
    body: 'Domingos eram café, pão na mesa e a gaita do avô. Nada grandioso. Só a vida, acontecendo devagar.',
  },
];

export const MEMORIES = [...STORY_MEMORIES, ...ECHO_MEMORIES];

export const TECHNIQUES = [
  {
    id: 'palma', name: 'Palma do Vento Cortante', zh: '風掌', cost: 10, kind: 'damage', power: 1.55,
    burn: { pct: 0.28, turns: 2 }, flavor: 'O ar se dobra em uma lâmina invisível.',
  },
  {
    id: 'passo', name: 'Passo das Nuvens', zh: '雲步', cost: 12, kind: 'guard', guard: 2,
    healPct: 0.12, flavor: 'Não se desvia do golpe. Desvia-se do mundo que o contém.',
  },
  {
    id: 'aguas', name: 'Águas do Espelho', zh: '鏡水', cost: 20, kind: 'heal', healPct: 0.30,
    cleanse: true, flavor: 'A ferida se lembra de estar inteira.',
  },
  {
    id: 'trovao', name: 'Selo do Trovão', zh: '雷印', cost: 24, kind: 'damage', power: 1.75,
    stun: 0.45, flavor: 'Um carimbo de luz que o corpo não consegue ignorar.',
  },
  {
    id: 'chama', name: 'Chama do Núcleo', zh: '丹火', cost: 28, kind: 'damage', power: 2.15,
    burn: { pct: 0.40, turns: 3 }, flavor: 'O sol que você carrega decide morder.',
  },
  {
    id: 'vazio', name: 'Vazio Devorador', zh: '虛噬', cost: 32, kind: 'damage', power: 1.75,
    drain: 0.55, flavor: 'Não é fome. É saudade com dentes.',
  },
  {
    id: 'lamina', name: 'Lâmina do Céu', zh: '天刃', cost: 36, kind: 'damage', power: 2.50,
    critBonus: 0.30, flavor: 'Um corte que o céu finge não ter visto.',
  },
  {
    id: 'silencio', name: 'Reino do Silêncio', zh: '寂境', cost: 44, kind: 'damage', power: 2.90,
    stun: 0.30, flavor: 'Por um instante, nem o tempo ousa respirar.',
  },
  {
    id: 'ascensao', name: 'Ascensão', zh: '飛昇', cost: 60, kind: 'damage', power: 4.00,
    ignoreDef: 0.5, healPct: 0.15, flavor: 'Você não ataca. Você decide existir em outro lugar.',
  },
];

export const ARCHETYPES = {
  beast: { color: '#d8a06a', skill: 'Investida Feroz', power: 1.42, effect: 'none' },
  serpent: { color: '#88c8b8', skill: 'Bote Prateado', power: 1.35, effect: 'none' },
  spirit: { color: '#9fc8f0', skill: 'Toque Gélido', power: 1.18, effect: 'drain' },
  demon: { color: '#e06868', skill: 'Garra Sombria', power: 1.32, effect: 'burn' },
  human: { color: '#e0cc9a', skill: 'Lâmina Velada', power: 1.52, effect: 'none' },
  avian: { color: '#e8d488', skill: 'Mergulho Celeste', power: 1.48, effect: 'none' },
  golem: { color: '#b0a080', skill: 'Esmagar', power: 1.22, effect: 'stun' },
  reflection: { color: '#c8a8e8', skill: 'Eco de Você', power: 1.40, effect: 'drain' },
};

export const ZONES = [
  {
    id: 'bambos', name: 'Vale dos Bambos', zh: '竹溪谷', realm: 0,
    epithet: 'Onde o primeiro fio de Qi se enrola',
    desc: 'Névoa entre hastes verdes. O vento assobia uma canção que você quase conhece. Aqui, uma alma ferida aprende a respirar.',
    quote: '“A água não luta com a pedra. Ela lembra do caminho.”',
    palette: {
      sky: ['#050f0b', '#0a2118', '#12382a', '#2a5a43'],
      disc: '#b8f0cf', discPos: [0.74, 0.26], discR: 58,
      layers: ['#0a1d15', '#102c20', '#173d2c', '#205039', '#2a6346'],
      accent: '#7fe3b8', particle: '#a8f0cf', fog: 'rgba(140,220,180,0.055)',
    },
    enemies: [
      { name: 'Lobo de Bambu', zh: '竹狼', type: 'beast' },
      { name: 'Sombra de Bambu', zh: '竹影', type: 'spirit' },
      { name: 'Macaco de Jade', zh: '玉猿', type: 'beast' },
    ],
    boss: {
      name: 'Lobo Ancestral de Bambu', zh: '竹狼祖', type: 'beast',
      epithet: 'O primeiro caçador do vale',
      lore: 'Dizem que ele guarda o vale desde antes das montanhas terem nome. Seus olhos não brilham: lembram.',
      hpMult: 2.35, atkMult: 1.32, defMult: 1.4,
      skills: [
        { name: 'Uivo do Vale', power: 0, effect: 'buff', chance: 0.22 },
        { name: 'Mordida Ancestral', power: 1.8, effect: 'none', chance: 0.5 },
      ],
    },
  },
  {
    id: 'lua', name: 'Floresta da Lua Partida', zh: '碎月林', realm: 1,
    epithet: 'Onde as noites não voltam',
    desc: 'A lua se partiu no céu? Não. Foram os espelhos de gelo que aprenderam a refletir o que não existe. Cada tronco guarda uma noite que não voltou.',
    quote: '“Há luas que só existem enquanto alguém as olha.”',
    palette: {
      sky: ['#040713', '#0a1230', '#14214a', '#2f4c78'],
      disc: '#d6e6ff', discPos: [0.28, 0.2], discR: 46,
      layers: ['#080d22', '#0e1634', '#152147', '#1e2f5c', '#2a3f72'],
      accent: '#9fc4ff', particle: '#c8dcff', fog: 'rgba(160,190,255,0.05)',
    },
    enemies: [
      { name: 'Serpente Prateada', zh: '銀蛇', type: 'serpent' },
      { name: 'Mariposa da Lua', zh: '月蛾', type: 'spirit' },
      { name: 'Pantera Umbral', zh: '影豹', type: 'beast' },
    ],
    boss: {
      name: 'Serpente de Luas Partidas', zh: '碎月蛇', type: 'serpent',
      epithet: 'Cada escama é uma noite perdida',
      lore: 'Ela engole a luz e devolve em pedaços. Quando abre a boca, você vê todas as noites em que não dormiu.',
      hpMult: 2.4, atkMult: 1.34, defMult: 1.4,
      skills: [
        { name: 'Véu de Prata', power: 0, effect: 'guard', chance: 0.2 },
        { name: 'Presas da Lua', power: 1.75, effect: 'drain', chance: 0.5 },
      ],
    },
  },
  {
    id: 'pedra', name: 'Cavernas do Coração de Pedra', zh: '石心洞', realm: 2,
    epithet: 'Onde algo bate devagar',
    desc: 'Ouve-se um bater profundo nas paredes. Não é o seu coração... ou é? O minério brilha como se tivesse veias.',
    quote: '“A pedra não é fria. Só demora mais para sentir.”',
    palette: {
      sky: ['#0d0805', '#1e1208', '#33200e', '#5a3a1c'],
      disc: '#ffca7a', discPos: [0.68, 0.34], discR: 52,
      layers: ['#160d07', '#23150b', '#33200f', '#452d16', '#573a1d'],
      accent: '#f0b060', particle: '#ffd08a', fog: 'rgba(240,180,100,0.05)',
    },
    enemies: [
      { name: 'Gorila de Granito', zh: '石猿', type: 'golem' },
      { name: 'Morcego de Cristal', zh: '晶蝠', type: 'beast' },
      { name: 'Verme de Minério', zh: '礦蟲', type: 'beast' },
    ],
    boss: {
      name: 'Coração de Pedra', zh: '石心', type: 'golem',
      epithet: 'Um coração que bate há mil anos',
      lore: 'A caverna inteira é o corpo dele. Você está dentro do peito de alguém que esqueceu por que continua batendo.',
      hpMult: 2.7, atkMult: 1.24, defMult: 2.0,
      skills: [
        { name: 'Pulso Sísmico', power: 1.4, effect: 'stun', chance: 0.4 },
        { name: 'Muralha de Veios', power: 0, effect: 'guard', chance: 0.2 },
      ],
    },
  },
  {
    id: 'trovao', name: 'Pico do Trovão', zh: '雷峰', realm: 3,
    epithet: 'Onde cada relâmpago pergunta',
    desc: 'Cada relâmpago é uma pergunta. Cada trovão, a resposta que chega tarde. O ar tem gosto de metal e de decisão.',
    quote: '“O céu não grita por raiva. Grita para ser ouvido.”',
    palette: {
      sky: ['#070510', '#150c2c', '#251548', '#452878'],
      disc: '#e0c8ff', discPos: [0.5, 0.18], discR: 40,
      layers: ['#0d0820', '#170f30', '#221646', '#2f1f5c', '#3e2a72'],
      accent: '#c09aff', particle: '#dcc8ff', fog: 'rgba(190,160,255,0.055)',
    },
    enemies: [
      { name: 'Águia Tempestade', zh: '雷鷹', type: 'avian' },
      { name: 'Elemental do Trovão', zh: '雷靈', type: 'spirit' },
      { name: 'Mestre do Relâmpago', zh: '雷師', type: 'human' },
    ],
    boss: {
      name: 'Fênix do Trovão', zh: '雷凰', type: 'avian',
      epithet: 'Renasce a cada relâmpago',
      lore: 'Ela esquece a cada trovão. Por isso renasce. Por isso nunca aprende a parar.',
      hpMult: 2.45, atkMult: 1.42, defMult: 1.4,
      skills: [
        { name: 'Chuva de Raios', power: 1.6, effect: 'burn', chance: 0.45 },
        { name: 'Renascimento', power: 0, effect: 'heal', chance: 0.2 },
      ],
    },
  },
  {
    id: 'templo', name: 'Templo das Nuvens', zh: '雲寺', realm: 4,
    epithet: 'Onde o chá esqueceu o sabor',
    desc: 'Monges que esqueceram o próprio nome ainda servem chá. O chá também esqueceu o sabor. Ainda assim, é quente. Ainda assim, consola.',
    quote: '“Não há nada a soltar. Só há mãos cansadas de segurar.”',
    palette: {
      sky: ['#071014', '#12262e', '#264653', '#7a9a92'],
      disc: '#fff2c8', discPos: [0.8, 0.22], discR: 54,
      layers: ['#0b1a1e', '#122730', '#1c3840', '#2a4c50', '#3a615c'],
      accent: '#e8d8a0', particle: '#fff0c0', fog: 'rgba(210,230,210,0.06)',
    },
    enemies: [
      { name: 'Monge Caído', zh: '墮僧', type: 'human' },
      { name: 'Nuvem Viva', zh: '活雲', type: 'spirit' },
      { name: 'Garça Celeste', zh: '天鶴', type: 'avian' },
    ],
    boss: {
      name: 'Abade Sem Sombra', zh: '無影僧', type: 'human',
      epithet: 'Reza por um céu que nunca respondeu',
      lore: 'Ele não tem sombra porque não tem mais para onde voltar. Reza em silêncio. Espera que alguém responda.',
      hpMult: 2.4, atkMult: 1.45, defMult: 1.5,
      skills: [
        { name: 'Sutra Vazia', power: 1.7, effect: 'drain', chance: 0.5 },
        { name: 'Paciência de Pedra', power: 0, effect: 'guard', chance: 0.22 },
      ],
    },
  },
  {
    id: 'cinzas', name: 'Mar de Cinzas', zh: '灰海', realm: 5,
    epithet: 'Onde mundos terminaram',
    desc: 'Um oceano de brasas apagadas. As ondas contam histórias de mundos que queimaram antes do seu. Nenhuma delas termina bem.',
    quote: '“Toda cinza já foi uma chama que alguém chamou de casa.”',
    palette: {
      sky: ['#100706', '#240f0b', '#3d1a12', '#6e3320'],
      disc: '#ffb078', discPos: [0.22, 0.3], discR: 60,
      layers: ['#1a0b08', '#2a110c', '#3d1911', '#532518', '#6b3220'],
      accent: '#ff8f5a', particle: '#ffb080', fog: 'rgba(255,140,90,0.05)',
    },
    enemies: [
      { name: 'Espectro de Cinza', zh: '灰魅', type: 'spirit' },
      { name: 'Verme de Brasa', zh: '燼蟲', type: 'beast' },
      { name: 'Cavaleiro Calcinado', zh: '焦騎', type: 'human' },
    ],
    boss: {
      name: 'Senhor das Cinzas', zh: '灰王', type: 'demon',
      epithet: 'O que sobra quando um mundo termina',
      lore: 'Ele usa uma coroa de brasas frias. Não governa ninguém. Só espera que alguém se lembre dos nomes que queimaram.',
      hpMult: 2.55, atkMult: 1.5, defMult: 1.45,
      skills: [
        { name: 'Coroa de Brasas', power: 1.9, effect: 'burn', chance: 0.48 },
        { name: 'Luto Eterno', power: 0, effect: 'buff', chance: 0.2 },
      ],
    },
  },
  {
    id: 'espelhos', name: 'Palácio de Espelhos', zh: '鏡宮', realm: 6,
    epithet: 'Onde todas as versões de você ficaram',
    desc: 'Nove mil reflexos. Em cada um, uma versão de você que escolheu ficar. Nenhuma delas parece infeliz. Isso é o mais assustador.',
    quote: '“O espelho não mente. Ele só escolhe o que mostrar.”',
    palette: {
      sky: ['#05090e', '#0d1622', '#1a2c3c', '#3f6474'],
      disc: '#c8f0f0', discPos: [0.62, 0.24], discR: 48,
      layers: ['#0a121c', '#101f2c', '#172c3a', '#203f4c', '#2c5260'],
      accent: '#8fe0e0', particle: '#c0f4f0', fog: 'rgba(170,240,240,0.055)',
    },
    enemies: [
      { name: 'Reflexo Sem Rosto', zh: '無面影', type: 'spirit' },
      { name: 'Dama de Vidro', zh: '璃夫人', type: 'human' },
      { name: 'Eco Vazio', zh: '空響', type: 'spirit' },
    ],
    boss: {
      name: 'Rainha de Espelhos', zh: '鏡后', type: 'reflection',
      epithet: 'Ela coleciona versões suas',
      lore: 'Ela tem o seu sorriso, mas nenhuma das suas cicatrizes. Oferece um trono onde nada dói. O preço é nunca mais acordar.',
      hpMult: 2.5, atkMult: 1.48, defMult: 1.5,
      skills: [
        { name: 'Véu de Reflexos', power: 0, effect: 'guard', chance: 0.22 },
        { name: 'Lâmina de Vidro', power: 2.0, effect: 'none', chance: 0.48 },
        { name: 'Sussurro Familiar', power: 1.6, effect: 'stun', chance: 0.3 },
      ],
    },
  },
  {
    id: 'nove', name: 'Palácio dos Nove Céus', zh: '九天闕', realm: 7,
    epithet: 'A última porta antes do vazio',
    desc: 'A última porta antes do vazio. Os deuses daqui usam armaduras de memória. Sob os elmos, não há rostos — só a sua infância.',
    quote: '“Nenhum deus se lembra de ter sido humano. É por isso que cobram tanto.”',
    palette: {
      sky: ['#08060e', '#170f24', '#2c1c3c', '#5a3a62'],
      disc: '#ffe8c8', discPos: [0.5, 0.16], discR: 66,
      layers: ['#100a1a', '#1b1228', '#291c38', '#3a284a', '#4d365c'],
      accent: '#e8c8ff', particle: '#f4dcff', fog: 'rgba(220,190,255,0.06)',
    },
    enemies: [
      { name: 'Guarda Celestial', zh: '天衛', type: 'human' },
      { name: 'Leão de Nuvem', zh: '雲獅', type: 'beast' },
      { name: 'Sino Vivo', zh: '活鐘', type: 'spirit' },
    ],
    boss: {
      name: 'General de Jade', zh: '玉將', type: 'human',
      epithet: 'Protege o último portão',
      lore: 'Ele protege o último portão com a fé de um exército morto. Não pede que você desista. Pede que você prove que merece voltar.',
      hpMult: 2.6, atkMult: 1.55, defMult: 1.6,
      skills: [
        { name: 'Juramento de Jade', power: 0, effect: 'buff', chance: 0.2 },
        { name: 'Lança do Dever', power: 2.1, effect: 'none', chance: 0.5 },
        { name: 'Muralha dos Nove', power: 0, effect: 'guard', chance: 0.18 },
      ],
    },
  },
  {
    id: 'fenda', name: 'Fenda do Céu Vazio', zh: '虛空裂', realm: 8,
    epithet: 'Onde a história termina e o corpo espera',
    desc: 'Não há chão, só uma fenda de luz vermelha. Do outro lado, um monitor apita. Uma cadeira range. Alguém respira devagar. É você.',
    quote: '“A última prova não é vencer o céu. É querer voltar ao chão.”',
    palette: {
      sky: ['#0d0507', '#23070e', '#420d18', '#7a1f2e'],
      disc: '#ff6a6a', discPos: [0.5, 0.5], discR: 30,
      layers: ['#1a070c', '#2a0a12', '#3d0e18', '#571523', '#74202e'],
      accent: '#ff8a7a', particle: '#ffb0a0', fog: 'rgba(255,120,110,0.06)',
    },
    enemies: [
      { name: 'Horror do Vazio', zh: '虛懼', type: 'demon' },
      { name: 'Estrela Morta', zh: '死星', type: 'spirit' },
      { name: 'Voz Sem Nome', zh: '無名聲', type: 'spirit' },
    ],
    boss: {
      name: 'O Reflexo Adormecido', zh: '夢我', type: 'reflection',
      epithet: 'Aquilo que não quer acordar',
      lore: 'Veste o seu rosto. Fala com a sua voz. Não quer te machucar. Só quer que você fique mais um pouco. Para sempre, se possível.',
      hpMult: 3.15, atkMult: 1.62, defMult: 1.7, final: true,
      skills: [
        { name: 'Fique Mais Um Pouco', power: 1.7, effect: 'stun', chance: 0.3 },
        { name: 'A Chuva de Junho', power: 2.2, effect: 'none', chance: 0.28 },
        { name: 'A Voz de Mei', power: 1.9, effect: 'drain', chance: 0.25 },
        { name: 'O Peso do Mundo', power: 0, effect: 'buff', chance: 0.15 },
      ],
    },
  },
];

export const GEAR = [
  // armas
  { id: 'w0', slot: 'weapon', name: 'Espada de Bambu', zh: '竹劍', tier: 0, atk: 4, price: 40, desc: 'Leve, honesta, sem ambição.' },
  { id: 'w1', slot: 'weapon', name: 'Lâmina de Prata', zh: '銀刃', tier: 1, atk: 10, price: 130, desc: 'Reflete a lua em vez do seu rosto.' },
  { id: 'w2', slot: 'weapon', name: 'Martelo de Veio', zh: '礦鎚', tier: 2, atk: 17, price: 250, desc: 'Cada golpe ecoa como um segundo coração.' },
  { id: 'w3', slot: 'weapon', name: 'Espada do Trovão', zh: '雷劍', tier: 3, atk: 25, price: 420, desc: 'A lâmina zumbe antes do golpe.' },
  { id: 'w4', slot: 'weapon', name: 'Cetro de Nuvem', zh: '雲杖', tier: 4, atk: 34, price: 640, desc: 'Não corta. Decide onde o ar deve estar.' },
  { id: 'w5', slot: 'weapon', name: 'Foice de Cinzas', zh: '燼鐮', tier: 5, atk: 45, price: 920, desc: 'Colhe o que sobrou.' },
  { id: 'w6', slot: 'weapon', name: 'Lâmina de Espelho', zh: '鏡刃', tier: 6, atk: 57, price: 1280, desc: 'Fere o reflexo antes do original.' },
  { id: 'w7', slot: 'weapon', name: 'Sabre Celestial', zh: '天刀', tier: 7, atk: 70, price: 1750, desc: 'Um dever afiado.' },
  { id: 'w8', slot: 'weapon', name: 'Espada do Nono Céu', zh: '九天劍', tier: 8, atk: 86, price: 2600, desc: 'A última palavra de uma história antiga.' },
  // vestes
  { id: 'r0', slot: 'robe', name: 'Manto de Algodão', zh: '布衣', tier: 0, def: 3, hp: 12, price: 35, desc: 'Remendado em três lugares. Ainda aquece.' },
  { id: 'r1', slot: 'robe', name: 'Manto da Lua', zh: '月袍', tier: 1, def: 8, hp: 24, price: 120, desc: 'Tecido com fios de luar frio.' },
  { id: 'r2', slot: 'robe', name: 'Armadura de Pedra', zh: '石甲', tier: 2, def: 14, hp: 40, price: 235, desc: 'Pesada como uma promessa.' },
  { id: 'r3', slot: 'robe', name: 'Manto Tempestade', zh: '雷衣', tier: 3, def: 21, hp: 58, price: 400, desc: 'O trovão passa por você e segue viagem.' },
  { id: 'r4', slot: 'robe', name: 'Túnica de Nuvem', zh: '雲衣', tier: 4, def: 29, hp: 78, price: 610, desc: 'Nunca molha. Nunca pesa.' },
  { id: 'r5', slot: 'robe', name: 'Manto de Cinza', zh: '灰袍', tier: 5, def: 38, hp: 102, price: 890, desc: 'Cheira a fogueira de inverno.' },
  { id: 'r6', slot: 'robe', name: 'Véu de Espelho', zh: '鏡紗', tier: 6, def: 48, hp: 128, price: 1230, desc: 'Mostra o golpe que você evitou.' },
  { id: 'r7', slot: 'robe', name: 'Armadura Celestial', zh: '天甲', tier: 7, def: 59, hp: 158, price: 1700, desc: 'Feita de juramentos que não quebraram.' },
  { id: 'r8', slot: 'robe', name: 'Sudário do Vazio', zh: '虛衣', tier: 8, def: 71, hp: 195, price: 2500, desc: 'Não protege do mundo. Protege do esquecimento.' },
  // talismãs
  { id: 't0', slot: 'talisman', name: 'Amuleto de Jade', zh: '玉符', tier: 1, crit: 5, qi: 18, price: 90, desc: 'Um presente de despedida. Ainda funciona.' },
  { id: 't1', slot: 'talisman', name: 'Selo do Trovão', zh: '雷符', tier: 3, crit: 8, atk: 6, price: 260, desc: 'Um estalo quente no bolso.' },
  { id: 't2', slot: 'talisman', name: 'Conta do Vazio', zh: '虛珠', tier: 6, crit: 10, qi: 45, price: 560, desc: 'Uma conta de oração que não faz som.' },
  { id: 't3', slot: 'talisman', name: 'Lágrima de Mei', zh: '妹淚', tier: 7, crit: 12, hp: 85, price: 0, desc: 'Uma conta de vidro que ela fez na escola. Nunca foi um talismã. Sempre foi.' },
  { id: 't4', slot: 'talisman', name: 'Núcleo do Nono Céu', zh: '九天核', tier: 8, crit: 15, atk: 16, qi: 50, price: 0, desc: 'O que resta quando o sonho finalmente solta você.' },
];

export const PILLS = {
  cura: { id: 'cura', name: 'Pílula de Cura', zh: '癒丹', price: 30, glyph: '癒', effect: 'heal', value: 0.40, desc: 'Restaura 40% da vida máxima.' },
  qi: { id: 'qi', name: 'Pílula de Qi', zh: '氣丹', price: 42, glyph: '氣', effect: 'qi', value: 68, desc: 'Restaura 68 pontos de Qi.' },
  dragao: { id: 'dragao', name: 'Pílula do Dragão', zh: '龍丹', price: 95, glyph: '龍', effect: 'dragao', value: 0.35, desc: '+35% de ataque por 3 turnos.' },
  clareza: { id: 'clareza', name: 'Pílula da Clareza', zh: '悟丹', price: 160, glyph: '悟', effect: 'insight', value: 1, desc: 'Concede +1 Ponto de Compreensão.' },
  celestial: { id: 'celestial', name: 'Pílula Celestial', zh: '仙丹', price: 280, glyph: '仙', effect: 'full', value: 1, desc: 'Restaura toda a vida e o Qi. Remove efeitos.' },
};

export const INGREDIENTS = {
  herb: { id: 'herb', name: 'Erva de Orvalho', zh: '露草', glyph: '草', price: 10 },
  crystal: { id: 'crystal', name: 'Cristal de Qi', zh: '氣晶', glyph: '晶', price: 30 },
  lotus: { id: 'lotus', name: 'Flor de Lótus', zh: '蓮華', glyph: '華', price: 58 },
  essence: { id: 'essence', name: 'Essência de Fera', zh: '獸髓', glyph: '髓', price: 24 },
  core: { id: 'core', name: 'Núcleo Demoníaco', zh: '魔核', glyph: '核', price: 72 },
};

export const RECIPES = [
  {
    id: 'cura', pill: 'cura', name: 'Pílula de Cura', zh: '癒丹',
    cost: { herb: 2 }, stones: 8, desc: 'Duas ervas, uma prece curta, fogo baixo.',
  },
  {
    id: 'qi', pill: 'qi', name: 'Pílula de Qi', zh: '氣丹',
    cost: { herb: 2, crystal: 1 }, stones: 12, desc: 'O cristal range até virar luz líquida.',
  },
  {
    id: 'dragao', pill: 'dragao', name: 'Pílula do Dragão', zh: '龍丹',
    cost: { lotus: 1, essence: 1 }, stones: 35, desc: 'A essência luta contra o fogo. Perde por pouco.',
  },
  {
    id: 'clareza', pill: 'clareza', name: 'Pílula da Clareza', zh: '悟丹',
    cost: { crystal: 1, core: 1 }, stones: 60, desc: 'Perigosa. Uma pergunta errada pode abrir uma porta errada.',
  },
  {
    id: 'celestial', pill: 'celestial', name: 'Pílula Celestial', zh: '仙丹',
    cost: { lotus: 1, core: 1, essence: 1 }, stones: 100, desc: 'Dizem que cura até saudade. Dizem.',
  },
];

// Ganhos de Qi por nível: sobe devagar, mas sobe sempre.
export function qiNeeded(level) {
  const realm = Math.floor((level - 1) / 3);
  return Math.round(20 + level * 5 + realm * 10);
}

export function realmOf(level) { return Math.min(8, Math.floor((level - 1) / 3)); }
export function stageOf(level) { return (level - 1) % 3; }
export function realmLabel(level) {
  const r = REALMS[realmOf(level)];
  return `${r.name} · ${STAGES[stageOf(level)]}`;
}
export function levelFromRealmStage(realm, stage) { return realm * 3 + stage + 1; }

export const SAVE_KEY = 'nonoceu.save.v1';
export const GAME_TITLE = 'O Nono Céu';
