# Abismo

FPS retrô em pixel art para PC. Sobreviva a hordas de 14 tipos de inimigos, domine 26 armas e derrote um chefe a cada cinco hordas para abrir uma nova arena.

![Praça central da cripta](docs/partida.png)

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
| Disparo secundário | Botão direito |
| Centralizar a mira | R |
| Dash e corrida | Toque ou segure Shift |
| Deslizar | C |
| Salto duplo | Espaço duas vezes |
| Executar um inimigo vulnerável | E |
| Alternar armas | Roda do mouse ou Q |
| Escolher arma | Tab ou atalhos em Configurações → Armas |
| Arsenal e mapa | Tab e G |
| Pular intervalo | Enter |
| Pausar e soltar o cursor | Esc |
| Som e tela cheia | M e F |

## Mapa e arsenal

Aperte **G** e clique em uma região para traçar uma rota. A linha verde evita a lava e as grelhas. Clique outra vez para remover a marcação.

- Na **Praça central**, use os pilares como cobertura. Siga ao norte para a **Catedral profanada**, entre as **Catacumbas** e a **Prisão**.
- A oeste fica o **Coliseu**. A leste, suba à sacada da **Torre** e mire para baixo ao atacar.
- Ao sul, cruze as pontes do **Abismo**. Na **Fornalha**, as grelhas brilham antes de soltar fogo.

**Tab** abre o arsenal. Passe o mouse sobre uma arma para ver seu efeito. Segure e solte o botão direito para carregar a Pistola pesada ou o Canhão de plasma. Com o rifle, segure para revelar inimigos. Com a rotativa, acelere antes de atirar. A Escopeta incendeia inimigos e a de quatro canos dispara os quatro cartuchos de uma vez.

## Táticas

- **Explore** as 16 salas da arena. Rompa rachaduras laranja para criar atalhos e atire nos selos dourados para descobrir as quatro câmaras secretas.
- **Provoque brigas** colocando um monstro na linha de tiro de outro. Deslize sob projéteis e salte sobre poças de ácido.
- **Recupere vida** com execuções. Atordoe um inimigo comum com o dash ou reduza a vida do alvo até aparecer a marca dourada. Uma execução recupera até 35 de vida.
- **Mantenha o combo** com abates em até cinco segundos. Execuções valem dois na sequência. A cada três, você recebe armadura e munição extra.

## Desenvolvimento

O código está em [src](src). Para gerar novamente o arquivo jogável e rodar os testes de lógica, execute na raiz do repositório com Node.js 22 ou 24.

```sh
node build.cjs
node --test tests/aim.cjs tests/campaign.cjs tests/combat.cjs tests/dungeon.cjs tests/exploration.cjs tests/infight.cjs tests/spawn.cjs tests/terrain.cjs tests/weapons.cjs
```

Os testes de navegador são opcionais. Com o Google Chrome instalado, execute os comandos abaixo. O servidor temporário aceita conexões apenas do próprio computador.

```sh
npm install --no-save --package-lock=false playwright@1
node tests/controls.cjs
node tests/mouse.cjs
node tests/visibility.cjs
node tests/mechanics.cjs
node tests/inspect.cjs
node tests/expansion.cjs
```
