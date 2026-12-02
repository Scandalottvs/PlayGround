# O Nono Céu

Um RPG de cultivo em português, feito para rodar direto no navegador. Kael está em coma; do outro lado da consciência, ele precisa atravessar nove reinos, recuperar suas memórias e alcançar o Nível 27 para abrir os olhos.

## O que tem no jogo

- **Nove reinos** com três estágios cada, do Refinamento de Qi à Travessia do Céu.
- **Exploração procedural** com combates, ervas, pedras espirituais, relíquias, escolhas e memórias.
- **Combate por turnos** com ataques, técnicas, defesa, pílulas, atordoamento, queimadura e fúria.
- **Minigame de cultivo** de três respirações: pare o marcador no centro para absorver mais Cultivo.
- **Tribulações** no Ápice de cada reino para romper o selo e avançar.
- **Guardiões de região** que rendem equipamento, pedras e três Ecos secretos.
- **Alquimia, mercador, equipamentos e Pontos de Compreensão.**
- **Doze memórias**, dois desfechos possíveis e uma tela final com as estatísticas da jornada.
- **Save automático** no `localStorage` e arte procedural em canvas, sem imagens externas.

## Como jogar

1. **Explore** para encontrar inimigos, recursos e eventos. Cada exploração custa 15 de vigor.
2. **Cultive** para acumular Cultivo. No Ápice do reino, complete a barra e enfrente a Tribulação.
3. **Siga o rastro** do guardião: após 3 explorações na região, ele aparece.
4. **Viaje** pelo mapa quando um novo reino for desbloqueado.
5. **Volte ao corpo:** alcance o Nível 27 e derrote O Reflexo Adormecido na Fenda do Céu Vazio.

### Controles de combate

| Tecla | Ação |
| --- | --- |
| `1` | Atacar (gera Qi) |
| `2` | Técnicas |
| `3` | Defender (guarda e Qi) |
| `4` | Pílulas |
| `5` | Recuar (encontros comuns) |
| `Esc` | Voltar do submenu |

O jogo também funciona por toque/mouse.

## Rodar localmente

O projeto é estático, sem dependências de build. Sirva a pasta com qualquer servidor HTTP:

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

Ou use o script do ambiente:

```bash
./start.sh
```

Não abra `index.html` diretamente via `file://`: os módulos ES precisam de um servidor.

## Estrutura

```text
index.html          telas e estrutura da interface
css/style.css       estilos, responsividade e animações
js/main.js          ponto de entrada
js/state.js         estado, atributos derivados e save/load
js/content.js       reinos, zonas, técnicas, itens e receitas
js/engine.js        exploração, cultivo, tribulações e progressão
js/combat.js        regras do combate por turnos
js/ui.js            telas, modais, painéis e fluxo de jogo
js/render.js        arte procedural e retratos em canvas
js/story.js         narrativa, memórias e desfecho
js/audio.js         trilha e efeitos sintetizados com Web Audio
```

O save fica na chave `nonoceu.save.v1`. Para começar do zero, use **Nova Jornada** no título ou **Recomeçar do zero** no menu.

## Créditos

Feito como um projeto de navegador em HTML, CSS e JavaScript puro. Tipografia Cormorant e Manrope incluída em `assets/fonts`.

<!-- omgithub:readme:start -->
## 🚀 Build, play, and remix with OMGithub

**Remixed using [OMGithub.com](https://go.ondev.store/).**

[![OMGithub](https://img.shields.io/badge/OMGithub-Open%20project-orange?style=for-the-badge)](https://go.ondev.store/Scandalottvs/PlayGround)
[![GitHub](https://img.shields.io/badge/GitHub-Source-181717?logo=github&style=for-the-badge)](https://github.com/Scandalottvs/PlayGround)

- 🎮 [Open the project](https://go.ondev.store/Scandalottvs/PlayGround).
- ✨ [Remix this project](https://go.ondev.store/Scandalottvs/PlayGround?remix=1).
- 💻 [Explore the source](https://github.com/Scandalottvs/PlayGround).
- 🛠️ [Check build runs](https://github.com/Scandalottvs/PlayGround/actions).
- 🐛 [Report an issue](https://github.com/Scandalottvs/PlayGround/issues).
- 👤 [Explore the creator's projects](https://go.ondev.store/Scandalottvs).
- 🌍 [Create with OMGithub](https://go.ondev.store/).
- 🧬 [Explore the remix source](https://github.com/Scandalottvs/PlayGround).
<!-- omgithub:readme:end -->
