// ─────────────────────────────────────────────────────────────
//  Narrativa, diálogos e desfechos
// ─────────────────────────────────────────────────────────────

import { ZONES, MEMORIES, REALMS } from './content.js';

export const STORY = {
  intro: {
    title: 'O Eco', zh: '醒', speaker: '???',
    lines: [
      'Há três semanas, o mundo tem sido branco.',
      'O apito do monitor marca o tempo. A chuva bate no vidro. Alguém segura sua mão e sussurra: “Kael... o sol nasceu de novo.”',
      'Você tenta responder. O corpo não obedece. Então o branco se dissolve — e há bambu, vento, montanhas suspensas na névoa.',
    ],
    button: 'Abrir os olhos',
    next: 'master1',
  },
  master1: {
    title: 'Mestre Sem Nome', zh: '無名', speaker: 'Mestre Sem Nome',
    lines: [
      '“Bem-vindo ao Nono Céu, criança. Aqui, a alma cultiva o que a vida esqueceu.”',
      '“Lá fora, seu corpo dorme. Para acordar, você precisa alcançar o ápice dos nove reinos — e vencer o Guardião que mora na última fenda.”',
      '“Quem é você?”',
      '“Alguém que já leu essa história. Vá. O primeiro degrau está esperando.”',
    ],
    button: 'Começar a cultivar',
  },
  master2: {
    title: 'As Montanhas Lembram', zh: '山憶', speaker: 'Mestre Sem Nome',
    lines: [
      '“Percebeu? As montanhas mudaram quando você se lembrou da sua irmã.”',
      '“Este mundo não é mentira. É o que sobrou do que você amou — organizado em forma de caminho.”',
      '“Não tenha pressa em acordar. Mas não se esqueça de querer.”',
    ],
    button: 'Continuar',
  },
  master3: {
    title: 'A Voz Antiga', zh: '舊聲', speaker: 'Mestre Sem Nome',
    lines: [
      '“Quem é você?”',
      'O velho demora. O vento passa entre os bambus como uma página virando.',
      '“Sou a voz que lia para você nas tardes de chuva. Seu avô se foi. A história ficou. Enquanto você sonhar, eu existo.”',
      '“Não sou ele. Mas o que ele te disse continua verdadeiro.”',
    ],
    button: 'Continuar',
  },
  master4: {
    title: 'O Último Degrau', zh: '末階', speaker: 'Mestre Sem Nome',
    lines: [
      '“Você chegou ao ápice. A Fenda está aberta.”',
      '“O Guardião veste o seu rosto. Ele vai dizer que te protege. Vai oferecer um céu sem dor.”',
      '“Não o mate por raiva. Vença-o por vontade de voltar. Há uma manhã esperando por você.”',
      '“E, criança... obrigado por ter ouvido a história até o fim.”',
    ],
    button: 'Ir à Fenda',
  },
  fenda: {
    title: 'A Fenda', zh: '虛空', speaker: 'O Reflexo Adormecido',
    lines: [
      'Não há chão sob seus pés. Só uma fenda de luz vermelha, pulsando como uma ferida.',
      'Do outro lado, um monitor apita. Uma cadeira range. Alguém respira devagar.',
      '“Você não precisa ir”, diz uma voz que é exatamente a sua. “Aqui, nada dói. Aqui, você não decepciona ninguém.”',
      '“Fique mais um pouco.”',
    ],
    button: 'Enfrentar o Reflexo',
  },
};

export function zoneIntro(index) {
  const z = ZONES[index];
  return {
    title: z.name, zh: z.zh, speaker: z.epithet,
    lines: [z.desc, z.quote],
    button: 'Explorar',
  };
}

export function memoryDialog(mem) {
  const boon = mem.boon?.insight
    ? '+1 Ponto de Compreensão'
    : mem.boon?.hp
      ? `+${mem.boon.hp} de vida máxima`
      : mem.boon?.qi
        ? `+${mem.boon.qi} de Qi máximo`
        : '';
  return {
    title: mem.title, zh: mem.zh, speaker: 'Lembrança recuperada',
    lines: [mem.body], boon, button: 'Guardar',
  };
}

export const ENDING = {
  title: 'A Manhã', zh: '晨',
  slides: [
    'O Guardião cai. O céu se abre como uma pálpebra.',
    'A fenda se estreita. Do outro lado: chuva na janela. O apito do monitor. A mão de Mei.',
    'Você sente o peso do corpo. O lençol. O sol.',
    'Mei levanta a cabeça. Os olhos dela estão vermelhos. “Kael?”',
    'Você abre os olhos.',
  ],
  allMemories: [
    'Na mesa de cabeceira, o livro do seu avô. O marcador de bambu ainda está na última página.',
    'Mei toca a última nota. Dessa vez, você ouve até o fim.',
  ],
  someMemories: [
    'Algumas lembranças ficaram no sonho, guardadas em lugares que você não visitou.',
    'Talvez você volte por elas. Ou talvez a vida lá fora baste.',
  ],
};

export function realmStory(level) {
  if (level >= 27) return 'master4';
  if (level >= 18) return 'master3';
  if (level >= 9) return 'master2';
  return null;
}

export function realmUpLine(realmIndex) {
  const r = REALMS[realmIndex];
  return `O selo se rompe. ${r.name}. ${r.lore}`;
}
