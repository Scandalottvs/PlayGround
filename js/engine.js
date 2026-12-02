// ─────────────────────────────────────────────────────────────
//  Regras de mundo: explorar, cultivar, viajar, loja, vitória
// ─────────────────────────────────────────────────────────────

import {
  ZONES, REALMS, TECHNIQUES, PILLS, INGREDIENTS, RECIPES, GEAR,
  MEMORIES, STORY_MEMORIES, qiNeeded, realmOf, stageOf, realmLabel, MAX_LEVEL,
} from './content.js';
import {
  game, derive, addCultivo, addLog, addMemory, addPill, addIngredient,
  addGear, ownedGear, spendInsight, cultivoReady, saveGame, zoneState,
  unlockedZones, canEnterZone, restoreAll, clampVitals, isAtMaxLevel, hasMemory,
} from './state.js';
import { makeEnemy, rollRewards } from './combat.js';
import { STORY, ENDING, zoneIntro, memoryDialog, realmStory } from './story.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

export function currentZone() { return ZONES[game.player.zone] || ZONES[0]; }
export function currentRealm() { return realmOf(game.player.level); }

export function zoneBossProgress(index = game.player.zone) {
  const zs = zoneState(index);
  return { explores: zs.explores, needed: 3, ready: zs.explores >= 3 && !zs.boss, defeated: zs.boss };
}

export function finalBossReady() {
  return game.player.level >= MAX_LEVEL && game.player.zone === 8;
}

// ── explorar ────────────────────────────────────────────────

const DREAM_LINES = [
  'Você sonha com uma janela coberta de chuva. Alguém passa a mão no seu cabelo.',
  'O apito do monitor vira o canto de um pássaro. Você quase sorri.',
  'Cheiro de café. O som de uma gaita velha. Um domingo que existiu.',
  'Você ouve Mei rindo. O som é pequeno e teimosamente vivo.',
  'O livro do seu avô está aberto na página de sempre. O marcador de bambu não saiu do lugar.',
  'Por um instante, o sonho fica fino como papel. Você sente o lençol sob a mão.',
];

function explorationEvent(title, zh, text, rewards = [], tone = 'jade', extra = {}) {
  return { type: 'event', title, zh, text, rewards, tone, ...extra };
}

export function explore() {
  const p = game.player;
  if (p.vigor < 15) return { error: 'Vigor insuficiente. Descanse no pavilhão para começar um novo dia.' };
  p.vigor -= 15;
  const zs = zoneState(p.zone);
  zs.explores += 1;
  const zone = currentZone();
  const r = zone.realm;
  const roll = Math.random() * 100;

  if (roll < 44) {
    const enemy = makeEnemy(p.zone, 'normal');
    saveGame();
    return { type: 'combat', enemy, kind: 'normal', intro: `${enemy.name} bloqueia o caminho entre a névoa.` };
  }

  if (roll < 52 && zs.explores >= 2) {
    const enemy = makeEnemy(p.zone, 'elite');
    enemy.bonusStones = 25 + r * 12;
    saveGame();
    return { type: 'combat', enemy, kind: 'elite', intro: `Uma presença antiga se ergue. ${enemy.name} não pretende dividir o caminho.` };
  }

  if (roll < 63) {
    const n = Math.random() < 0.25 ? 2 : 1;
    addIngredient('herb', n);
    if (Math.random() < 0.22) addIngredient('crystal', 1);
    const rewards = [`Erva de Orvalho ×${n}`];
    if (game.player.inventory.ingredients.crystal > 0 && Math.random() < 0.5) rewards.push('Cristal de Qi ×1');
    const event = explorationEvent(
      'Ervas ao Vento', '草', 'Entre duas pedras, a vegetação brilha com orvalho que não evapora. Você colhe com cuidado.',
      rewards, 'jade',
    );
    saveGame();
    return event;
  }

  if (roll < 71) {
    const stones = Math.round(14 + r * 9 + rnd(0, 12));
    p.stones += stones;
    addLog(`Você encontra ${stones} pedras espirituais entre raízes.`, 'gold');
    saveGame();
    return explorationEvent('Pedras na Raiz', '石', 'Um veio de pedras espirituais se esconde sob a terra úmida. Você as recolhe uma a uma.', [`+${stones} Pedras Espirituais`], 'gold');
  }

  if (roll < 81) {
    const ev = buildChoiceEvent();
    saveGame();
    return { type: 'choice', event: ev };
  }

  if (roll < 86) {
    const tier = currentRealm();
    const options = GEAR.filter(g => g.tier === tier && !ownedGear(g.id));
    if (options.length) {
      const item = pick(options);
      addGear(item.id);
      saveGame();
      return explorationEvent(
        'Relíquia Esquecida', '寶', `Sob uma laje rachada, embrulhado em tecido apodrecido, há ${item.name}. Ainda serve.`,
        [`${item.name} (${item.slot === 'weapon' ? 'arma' : item.slot === 'robe' ? 'veste' : 'talismã'})`], 'gold',
      );
    }
    addIngredient('crystal', 2);
    saveGame();
    return explorationEvent('Cofre Vazio', '空', 'O cofre não tem mais nada além de poeira e dois cristais que absorveram a luz do lugar.', ['Cristal de Qi ×2'], 'gold');
  }

  if (roll < 90) {
    const d = derive();
    const heal = Math.round(d.maxHp * 0.35);
    p.hp = Math.min(d.maxHp, p.hp + heal);
    p.qi = Math.min(d.maxQi, p.qi + 40);
    saveGame();
    return explorationEvent('Fonte de Jade', '泉', 'Uma fonte morna brota da pedra. A água tem gosto de manhã de domingo.', [`+${heal} vida`, '+40 Qi'], 'jade');
  }

  if (roll < 93) {
    p.freeInsight += 1;
    saveGame();
    return explorationEvent('Clareira da Mente', '悟', 'O vento para. Por um instante, você entende algo que não sabia que procurava.', ['+1 Ponto de Compreensão'], 'gold');
  }

  if (roll < 97) {
    const gain = Math.round(34 + r * 18 + rnd(0, 14));
    const res = addCultivo(gain);
    saveGame();
    return explorationEvent('Veio Espiritual', '脈', 'O chão pulsa. Você se senta sem querer e respira fundo: o mundo entra por todos os poros.', [`+${gain} Cultivo`], 'jade', { levelUps: res.levels });
  }

  const quote = pick([zone.quote, '“Nenhum caminho é reto quando a névoa decide participar.”', '“O que você procura também está procurando você.”']);
  const gain = Math.round(10 + r * 6);
  addCultivo(gain);
  saveGame();
  return explorationEvent('Marco Antigo', '碑', `Uma pedra coberta de musgo guarda uma frase quase apagada: ${quote}`, [`+${gain} Cultivo`], 'muted');
}

// ── eventos de escolha ──────────────────────────────────────

function buildChoiceEvent() {
  const p = game.player;
  const pool = ['ferido', 'altar', 'fruta', 'crianca', 'mercador', 'caverna', 'espelho', 'viajante'];
  const id = pick(pool);
  const base = {
    ferido: {
      title: 'O Cultivador Ferido', zh: '傷',
      text: 'Um cultivador está sentado contra uma pedra, o braço aberto em uma linha vermelha. Ele não pede ajuda. Só respira com dificuldade.',
      options: [
        { id: 'pill', label: 'Dar uma Pílula de Cura', hint: 'Pílula de Cura ×1', disabled: (p.inventory.pills.cura || 0) < 1 },
        { id: 'herb', label: 'Dar uma Erva de Orvalho', hint: 'Erva ×1', disabled: (p.inventory.ingredients.herb || 0) < 1 },
        { id: 'leave', label: 'Seguir em frente', hint: 'sem custo' },
      ],
    },
    altar: {
      title: 'Altar Sem Deus', zh: '壇',
      text: 'Um altar de pedra negra, sem estátua e sem nome. No centro, uma tigela seca espera há séculos por alguma coisa.',
      options: [
        { id: 'offer', label: 'Oferecer 40 Pedras', hint: '40 pedras', disabled: p.stones < 40 },
        { id: 'meditate', label: 'Meditar diante do altar', hint: 'risco / compreensão' },
        { id: 'leave', label: 'Deixar quieto', hint: 'sem custo' },
      ],
    },
    fruta: {
      title: 'Fruta do Penhasco', zh: '果',
      text: 'Uma fruta translúcida cresce na beirada do abismo. Dentro dela, uma luz pequena gira devagar, como um peixe.',
      options: [
        { id: 'eat', label: 'Comer agora', hint: 'cura e Qi / veneno' },
        { id: 'keep', label: 'Guardar para a alquimia', hint: '+2 Ervas' },
        { id: 'leave', label: 'Deixar a fruta viver', hint: 'sem custo' },
      ],
    },
    crianca: {
      title: 'A Criança Perdida', zh: '童',
      text: 'Uma criança de roupas antigas está sentada no meio da trilha, desenhando no chão com um graveto. Ela não parece assustada. Só espera.',
      options: [
        { id: 'guide', label: 'Guiar até a trilha', hint: 'recompensa / karma' },
        { id: 'name', label: 'Perguntar o nome dela', hint: 'história' },
        { id: 'leave', label: 'Continuar', hint: 'sem custo' },
      ],
    },
    mercador: {
      title: 'Mercador Errante', zh: '販',
      text: 'Um homem magro empurra uma carroça que range mais que ele. “Não pergunto de onde venho. Você também não deve.”',
      options: [
        { id: 'cura', label: 'Comprar Pílula de Cura', hint: '18 pedras', disabled: p.stones < 18 },
        { id: 'crystal', label: 'Comprar Cristal de Qi', hint: '22 pedras', disabled: p.stones < 22 },
        { id: 'leave', label: 'Seguir viagem', hint: 'sem custo' },
      ],
    },
    caverna: {
      title: 'Caverna Quente', zh: '洞',
      text: 'A entrada respira. Um cheiro de ferro e brasa sai de dentro. Algo grande se mexe no escuro, devagar, como se sonhasse.',
      options: [
        { id: 'enter', label: 'Entrar e enfrentar o que dorme', hint: 'combate / espólio maior' },
        { id: 'seal', label: 'Selar a entrada', hint: 'pedras / karma' },
        { id: 'leave', label: 'Deixar o sonho dormir', hint: 'sem custo' },
      ],
    },
    espelho: {
      title: 'Poço de Espelhos', zh: '鏡',
      text: 'A água parada não reflete o céu. Reflete um quarto branco, um monitor, uma cadeira vazia. Você não está lá.',
      options: [
        { id: 'look', label: 'Olhar mais fundo', hint: 'cultivo / compreensão' },
        { id: 'break', label: 'Quebrar o reflexo', hint: 'cristal / karma' },
        { id: 'leave', label: 'Afastar os olhos', hint: 'sem custo' },
      ],
    },
    viajante: {
      title: 'O Velho Viajante', zh: '旅',
      text: 'Um velho de sandálias gastas oferece um lugar na fogueira. “Toda história tem um preço. A sua, eu já ouvi antes.”',
      options: [
        { id: 'listen', label: 'Ouvir a história', hint: 'cultivo / pista' },
        { id: 'share', label: 'Dividir uma Erva', hint: 'Erva ×1 / karma', disabled: (p.inventory.ingredients.herb || 0) < 1 },
        { id: 'leave', label: 'Aquecer as mãos e ir', hint: 'sem custo' },
      ],
    },
  };
  return { id, ...base[id] };
}

export function resolveChoice(eventId, optionId) {
  const p = game.player;
  const d = derive();
  const r = currentRealm();
  const out = { title: '', text: '', rewards: [], tone: 'jade', combat: null };

  if (eventId === 'ferido') {
    if (optionId === 'pill') {
      if ((p.inventory.pills.cura || 0) < 1) return { error: 'Você não tem essa pílula.' };
      p.inventory.pills.cura -= 1;
      p.karma += 1;
      p.stones += 55;
      out.title = 'Um Gesto Simples'; out.tone = 'jade';
      out.text = 'Ele engole a pílula sem perguntar nada. Quando o ferimento fecha, apenas diz: “O caminho lembra de quem ajuda.” Deixa 55 pedras e desaparece entre as árvores.';
      out.rewards = ['+55 Pedras', '+1 Karma'];
    } else if (optionId === 'herb') {
      if ((p.inventory.ingredients.herb || 0) < 1) return { error: 'Você não tem ervas.' };
      p.inventory.ingredients.herb -= 1;
      p.karma += 1;
      p.stones += 25;
      out.title = 'O Suficiente'; out.text = 'Você improvisa um curativo com a erva amassada. Ele agradece com um aceno e deixa 25 pedras na pedra.';
      out.rewards = ['+25 Pedras', '+1 Karma'];
    } else {
      out.title = 'Seguir em Frente'; out.tone = 'muted';
      out.text = 'Você passa. O som da respiração dele fica para trás, misturado ao vento.';
    }
  }

  if (eventId === 'altar') {
    if (optionId === 'offer') {
      if (p.stones < 40) return { error: 'Pedras insuficientes.' };
      p.stones -= 40;
      const gain = Math.round(45 + r * 20);
      const res = addCultivo(gain);
      out.title = 'A Tigela Aceita'; out.tone = 'gold';
      out.text = 'As pedras se dissolvem antes de tocar o fundo. O altar não agradece — mas o ar ao redor fica mais fácil de respirar.';
      out.rewards = [`+${gain} Cultivo`]; out.levelUps = res.levels;
    } else if (optionId === 'meditate') {
      if (Math.random() < 0.55) {
        p.freeInsight += 1;
        out.title = 'Uma Porta Sem Batente'; out.tone = 'gold';
        out.text = 'Você fecha os olhos. Por um instante, o altar tem um rosto — e o rosto sorri como seu avô. +1 Compreensão.';
        out.rewards = ['+1 Ponto de Compreensão'];
      } else {
        const dmg = Math.round(d.maxHp * 0.12);
        p.hp = Math.max(1, p.hp - dmg);
        out.title = 'O Peso do Silêncio'; out.tone = 'red';
        out.text = 'O silêncio se inclina. Uma imagem de hospital atravessa sua mente e some. Você acorda no chão, com o coração acelerado.';
        out.rewards = [`-${dmg} vida`];
      }
    } else {
      out.title = 'Deixar Quieto'; out.tone = 'muted';
      out.text = 'Algumas portas só precisam continuar fechadas. Você segue.';
    }
  }

  if (eventId === 'fruta') {
    if (optionId === 'eat') {
      const heal = Math.round(d.maxHp * 0.30);
      p.hp = Math.min(d.maxHp, p.hp + heal);
      p.qi = Math.min(d.maxQi, p.qi + 50);
      out.title = 'Doce e Perigoso'; out.text = 'A fruta estoura em luz na sua boca. O cansaço some.';
      out.rewards = [`+${heal} vida`, '+50 Qi'];
      if (Math.random() < 0.25) {
        const dmg = Math.round(d.maxHp * 0.1);
        p.hp = Math.max(1, p.hp - dmg);
        out.title = 'Doce e Venenoso'; out.tone = 'red';
        out.text = 'A fruta estoura em luz — e depois em fogo. Você cospe o caroço e espera o mundo parar de girar.';
        out.rewards.push(`-${dmg} vida`);
      }
    } else if (optionId === 'keep') {
      addIngredient('herb', 2);
      out.title = 'Colheita Cuidadosa'; out.text = 'Você embrulha a fruta em folhas. Ela continua quente, como um pequeno animal.';
      out.rewards = ['Erva de Orvalho ×2'];
    } else {
      out.title = 'Deixar Viver'; out.tone = 'muted';
      out.text = 'Você recua. A fruta balança sozinha, satisfeita.';
    }
  }

  if (eventId === 'crianca') {
    if (optionId === 'guide') {
      p.karma += 1; p.stones += 28;
      const gain = Math.round(16 + r * 6);
      addCultivo(gain);
      out.title = 'A Trilha de Volta'; out.text = 'Você a leva até a trilha. Antes de correr, ela deixa um punhado de pedras na sua mão. “Você também está voltando.”';
      out.rewards = ['+28 Pedras', '+1 Karma', `+${gain} Cultivo`];
    } else if (optionId === 'name') {
      const gain = Math.round(26 + r * 10);
      addCultivo(gain);
      out.title = 'Um Nome'; out.text = '“Mei”, ela diz. Depois ri e corrige: “Mentira. Mas você lembrou de alguém.”';
      out.rewards = [`+${gain} Cultivo`];
    } else {
      out.title = 'A Criança Continua Desenhando'; out.tone = 'muted';
      out.text = 'No chão, o desenho é uma casa com três pessoas. Você não pergunta quem são.';
    }
  }

  if (eventId === 'mercador') {
    if (optionId === 'cura') {
      if (p.stones < 18) return { error: 'Pedras insuficientes.' };
      p.stones -= 18; addPill('cura', 1);
      out.title = 'Negócio Rápido'; out.text = 'Ele entrega a pílula sem olhar. “Se sobreviver, volte. Se não, também.”';
      out.rewards = ['Pílula de Cura ×1', '-18 Pedras'];
    } else if (optionId === 'crystal') {
      if (p.stones < 22) return { error: 'Pedras insuficientes.' };
      p.stones -= 22; addIngredient('crystal', 1);
      out.title = 'Um Cristal Morno'; out.text = 'O cristal zumbe na sua mão. O mercador já está olhando para outro cliente que não existe.';
      out.rewards = ['Cristal de Qi ×1', '-22 Pedras'];
    } else {
      out.title = 'Boa Viagem'; out.tone = 'muted';
      out.text = 'A carroça range para longe. Você tem a impressão de que ela nunca esteve ali.';
    }
  }

  if (eventId === 'caverna') {
    if (optionId === 'enter') {
      const enemy = makeEnemy(p.zone, 'elite');
      enemy.bonusStones = 45 + r * 20;
      out.title = 'O Que Dormia'; out.tone = 'red';
      out.text = 'A escuridão se desenrola. Dois olhos se abrem — e não são amigáveis.';
      out.combat = { enemy, kind: 'elite' };
    } else if (optionId === 'seal') {
      p.stones += 22; p.karma += 1;
      out.title = 'Pedra Sobre Pedra'; out.text = 'Você fecha a entrada com o que a montanha oferece. O som de dentro para. Você prefere não saber se foi alívio.';
      out.rewards = ['+22 Pedras', '+1 Karma'];
    } else {
      out.title = 'Deixar Dormir'; out.tone = 'muted';
      out.text = 'Você se afasta. A caverna continua respirando atrás de você.';
    }
  }

  if (eventId === 'espelho') {
    if (optionId === 'look') {
      const gain = Math.round(22 + r * 9);
      addCultivo(gain);
      out.title = 'O Quarto Branco'; out.text = 'Você vê uma mão segurando a sua. Vê um livro na mesa. Quando pisca, a água voltou a refletir o céu.';
      out.rewards = [`+${gain} Cultivo`];
      if (Math.random() < 0.22) { p.freeInsight += 1; out.rewards.push('+1 Compreensão'); }
    } else if (optionId === 'break') {
      addIngredient('crystal', 1); p.karma -= 1;
      out.title = 'Vidro na Água'; out.text = 'O reflexo se desfaz em lascas. Uma delas é um cristal. Você não se sente melhor.';
      out.rewards = ['Cristal de Qi ×1', '-1 Karma'];
    } else {
      out.title = 'Olhar Para Outro Lado'; out.tone = 'muted';
      out.text = 'Você se afasta da água. O quarto branco continua ali, paciente.';
    }
  }

  if (eventId === 'viajante') {
    if (optionId === 'listen') {
      const gain = Math.round(30 + r * 12);
      addCultivo(gain);
      out.title = 'A História de Sempre'; out.text = 'Ele fala de um homem que lia para o neto nas tardes de chuva. Quando termina, a fogueira já virou cinza. “Você conhece essa”, diz.';
      out.rewards = [`+${gain} Cultivo`];
    } else if (optionId === 'share') {
      if ((p.inventory.ingredients.herb || 0) < 1) return { error: 'Você não tem ervas.' };
      p.inventory.ingredients.herb -= 1;
      p.karma += 1;
      const gain = Math.round(48 + r * 14);
      addCultivo(gain);
      out.title = 'Pão e Erva'; out.text = 'Vocês dividem o que têm. Ele conta uma piada ruim. Você ri de verdade — a primeira vez em muito tempo.';
      out.rewards = ['+1 Karma', `+${gain} Cultivo`];
    } else {
      out.title = 'Calor Suficiente'; out.tone = 'muted';
      out.text = 'Você aquece as mãos e segue. A fogueira continua acesa atrás de você, sem ninguém para alimentá-la.';
    }
  }

  saveGame();
  return out;
}

// ── cultivo ─────────────────────────────────────────────────

export function cultivationBase() {
  return Math.round(25 + currentRealm() * 14);
}

export function finishCultivation(multiplier, perfects = 0) {
  const p = game.player;
  if (p.vigor < 20) return { error: 'Vigor insuficiente para cultivar.' };
  p.vigor -= 20;
  const base = cultivationBase();
  const gain = Math.max(1, Math.round(base * multiplier));
  const res = addCultivo(gain);
  let insight = 0;
  if (perfects >= 3) {
    p.freeInsight += 1; insight = 1;
  } else if (perfects === 2 && Math.random() < 0.2) {
    p.freeInsight += 1; insight = 1;
  }
  addLog(`Cultivo concluído: +${gain} de progresso.`, 'jade');
  saveGame();
  return {
    gain, multiplier, levels: res.levels, insight, ready: cultivoReady(),
    story: progressStory(),
  };
}

export function quickCultivate() {
  return finishCultivation(0.82, 0);
}

// ── descanso ────────────────────────────────────────────────

export function rest() {
  const p = game.player;
  p.day += 1;
  restoreAll();
  const dream = pick(DREAM_LINES);
  addLog(`Dia ${p.day}. Você descansa no pavilhão. ${dream}`, 'muted');
  saveGame();
  return { day: p.day, dream };
}

// ── viagem ──────────────────────────────────────────────────

export function travel(index) {
  if (!canEnterZone(index)) return { error: 'Essa região ainda está selada para você.' };
  const p = game.player;
  if (p.zone === index) return { same: true };
  p.zone = index;
  const zs = zoneState(index);
  let intro = null;
  if (index === 8 && !game.flags.fendaSeen) {
    game.flags.fendaSeen = true;
    intro = STORY.fenda;
  } else if (!zs.seen) {
    zs.seen = true;
    intro = zoneIntro(index);
  }
  addLog(`Você viaja para ${ZONES[index].name}.`, 'muted');
  saveGame();
  return { intro, zone: ZONES[index] };
}

// ── chefes ──────────────────────────────────────────────────

export function startZoneBoss() {
  if (game.player.zone === 8) return { error: 'Nesta fenda não há guardião comum. O Reflexo espera no fim.' };
  const prog = zoneBossProgress();
  if (prog.defeated) return { error: 'O guardião desta região já foi vencido.' };
  if (!prog.ready) return { error: `Siga o rastro do guardião: ${prog.explores}/3 explorações.` };
  const enemy = makeEnemy(game.player.zone, 'boss');
  return { enemy, kind: 'boss' };
}

export function startTribulation() {
  if (!cultivoReady()) return { error: 'Seu Cultivo ainda não está completo no ápice deste reino.' };
  if (isAtMaxLevel()) return { error: 'Não há mais selos a romper. O Guardião espera na Fenda.' };
  const next = Math.min(8, currentRealm() + 1);
  const enemy = makeEnemy(game.player.zone, 'tribulation', { realm: next });
  return { enemy, kind: 'tribulation' };
}

export function startFinalBoss() {
  if (game.player.level < MAX_LEVEL) return { error: 'Você precisa alcançar o Nível 27 primeiro.' };
  const enemy = makeEnemy(8, 'final');
  return { enemy, kind: 'final' };
}

// ── vitória / derrota ───────────────────────────────────────

export function resolveVictory(c) {
  const out = {
    rewards: rollRewards(c), levels: [], memory: null, echo: null,
    insight: 0, realmUp: null, boss: null, ending: false, storyKey: null, bonusStones: 0,
  };
  if (c.kind === 'final') {
    game.flags.ending = true;
    game.player.kills += 1;
    addLog('O Reflexo Adormecido se desfaz. A fenda começa a fechar.', 'gold');
    saveGame();
    out.ending = true;
    return out;
  }
  if (c.fled) { saveGame(); return out; }
  game.player.kills += 1;

  const p = game.player;
  const rewards = out.rewards;

  if (c.kind !== 'tribulation') {
    const res = addCultivo(rewards.cultivo);
    out.levels = res.levels;
  }

  if (rewards.stones) p.stones += rewards.stones;
  for (const [id, n] of Object.entries(rewards.ingredients || {})) {
    if (n > 0) addIngredient(id, n);
  }
  if (rewards.gear) {
    if (addGear(rewards.gear)) out.gearId = rewards.gear;
  }
  if (rewards.insight) {
    p.freeInsight += rewards.insight;
    out.insight = rewards.insight;
  }
  if (c.enemy.bonusStones) {
    p.stones += c.enemy.bonusStones;
    out.bonusStones = c.enemy.bonusStones;
  }

  if (c.kind === 'boss') {
    const zs = zoneState(c.zoneIndex);
    zs.boss = true;
    out.boss = ZONES[c.zoneIndex];
    const echoMap = { 2: 'eco_verso', 5: 'eco_nota', 7: 'eco_sol' };
    const echoId = echoMap[c.zoneIndex];
    if (echoId && !hasMemory(echoId)) {
      out.echo = addMemory(echoId);
    }
    addLog(`${out.boss.name} foi vencido. O caminho adiante se abre.`, 'gold');
  }

  if (c.kind === 'tribulation') {
    const fromRealm = currentRealm();
    const newRealm = Math.min(8, fromRealm + 1);
    p.level += 1;
    p.cultivo = 0;
    p.freeInsight += 1;
    const d = derive();
    p.hp = d.maxHp;
    p.qi = d.maxQi;
    p.vigor = Math.min(100, p.vigor + 15);
    const tech = TECHNIQUES[newRealm];
    if (tech && !p.techniques.includes(tech.id)) p.techniques.push(tech.id);
    const mem = STORY_MEMORIES[newRealm];
    let memory = null;
    if (mem && !hasMemory(mem.id)) memory = addMemory(mem.id);
    out.memory = memory;
    out.realmUp = {
      realm: REALMS[newRealm],
      realmIndex: newRealm,
      technique: tech,
      line: REALMS[newRealm].lore,
    };
    addLog(`Tribulação vencida. Você entra em ${REALMS[newRealm].name}.`, 'gold');
  }

  out.storyKey = progressStory();
  addLog(`+${rewards.stones || 0} pedras. +${rewards.cultivo || 0} Cultivo.`, 'gold');
  saveGame();
  return out;
}

export function resolveDefeat(c) {
  const p = game.player;
  const d = derive();
  const lostStones = Math.round(p.stones * 0.15);
  p.stones = Math.max(0, p.stones - lostStones);
  if (c.kind === 'tribulation') {
    const need = qiNeeded(p.level);
    p.cultivo = Math.max(0, Math.round(need * 0.65));
  } else {
    p.cultivo = Math.max(0, Math.round(p.cultivo * 0.9));
  }
  p.hp = Math.max(1, Math.round(d.maxHp * 0.4));
  p.qi = Math.round(d.maxQi * 0.3);
  p.vigor = Math.max(0, p.vigor - 10);
  addLog('A mente retorna ao corpo. O sonho cobra um pedágio, mas continua.', 'red');
  saveGame();
  return {
    text: c.kind === 'tribulation'
      ? 'O céu rejeita sua passagem, por enquanto. Você perde parte do Cultivo e algumas pedras, mas o selo continua ao seu alcance.'
      : 'Você desperta no Eco do Hospital — branco, chuva, o apito do monitor. Perde algumas pedras e parte do fôlego. O caminho continua.',
    lostStones,
  };
}

export function progressStory() {
  const p = game.player;
  if (p.level >= 27 && !game.flags.master4) { game.flags.master4 = true; return 'master4'; }
  if (p.level >= 18 && !game.flags.master3) { game.flags.master3 = true; return 'master3'; }
  if (p.level >= 9 && !game.flags.master2) { game.flags.master2 = true; return 'master2'; }
  return null;
}

// ── pílulas fora de combate ─────────────────────────────────

export function usePill(id) {
  const p = game.player;
  if (!(p.inventory.pills[id] > 0)) return { error: 'Você não tem essa pílula.' };
  const d = derive();
  if (id === 'dragao') return { error: 'A Pílula do Dragão só funciona em combate.' };
  if (id === 'cura') {
    if (p.hp >= d.maxHp) return { error: 'Sua vida já está cheia.' };
    p.hp = Math.min(d.maxHp, p.hp + Math.round(d.maxHp * 0.4));
    p.inventory.pills[id] -= 1;
    return { text: 'A pílula de cura fecha seus ferimentos com um calor verde.' };
  }
  if (id === 'qi') {
    if (p.qi >= d.maxQi) return { error: 'Seu Qi já está cheio.' };
    p.qi = Math.min(d.maxQi, p.qi + 68);
    p.inventory.pills[id] -= 1;
    return { text: 'O Qi retorna em um fio azul, subindo pela espinha.' };
  }
  if (id === 'clareza') {
    p.freeInsight += 1;
    p.inventory.pills[id] -= 1;
    return { text: 'A mente clareia. +1 Ponto de Compreensão.' };
  }
  if (id === 'celestial') {
    p.hp = d.maxHp; p.qi = d.maxQi;
    p.inventory.pills[id] -= 1;
    return { text: 'A pílula celestial reconstrói corpo e espírito. Você se sente inteiro.' };
  }
  return { error: 'Nada acontece.' };
}

// ── loja ────────────────────────────────────────────────────

export function shopStock() {
  const realm = currentRealm();
  return {
    pills: Object.values(PILLS),
    ingredients: Object.values(INGREDIENTS),
    gear: GEAR.filter(g => g.tier <= realm && !ownedGear(g.id))
      .sort((a, b) => a.tier - b.tier || a.slot.localeCompare(b.slot)),
  };
}

export function buy(kind, id) {
  const p = game.player;
  if (kind === 'pill') {
    const item = PILLS[id];
    if (!item) return { error: 'Item desconhecido.' };
    if (p.stones < item.price) return { error: 'Pedras insuficientes.' };
    p.stones -= item.price;
    addPill(id, 1);
    return { text: `${item.name} comprada.` };
  }
  if (kind === 'ingredient') {
    const item = INGREDIENTS[id];
    if (!item) return { error: 'Item desconhecido.' };
    if (p.stones < item.price) return { error: 'Pedras insuficientes.' };
    p.stones -= item.price;
    addIngredient(id, 1);
    return { text: `${item.name} comprado.` };
  }
  if (kind === 'gear') {
    const item = GEAR.find(g => g.id === id);
    if (!item) return { error: 'Item desconhecido.' };
    if (ownedGear(id)) return { error: 'Você já tem esse item.' };
    if (p.stones < item.price) return { error: 'Pedras insuficientes.' };
    p.stones -= item.price;
    addGear(id);
    return { text: `${item.name} adicionado à mochila.` };
  }
  return { error: 'Item desconhecido.' };
}

// ── alquimia ────────────────────────────────────────────────

export function canCraft(recipe) {
  const p = game.player;
  if (p.stones < recipe.stones) return false;
  for (const [id, n] of Object.entries(recipe.cost)) {
    if ((p.inventory.ingredients[id] || 0) < n) return false;
  }
  return true;
}

export function craft(recipeId) {
  const recipe = RECIPES.find(r => r.id === recipeId);
  if (!recipe) return { error: 'Receita desconhecida.' };
  if (!canCraft(recipe)) return { error: 'Ingredientes ou pedras insuficientes.' };
  const p = game.player;
  p.stones -= recipe.stones;
  for (const [id, n] of Object.entries(recipe.cost)) {
    p.inventory.ingredients[id] -= n;
  }
  addPill(recipe.pill, 1);
  saveGame();
  return { text: `${recipe.name} refinada com sucesso.`, pill: PILLS[recipe.pill] };
}

export function allocate(stat) {
  const ok = spendInsight(stat);
  if (!ok) return { error: 'Você não tem Pontos de Compreensão livres.' };
  saveGame();
  return { text: 'A compreensão se transforma em corpo, espírito e mente.' };
}

// ── objetivos / resumo ─────────────────────────────────────

export function objectives() {
  const p = game.player;
  const need = qiNeeded(p.level);
  const ready = cultivoReady();
  const list = [];
  list.push({
    done: p.level >= MAX_LEVEL,
    text: `Alcançar o Nível ${MAX_LEVEL}`,
    hint: `Nível ${p.level}`,
  });
  list.push({
    done: p.level >= MAX_LEVEL || realmOf(p.level) >= 8,
    text: 'Romper os oito selos dos reinos',
    hint: `${Math.min(8, realmOf(p.level))} / 8`,
  });
  list.push({
    done: game.flags.ending,
    text: 'Vencer o Guardião do Ciclo',
    hint: game.flags.ending ? 'feito' : 'na Fenda',
  });
  const storyCount = p.memories.filter(id => STORY_MEMORIES.some(m => m.id === id)).length;
  const echoCount = p.memories.length - storyCount;
  list.push({
    done: p.memories.length >= MEMORIES.length,
    text: 'Recuperar todas as lembranças',
    hint: `${storyCount}/9 histórias · ${echoCount}/3 ecos`,
  });
  return list;
}

export function mainObjective() {
  const p = game.player;
  const need = qiNeeded(p.level);
  if (game.flags.ending) return 'O sonho terminou. Abra os olhos.';
  if (p.level >= MAX_LEVEL) {
    if (p.zone === 8) return 'Enfrente O Reflexo Adormecido na Fenda do Céu Vazio.';
    return 'Viaje até a Fenda do Céu Vazio e enfrente o Reflexo.';
  }
  if (cultivoReady()) return 'Seu ápice está pleno. Rompa o selo pela Tribulação.';
  if (p.level % 3 === 0) return `Cultivo ${p.cultivo}/${need} no ápice. Complete-o para enfrentar a Tribulação.`;
  return `Acumule Cultivo (${p.cultivo}/${need}) para avançar de nível.`;
}

export function revealStory(key) {
  if (key && STORY[key]) return STORY[key];
  return null;
}

export function endingContent() {
  return ENDING;
}

export function collectedMemoryCount() {
  return game.player.memories.length;
}

export function allMemoriesCollected() {
  return MEMORIES.every(m => game.player.memories.includes(m.id));
}
