# Plano — Genius v2

## Objetivo
Corrigir os bugs de fluxo do jogo, separar a lógica (pura e testável) do DOM e
redesenhar a interface, sem etapa de build (HTML/CSS/JS puros, publicável no
GitHub Pages).

## Arquitetura
| Arquivo | Responsabilidade |
| --- | --- |
| `src/game.js` | Estado do jogo, funções puras (sem DOM, sem timers, RNG injetável). |
| `src/storage.js` | Recorde e preferência de som em `localStorage`, tolerante a falhas. |
| `src/audio.js` | Tons por cor e som de erro com Web Audio API. |
| `src/main.js` | Liga o estado ao DOM: telas, playback, cliques/toque/teclado. |
| `tests/*.test.js` | Testes com `node --test` (sem dependências). |

### Máquina de estados (`src/game.js`)
`idle → showing → input → (showing | over)`

- `press()` só é aceito na fase `input`; em `showing`, `idle` e `over` ele é
  ignorado. Isso resolve os cliques durante a sequência (bug 1) e o
  "nível completo" após game over (bug 2), pois um erro leva a `over` e
  encerra a verificação.
- `playbackTimeline(seq, round)` gera os tempos de cada cor (acelera com a
  rodada) — testável sem timers.

## Decisões
- Pontuação = rodadas completas; recorde salvo em `genius:best`.
- Controles: clique/toque (`pointerdown`), teclado `Q W A S`, setas ou `1–4`;
  `Enter`/`Espaço` inicia; `M` liga/desliga o som.
- `alert()` substituído por overlay de game over com botão "Jogar de novo".
- Um "token" de partida cancela playbacks pendentes ao reiniciar.

## Etapas
1. Testes de `game.js` (vermelho) → implementação (verde).
2. Testes de `storage.js` → implementação.
3. UI, áudio, teclado e novo visual.
4. Remover `Thumbs.db`, criar `.gitignore`, atualizar README com demo e GIF.
5. Verificação: `npm test` + teste manual no navegador.
