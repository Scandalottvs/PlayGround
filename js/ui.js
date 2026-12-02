// ─────────────────────────────────────────────────────────────
//  Interface: telas, painéis, combate e minigame de cultivo
// ─────────────────────────────────────────────────────────────

import * as C from './content.js';
import * as S from './state.js';
import * as E from './engine.js';
import * as B from './combat.js';
import { SkyRenderer, EnemyRenderer, drawPortrait } from './render.js';
import { STORY, zoneIntro, memoryDialog, ENDING } from './story.js';
import { audio } from './audio.js';

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

let sky = null;
let currentScreen = 'title';
let currentModal = null;
let combatSession = null;
let cultCleanup = null;

const KIND_LABEL = {
  normal: 'Encontro', elite: 'Elite', boss: 'Guardião',
  tribulation: 'Tribulação', final: 'O Reflexo',
};

// ── inicialização ───────────────────────────────────────────

export function initUI() {
  sky = new SkyRenderer($('bg'));
  sky.start();
  sky.setZone(0);

  bindTitle();
  bindGame();
  globalKeys();

  document.addEventListener('pointerdown', (e) => {
    audio.unlock();
    if (e.target.closest && e.target.closest('button')) audio.play('click');
  }, true);

  window.addEventListener('beforeunload', () => {
    if (S.game.started) S.saveGame();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && S.game.started) S.saveGame();
  });

  updateSoundUI();
  showTitle();
  portraitLoop(0);
}

function portraitLoop(t) {
  const now = t / 1000;
  if (currentScreen === 'game' && !document.hidden) {
    drawPortrait($('portrait'), S.game.player.level, now);
  }
  requestAnimationFrame(portraitLoop);
}

function bindTitle() {
  $('btn-continue').addEventListener('click', continueGame);
  $('btn-new').addEventListener('click', () => {
    if (S.hasSave()) {
      confirmModal({
        title: 'Nova Jornada', zh: '始', sub: 'Uma nova história',
        body: '<p>Existe uma jornada salva. Começar de novo apagará o progresso atual — níveis, memórias, tudo.</p><p>O sonho recomeça do primeiro bambu.</p>',
        confirmLabel: 'Apagar e recomeçar',
      }).then(ok => { if (ok) startFresh(); });
    } else startFresh();
  });
  $('btn-how').addEventListener('click', openHowTo);
  $('btn-sound-title').addEventListener('click', toggleSound);
}

function bindGame() {
  $('btn-sound').addEventListener('click', toggleSound);
  $('btn-menu').addEventListener('click', openMenu);
  $('act-explore').addEventListener('click', doExplore);
  $('act-cultivate').addEventListener('click', doCultivate);
  $('act-rest').addEventListener('click', doRest);
  $('act-map').addEventListener('click', openMap);
  $('act-shop').addEventListener('click', () => openShop('pills'));
  $('act-tribulation').addEventListener('click', doTribulation);
  document.querySelectorAll('[data-panel]').forEach(btn => {
    btn.addEventListener('click', () => openPanel(btn.dataset.panel));
  });
}

function globalKeys() {
  document.addEventListener('keydown', (e) => {
    if (currentModal) {
      if (e.key === 'Escape' && !currentModal.locked) {
        e.preventDefault();
        closeModal();
      }
      return;
    }
    if (!combatSession) return;
    const s = combatSession;
    const key = e.key;
    if (key === 'Escape' && s.view === 'sub') {
      e.preventDefault();
      renderMainActions();
      return;
    }
    if (s.busy || s.finished) return;
    if (key === '1') { e.preventDefault(); doCombatAction({ type: 'attack' }); }
    if (key === '2') { e.preventDefault(); showCombatTechs(); }
    if (key === '3') { e.preventDefault(); doCombatAction({ type: 'defend' }); }
    if (key === '4') { e.preventDefault(); showCombatItems(); }
    if (key === '5' && !s.c.enemy.isBoss) { e.preventDefault(); doCombatAction({ type: 'flee' }); }
  });
}

// ── utilidades visuais ──────────────────────────────────────

function toast(text, tone = '', duration = 4200) {
  const root = $('toast-root');
  const el = document.createElement('div');
  el.className = `toast ${tone}`;
  el.innerHTML = text;
  root.appendChild(el);
  while (root.children.length > 4) root.firstChild.remove();
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 420);
  }, duration);
}

function showBanner(zh, label, sub) {
  const el = document.createElement('div');
  el.className = 'levelup-banner';
  el.innerHTML = `<div class="lzh">${esc(zh)}</div><div class="ltxt">${esc(label)}</div><div class="lsub">${esc(sub || '')}</div>`;
  $('fx-root').appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

function flashScreen() {
  const el = document.createElement('div');
  el.className = 'fx-flash';
  $('fx-root').appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

function celebrateLevels(levels) {
  if (!levels || !levels.length) return;
  const last = levels[levels.length - 1];
  showBanner('昇', 'Subiu de nível', `Nível ${last.level} · ${C.realmLabel(last.level)}`);
  toast(`Nível ${last.level} — ${esc(C.realmLabel(last.level))}. <b>+1 Compreensão.</b>`, 'gold');
  audio.play('level');
}

function toggleSound() {
  audio.setEnabled(!audio.enabled);
  updateSoundUI();
  if (audio.enabled) { audio.unlock(); audio.play('open'); }
  toast(audio.enabled ? 'Som ligado. O vento voltou.' : 'Som silenciado.', 'muted');
}

function updateSoundUI() {
  const label = audio.enabled ? 'Som: ligado' : 'Som: desligado';
  $('btn-sound-title').textContent = label;
  $('btn-sound').textContent = audio.enabled ? '♪' : '♪';
  $('btn-sound').classList.toggle('off', !audio.enabled);
  $('btn-sound').title = label;
}

// ── modal ───────────────────────────────────────────────────

function openModal({ title, zh = '', sub = '', body = '', foot = '', wide = false, locked = false, onMount, onClose }) {
  if (currentModal) {
    const prev = currentModal;
    currentModal = null;
    try { prev.onClose?.(); } catch (err) { console.error(err); }
  }
  currentModal = { onClose, locked };
  const root = $('modal-root');
  root.classList.add('open');
  root.innerHTML = `
    <div class="modal-backdrop"></div>
    <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
      <button class="modal-close" aria-label="Fechar" ${locked ? 'style="display:none"' : ''}>×</button>
      <div class="modal-head">
        ${zh ? `<div class="modal-zh">${esc(zh)}</div>` : ''}
        <div><h2>${esc(title)}</h2>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</div>
      </div>
      <div class="modal-body">${body}</div>
      ${foot ? `<div class="modal-foot">${foot}</div>` : ''}
    </div>`;
  const backdrop = root.querySelector('.modal-backdrop');
  const closeBtn = root.querySelector('.modal-close');
  if (backdrop) backdrop.addEventListener('click', () => { if (!locked) closeModal(); });
  if (closeBtn) closeBtn.addEventListener('click', () => closeModal());
  const modalEl = root.querySelector('.modal');
  onMount?.(modalEl);
  setTimeout(() => {
    const first = root.querySelector('.modal-foot .btn.primary') || root.querySelector('.modal-foot .btn');
    if (first) first.focus({ preventScroll: true });
  }, 40);
}

function closeModal() {
  const m = currentModal;
  currentModal = null;
  const root = $('modal-root');
  root.innerHTML = '';
  root.classList.remove('open');
  if (m?.onClose) {
    try { m.onClose(); } catch (err) { console.error(err); }
  }
}

function confirmModal({ title, zh, sub, body, confirmLabel = 'Confirmar', cancelLabel = 'Voltar', tone = 'primary' }) {
  return new Promise(resolve => {
    let settled = false;
    const settle = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    openModal({
      title, zh, sub, body,
      foot: `
        <button class="btn" data-cancel>${esc(cancelLabel)}</button>
        <button class="btn ${tone}" data-confirm>${esc(confirmLabel)}</button>`,
      onClose: () => settle(false),
      onMount(el) {
        el.querySelector('[data-cancel]').onclick = () => { settle(false); closeModal(); };
        el.querySelector('[data-confirm]').onclick = () => { settle(true); closeModal(); };
      },
    });
  });
}

// ── telas ───────────────────────────────────────────────────

function updateTitle() {
  const sum = S.saveSummary();
  const cont = $('btn-continue');
  const note = $('save-note');
  if (sum) {
    cont.classList.remove('hidden');
    cont.disabled = false;
    note.textContent = `Jornada salva · ${sum.realm} · Dia ${sum.day}`;
  } else {
    cont.classList.add('hidden');
    note.textContent = 'Nenhuma jornada salva ainda';
  }
  updateSoundUI();
}

function showTitle() {
  if (combatSession) cleanupCombat(true);
  closeModal();
  currentScreen = 'title';
  $('screen-game').classList.add('hidden');
  $('screen-title').classList.remove('hidden');
  $('screen-title').style.display = '';
  document.querySelectorAll('.ending-screen').forEach(el => el.remove());
  sky.setZone(0);
  updateTitle();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function showGameScreen() {
  currentScreen = 'game';
  $('screen-title').classList.add('hidden');
  $('screen-game').classList.remove('hidden');
  sky.setZone(S.game.player.zone);
  refresh();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

async function startFresh() {
  S.resetGame();
  S.clearSave();
  S.game.started = true;
  S.saveGame();
  showGameScreen();
  await showStory('intro');
  await showStory('master1');
  S.game.flags.intro = true;
  S.addLog('O vento do vale cheira a chuva e a folhas novas.', 'jade');
  S.saveGame();
  refresh();
}

async function continueGame() {
  if (!S.loadGame()) {
    toast('Não foi possível carregar a jornada.', 'red');
    updateTitle();
    return;
  }
  if (!S.game.started) S.game.started = true;
  showGameScreen();
  S.addLog('Você retorna ao fio da história.', 'muted');
  if (S.game.flags.ending && !S.game.flags.endingSeen) {
    showEnding();
    return;
  }
  if (!S.game.flags.intro) {
    await showStory('intro');
    await showStory('master1');
    S.game.flags.intro = true;
    S.saveGame();
  } else {
    const key = E.progressStory();
    if (key) await showStory(key);
  }
  refresh();
}

// ── refresh do jogo ─────────────────────────────────────────

function refresh() {
  if (!S.game.started) return;
  const p = S.game.player;
  const d = S.derive();
  const realm = C.REALMS[C.realmOf(p.level)];
  const need = C.qiNeeded(p.level);
  const ready = S.cultivoReady();

  $('char-realm').textContent = C.realmLabel(p.level);
  $('char-level').textContent = p.level;
  $('top-realm-text').textContent = C.realmLabel(p.level);
  $('top-level').textContent = `Nv. ${p.level}`;
  $('realm-dot').style.background = realm.color;
  $('realm-dot').style.color = realm.color;
  $('stat-stones').textContent = p.stones;
  $('stat-day').textContent = p.day;

  setBar('bar-hp', 'txt-hp', p.hp, d.maxHp);
  setBar('bar-qi', 'txt-qi', p.qi, d.maxQi);
  setBar('bar-vigor', 'txt-vigor', p.vigor, 100);
  const cultivoFill = p.level % 3 === 0 && ready ? 1 : Math.min(1, p.cultivo / need);
  $('bar-cultivo').style.width = `${cultivoFill * 100}%`;
  $('txt-cultivo').textContent = ready ? (p.level >= C.MAX_LEVEL ? 'ÁPICE ATINGIDO' : 'SELO PRONTO · TRIBULAÇÃO') : `${p.cultivo} / ${need}`;

  $('stat-grid').innerHTML = `
    <div class="stat"><small>Ataque</small><b>${d.atk}</b></div>
    <div class="stat"><small>Defesa</small><b>${d.def}</b></div>
    <div class="stat"><small>Crítico</small><b>${Math.round(d.crit * 100)}%</b></div>`;
  const insightEl = $('insight-note');
  if (p.freeInsight > 0) {
    insightEl.classList.remove('hidden');
    insightEl.innerHTML = `<b>${p.freeInsight}</b> ponto${p.freeInsight > 1 ? 's' : ''} de Compreensão livre — abra <b>Personagem</b>.`;
  } else insightEl.classList.add('hidden');

  const zone = E.currentZone();
  $('zone-zh').textContent = zone.zh;
  $('zone-name').textContent = zone.name;
  $('zone-realm').textContent = `Reino ${zone.realm + 1} · ${C.REALMS[zone.realm].name}`;
  $('zone-desc').textContent = zone.desc;
  $('objective-text').textContent = E.mainObjective();

  renderBossCard(zone);
  renderJourney();
  renderLog();
  $('memory-count').textContent = `${p.memories.length} / 12 memórias`;

  const hint = $('hint');
  if (p.vigor < 15) hint.textContent = 'Seu vigor está baixo. Descansar abre um novo dia e restaura o corpo.';
  else if (ready) hint.textContent = 'O ápice do reino está pleno. A Tribulação espera — mas não será gentil.';
  else hint.textContent = 'Explore o vale, cultive o Qi e siga o rastro do guardião.';
}

function setBar(fillId, textId, value, max) {
  const fill = $(fillId);
  const txt = $(textId);
  if (!fill) return;
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  fill.style.width = `${pct * 100}%`;
  if (txt) txt.textContent = `${Math.round(value)} / ${Math.round(max)}`;
}

function renderBossCard(zone) {
  const card = $('boss-card');
  const zs = S.zoneState(S.game.player.zone);
  if (S.game.player.zone === 8) {
    const ready = S.game.player.level >= C.MAX_LEVEL;
    const defeated = S.game.flags.ending;
    card.className = `boss-card ${defeated ? 'defeated' : ''}`;
    card.innerHTML = `
      <div class="boss-seal">${defeated ? '醒' : '夢'}</div>
      <div class="boss-info">
        <h4>${defeated ? 'O Reflexo foi vencido' : 'O Reflexo Adormecido'}</h4>
        <p>${defeated ? 'A fenda está fechada. O sonho pode continuar, mas você já sabe o caminho de volta.' : 'Ele veste o seu rosto e oferece um céu sem dor. Só se revela no Nível 27.'}</p>
        <div class="boss-pips">${Array.from({ length: 3 }, (_, i) => `<i class="${ready || defeated ? 'on' : ''}"></i>`).join('')}<span>${defeated ? 'VENCIDO' : ready ? 'PRONTO' : `REQUER NV. ${C.MAX_LEVEL}`}</span></div>
      </div>
      <button class="btn ${ready && !defeated ? 'primary' : ''}" id="boss-action" ${ready && !defeated ? '' : 'disabled'}>${defeated ? 'Vencido' : ready ? 'Enfrentar' : 'Selado'}</button>`;
    if (ready && !defeated) $('boss-action').onclick = startFinalFlow;
    return;
  }

  const boss = zone.boss;
  if (zs.boss) {
    card.className = 'boss-card defeated';
    card.innerHTML = `
      <div class="boss-seal">✓</div>
      <div class="boss-info">
        <h4>${esc(boss.name)}</h4>
        <p>O guardião desta região caiu. O caminho adiante está aberto.</p>
        <div class="boss-pips"><i class="on"></i><i class="on"></i><i class="on"></i><span>VENCIDO</span></div>
      </div>
      <button class="btn" disabled>Vencido</button>`;
    return;
  }
  const ready = zs.explores >= 3;
  const pips = Array.from({ length: 3 }, (_, i) => `<i class="${i < zs.explores ? 'on' : ''}"></i>`).join('');
  card.className = 'boss-card';
  card.innerHTML = `
    <div class="boss-seal">${esc(boss.zh.slice(0, 1))}</div>
    <div class="boss-info">
      <h4>${esc(boss.name)}</h4>
      <p>${esc(boss.epithet)}. Siga o rastro explorando a região.</p>
      <div class="boss-pips">${pips}<span>${ready ? 'RASTRO COMPLETO' : `RASTRO ${zs.explores}/3`}</span></div>
    </div>
    <button class="btn ${ready ? 'primary' : ''}" id="boss-action" ${ready ? '' : 'disabled'}>${ready ? 'Enfrentar' : 'Siga o rastro'}</button>`;
  if (ready) $('boss-action').onclick = startBossFlow;
}

function renderJourney() {
  const list = E.objectives();
  $('journey').innerHTML = list.map(q => `
    <div class="quest ${q.done ? 'done' : ''}">
      <div class="qmark">${q.done ? '✓' : ''}</div>
      <div>${esc(q.text)}<span class="qhint">${esc(q.hint)}</span></div>
    </div>`).join('');
}

function renderLog() {
  const log = $('log');
  if (!log) return;
  const entries = S.game.log.slice(-45).reverse();
  log.innerHTML = entries.map(e => `
    <div class="log-entry tone-${esc(e.tone || 'muted')}"><span class="day">D${e.day}</span>${esc(e.text)}</div>
  `).join('');
}

// ── ações do mundo ──────────────────────────────────────────

async function doExplore() {
  if (combatSession) return;
  const res = E.explore();
  if (res.error) { toast(res.error, 'red'); audio.play('error'); return; }
  refresh();
  if (res.type === 'combat') {
    S.addLog(res.intro, 'combat');
    renderLog();
    await runCombat(res.enemy, res.kind, { intro: res.intro });
    refresh();
    return;
  }
  if (res.type === 'choice') {
    const out = await showChoice(res.event);
    if (out?.storyKey) await showStory(out.storyKey);
    refresh();
    if (out?.combat) {
      await runCombat(out.combat.enemy, out.combat.kind);
      refresh();
    }
    return;
  }
  await showDiscovery(res);
  celebrateLevels(res.levelUps);
  const key = E.progressStory();
  if (key) await showStory(key);
  refresh();
}

async function doCultivate() {
  if (combatSession) return;
  if (S.game.player.vigor < 20) { toast('Vigor insuficiente. Descanse primeiro.', 'red'); audio.play('error'); return; }
  await openCultivation();
  refresh();
}

function doRest() {
  const res = E.rest();
  audio.play('day');
  toast(`Dia ${res.day}. ${esc(res.dream)}`, 'muted', 5600);
  refresh();
}

async function doTribulation() {
  const res = E.startTribulation();
  if (res.error) {
    toast(res.error, 'gold');
    toast(E.mainObjective(), 'muted', 5200);
    return;
  }
  const next = C.REALMS[C.realmOf(S.game.player.level) + 1];
  const ok = await confirmModal({
    title: 'A Tribulação', zh: '劫', sub: 'O céu não entrega o próximo degrau',
    body: `<p>Nuvens de ferro se fecham sobre o vale. Para romper o selo e entrar em <strong>${esc(next.name)}</strong>, você precisa sobreviver ao julgamento do céu.</p>
      <p class="muted-line">Uma derrota custa Cultivo e pedras — nunca a jornada.</p>
      <p><strong>${esc(res.enemy.name)}</strong><br><span style="color:var(--muted)">${esc(res.enemy.epithet)}</span></p>`,
    confirmLabel: 'Enfrentar o céu',
    cancelLabel: 'Ainda não',
  });
  if (ok) await runCombat(res.enemy, 'tribulation');
  refresh();
}

async function startBossFlow() {
  const res = E.startZoneBoss();
  if (res.error) { toast(res.error, 'gold'); return; }
  const z = E.currentZone();
  const ok = await confirmModal({
    title: z.boss.name, zh: z.boss.zh, sub: z.boss.epithet,
    body: `<p>${esc(z.boss.lore)}</p>
      <p style="color:var(--gold)">Recompensa: arma do reino, pedras, +1 Compreensão${[2, 5, 7].includes(S.game.player.zone) ? ' e um Eco perdido' : ''}.</p>`,
    confirmLabel: 'Enfrentar', cancelLabel: 'Recuar',
  });
  if (ok) await runCombat(res.enemy, 'boss');
  refresh();
}

async function startFinalFlow() {
  if (S.game.player.level < C.MAX_LEVEL) { toast(`Você precisa alcançar o Nível ${C.MAX_LEVEL}.`, 'gold'); return; }
  const ok = await confirmModal({
    title: 'O Reflexo Adormecido', zh: '夢我', sub: 'Aquilo que não quer acordar',
    body: `<p>Ele tem o seu rosto, a sua voz, a sua culpa. Não quer te machucar. Só quer que você fique.</p>
      <p>“Fique mais um pouco”, ele diz. “Aqui, nada dói.”</p>
      <p style="color:var(--gold)">A última prova não é vencer o céu. É querer voltar ao chão.</p>`,
    confirmLabel: 'Dizer não',
    cancelLabel: 'Ficar mais um pouco',
  });
  if (ok) {
    const res = E.startFinalBoss();
    if (res.error) { toast(res.error, 'red'); return; }
    await runCombat(res.enemy, 'final');
    refresh();
  }
}

// ── descobertas e escolhas ─────────────────────────────────

function showDiscovery(ev) {
  return new Promise(resolve => {
    let done = false;
    const finish = () => { if (done) return; done = true; resolve(); };
    const rewards = (ev.rewards || []).map(r => `<span class="reward-chip ${ev.tone === 'gold' ? '' : 'jade'}">${esc(r)}</span>`).join('');
    openModal({
      title: ev.title, zh: ev.zh, sub: 'Descoberta',
      body: `<p>${esc(ev.text)}</p>${rewards ? `<div class="reward-list">${rewards}</div>` : ''}
        ${ev.levelUps?.length ? `<p style="color:var(--gold);margin-top:14px">Novo nível: ${ev.levelUps.map(l => l.level).join(', ')}</p>` : ''}`,
      foot: `<button class="btn primary" data-done>Continuar</button>`,
      onClose: finish,
      onMount(el) { el.querySelector('[data-done]').onclick = () => closeModal(); },
    });
    audio.play('open');
  });
}

function showChoice(ev) {
  return new Promise(resolve => {
    let pending = null;
    let storyKey = null;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve({ combat: pending, storyKey });
    };
    const options = ev.options.map(o => `
      <button class="choice-btn" data-opt="${esc(o.id)}" ${o.disabled ? 'disabled' : ''}>
        <span>${esc(o.label)}</span><span class="hint-x">${esc(o.hint || '')}</span>
      </button>`).join('');
    openModal({
      title: ev.title, zh: ev.zh, sub: 'Uma escolha',
      body: `<p>${esc(ev.text)}</p><div class="choice-options">${options}</div>`,
      onClose: finish,
      onMount(el) {
        el.querySelectorAll('[data-opt]').forEach(btn => {
          btn.addEventListener('click', () => {
            const before = S.game.player.level;
            const res = E.resolveChoice(ev.id, btn.dataset.opt);
            if (res.error) { toast(res.error, 'red'); audio.play('error'); return; }
            const gained = S.game.player.level - before;
            if (gained > 0) {
              const levels = [];
              for (let i = before + 1; i <= S.game.player.level; i++) levels.push({ level: i });
              celebrateLevels(levels);
            }
            storyKey = E.progressStory();
            pending = res.combat || null;
            const body = el.querySelector('.modal-body');
            const rewards = (res.rewards || []).map(r => `<span class="reward-chip ${res.tone === 'red' ? '' : 'jade'}">${esc(r)}</span>`).join('');
            body.innerHTML = `<p>${esc(res.text)}</p>${rewards ? `<div class="reward-list">${rewards}</div>` : ''}
              ${res.combat ? '<p style="color:var(--red);margin-top:14px">Algo se move. A luta é inevitável.</p>' : ''}`;
            const foot = el.querySelector('.modal-foot');
            const fhtml = `<button class="btn primary" data-done>${res.combat ? 'Lutar' : 'Continuar'}</button>`;
            if (foot) foot.innerHTML = fhtml;
            else {
              const div = document.createElement('div');
              div.className = 'modal-foot';
              div.innerHTML = fhtml;
              el.querySelector('.modal').appendChild(div);
            }
            el.querySelector('[data-done]').onclick = () => closeModal();
            audio.play(res.combat ? 'enemyHit' : 'open');
          });
        });
      },
    });
  });
}

// ── cultivo ─────────────────────────────────────────────────

function openCultivation() {
  return new Promise(resolve => {
    if (S.game.player.vigor < 20) { toast('Vigor insuficiente.', 'red'); resolve(); return; }
    const cycle = Math.max(1.05, 2.25 - E.currentRealm() * 0.1);
    let raf = 0, running = false, paused = false, finished = false, phase = 0;
    let rounds = 0, perfects = 0, results = [], last = 0, pos = 0;
    let resultData = null, done = false;

    const finalize = () => {
      if (done) return;
      done = true;
      if (raf) cancelAnimationFrame(raf);
      if (resultData) {
        setTimeout(async () => {
          celebrateLevels(resultData.levels);
          if (resultData.insight) toast('+1 Ponto de Compreensão. O cultivo tocou algo fundo.', 'gold');
          if (resultData.ready) toast('O ápice do reino está pleno. A Tribulação pode ser enfrentada.', 'jade');
          if (resultData.story) await showStory(resultData.story);
          refresh();
        }, 0);
      }
      resolve();
    };

    const startBreath = () => {
      if (finished) return;
      phase = 0;
      running = true;
      paused = false;
      last = 0;
      audio.play('cultivate');
      updateControls();
      raf = requestAnimationFrame(loop);
    };

    const loop = (ts) => {
      if (!running) return;
      if (!last) last = ts;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      phase = (phase + dt / cycle) % 1;
      pos = (phase < 0.5 ? phase * 2 : 2 - phase * 2) * 100;
      const marker = $('cult-marker');
      if (marker) marker.style.left = `${pos}%`;
      raf = requestAnimationFrame(loop);
    };

    const stopBreath = () => {
      if (!running) return;
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      const dist = Math.abs(pos - 50);
      let mult, label, tone;
      if (dist <= 6) { mult = 2.2; label = 'Perfeito. O céu responde.'; tone = 'gold'; perfects++; audio.play('perfect'); }
      else if (dist <= 18) { mult = 1.45; label = 'Profundo. O Qi flui.'; tone = 'good'; audio.play('heal'); }
      else { mult = 0.7; label = 'Disperso. O vento levou parte.'; tone = 'bad'; audio.play('error'); }
      results.push(mult);
      rounds++;
      const fb = $('cult-feedback');
      if (fb) { fb.className = `cult-feedback ${tone}`; fb.textContent = label; }
      renderRounds();
      if (rounds >= 3) {
        setTimeout(finishGame, 750);
      } else {
        paused = true;
        updateControls();
        setTimeout(() => { if (!finished && !done) startBreath(); }, 900);
      }
    };

    const finishGame = (quick = false) => {
      if (finished) return;
      finished = true;
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      const avg = quick ? 0.82 : results.reduce((a, b) => a + b, 0) / Math.max(1, results.length);
      resultData = E.finishCultivation(avg, perfects);
      if (resultData.error) {
        toast(resultData.error, 'red');
        closeModal();
        return;
      }
      audio.play(resultData.insight ? 'perfect' : 'open');
      renderResult(resultData, quick);
    };

    const renderRounds = () => {
      const wrap = $('cult-rounds');
      if (!wrap) return;
      wrap.innerHTML = Array.from({ length: 3 }, (_, i) => {
        if (i < results.length) return `<i class="${results[i] >= 1.45 ? 'done' : 'bad'}"></i>`;
        return '<i></i>';
      }).join('');
    };

    const updateControls = () => {
      const btn = $('btn-breath');
      const quick = $('btn-quick');
      if (!btn) return;
      if (finished) { btn.disabled = true; return; }
      if (running) { btn.textContent = 'Parar (espaço)'; btn.disabled = false; }
      else if (paused) { btn.textContent = 'Respirando…'; btn.disabled = true; }
      else if (rounds === 0) { btn.textContent = 'Iniciar respiração'; btn.disabled = false; }
      else { btn.textContent = 'Respirar de novo'; btn.disabled = false; }
      if (quick) quick.style.display = rounds === 0 ? '' : 'none';
    };

    const renderResult = (res, quick) => {
      const body = document.querySelector('#modal-root .modal-body');
      const foot = document.querySelector('#modal-root .modal-foot');
      if (!body) return;
      const mults = quick ? ['0,82× (silêncio)'] : results.map(r => `${r.toFixed(2)}×`);
      body.innerHTML = `
        <div class="cult-stage">
          <div class="cult-total">+${res.gain} Cultivo</div>
          <p style="color:var(--muted);font-size:12px">${mults.join(' · ')}</p>
          ${res.insight ? '<div class="dialog-boon">+1 Ponto de Compreensão</div>' : ''}
          ${res.levels?.length ? `<p style="color:var(--gold);margin-top:12px">Nível ${res.levels[res.levels.length - 1].level} · ${esc(C.realmLabel(res.levels[res.levels.length - 1].level))}</p>` : ''}
          ${res.ready ? '<p style="color:var(--jade);margin-top:10px">O ápice do reino está pleno.</p>' : ''}
        </div>`;
      if (foot) foot.innerHTML = `<button class="btn primary" data-absorb>Absorver</button>`;
      const b = document.querySelector('[data-absorb]');
      if (b) b.onclick = () => closeModal();
      audio.play(res.insight || res.ready ? 'perfect' : 'heal');
    };

    const initial = `
      <div class="cult-stage">
        <div class="cult-orb"></div>
        <p style="color:var(--muted);font-size:12.5px;max-width:420px;margin:0 auto">
          Três respirações. Pare o marcador no centro para absorver o máximo de Qi.
          A velocidade cresce com o seu reino.
        </p>
      </div>
      <div class="cult-rounds" id="cult-rounds"><i></i><i></i><i></i></div>
      <div class="cult-bar-wrap">
        <div class="cult-bar">
          <div class="center-zone"></div>
          <div class="cult-marker" id="cult-marker"></div>
        </div>
      </div>
      <div class="cult-feedback" id="cult-feedback">Respire fundo. O vale está esperando.</div>
      <p style="text-align:center;font-size:10px;color:var(--dim);margin-top:10px">Custo: 20 vigor · base ${E.cultivationBase()} de Cultivo</p>`;

    const spaceHandler = (e) => {
      if (e.code !== 'Space') return;
      if (!document.querySelector('#modal-root .modal')) return;
      e.preventDefault();
      if (finished) return;
      if (running) stopBreath();
      else if (!paused) startBreath();
    };

    openModal({
      title: 'Ciclo de Respiração', zh: '息', sub: 'Cultivo',
      body: initial,
      foot: `<button class="btn" id="btn-quick">Cultivar em silêncio (0,82×)</button><button class="btn primary" id="btn-breath">Iniciar respiração</button>`,
      wide: false,
      onClose: () => {
        if (raf) cancelAnimationFrame(raf);
        document.removeEventListener('keydown', spaceHandler);
        finalize();
      },
      onMount(el) {
        updateControls();
        el.querySelector('#btn-breath').onclick = () => {
          if (finished) return;
          if (running) stopBreath();
          else if (!paused) startBreath();
        };
        el.querySelector('#btn-quick').onclick = () => {
          if (finished) return;
          finishGame(true);
        };
        document.addEventListener('keydown', spaceHandler);
      },
    });
  });
}

// ── painéis ─────────────────────────────────────────────────

function openPanel(name) {
  if (name === 'character') openCharacter();
  if (name === 'inventory') openInventory();
  if (name === 'alchemy') openAlchemy();
  if (name === 'memories') openMemories();
}

function openCharacter() {
  const p = S.game.player;
  const d = S.derive();
  const rows = [
    ['body', 'Corpo', 'Vida e defesa', p.insight.body],
    ['spirit', 'Espírito', 'Qi e ataque', p.insight.spirit],
    ['mind', 'Mente', 'Crítico e clareza', p.insight.mind],
  ].map(([id, name, desc, val]) => `
    <div class="insight-row">
      <div class="iname">${name}<small>${desc}</small></div>
      <span class="ival">${val}</span>
      <button class="plus-btn" data-stat="${id}" ${p.freeInsight <= 0 ? 'disabled' : ''}>+</button>
    </div>`).join('');
  const techs = C.TECHNIQUES.map(t => {
    const learned = p.techniques.includes(t.id);
    const realm = C.REALMS.findIndex(r => r.name === t.realm);
    return `<div class="tech-row" style="${learned ? '' : 'opacity:.38'}">
      <div class="tech-zh">${esc(t.zh)}</div>
      <div><h5>${esc(t.name)} ${learned ? '' : `— ${esc(C.REALMS[C.TECHNIQUES.indexOf(t)]?.name || 'selada')}`}</h5>
      <p>${esc(t.flavor)}</p></div>
      <div class="tech-cost">${learned ? `${t.cost} Qi` : 'selada'}</div>
    </div>`;
  }).join('');

  openModal({
    title: 'Kael', zh: '我', sub: `${C.realmLabel(p.level)} · Nível ${p.level}`,
    body: `
      <div class="stats-wide">
        <div class="stat-box"><small>Vida</small><b>${Math.round(p.hp)}<span style="font-size:11px;color:var(--dim)"> / ${d.maxHp}</span></b></div>
        <div class="stat-box"><small>Qi</small><b>${Math.round(p.qi)}<span style="font-size:11px;color:var(--dim)"> / ${d.maxQi}</span></b></div>
        <div class="stat-box"><small>Ataque</small><b>${d.atk}</b></div>
        <div class="stat-box"><small>Defesa</small><b>${d.def}</b></div>
      </div>
      <div class="sum-line" style="font-size:11px;color:var(--muted);text-align:center;margin-top:-10px;margin-bottom:18px">
        Crítico ${Math.round(d.crit * 100)}% · Karma ${p.karma} · Memórias ${p.memories.length}/12
      </div>
      <div class="section-label">Compreensão livre: ${p.freeInsight}</div>
      <div class="insight-alloc">${rows}</div>
      <div class="section-label">Técnicas</div>
      <div class="tech-list">${techs}</div>`,
    wide: true,
    foot: `<button class="btn" data-close>Fechar</button>`,
    onMount(el) {
      el.querySelector('[data-close]').onclick = () => closeModal();
      el.querySelectorAll('[data-stat]').forEach(btn => {
        btn.addEventListener('click', () => {
          const r = E.allocate(btn.dataset.stat);
          if (r.error) { toast(r.error, 'red'); return; }
          audio.play('open');
          refresh();
          openCharacter();
        });
      });
    },
  });
}

function gearStatLine(g) {
  const parts = [];
  if (g.atk) parts.push(`ATQ +${g.atk}`);
  if (g.def) parts.push(`DEF +${g.def}`);
  if (g.hp) parts.push(`VIT +${g.hp}`);
  if (g.qi) parts.push(`QI +${g.qi}`);
  if (g.crit) parts.push(`CRIT +${g.crit}%`);
  return parts.join(' · ');
}
const SLOT_NAME = { weapon: 'Arma', robe: 'Veste', talisman: 'Talismã' };
const SLOT_GLYPH = { weapon: '劍', robe: '衣', talisman: '符' };

function openInventory() {
  const p = S.game.player;
  const d = S.derive();
  const eq = p.equipment;
  const slots = ['weapon', 'robe', 'talisman'].map(slot => {
    const item = S.gearById(eq[slot]);
    return `<div class="equip-slot"><small>${SLOT_NAME[slot]}</small>${item ? `<b>${esc(item.name)}</b>` : '<b class="empty">vazio</b>'}</div>`;
  }).join('');
  const pills = Object.values(C.PILLS).map(pill => {
    const n = p.inventory.pills[pill.id] || 0;
    return `<div class="item-card">
      <div class="iglyph">${pill.glyph}</div>
      <div><div class="iname">${esc(pill.name)}</div><div class="isub">${esc(pill.desc)}</div></div>
      <span class="count">×${n}</span>
      <button class="mini" data-use="${pill.id}" ${n <= 0 ? 'disabled' : ''}>Usar</button>
    </div>`;
  }).join('');
  const ingredients = Object.values(C.INGREDIENTS).map(ing => {
    const n = p.inventory.ingredients[ing.id] || 0;
    return `<div class="item-card">
      <div class="iglyph">${ing.glyph}</div>
      <div><div class="iname">${esc(ing.name)}</div><div class="isub">Ingrediente de alquimia</div></div>
      <span class="count">×${n}</span>
    </div>`;
  }).join('');
  const owned = p.inventory.gear.map(id => S.gearById(id)).filter(Boolean);
  const gearHtml = owned.length ? owned.map(g => {
    const equipped = eq[g.slot] === g.id;
    return `<div class="item-card ${equipped ? 'equipped' : ''}">
      <div class="iglyph">${SLOT_GLYPH[g.slot]}</div>
      <div><div class="iname">${esc(g.name)} <span style="color:var(--dim);font-weight:400">${esc(g.zh)}</span></div>
      <div class="isub">${gearStatLine(g)}</div></div>
      <button class="mini" data-equip="${g.id}" ${equipped ? 'disabled' : ''}>${equipped ? 'Em uso' : 'Equipar'}</button>
    </div>`;
  }).join('') : '<p style="color:var(--dim);font-size:12px">Nenhum equipamento ainda. Explore ou vença guardiões.</p>';

  openModal({
    title: 'Mochila', zh: '囊', sub: `${p.stones} pedras espirituais · ${Math.round(p.hp)}/${d.maxHp} vida`,
    body: `
      <div class="section-label">Equipado</div>
      <div class="equip-slots">${slots}</div>
      <div class="section-label">Pílulas</div>
      <div class="item-grid">${pills}</div>
      <div class="section-label">Ingredientes</div>
      <div class="item-grid">${ingredients}</div>
      <div class="section-label">Equipamentos</div>
      <div class="item-grid">${gearHtml}</div>`,
    wide: true,
    foot: `<button class="btn" data-close>Fechar</button>`,
    onMount(el) {
      el.querySelector('[data-close]').onclick = () => closeModal();
      el.querySelectorAll('[data-use]').forEach(btn => {
        btn.addEventListener('click', () => {
          const r = E.usePill(btn.dataset.use);
          if (r.error) { toast(r.error, 'red'); audio.play('error'); return; }
          toast(r.text, 'jade'); audio.play('heal');
          refresh();
          openInventory();
        });
      });
      el.querySelectorAll('[data-equip]').forEach(btn => {
        btn.addEventListener('click', () => {
          S.equipGear(btn.dataset.equip);
          audio.play('open');
          refresh();
          openInventory();
        });
      });
    },
  });
}

function openAlchemy() {
  const p = S.game.player;
  const ingredients = Object.values(C.INGREDIENTS).map(ing =>
    `<span class="reward-chip jade">${ing.glyph} ${esc(ing.name)} ×${p.inventory.ingredients[ing.id] || 0}</span>`
  ).join('');
  const recipes = C.RECIPES.map(rec => {
    const cost = Object.entries(rec.cost).map(([id, n]) => `${C.INGREDIENTS[id].glyph}×${n}`).join(' + ');
    const can = E.canCraft(rec);
    return `<div class="recipe">
      <div class="rglyph">${C.PILLS[rec.pill].glyph}</div>
      <div><h5>${esc(rec.name)}</h5><p>${esc(rec.desc)}</p>
      <div class="rcost">${cost} + ${rec.stones} pedras · você tem ${p.inventory.pills[rec.pill] || 0}</div></div>
      <button class="btn small ${can ? 'primary' : ''}" data-craft="${rec.id}" ${can ? '' : 'disabled'}>Refinar</button>
    </div>`;
  }).join('');

  openModal({
    title: 'Fornalha de Jade', zh: '煉', sub: 'Alquimia sem pressa',
    body: `<p style="font-size:12px;color:var(--muted)">Transforme ervas e núcleos em pílulas. A fornalha não cobra pelo erro, mas também não perdoa pressa.</p>
      <div class="reward-list" style="margin-bottom:18px">${ingredients}</div>
      ${recipes}`,
    wide: true,
    foot: `<button class="btn" data-close>Fechar</button>`,
    onMount(el) {
      el.querySelector('[data-close]').onclick = () => closeModal();
      el.querySelectorAll('[data-craft]').forEach(btn => {
        btn.addEventListener('click', () => {
          const r = E.craft(btn.dataset.craft);
          if (r.error) { toast(r.error, 'red'); audio.play('error'); return; }
          toast(r.text, 'gold'); audio.play('perfect');
          refresh();
          openAlchemy();
        });
      });
    },
  });
}

function openMemories() {
  const p = S.game.player;
  const cards = C.MEMORIES.map(mem => {
    const got = p.memories.includes(mem.id);
    if (!got) {
      return `<button class="memory-card ${mem.secret ? 'secret' : ''} locked" disabled>
        <div class="mzh">${mem.secret ? '痕' : '？'}</div>
        <div class="mtitle">${mem.secret ? 'Eco perdido' : 'Lembrança selada'}</div>
        <div class="msub">${mem.secret ? 'um guardião a esconde' : 'avance nos reinos'}</div>
      </button>`;
    }
    return `<button class="memory-card ${mem.secret ? 'secret' : ''}" data-mem="${mem.id}">
      <div class="mzh">${esc(mem.zh)}</div>
      <div class="mtitle">${esc(mem.title)}</div>
      <div class="msub">${mem.secret ? 'eco' : 'lembrança'}</div>
    </button>`;
  }).join('');
  openModal({
    title: 'Memórias', zh: '憶', sub: `${p.memories.length} de 12 recuperadas`,
    body: `<p style="font-size:12px;color:var(--muted)">Cada lembrança é um pedaço do quarto de hospital — e uma razão para voltar.</p>
      <div class="memory-grid">${cards}</div>`,
    wide: true,
    foot: `<button class="btn" data-close>Fechar</button>`,
    onMount(el) {
      el.querySelector('[data-close]').onclick = () => closeModal();
      el.querySelectorAll('[data-mem]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const mem = C.MEMORIES.find(m => m.id === btn.dataset.mem);
          closeModal();
          await showMemory(mem);
          openMemories();
        });
      });
    },
  });
}

function openMap() {
  const p = S.game.player;
  const unlocked = S.unlockedZones();
  const rows = C.ZONES.map((z, i) => {
    const isUnlocked = unlocked.includes(i);
    const current = p.zone === i;
    const zs = S.zoneState(i);
    let state = '';
    if (current) state = 'Você está aqui';
    else if (!isUnlocked) state = i <= C.realmOf(p.level) ? 'selado' : 'selado';
    else if (zs.boss) state = 'guardião vencido';
    else if (i === 8) state = p.level >= C.MAX_LEVEL ? 'o Reflexo espera' : 'requer nível 27';
    else state = zs.explores >= 3 ? 'rastro completo' : `rastro ${zs.explores}/3`;
    return `<button class="zone-row ${current ? 'current' : ''}" data-zone="${i}" ${isUnlocked && !current ? '' : 'disabled'}>
      <span class="zone-dot" style="background:${z.palette.accent};box-shadow:0 0 10px ${z.palette.accent}"></span>
      <span><span class="zname">${esc(z.name)}</span><span class="zsub">Reino ${z.realm + 1} · ${esc(z.zh)} · ${esc(z.epithet)}</span></span>
      <span class="zstate">${esc(state)}</span>
    </button>`;
  }).join('');

  openModal({
    title: 'Mapa do Sonho', zh: '圖', sub: 'Nove regiões, nove selos',
    body: `<p style="font-size:12px;color:var(--muted)">Vitórias sobre os guardiões abrem caminhos mesmo antes do próximo reino. O risco é seu.</p>
      <div class="zone-list">${rows}</div>`,
    wide: true,
    foot: `<button class="btn" data-close>Fechar</button>`,
    onMount(el) {
      el.querySelector('[data-close]').onclick = () => closeModal();
      el.querySelectorAll('[data-zone]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const idx = Number(btn.dataset.zone);
          const res = E.travel(idx);
          if (res.error) { toast(res.error, 'red'); return; }
          closeModal();
          if (res.intro) {
            sky.setZone(idx);
            await showNarrative(res.intro);
          }
          sky.setZone(S.game.player.zone);
          refresh();
        });
      });
    },
  });
}

function openShop(tab = 'pills') {
  const p = S.game.player;
  const stock = E.shopStock();
  const tabs = `<div class="shop-tabs">
    <button class="${tab === 'pills' ? 'active' : ''}" data-tab="pills">Pílulas</button>
    <button class="${tab === 'ingredients' ? 'active' : ''}" data-tab="ingredients">Ingredientes</button>
    <button class="${tab === 'gear' ? 'active' : ''}" data-tab="gear">Equipamento</button>
  </div>`;
  let cards = '';
  if (tab === 'pills') {
    cards = stock.pills.map(item => `<div class="item-card">
      <div class="iglyph">${item.glyph}</div>
      <div><div class="iname">${esc(item.name)}</div><div class="isub">${esc(item.desc)}</div></div>
      <span class="price">◈ ${item.price}</span>
      <button class="mini" data-buy-pill="${item.id}" ${p.stones < item.price ? 'disabled' : ''}>Comprar</button>
    </div>`).join('');
  } else if (tab === 'ingredients') {
    cards = stock.ingredients.map(item => `<div class="item-card">
      <div class="iglyph">${item.glyph}</div>
      <div><div class="iname">${esc(item.name)}</div><div class="isub">Ingrediente de alquimia</div></div>
      <span class="price">◈ ${item.price}</span>
      <button class="mini" data-buy-ing="${item.id}" ${p.stones < item.price ? 'disabled' : ''}>Comprar</button>
    </div>`).join('');
  } else {
    cards = stock.gear.length ? stock.gear.map(g => `<div class="item-card">
      <div class="iglyph">${SLOT_GLYPH[g.slot]}</div>
      <div><div class="iname">${esc(g.name)} <span style="color:var(--dim);font-weight:400">${esc(g.zh)}</span></div>
      <div class="isub">${gearStatLine(g)} · ${SLOT_NAME[g.slot]}</div></div>
      <span class="price">◈ ${g.price}</span>
      <button class="mini" data-buy-gear="${g.id}" ${p.stones < g.price ? 'disabled' : ''}>Comprar</button>
    </div>`).join('') : '<p style="color:var(--dim);font-size:12px">O mercador não tem equipamentos novos para o seu reino.</p>';
  }

  openModal({
    title: 'Mercador Errante', zh: '市', sub: `${p.stones} pedras espirituais`,
    body: `${tabs}<div class="item-grid">${cards}</div>
      <p style="font-size:10px;color:var(--dim);margin-top:14px">“Não pergunto de onde venho. Você também não deve.”</p>`,
    wide: true,
    foot: `<button class="btn" data-close>Fechar</button>`,
    onMount(el) {
      el.querySelector('[data-close]').onclick = () => closeModal();
      el.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => openShop(b.dataset.tab)));
      el.querySelectorAll('[data-buy-pill]').forEach(b => b.addEventListener('click', () => {
        const r = E.buy('pill', b.dataset.buyPill);
        if (r.error) { toast(r.error, 'red'); return; }
        toast(r.text, 'gold'); audio.play('open'); refresh(); openShop(tab);
      }));
      el.querySelectorAll('[data-buy-ing]').forEach(b => b.addEventListener('click', () => {
        const r = E.buy('ingredient', b.dataset.buyIng);
        if (r.error) { toast(r.error, 'red'); return; }
        toast(r.text, 'gold'); audio.play('open'); refresh(); openShop(tab);
      }));
      el.querySelectorAll('[data-buy-gear]').forEach(b => b.addEventListener('click', () => {
        const r = E.buy('gear', b.dataset.buyGear);
        if (r.error) { toast(r.error, 'red'); return; }
        toast(r.text, 'gold'); audio.play('open'); refresh(); openShop(tab);
      }));
    },
  });
}

function openMenu() {
  openModal({
    title: 'Menu', zh: '靜', sub: 'Uma pausa no sonho',
    body: `
      <div class="choice-options">
        <button class="choice-btn" data-menu="save"><span>Salvar agora</span><span class="hint-x">jornada local</span></button>
        <button class="choice-btn" data-menu="sound"><span>Som</span><span class="hint-x">${audio.enabled ? 'ligado' : 'desligado'}</span></button>
        <button class="choice-btn" data-menu="how"><span>Como jogar</span><span class="hint-x">lembretes</span></button>
        <button class="choice-btn" data-menu="restart"><span>Recomeçar do zero</span><span class="hint-x" style="color:var(--red)">apaga o save</span></button>
        <button class="choice-btn" data-menu="title"><span>Voltar ao título</span><span class="hint-x">o sonho espera</span></button>
      </div>`,
    foot: `<button class="btn" data-close>Continuar</button>`,
    onMount(el) {
      el.querySelector('[data-close]').onclick = () => closeModal();
      el.querySelectorAll('[data-menu]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const act = btn.dataset.menu;
          if (act === 'save') { S.saveGame(); toast('Jornada salva.', 'jade'); }
          if (act === 'sound') { toggleSound(); openMenu(); }
          if (act === 'how') openHowTo();
          if (act === 'title') { closeModal(); showTitle(); }
          if (act === 'restart') {
            closeModal();
            const ok = await confirmModal({
              title: 'Recomeçar', zh: '始', sub: 'Apagar a jornada',
              body: '<p>Todo o progresso será perdido: níveis, memórias, equipamentos, a própria história.</p><p>O primeiro bambu espera outra vez.</p>',
              confirmLabel: 'Apagar tudo',
            });
            if (ok) startFresh();
          }
        });
      });
    },
  });
}

function openHowTo() {
  openModal({
    title: 'Como Jogar', zh: '法', sub: 'O caminho de volta',
    body: `
      <p><strong>1. Explore.</strong> Cada exploração gasta 15 de vigor e pode revelar combates, ervas, pedras, relíquias, escolhas e memórias.</p>
      <p><strong>2. Cultive.</strong> O minigame de respiração rende mais Cultivo quando o marcador para perto do centro. Cultivo é o progresso de nível — não se gasta em combate.</p>
      <p><strong>3. Rompa os selos.</strong> No Ápice de cada reino, complete o Cultivo e enfrente a Tribulação. São nove reinos, três estágios cada, até o Nível 27.</p>
      <p><strong>4. Siga o rastro.</strong> Depois de 3 explorações numa região, o guardião aparece. Vencê-lo rende equipamento, pedras, Compreensão e, em três regiões, um Eco perdido.</p>
      <p><strong>5. Lembre.</strong> Cada tribulação vencida devolve uma lembrança. As 9 lembranças contam a história de Kael; os 3 Ecos escondidos completam o final.</p>
      <p><strong>Combate:</strong> use <em>1</em> atacar, <em>2</em> técnicas, <em>3</em> defender, <em>4</em> pílulas e <em>5</em> recuar. Defender gera Qi. Pílulas salvam vidas.</p>
      <p><strong>Dica:</strong> descanse para recuperar vigor e vida, mas cada descanso avança um dia — e o sonho fica mais perto do fim.</p>`,
    wide: true,
    foot: `<button class="btn primary" data-close>Entendi</button>`,
    onMount(el) { el.querySelector('[data-close]').onclick = () => closeModal(); },
  });
}

// ── narrativa ───────────────────────────────────────────────

function showNarrative(story) {
  return new Promise(resolve => {
    let done = false;
    const finish = () => { if (done) return; done = true; resolve(); };
    openModal({
      title: story.title, zh: story.zh, sub: story.speaker || '',
      body: `${story.lines.map(line => `<p class="dialog-line">${esc(line)}</p>`).join('')}
        ${story.boon ? `<div class="dialog-boon">${esc(story.boon)}</div>` : ''}`,
      foot: `<button class="btn primary" data-done>${esc(story.button || 'Continuar')}</button>`,
      onClose: finish,
      onMount(el) { el.querySelector('[data-done]').onclick = () => closeModal(); },
    });
    audio.play('open');
  });
}

function showStory(key) {
  const story = STORY[key];
  if (!story) return Promise.resolve();
  return showNarrative(story);
}

function showMemory(mem) {
  if (!mem) return Promise.resolve();
  return showNarrative(memoryDialog(mem));
}

// ── combate ─────────────────────────────────────────────────

function runCombat(enemy, kind, opts = {}) {
  return new Promise((resolve) => {
    if (combatSession) { resolve('busy'); return; }
    const c = B.createCombat(enemy, kind, S.game.player.zone);
    if (opts.intro) c.log.push(opts.intro);
    const session = {
      c, enemy, kind, resolve, busy: true, finished: false, view: 'main',
    };
    combatSession = session;

    const zone = E.currentZone();
    const kindLabel = (KIND_LABEL[kind] || 'Encontro').toUpperCase();
    $('combat-root').innerHTML = `
      <div class="combat" id="combat">
        <div class="combat-head">
          <div>${esc(zone.name)} <span class="kind ${enemy.isBoss ? 'boss' : ''}">· ${kindLabel}</span></div>
          <div class="turn-tag" id="c-turn">Turno 1 · Seu turno</div>
        </div>
        <div class="enemy-stage" id="c-stage">
          <div class="turn-banner" id="c-banner">SEU TURNO</div>
          <canvas id="c-canvas"></canvas>
          <div class="enemy-name-wrap">
            <div class="enemy-title">${esc(enemy.epithet || kindLabel)}</div>
            <div class="enemy-name">${esc(enemy.name)}<span class="zh">${esc(enemy.zh)}</span></div>
          </div>
          <div class="enemy-hp">
            <div class="bar"><div class="fill" id="c-ehp"></div></div>
            <div class="hp-num" id="c-ehptext"></div>
          </div>
          <div class="status-chips" id="c-echips" style="justify-content:center"></div>
        </div>
        <div class="combat-panel">
          <div class="player-status">
            <div class="ps-head"><span class="pname">Kael</span><span class="pstats" id="c-pstats"></span></div>
            <div class="pstatus-bars">
              <div class="bar hp"><div class="fill" id="c-php"></div><span id="c-phptext"></span></div>
              <div class="bar qi"><div class="fill" id="c-pqi"></div><span id="c-pqitext"></span></div>
            </div>
            <div class="status-chips" id="c-pchips"></div>
            <div class="combat-log" id="c-log"></div>
          </div>
          <div class="combat-actions">
            <div class="action-title"><span>Vez de Kael</span><span id="c-qinfo"></span></div>
            <div id="c-actions"></div>
          </div>
        </div>
      </div>`;

    session.renderer = new EnemyRenderer($('c-canvas'), enemy);
    requestAnimationFrame(() => session.renderer.start());
    session.stage = $('c-stage');
    session.actionsEl = $('c-actions');
    session.actionsEl.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-act]');
      if (!btn || btn.disabled) return;
      const act = btn.dataset.act;
      audio.play('click');
      if (act === 'techniques') { showCombatTechs(); return; }
      if (act === 'items') { showCombatItems(); return; }
      if (act === 'back') { renderMainActions(); return; }
      if (act === 'attack') { doCombatAction({ type: 'attack' }); return; }
      if (act === 'defend') { doCombatAction({ type: 'defend' }); return; }
      if (act === 'flee') { doCombatAction({ type: 'flee' }); return; }
      if (act === 'tech') { doCombatAction({ type: 'technique', id: btn.dataset.id }); return; }
      if (act === 'item') { doCombatAction({ type: 'item', id: btn.dataset.id }); return; }
    });

    renderMainActions();
    syncCombat();
    setTimeout(() => beginPlayerTurn(), 350);
  });
}

function syncCombat() {
  const s = combatSession;
  if (!s) return;
  const { c } = s;
  const d = S.derive();
  $('c-php').style.width = `${Math.max(0, (S.game.player.hp / d.maxHp) * 100)}%`;
  $('c-phptext').textContent = `${Math.round(S.game.player.hp)} / ${d.maxHp}`;
  $('c-pqi').style.width = `${Math.max(0, (S.game.player.qi / d.maxQi) * 100)}%`;
  $('c-pqitext').textContent = `Qi ${Math.round(S.game.player.qi)} / ${d.maxQi}`;
  $('c-pstats').textContent = `ATQ ${d.atk} · DEF ${d.def} · CRIT ${Math.round(d.crit * 100)}%`;
  $('c-qinfo').textContent = `Qi ${Math.round(S.game.player.qi)} / ${d.maxQi}`;
  $('c-ehp').style.width = `${Math.max(0, (c.enemy.hp / c.enemy.maxHp) * 100)}%`;
  $('c-ehptext').textContent = `${Math.max(0, Math.round(c.enemy.hp))} / ${c.enemy.maxHp}`;
  $('c-turn').textContent = `Turno ${c.turn} · ${s.busy ? 'Vez do inimigo' : 'Seu turno'}`;
  const pchips = [];
  if (c.playerGuard > 0) pchips.push(`<span class="chip guard">Guarda ×${c.playerGuard}</span>`);
  if (c.playerAtkUp > 0) pchips.push(`<span class="chip rage">Fúria ×${c.playerAtkUp}</span>`);
  if (c.playerStun > 0) pchips.push('<span class="chip stun">Atordoado</span>');
  if (c.playerBurn) pchips.push(`<span class="chip burn">Queimadura ×${c.playerBurn.turns}</span>`);
  $('c-pchips').innerHTML = pchips.join('');
  const echips = [];
  if (c.enemyGuard > 0) echips.push(`<span class="chip guard">Protegido ×${c.enemyGuard}</span>`);
  if (c.enemyAtkUp > 0) echips.push('<span class="chip rage">Enfurecido</span>');
  if (c.enemyStun > 0) echips.push('<span class="chip stun">Atordoado</span>');
  if (c.enemyBurn) echips.push(`<span class="chip burn">Queimando ×${c.enemyBurn.turns}</span>`);
  $('c-echips').innerHTML = echips.join('');
  $('c-log').innerHTML = c.log.slice(-4).map(line => `<div>${esc(line)}</div>`).join('');
  applyCombatDisabled();
}

function applyCombatDisabled() {
  const s = combatSession;
  if (!s) return;
  const qi = S.game.player.qi;
  s.actionsEl.querySelectorAll('button').forEach(btn => {
    let dis = s.busy || s.finished;
    if (!dis && btn.dataset.cost && Number(btn.dataset.cost) > qi) dis = true;
    btn.disabled = dis;
  });
}

function renderMainActions() {
  const s = combatSession;
  if (!s) return;
  s.view = 'main';
  const enemy = s.c.enemy;
  s.actionsEl.innerHTML = `
    <div class="cbt-grid">
      <button class="cbt attack" data-act="attack">
        <span class="ci">擊</span><span><span class="cl">Atacar</span><span class="cs">+8 Qi</span></span>
      </button>
      <button class="cbt" data-act="techniques">
        <span class="ci">術</span><span><span class="cl">Técnicas</span><span class="cs">${S.game.player.techniques.length} aprendidas</span></span>
      </button>
      <button class="cbt" data-act="defend">
        <span class="ci">守</span><span><span class="cl">Defender</span><span class="cs">guarda · +22 Qi</span></span>
      </button>
      <button class="cbt" data-act="items">
        <span class="ci">丹</span><span><span class="cl">Pílulas</span><span class="cs">${Object.values(S.game.player.inventory.pills).reduce((a, b) => a + b, 0)} itens</span></span>
      </button>
      ${enemy.isBoss ? '' : `<button class="cbt wide flee" data-act="flee"><span class="ci">退</span><span><span class="cl">Recuar</span><span class="cs">55% de chance</span></span></button>`}
    </div>`;
  applyCombatDisabled();
}

function showCombatTechs() {
  const s = combatSession;
  if (!s || s.busy) return;
  s.view = 'sub';
  const p = S.game.player;
  const rows = p.techniques.map(id => {
    const t = C.TECHNIQUES.find(x => x.id === id);
    if (!t) return '';
    const no = p.qi < t.cost;
    return `<button class="sub-item" data-act="tech" data-id="${t.id}" data-cost="${t.cost}" ${no ? 'disabled' : ''}>
      <span style="font-family:var(--cjk);color:var(--violet);font-size:16px;width:24px">${esc(t.zh)}</span>
      <span><span class="sname">${esc(t.name)}</span><span class="sdesc">${esc(t.flavor)}</span></span>
      <span class="scost ${no ? 'no' : ''}">${t.cost} Qi</span>
    </button>`;
  }).join('');
  s.actionsEl.innerHTML = `<div class="submenu">
    <button class="sub-item" data-act="back"><span class="sname">← Voltar</span><span class="scost">${Math.round(p.qi)} Qi</span></button>
    ${rows}
  </div>`;
  applyCombatDisabled();
}

function showCombatItems() {
  const s = combatSession;
  if (!s || s.busy) return;
  s.view = 'sub';
  const p = S.game.player;
  const rows = Object.values(C.PILLS).map(pill => {
    const n = p.inventory.pills[pill.id] || 0;
    return `<button class="sub-item" data-act="item" data-id="${pill.id}" ${n <= 0 ? 'disabled' : ''}>
      <span style="font-family:var(--cjk);color:var(--gold);font-size:16px;width:24px">${pill.glyph}</span>
      <span><span class="sname">${esc(pill.name)} ×${n}</span><span class="sdesc">${esc(pill.desc)}</span></span>
    </button>`;
  }).join('');
  s.actionsEl.innerHTML = `<div class="submenu">
    <button class="sub-item" data-act="back"><span class="sname">← Voltar</span></button>
    ${rows}
  </div>`;
  applyCombatDisabled();
}

async function beginPlayerTurn() {
  const s = combatSession;
  if (!s || s.finished) return;
  const c = s.c;
  if (c.over) return;
  if (c.playerStun > 0) {
    s.busy = true;
    $('c-banner').textContent = 'ATORDOADO';
    syncCombat();
    await sleep(750);
    const res = B.playerAction(c, { type: 'stunned' });
    await animateCombat(res.events);
    if (c.over) { finishCombat(); return; }
    await sleep(220);
    await enemyPhase();
    return;
  }
  s.busy = false;
  $('c-banner').textContent = 'SEU TURNO';
  renderMainActions();
  syncCombat();
}

async function doCombatAction(action) {
  const s = combatSession;
  if (!s || s.busy || s.finished) return;
  const c = s.c;
  const res = B.playerAction(c, action);
  if (res.error) {
    toast(res.error, 'red');
    audio.play('error');
    return;
  }
  s.busy = true;
  renderMainActions();
  applyCombatDisabled();
  await animateCombat(res.events);
  syncCombat();
  if (c.over) { finishCombat(); return; }
  await sleep(300);
  await enemyPhase();
}

async function enemyPhase() {
  const s = combatSession;
  if (!s || s.finished) return;
  const c = s.c;
  s.busy = true;
  $('c-banner').textContent = 'VEZ DO INIMIGO';
  syncCombat();
  await sleep(500);
  const res = B.enemyTurn(c);
  await animateCombat(res.events);
  syncCombat();
  if (c.over) { finishCombat(); return; }
  await beginPlayerTurn();
}

function floatNumber(text, cls = '', x = 50, y = 38) {
  const s = combatSession;
  if (!s) return;
  const el = document.createElement('div');
  el.className = `float-dmg ${cls}`;
  el.textContent = text;
  el.style.left = `${x + (Math.random() * 12 - 6)}%`;
  el.style.top = `${y + (Math.random() * 8 - 4)}%`;
  s.stage.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

function shakeStage() {
  const s = combatSession;
  if (!s) return;
  s.stage.classList.remove('shake');
  void s.stage.offsetWidth;
  s.stage.classList.add('shake');
}

function flashRed() {
  const el = $('combat');
  if (!el) return;
  el.classList.remove('flash-red');
  void el.offsetWidth;
  el.classList.add('flash-red');
}

async function animateCombat(events) {
  const s = combatSession;
  if (!s) return;
  for (const ev of events) {
    switch (ev.t) {
      case 'playerHit':
        floatNumber(`-${ev.dmg}`, ev.crit ? 'crit' : '', 50, 36);
        shakeStage();
        audio.play(ev.crit ? 'crit' : 'hit');
        await sleep(ev.crit ? 420 : 320);
        break;
      case 'enemyHit':
        floatNumber(`-${ev.dmg}`, 'player', 50, 68);
        flashRed();
        shakeStage();
        audio.play('enemyHit');
        await sleep(380);
        break;
      case 'burn':
        floatNumber(`-${ev.dmg}`, ev.who === 'player' ? 'player' : '', 50, ev.who === 'player' ? 70 : 46);
        audio.play('hit');
        await sleep(280);
        break;
      case 'heal':
        if (ev.who === 'enemy') {
          floatNumber(`+${ev.amount}`, 'heal', 58, 34);
        } else {
          floatNumber(`+${ev.amount}`, 'heal', 50, 58);
          audio.play('heal');
        }
        await sleep(240);
        break;
      case 'enemyHeal':
        floatNumber(`+${ev.amount}`, 'heal', 58, 34);
        audio.play('heal');
        await sleep(240);
        break;
      case 'qi':
        audio.play('qi');
        break;
      case 'guard':
        audio.play('open');
        await sleep(120);
        break;
      case 'stunEnemy':
        $('c-banner').textContent = 'O INIMIGO CAMBALEIA';
        await sleep(220);
        break;
      case 'stunPlayer':
        $('c-banner').textContent = 'VOCÊ ESTÁ ATORDADO';
        audio.play('enemyHit');
        await sleep(300);
        break;
      case 'enrage':
        flashRed();
        $('c-banner').textContent = 'FÚRIA';
        audio.play('enemyHit');
        await sleep(700);
        break;
      case 'phase':
        flashRed();
        $('c-banner').textContent = 'OUTRA MEMÓRIA';
        audio.play('breakthrough');
        await sleep(900);
        break;
      case 'enemyDeath':
        s.renderer?.stop();
        const cv = $('c-canvas');
        if (cv) { cv.style.opacity = '0.08'; cv.style.transform = 'scale(0.92) translateY(10px)'; }
        $('c-banner').textContent = 'VITÓRIA';
        audio.play('death');
        await sleep(850);
        break;
      case 'playerDeath':
        flashRed();
        $('c-banner').textContent = 'A MENTE RETORNA';
        audio.play('death');
        await sleep(850);
        break;
      case 'flee':
        audio.play('flee');
        await sleep(300);
        break;
      case 'pill':
        audio.play('heal');
        await sleep(100);
        break;
      case 'insight':
        toast('+1 Ponto de Compreensão.', 'gold');
        break;
      default:
        break;
    }
    syncCombat();
  }
}

function finishCombat() {
  const s = combatSession;
  if (!s || s.finished) return;
  s.finished = true;
  s.busy = true;
  if (s.renderer) s.renderer.stop();
  const c = s.c;

  if (c.fled) {
    cleanupCombat();
    toast('Você recua para a névoa. Ainda há caminho.', 'muted');
    s.resolve('fled');
    return;
  }

  if (c.victory) {
    const summary = E.resolveVictory(c);
    showCombatResult('victory', summary);
  } else {
    const summary = E.resolveDefeat(c);
    showCombatResult('defeat', summary);
  }
}

function showCombatResult(kind, summary) {
  const s = combatSession;
  if (!s) return;
  const c = s.c;
  const overlay = document.createElement('div');
  overlay.className = 'result-overlay';
  let title, zh, text, chips = `<span class="reward-chip">Fim do encontro</span>`, button;
  if (kind === 'victory') {
    const labels = {
      normal: ['Vitória', '勝', 'O caminho respira de novo.'],
      elite: ['Vitória', '勝', 'O que era antigo aprendeu o seu nome.'],
      boss: ['Guardião Vencido', '破', 'Uma porta que estava fechada se abre.'],
      tribulation: ['Selo Rompido', '劫', 'O céu aceitou a sua passagem — por enquanto.'],
      final: ['O Reflexo Cai', '醒', 'A fenda se estreita. Do outro lado, alguém espera.'],
    };
    [title, zh, text] = labels[c.kind] || labels.normal;
    button = c.kind === 'final' ? 'Abrir os olhos' : 'Continuar';
    chips = resultChips(summary, c);
  } else {
    title = 'A Mente Retorna';
    zh = '夢';
    text = summary.text || 'O sonho cobra um pedágio, mas continua.';
    chips = `<span class="reward-chip">-${summary.lostStones || 0} pedras</span>`;
    button = 'Despertar no Eco';
  }
  const isFinal = c.kind === 'final';
  overlay.innerHTML = `
    <div class="result-panel ${kind === 'defeat' ? 'defeat' : ''}">
      <div class="rzh">${zh}</div>
      <h2>${esc(title)}</h2>
      <p>${esc(text)}</p>
      <div class="result-rewards">${chips}</div>
      <button class="btn ${kind === 'victory' ? 'primary' : ''}" data-result-close>${esc(button)}</button>
    </div>`;
  $('combat').appendChild(overlay);
  overlay.querySelector('[data-result-close]').addEventListener('click', async () => {
    overlay.remove();
    cleanupCombat();
    if (kind === 'victory') {
      s.resolve('victory');
      await postCombat(summary, c);
    } else {
      s.resolve('defeat');
      refresh();
    }
  });
  if (kind === 'victory') {
    audio.play(c.kind === 'tribulation' || c.kind === 'final' ? 'breakthrough' : 'level');
  }
}

function resultChips(summary, c) {
  const chips = [];
  const r = summary.rewards || {};
  if (c.kind !== 'tribulation' && r.cultivo) chips.push(`<span class="reward-chip jade">+${r.cultivo} Cultivo</span>`);
  if (r.stones) chips.push(`<span class="reward-chip">+${r.stones} pedras</span>`);
  for (const [id, n] of Object.entries(r.ingredients || {})) {
    if (n > 0) chips.push(`<span class="reward-chip jade">${C.INGREDIENTS[id].glyph} ${esc(C.INGREDIENTS[id].name)} ×${n}</span>`);
  }
  if (summary.gearId) {
    const g = C.GEAR.find(x => x.id === summary.gearId);
    if (g) chips.push(`<span class="reward-chip">${esc(g.name)}</span>`);
  }
  if (summary.bonusStones) chips.push(`<span class="reward-chip">+${summary.bonusStones} pedras</span>`);
  if (summary.insight) chips.push(`<span class="reward-chip">+${summary.insight} Compreensão</span>`);
  (summary.levels || []).forEach(l => chips.push(`<span class="reward-chip jade">Nível ${l.level}</span>`));
  if (summary.realmUp) chips.push(`<span class="reward-chip">${esc(summary.realmUp.realm.name)}</span>`);
  if (!chips.length) chips.push('<span class="reward-chip">O silêncio agradece</span>');
  return chips.join('');
}

function cleanupCombat(force = false) {
  const s = combatSession;
  if (s?.renderer) s.renderer.stop();
  $('combat-root').innerHTML = '';
  combatSession = null;
  S.clampVitals();
  refresh();
  if (force && s) s.resolve('aborted');
}

async function postCombat(summary, c) {
  if (!summary) return;
  if (summary.ending) {
    audio.play('breakthrough');
    setTimeout(() => showEnding(), 500);
    return;
  }
  celebrateLevels(summary.levels);
  if (summary.boss) toast(`O caminho para a próxima região se abriu.`, 'jade');
  if (summary.realmUp) {
    flashScreen();
    audio.play('breakthrough');
    showBanner('劫', 'Selo rompido', `${summary.realmUp.realm.name}`);
    await sleep(1400);
    if (summary.memory) await showMemory(summary.memory);
    if (summary.realmUp.technique) {
      toast(`Nova técnica: <b>${esc(summary.realmUp.technique.name)}</b>`, 'gold', 6000);
    }
  } else if (summary.memory) {
    await showMemory(summary.memory);
  }
  if (summary.echo) {
    await showMemory(summary.echo);
  }
  if (summary.storyKey) await showStory(summary.storyKey);
  S.saveGame();
  refresh();
}

// ── final ───────────────────────────────────────────────────

function showEnding() {
  const p = S.game.player;
  S.game.flags.endingSeen = true;
  S.saveGame();
  const all = E.allMemoriesCollected();
  const lines = [...ENDING.slides, ...(all ? ENDING.allMemories : ENDING.someMemories)];
  const el = document.createElement('div');
  el.className = 'ending-screen';
  el.innerHTML = `
    <div class="ezh">${ENDING.zh}</div>
    <h2>${esc(ENDING.title)}</h2>
    <div class="ending-text">
      ${lines.map((l, i) => `<div class="line" style="animation-delay:${0.4 + i * 0.65}s">${esc(l)}</div>`).join('')}
    </div>
    <div class="ending-stats">
      <div><b>${p.level}</b><small>nível</small></div>
      <div><b>${p.day}</b><small>dias no sonho</small></div>
      <div><b>${p.memories.length}/12</b><small>memórias</small></div>
      <div><b>${p.kills}</b><small>vitórias</small></div>
    </div>
    <div class="ending-actions">
      <button class="btn" data-continue>Continuar sonhando</button>
      <button class="btn primary" data-title>Voltar ao título</button>
    </div>
    <p style="margin-top:24px;font-size:10px;letter-spacing:.24em;text-transform:uppercase;color:#9aa69e">O Nono Céu · fim</p>`;
  document.body.appendChild(el);
  el.querySelector('[data-title]').onclick = () => { el.remove(); showTitle(); };
  el.querySelector('[data-continue]').onclick = () => { el.remove(); refresh(); };
  audio.play('breakthrough');
}

// ── debug / exposição ───────────────────────────────────────

export const debug = {
  state: S.game,
  explore: doExplore,
  refresh,
  showTitle,
  showEnding,
  runCombat,
  startFresh,
};
