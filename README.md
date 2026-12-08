<h1 align="center">Genius</h1>

<p align="center">
  Jogo de memória de cores e sons, inspirado no clássico brinquedo eletrônico.<br>
  HTML, CSS e JavaScript puros, sem dependências e sem etapa de build.
</p>

<p align="center">
  <a href="https://maiconnunes315.github.io/jogo-genius/"><strong>▶ Jogar agora</strong></a>
</p>

<p align="center">
  <img src="docs/demo.gif" alt="Demonstração: a sequência acende, o jogador repete e a tela de fim de jogo mostra o novo recorde" width="360">
</p>

## Como jogar

Observe a sequência de luzes e sons e repita na mesma ordem. A cada rodada, uma
cor nova entra na sequência e o ritmo fica mais rápido. Errou, acabou.

| Ação | Mouse / toque | Teclado |
| --- | --- | --- |
| Começar / recomeçar | botão **Jogar** | `Enter` ou `Espaço` |
| Verde · Vermelho · Amarelo · Azul | tocar na cor | `Q` `W` `A` `S` ou `1` `2` `3` `4` |
| Ligar/desligar som | ícone de som | `M` |

## Recursos

- Sons por cor gerados com a **Web Audio API** (sem arquivos de áudio).
- **Recorde** salvo no navegador (`localStorage`), com aviso de novo recorde.
- Entrada bloqueada enquanto a sequência é exibida.
- Telas inicial e de fim de jogo; layout responsivo para celular e desktop.
- Acessível: botões reais com rótulos, foco visível, `prefers-reduced-motion`.

## Estrutura

```
index.html        marcação das telas e do tabuleiro
style.css         visual, animações e responsividade
src/game.js       lógica pura do jogo (estado, regras, tempos da sequência)
src/storage.js    recorde e preferência de som (tolerante a falhas)
src/audio.js      tons por cor com Web Audio
src/main.js       liga o estado ao DOM, ao áudio e à entrada
tests/            testes com node:test
```

A lógica fica em `src/game.js`, isolada do DOM: cada jogada é uma função pura
`press(estado, cor) → { estado, resultado }`, com as fases
`idle → showing → input → complete → … → over`. Isso permite testar as regras
sem navegador.

## Rodando localmente

Os scripts usam módulos ES, então abra por um servidor HTTP (não via `file://`):

```sh
git clone https://github.com/MaiconNunes315/jogo-genius.git
cd jogo-genius
python3 -m http.server 5173
# abra http://localhost:5173
```

Testes (Node 20+):

```sh
npm test
```

## Autor

👤 **Maicon Nunes**

- GitHub: [@MaiconNunes315](https://github.com/MaiconNunes315)
- LinkedIn: [Maicon Nunes](https://www.linkedin.com/in/maicon-nunes-978454110/)

Projeto iniciado no desafio da Digital Innovation One. Se ajudou, deixe uma ⭐!
