// ─────────────────────────────────────────────────────────────
//  Combate por turnos — lógica pura, sem DOM
// ─────────────────────────────────────────────────────────────

import { ZONES, ARCHETYPES, TECHNIQUES, REALMS, PILLS } from './content.js';
import { game, derive, usePillCount, addPill } from './state.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ── geração de inimigos ─────────────────────────────────────

export function makeEnemy(zoneIndex, kind = 'normal', opts = {}) {
  const zone = ZONES[zoneIndex] || ZONES[0];
  const r = zone.realm;

  if (kind === 'tribulation') {
    const next = clamp((opts.realm ?? (r + 1)), 1, 8);
    const realm = REALMS[next];
    const hp = Math.round((45 + next * 55) * 1.35);
    const atk = Math.round((6 + next * 6.8) * 0.9);
    const def = Math.round((1 + next * 2.2) * 1.05);
    return {
      name: `Tribulação do ${realm.name}`,
      zh: realm.zh, type: 'spirit', color: realm.color,
      epithet: 'O céu mede o que você carrega',
      lore: `Nuvens de ferro se fecham. O próximo degrau não é dado: é arrancado.`,
      hp, maxHp: hp, atk, def,
      kind: 'tribulation', zoneIndex, nextRealm: next,
      skills: [
        { name: 'Relâmpago do Céu', power: 1.75, effect: 'stun', chance: 0.34 },
        { name: 'Peso dos Nove Céus', power: 1.4, effect: 'burn', chance: 0.4 },
        { name: 'Julgamento Silencioso', power: 1.9, effect: 'none', chance: 0.26 },
      ],
      isBoss: true,
    };
  }

  if (kind === 'boss' || kind === 'final') {
    const b = zone.boss;
    const hp = Math.round((45 + r * 55) * (b.hpMult || 2.4) * rnd(0.97, 1.03));
    const atk = Math.round((6 + r * 6.8) * (b.atkMult || 1.35) * rnd(0.97, 1.03));
    const def = Math.round((1 + r * 2.2) * (b.defMult || 1.4));
    return {
      name: b.name, zh: b.zh, type: b.type, color: ZONES[zoneIndex].palette.accent,
      epithet: b.epithet, lore: b.lore,
      hp, maxHp: hp, atk, def,
      kind: kind === 'final' ? 'final' : 'boss', zoneIndex,
      skills: b.skills, isBoss: true, final: !!b.final,
    };
  }

  const pick = zone.enemies[Math.floor(Math.random() * zone.enemies.length)];
  const arch = ARCHETYPES[pick.type] || ARCHETYPES.beast;
  const elite = kind === 'elite';
  const hp = Math.round((45 + r * 55) * (elite ? 1.5 : 1) * rnd(0.9, 1.1));
  const atk = Math.round((6 + r * 6.8) * (elite ? 1.14 : 1) * rnd(0.92, 1.08));
  const def = Math.round((1 + r * 2.2) * (elite ? 1.18 : 1) * rnd(0.9, 1.1));
  const prefix = elite ? ['Ancião', 'Corrompido', 'Elder'[0] && 'Ancião'] : [''];
  const pre = elite ? (Math.random() < 0.5 ? 'Ancião ' : 'Corrompido ') : '';
  return {
    name: pre + pick.name,
    zh: pick.zh, type: pick.type, color: arch.color,
    epithet: elite ? 'Uma versão mais antiga da mesma fome' : '',
    lore: '',
    hp, maxHp: hp, atk, def,
    kind: elite ? 'elite' : 'normal', zoneIndex,
    skills: [{ name: arch.skill, power: arch.power, effect: arch.effect, chance: 0.42 }],
    isBoss: false,
  };
}

// ── combate ─────────────────────────────────────────────────

export function createCombat(enemy, kind, zoneIndex) {
  return {
    enemy,
    kind,
    zoneIndex,
    turn: 1,
    over: false,
    victory: false,
    fled: false,
    playerGuard: 0,
    playerAtkUp: 0,
    playerStun: 0,
    playerBurn: null,
    enemyGuard: 0,
    enemyAtkUp: 0,
    enemyStun: 0,
    enemyBurn: null,
    enraged: false,
    phase: 1,
    log: [],
  };
}

function log(c, events, text, tone = 'combat') {
  c.log.push(text);
  if (c.log.length > 30) c.log.shift();
  events.push({ t: 'log', text, tone });
}

function calcDamage(atk, def, power, { ignoreDef = 0, critChance = 0, critMult = 1.7 } = {}) {
  const armor = def * (1 - ignoreDef);
  const mitigation = 100 / (100 + armor * 2.0);
  let dmg = atk * power * mitigation * rnd(0.92, 1.08);
  const crit = Math.random() < critChance;
  if (crit) dmg *= critMult;
  return { dmg: Math.max(1, Math.round(dmg)), crit };
}

function tickEnemyBurn(c, events) {
  if (!c.enemyBurn) return;
  const { dmg, turns } = c.enemyBurn;
  c.enemy.hp = Math.max(0, c.enemy.hp - dmg);
  events.push({ t: 'burn', who: 'enemy', dmg });
  log(c, events, `As chamas queimam ${c.enemy.name} por ${dmg}.`, 'fire');
  c.enemyBurn.turns -= 1;
  if (c.enemyBurn.turns <= 0) c.enemyBurn = null;
  if (c.enemy.hp <= 0) finishVictory(c, events);
}

function tickPlayerBurn(c, events) {
  if (!c.playerBurn) return;
  const { dmg, turns } = c.playerBurn;
  game.player.hp = Math.max(0, game.player.hp - dmg);
  events.push({ t: 'burn', who: 'player', dmg });
  log(c, events, `O veneno queima sua pele por ${dmg}.`, 'fire');
  c.playerBurn.turns -= 1;
  if (c.playerBurn.turns <= 0) c.playerBurn = null;
  if (game.player.hp <= 0) finishDefeat(c, events);
}

function finishVictory(c, events) {
  if (c.over) return;
  c.over = true;
  c.victory = true;
  events.push({ t: 'enemyDeath' });
  log(c, events, `${c.enemy.name} se desfaz em luz e silêncio.`, 'jade');
}

function finishDefeat(c, events) {
  if (c.over) return;
  c.over = true;
  c.victory = false;
  events.push({ t: 'playerDeath' });
  log(c, events, `O mundo inclina. Você cai — mas ainda respira.`, 'red');
}

function healPlayer(c, events, amount, source = '') {
  const d = derive();
  const real = Math.min(amount, d.maxHp - game.player.hp);
  game.player.hp = Math.min(d.maxHp, game.player.hp + Math.round(amount));
  events.push({ t: 'heal', who: 'player', amount: Math.round(real) });
  if (source) log(c, events, `${source} restaura ${Math.round(real)} de vida.`, 'jade');
  return real;
}

function gainQi(c, events, amount) {
  const d = derive();
  const real = Math.min(amount, d.maxQi - game.player.qi);
  game.player.qi = Math.min(d.maxQi, game.player.qi + amount);
  if (real > 0) events.push({ t: 'qi', amount: Math.round(real) });
  return real;
}

// ── ações do jogador ────────────────────────────────────────

export function playerAction(c, action) {
  const events = [];
  if (c.over) return { events };
  const d = derive();
  const e = c.enemy;
  const p = game.player;

  if (c.playerStun > 0 && action.type !== 'stunned') {
    return { events, error: 'Você está atordoado.' };
  }

  switch (action.type) {
    case 'attack': {
      const { dmg, crit } = calcDamage(d.atk * (c.playerAtkUp > 0 ? 1.35 : 1), e.def, 1.0, {
        critChance: d.crit,
      });
      let real = dmg;
      if (c.enemyGuard > 0) {
        real = Math.max(1, Math.round(dmg * 0.45));
        c.enemyGuard -= 1;
        events.push({ t: 'guardHit', who: 'enemy' });
      }
      e.hp = Math.max(0, e.hp - real);
      events.push({ t: 'playerHit', dmg: real, crit });
      log(c, events, crit ? `Golpe preciso! ${real} de dano em ${e.name}.` : `Você golpeia ${e.name} causando ${real}.`, crit ? 'gold' : 'combat');
      gainQi(c, events, 8);
      if (c.playerAtkUp > 0) c.playerAtkUp -= 1;
      if (e.hp <= 0) finishVictory(c, events);
      else tickEnemyBurn(c, events);
      break;
    }

    case 'technique': {
      const tech = TECHNIQUES.find(t => t.id === action.id);
      if (!tech) return { events, error: 'Técnica desconhecida.' };
      if (!p.techniques.includes(tech.id)) return { events, error: 'Você ainda não aprendeu isso.' };
      if (p.qi < tech.cost) return { events, error: 'Qi insuficiente.' };
      p.qi -= tech.cost;
      events.push({ t: 'qiSpend', amount: tech.cost });

      if (tech.kind === 'heal') {
        healPlayer(c, events, d.maxHp * tech.healPct, tech.name);
        if (tech.cleanse) {
          c.playerBurn = null;
          c.playerStun = 0;
          events.push({ t: 'cleanse' });
          log(c, events, 'O veneno e o torpor se dissolvem.', 'jade');
        }
      } else if (tech.kind === 'guard') {
        c.playerGuard = Math.max(c.playerGuard, tech.guard);
        healPlayer(c, events, d.maxHp * (tech.healPct || 0));
        events.push({ t: 'guard', who: 'player', turns: tech.guard });
        log(c, events, `${tech.name}: o mundo desacelera ao seu redor.`, 'jade');
      } else {
        const { dmg, crit } = calcDamage(d.atk * (c.playerAtkUp > 0 ? 1.35 : 1), e.def, tech.power, {
          ignoreDef: tech.ignoreDef || 0,
          critChance: d.crit + (tech.critBonus || 0),
        });
        let real = dmg;
        if (c.enemyGuard > 0) {
          real = Math.max(1, Math.round(dmg * 0.45));
          c.enemyGuard -= 1;
          events.push({ t: 'guardHit', who: 'enemy' });
        }
        e.hp = Math.max(0, e.hp - real);
        events.push({ t: 'playerHit', dmg: real, crit, tech: tech.id });
        log(c, events, `${tech.name} atinge ${e.name} causando ${real}${crit ? ' (crítico!)' : ''}.`, crit ? 'gold' : 'jade');
        if (tech.drain) {
          healPlayer(c, events, real * tech.drain, 'O Vazio devolve o que tomou');
        }
        if (tech.healPct) healPlayer(c, events, d.maxHp * tech.healPct);
        if (tech.stun && Math.random() < tech.stun) {
          c.enemyStun = Math.max(c.enemyStun, 1);
          events.push({ t: 'stunEnemy' });
          log(c, events, `${e.name} cambaleia, atordoado.`, 'gold');
        }
        if (tech.burn) {
          c.enemyBurn = { turns: tech.burn.turns, dmg: Math.max(1, Math.round(d.atk * tech.burn.pct)) };
          events.push({ t: 'burnApplied' });
        }
        if (c.playerAtkUp > 0) c.playerAtkUp -= 1;
        if (e.hp <= 0) finishVictory(c, events);
        else tickEnemyBurn(c, events);
      }
      break;
    }

    case 'defend': {
      c.playerGuard = Math.max(c.playerGuard, 2);
      const q = gainQi(c, events, 22);
      const healed = Math.min(d.maxHp - p.hp, Math.round(d.maxHp * 0.05));
      p.hp = Math.min(d.maxHp, p.hp + healed);
      events.push({ t: 'guard', who: 'player', turns: 2 });
      log(c, events, `Você respira fundo. +${q} Qi, ${healed} de vida, guarda erguida.`, 'jade');
      tickEnemyBurn(c, events);
      break;
    }

    case 'item': {
      const pill = PILLS[action.id];
      if (!pill) return { events, error: 'Item desconhecido.' };
      if (!usePillCount(action.id)) return { events, error: 'Você não tem essa pílula.' };
      events.push({ t: 'pill', id: action.id });
      if (pill.effect === 'heal') {
        healPlayer(c, events, d.maxHp * pill.value, pill.name);
      } else if (pill.effect === 'qi') {
        const q = gainQi(c, events, pill.value);
        log(c, events, `${pill.name} restaura ${q} de Qi.`, 'jade');
      } else if (pill.effect === 'dragao') {
        c.playerAtkUp = 3;
        events.push({ t: 'buff', who: 'player' });
        log(c, events, `O dragão desperta: +35% de ataque por 3 golpes.`, 'gold');
      } else if (pill.effect === 'insight') {
        p.freeInsight += 1;
        events.push({ t: 'insight' });
        log(c, events, `Uma clareira se abre na mente. +1 Compreensão.`, 'gold');
      } else if (pill.effect === 'full') {
        p.hp = d.maxHp;
        p.qi = d.maxQi;
        c.playerBurn = null;
        c.playerStun = 0;
        events.push({ t: 'heal', who: 'player', amount: d.maxHp });
        log(c, events, `A pílula celestial reconstrói você por inteiro.`, 'gold');
      }
      tickEnemyBurn(c, events);
      break;
    }

    case 'flee': {
      if (c.enemy.isBoss) return { events, error: 'Não há fuga deste encontro.' };
      const chance = 0.55;
      if (Math.random() < chance) {
        c.over = true;
        c.fled = true;
        events.push({ t: 'flee' });
        log(c, events, 'Você recua para a névoa. Ainda há caminho.', 'muted');
      } else {
        log(c, events, 'Suas pernas não obedecem. A fuga falha.', 'red');
        events.push({ t: 'log', text: 'Fuga falhou.', tone: 'red' });
      }
      break;
    }

    case 'stunned': {
      c.playerStun = Math.max(0, c.playerStun - 1);
      events.push({ t: 'log', text: 'Você luta contra o torpor, mas perde o turno.', tone: 'red' });
      log(c, events, 'Você luta contra o torpor, mas perde o turno.', 'red');
      tickPlayerBurn(c, events);
      break;
    }

    default:
      return { events, error: 'Ação inválida.' };
  }

  if (!c.over) tickPlayerStatusOnAction(c, events);
  syncVitals();
  return { events };
}

function tickPlayerStatusOnAction(c, events) {
  // pequena regeneração passiva de Qi a cada ação
  const d = derive();
  if (game.player.qi < d.maxQi) {
    const q = Math.min(3, d.maxQi - game.player.qi);
    game.player.qi += q;
    if (q > 0) events.push({ t: 'qi', amount: q });
  }
}

export function enemyTurn(c) {
  const events = [];
  if (c.over) return { events };
  const e = c.enemy;
  const p = game.player;

  // fase de fúria
  if (e.isBoss && !c.enraged && e.hp <= e.maxHp * 0.32) {
    c.enraged = true;
    e.atk = Math.round(e.atk * 1.18);
    events.push({ t: 'enrage' });
    log(c, events, `${e.name} se ergue, ferido e furioso. O ar fica mais pesado.`, 'red');
  }
  if (c.kind === 'final' && c.phase === 1 && e.hp <= e.maxHp * 0.55) {
    c.phase = 2;
    const heal = Math.round(e.maxHp * 0.06);
    e.hp = Math.min(e.maxHp, e.hp + heal);
    e.atk = Math.round(e.atk * 1.1);
    events.push({ t: 'phase', heal });
    log(c, events, `O Reflexo veste outra memória. “Fique mais um pouco.”`, 'red');
  }

  if (c.enemyStun > 0) {
    c.enemyStun -= 1;
    events.push({ t: 'stunSkip' });
    log(c, events, `${e.name} está atordoado e perde o turno.`, 'gold');
    if (c.enemyBurn) tickEnemyBurn(c, events);
    if (!c.over) tickPlayerBurn(c, events);
    return { events };
  }

  // escolhe habilidade
  let skill = null;
  if (e.isBoss && e.skills?.length) {
    const roll = Math.random();
    let acc = 0;
    for (const s of e.skills) {
      acc += s.chance;
      if (roll < acc) { skill = s; break; }
    }
  } else if (e.skills?.length) {
    skill = Math.random() < e.skills[0].chance ? e.skills[0] : null;
  }

  const power = skill?.power || 1.0;
  const effect = skill?.effect || 'none';
  const label = skill?.name || 'Golpe';

  if (effect === 'buff') {
    c.enemyAtkUp = 3;
    events.push({ t: 'buff', who: 'enemy' });
    log(c, events, `${e.name} usa ${label}. A pressão aumenta.`, 'red');
  } else if (effect === 'guard') {
    c.enemyGuard = 2;
    e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.04));
    events.push({ t: 'enemyGuard' });
    log(c, events, `${e.name} usa ${label}. Uma barreira de luz se fecha.`, 'red');
  } else if (effect === 'heal') {
    const heal = Math.round(e.maxHp * 0.1);
    e.hp = Math.min(e.maxHp, e.hp + heal);
    events.push({ t: 'enemyHeal', amount: heal });
    log(c, events, `${e.name} usa ${label} e recupera ${heal}.`, 'red');
  } else {
    const atk = e.atk * (c.enemyAtkUp > 0 ? 1.28 : 1);
    const { dmg } = calcDamage(atk, derive().def, power, { critChance: 0.04 });
    let real = dmg;
    if (c.playerGuard > 0) {
      real = Math.max(1, Math.round(dmg * 0.45));
      c.playerGuard -= 1;
      events.push({ t: 'guardHit', who: 'player' });
    }
    game.player.hp = Math.max(0, game.player.hp - real);
    events.push({ t: 'enemyHit', dmg: real, skill: label });
    log(c, events, `${e.name} usa ${label}: ${real} de dano.`, 'red');

    if (effect === 'stun' && Math.random() < 0.5) {
      c.playerStun = Math.max(c.playerStun, 1);
      events.push({ t: 'stunPlayer' });
      log(c, events, 'O impacto tira o ar dos seus pulmões. Você está atordoado.', 'red');
    }
    if (effect === 'burn') {
      c.playerBurn = { turns: 3, dmg: Math.max(1, Math.round(e.atk * 0.22)) };
      events.push({ t: 'burnApplied', who: 'player' });
      log(c, events, 'Chamas frias grudam na sua pele.', 'fire');
    }
    if (effect === 'drain') {
      const heal = Math.round(real * 0.5);
      e.hp = Math.min(e.maxHp, e.hp + heal);
      events.push({ t: 'enemyHeal', amount: heal });
      log(c, events, `${e.name} devora parte do seu calor.`, 'red');
    }
    if (game.player.hp <= 0) finishDefeat(c, events);
  }

  if (c.enemyAtkUp > 0 && effect !== 'buff') c.enemyAtkUp -= 1;
  if (!c.over) {
    if (c.enemyBurn) tickEnemyBurn(c, events);
    if (!c.over) tickPlayerBurn(c, events);
    c.turn += 1;
  }
  syncVitals();
  return { events };
}

export function playerIsStunned(c) { return c.playerStun > 0; }

function syncVitals() {
  const d = derive();
  game.player.hp = clamp(game.player.hp, 0, d.maxHp);
  game.player.qi = clamp(game.player.qi, 0, d.maxQi);
}

// ── recompensas base (aplicadas pelo engine) ────────────────

export function rollRewards(c) {
  const r = ZONES[c.zoneIndex]?.realm ?? 0;
  const e = c.enemy;
  const rewards = { cultivo: 0, stones: 0, ingredients: {}, gear: null, insight: 0 };

  if (c.fled) return rewards;

  if (c.kind === 'normal' || c.kind === 'elite') {
    const elite = c.kind === 'elite';
    rewards.cultivo = Math.round((14 + r * 9 + rnd(0, 8)) * (elite ? 1.75 : 1));
    rewards.stones = Math.round(6 + r * 4 + rnd(0, 5) + (elite ? 14 : 0));
    const roll = Math.random();
    if (roll < 0.55) rewards.ingredients.herb = elite ? 2 : 1;
    if (roll > 0.72) rewards.ingredients.crystal = 1;
    if (elite) rewards.ingredients.essence = 1;
    if (['demon', 'reflection'].includes(e.type) && Math.random() < 0.4) rewards.ingredients.core = 1;
    if (['beast', 'serpent', 'avian'].includes(e.type) && Math.random() < 0.35) rewards.ingredients.essence = 1;
    if (['spirit'].includes(e.type) && Math.random() < 0.3) rewards.ingredients.lotus = 1;
    if (elite && Math.random() < 0.25) rewards.gear = 'w' + r;
  } else if (c.kind === 'boss') {
    rewards.cultivo = 80 + r * 38;
    rewards.stones = 70 + r * 32;
    rewards.gear = 'w' + r;
    rewards.insight = 1;
    rewards.ingredients.core = 1;
    if (Math.random() < 0.5) rewards.ingredients.lotus = 1;
  } else if (c.kind === 'tribulation') {
    rewards.cultivo = 40 + r * 20;
    rewards.stones = 90 + r * 25;
    rewards.insight = 0;
    rewards.ingredients.crystal = 2;
  } else if (c.kind === 'final') {
    rewards.cultivo = 0;
    rewards.stones = 0;
    rewards.gear = 't4';
    rewards.ingredients = {};
  }
  return rewards;
}

export const COMBAT_KEYMAP = {
  Digit1: 'attack', Digit2: 'techniques', Digit3: 'defend', Digit4: 'items', Digit5: 'flee',
};
