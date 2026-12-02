// ─────────────────────────────────────────────────────────────
//  Estado do jogo, estatísticas derivadas, save/load
// ─────────────────────────────────────────────────────────────

import {
  REALMS, MEMORIES, GEAR, MAX_LEVEL, SAVE_KEY,
  realmOf, stageOf, qiNeeded, realmLabel,
} from './content.js';

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit(type, payload) {
  for (const fn of listeners) {
    try { fn(type, payload); } catch (err) { console.error(err); }
  }
}

function freshZoneState() {
  const zs = {};
  for (let i = 0; i < 9; i++) zs[i] = { explores: 0, boss: false, seen: false };
  return zs;
}

export function initialState() {
  return {
    version: 1,
    started: false,
    player: {
      name: 'Kael',
      level: 1,
      cultivo: 0,
      qi: 45,
      hp: 75,
      vigor: 100,
      day: 1,
      stones: 35,
      insight: { body: 0, spirit: 0, mind: 0 },
      freeInsight: 2, // 1 de nascença + 1 da primeira memória
      bonusHp: 0,
      bonusQi: 0,
      karma: 0,
      kills: 0,
      inventory: {
        pills: { cura: 2, qi: 1, dragao: 0, clareza: 0, celestial: 0 },
        ingredients: { herb: 2, crystal: 0, lotus: 0, essence: 0, core: 0 },
        gear: [],
      },
      equipment: { weapon: null, robe: null, talisman: null },
      techniques: ['palma'],
      memories: ['chuva'],
      zone: 0,
    },
    zones: freshZoneState(),
    flags: {
      intro: false,
      master1: false,
      master2: false,
      master3: false,
      master4: false,
      finalIntro: false,
      ending: false,
      endingSeen: false,
      endingChoice: null,
    },
    log: [],
    playTime: 0,
    savedAt: 0,
  };
}

export const game = initialState();

export function resetGame() {
  const fresh = initialState();
  for (const key of Object.keys(game)) delete game[key];
  Object.assign(game, fresh);
  emit('reset');
}

// ── equipamento / inventário ────────────────────────────────

export function gearById(id) { return GEAR.find(g => g.id === id) || null; }

export function equippedGear() {
  const eq = game.player.equipment;
  return [eq.weapon, eq.robe, eq.talisman].map(gearById).filter(Boolean);
}

export function gearBonus() {
  const b = { atk: 0, def: 0, hp: 0, qi: 0, crit: 0 };
  for (const item of equippedGear()) {
    b.atk += item.atk || 0;
    b.def += item.def || 0;
    b.hp += item.hp || 0;
    b.qi += item.qi || 0;
    b.crit += item.crit || 0;
  }
  return b;
}

export function ownedGear(id) { return game.player.inventory.gear.includes(id); }

export function equipGear(id) {
  const item = gearById(id);
  if (!item || !ownedGear(id)) return false;
  game.player.equipment[item.slot] = id;
  clampVitals();
  emit('change');
  return true;
}

export function addGear(id) {
  if (!id) return false;
  if (ownedGear(id)) return false;
  game.player.inventory.gear.push(id);
  return true;
}

export function addPill(id, n = 1) {
  const inv = game.player.inventory.pills;
  inv[id] = (inv[id] || 0) + n;
}
export function addIngredient(id, n = 1) {
  const inv = game.player.inventory.ingredients;
  inv[id] = (inv[id] || 0) + n;
}
export function usePillCount(id) {
  const inv = game.player.inventory.pills;
  if (!inv[id] || inv[id] <= 0) return false;
  inv[id] -= 1;
  return true;
}

// ── estatísticas ────────────────────────────────────────────

export function derive() {
  const p = game.player;
  const L = p.level;
  const r = realmOf(L);
  const g = gearBonus();
  const maxHp = Math.round(75 + (L - 1) * 13 + r * 28 + p.insight.body * 9 + p.bonusHp + g.hp);
  const maxQi = Math.round(45 + (L - 1) * 4 + r * 10 + p.insight.spirit * 5 + p.bonusQi + g.qi);
  const atk = Math.round(12 + (L - 1) * 2 + r * 4.5 + p.insight.spirit * 1.8 + g.atk);
  const def = Math.round(4 + (L - 1) * 0.9 + r * 2 + p.insight.body * 1.2 + g.def);
  const crit = Math.min(0.65, 0.06 + p.insight.mind * 0.014 + g.crit / 100);
  const realm = REALMS[r];
  return { maxHp, maxQi, atk, def, crit, realm };
}

export function clampVitals() {
  const d = derive();
  const p = game.player;
  p.hp = Math.max(0, Math.min(p.hp, d.maxHp));
  p.qi = Math.max(0, Math.min(p.qi, d.maxQi));
  p.vigor = Math.max(0, Math.min(p.vigor, 100));
}

export function restoreAll() {
  const d = derive();
  game.player.hp = d.maxHp;
  game.player.qi = d.maxQi;
  game.player.vigor = 100;
}

export function healFull() {
  game.player.hp = derive().maxHp;
  game.player.qi = derive().maxQi;
  game.player.vigor = Math.min(100, game.player.vigor);
}

// ── Qi, níveis, insight ─────────────────────────────────────

export function addCultivo(amount) {
  const p = game.player;
  const out = { gained: 0, levels: [], ready: false, capped: false };
  if (amount <= 0) return out;
  let pool = amount;

  out.gained = amount;

  if (p.level % 3 === 0) {
    const need = qiNeeded(p.level);
    const before = p.cultivo;
    p.cultivo = Math.min(need, p.cultivo + pool);
    out.capped = p.cultivo >= need;
    out.ready = out.capped;
    if (out.capped && before < need) p.hp = Math.min(derive().maxHp, p.hp);
    emit('change');
    return out;
  }

  p.cultivo += pool;
  let safety = 0;
  while (p.level % 3 !== 0 && safety < 40) {
    safety++;
    const need = qiNeeded(p.level);
    if (p.cultivo < need) break;
    p.cultivo -= need;
    p.level += 1;
    p.freeInsight += 1;
    const d = derive();
    p.hp = Math.min(d.maxHp, p.hp + Math.round(d.maxHp * 0.16));
    out.levels.push({ level: p.level, realm: realmOf(p.level), stage: stageOf(p.level) });
    emit('levelup', out.levels[out.levels.length - 1]);
  }
  if (p.level % 3 === 0) {
    const need = qiNeeded(p.level);
    if (p.cultivo > need) {
      p.cultivo = need;
      out.capped = true;
    }
    out.ready = p.cultivo >= need;
  }
  emit('change');
  return out;
}

export function cultivoReady() {
  const p = game.player;
  return p.level % 3 === 0 && p.cultivo >= qiNeeded(p.level);
}

export function spendInsight(stat) {
  if (game.player.freeInsight <= 0) return false;
  if (!['body', 'spirit', 'mind'].includes(stat)) return false;
  game.player.freeInsight -= 1;
  game.player.insight[stat] += 1;
  clampVitals();
  emit('change');
  return true;
}

export function addMemory(id) {
  if (game.player.memories.includes(id)) return false;
  const mem = MEMORIES.find(m => m.id === id);
  if (!mem) return false;
  game.player.memories.push(id);
  if (mem.boon?.insight) game.player.freeInsight += mem.boon.insight;
  if (mem.boon?.hp) game.player.bonusHp += mem.boon.hp;
  if (mem.boon?.qi) game.player.bonusQi += mem.boon.qi;
  clampVitals();
  emit('change');
  return mem;
}

export function hasMemory(id) { return game.player.memories.includes(id); }

export function addLog(text, tone = 'muted') {
  game.log.push({ text, tone, day: game.player.day, t: Date.now() });
  if (game.log.length > 60) game.log.shift();
  emit('log', game.log[game.log.length - 1]);
}

export function fullRealmName() {
  return realmLabel(game.player.level);
}

export function zoneState(index) {
  if (!game.zones[index]) game.zones[index] = { explores: 0, boss: false, seen: false };
  return game.zones[index];
}

export function unlockedZones() {
  const maxRealm = realmOf(game.player.level);
  return [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(i => {
    if (i === 0) return true;
    return i <= maxRealm || game.zones[i - 1]?.boss;
  });
}

export function canEnterZone(i) {
  return unlockedZones().includes(i);
}

// ── save / load ─────────────────────────────────────────────

export function saveGame() {
  try {
    game.savedAt = Date.now();
    const data = JSON.stringify(game);
    localStorage.setItem(SAVE_KEY, data);
    return true;
  } catch (err) {
    console.warn('Não foi possível salvar.', err);
    return false;
  }
}

export function hasSave() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; }
}

export function saveSummary() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data?.player) return null;
    return {
      level: data.player.level,
      day: data.player.day,
      realm: realmLabel(data.player.level),
      zone: data.player.zone,
      savedAt: data.savedAt,
    };
  } catch { return null; }
}

function deepMerge(base, extra) {
  if (!extra || typeof extra !== 'object') return base;
  for (const key of Object.keys(extra)) {
    const b = base[key];
    const e = extra[key];
    if (Array.isArray(e)) base[key] = e;
    else if (b && typeof b === 'object' && e && typeof e === 'object') deepMerge(b, e);
    else if (e !== undefined) base[key] = e;
  }
  return base;
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data?.player) return false;
    const fresh = initialState();
    deepMerge(fresh, data);
    // garante estruturas novas em saves antigos
    fresh.zones = { ...freshZoneState(), ...(data.zones || {}) };
    fresh.player.techniques = data.player.techniques?.length ? data.player.techniques : ['palma'];
    fresh.flags = deepMerge(initialState().flags, data.flags || {});
    for (const key of Object.keys(game)) delete game[key];
    Object.assign(game, fresh);
    clampVitals();
    emit('change');
    return true;
  } catch (err) {
    console.warn('Save corrompido.', err);
    return false;
  }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch {}
}

export function isAtMaxLevel() {
  return game.player.level >= MAX_LEVEL;
}
