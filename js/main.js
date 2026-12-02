// ─────────────────────────────────────────────────────────────
//  Ponto de entrada do navegador
// ─────────────────────────────────────────────────────────────

import { initUI } from './ui.js';
import { game } from './state.js';

function boot() {
  try {
    initUI();
    // Expõe o estado para depuração no console, sem poluir a interface.
    if (typeof window !== 'undefined') window.__nonoceu = game;
  } catch (err) {
    console.error('[O Nono Céu] Falha ao iniciar:', err);
    const root = document.getElementById('app');
    if (root) {
      root.innerHTML = `
        <section class="screen">
          <div class="title-wrap">
            <div class="seal">醒</div>
            <h1>O sonho não abriu</h1>
            <p class="tagline">Algo impediu o jogo de começar. Recarregue a página para tentar novamente.</p>
            <div class="title-actions">
              <button class="btn primary" onclick="location.reload()">Tentar de novo</button>
            </div>
          </div>
        </section>`;
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
