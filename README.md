# Abismo

FPS retrô em pixel art para PC. Sobreviva a hordas de 14 tipos de inimigos, domine 12 armas e derrote um chefe a cada cinco hordas para abrir uma nova arena.

![Primeira horda na cripta](docs/partida.png)

## Como jogar

1. Abra [Abismo.html](Abismo.html) no GitHub e use **Download raw file** para baixar o arquivo.
2. Abra o arquivo baixado no Chrome ou Edge pelo computador. O jogo funciona offline e dispensa instalação.
3. Clique em **Jogar**. Para ajustar a mira, trocar teclas ou entrar em tela cheia, abra **Configurações** no menu inicial ou na pausa.

Se uma janela integrada limitar o movimento do mouse, abra o HTML diretamente no navegador. Com a captura indisponível, manter o mouse na borda da tela permite continuar girando a câmera.

## Controles padrão

| Ação | Comando |
| --- | --- |
| Andar | W, A, S, D |
| Mirar e disparar | Mouse e botão esquerdo |
| Centralizar a mira | R |
| Dash e corrida | Toque ou segure Shift |
| Deslizar | C |
| Salto duplo | Espaço duas vezes |
| Executar um inimigo vulnerável | E |
| Alternar armas | Roda do mouse ou Q |
| Escolher arma | 1 a 9, 0, Z e X |
| Arsenal e mapa | Tab e G |
| Pular intervalo | Enter |
| Pausar e soltar o cursor | Esc |
| Som e tela cheia | M e F |

## Táticas

- **Explore** as oito salas da arena. Rompa rachaduras laranja para criar atalhos e atire nos selos dourados para descobrir as duas câmaras secretas.
- **Provoque brigas** colocando um monstro na linha de tiro de outro. Deslize sob projéteis e salte sobre poças de ácido.
- **Recupere vida** com execuções. Atordoe um inimigo comum com o dash ou reduza a vida do alvo até aparecer a marca dourada. Uma execução recupera até 35 de vida.
- **Mantenha o combo** com abates em até cinco segundos. Execuções valem dois na sequência. A cada três, você recebe armadura e munição extra.

## Desenvolvimento

O código está em [src](src). Para gerar novamente o arquivo jogável e rodar os testes de lógica, execute na raiz do repositório com Node.js 22 ou 24.

```sh
node build.cjs
node --test tests/aim.cjs tests/campaign.cjs tests/combat.cjs tests/dungeon.cjs tests/exploration.cjs tests/infight.cjs
```

Os testes de navegador são opcionais. Com o Google Chrome instalado, execute os comandos abaixo. O servidor temporário aceita conexões apenas do próprio computador.

```sh
npm install --no-save --package-lock=false playwright@1
node tests/controls.cjs
node tests/mouse.cjs
node tests/visibility.cjs
node tests/mechanics.cjs
node tests/inspect.cjs
```
