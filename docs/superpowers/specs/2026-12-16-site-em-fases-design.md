# Site em fases: restante da home

## Intenção
A home inteira segue a linguagem da tela de título: pixel, HUD, eixo central e simetria. Quem recruta precisa
continuar lendo tudo rápido; o jogo é a forma, o currículo é o conteúdo. Todos os textos vêm de `src/data`.

## Abordagens
1. **Cada seção é uma tela de jogo (escolhida).** Ficha, missões, seleção de fase, versus, inventário, menu final.
2. Um mapa 3D rolável com as seções nas ilhas: repete o `/jogo` e pesa no celular.
3. Manter as seções antigas só trocando a fonte: continuam assimétricas, o que o Bruno rejeitou.

## Seções
| Âncora | Título | Tela |
|---|---|---|
| `#sobre` | Personagem | Retrato em pixel no centro, 5 atributos de cada lado; caixa de diálogo com bio e textos |
| `#experiencia` | Missões | Painéis no eixo, ligados por uma trilha de blocos que acende na rolagem |
| `#projetos` | Projetos | Seleção de fase: 10 miniaturas e um monitor com o projeto escolhido |
| `#tcc` | CSR × SSR | Tela de versus, dois painéis espelhados |
| `#competencias` | Inventário | Quatro grupos centralizados, um slot por item |
| `#contato` | Próxima fase? | Menu de jogo com os canais de contato |

## Hero
- Mais espaço entre dica, nome, cargo, atributos e botões; sai a legenda de baixo das guias, que colava na dica.
- Celular: status em uma linha e atributos só na ficha, para a ilha ficar maior.
- A cena 3D para de renderizar quando sai da tela.

## Navegação
Desktop: links no centro do header. Celular: botão Menu abre um menu de pausa em tela cheia.

## Restrições
Simetria, 320px a 1920px sem rolagem lateral, alvos de toque de 44px, tema claro e escuro, movimento reduzido.
Sem foto: o Bruno não gostou dela no hero, o retrato é o personagem do jogo. Não tocar em `/jogo`.
