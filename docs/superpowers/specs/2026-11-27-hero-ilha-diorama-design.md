# Hero: ilha-diorama no lugar do núcleo

## Intenção
Quem chega precisa entender em um olhar duas coisas: o Bruno gosta de jogos e tem olhar afiado de design.
O icosaedro fragmentado era genérico; o objeto agora sai do próprio `/jogo`.

## Abordagens
1. **Diorama da ilha com guias de design (escolhida).** Ilha hexagonal do jogo, com o personagem voxel do Bruno
   numa mesa com monitor, bandeira vermelha; por cima, guias de seleção estilo Figma (caixa, alças, medidas).
2. Planta → fase: wireframe que vira ilha. Impacto só na entrada; vira animação de abertura da 1.
3. Console/cartucho voxel: diz "jogo", não diz "design" e é referência batida. Descartada.

## Design
- **Ilha:** mesma linguagem do jogo (cilindro hexagonal + cone de rocha invertido, flat shading, paleta do jogo
  por tema). Simétrica no eixo central (preferência do Bruno).
- **Em cima:** o mesmo personagem do jogo (camisa vermelha, fone), sentado de frente para a câmera atrás de uma
  mesa com monitor de costas para a câmera; o brilho da tela ilumina o rosto. Bandeira vermelha atrás, no eixo.
  Duas pequenas ilhas-satélite simétricas (esq./dir.) com um bloco de trilha cada.
- **Guias de design (HTML sobre o canvas, não 3D):** caixa de seleção vermelha 1px envolvendo a ilha, 4 alças
  quadradas nos cantos, rótulo de medida tipo "ILHA · 1280 × 720" acima e cotas laterais. Aparecem ao final da
  montagem e ficam mais fortes ao passar o mouse (a ilha "é selecionada").
- **Abertura:** a ilha nasce em wireframe (planta) e as peças sobem do chão para o lugar, de dentro para fora,
  em espelho; depois o wireframe dá lugar ao sólido.
- **Interação (Q / clique na ilha):** alterna o **modo planta**: o sólido vira wireframe vermelho e as guias
  mostram medidas. Clicar de novo volta. O placar conta "MODO PLANTA" em vez de "núcleos quebrados";
  a conquista vira "Olhar de designer".
- **Repouso:** a ilha flutua devagar e gira suavemente para os dois lados (pêndulo, não rotação contínua, para
  manter a simetria de frente); inclina em direção ao cursor.
- **Movimento reduzido:** sem montagem, sem flutuação, sem alternância; guias estáticas.

## Restrições
- Não tocar em `src/components/game/` nem `src/app/jogo/`.
- Mantém o contrato atual: `HeroCore({ slot })`, `BURST_EVENT`, carregado com `next/dynamic` ssr:false.

## Calls do Opus
- Guias em HTML (nitidez e fonte pixel/mono reais) projetadas a partir da caixa da ilha na tela.
- Pêndulo em vez de giro contínuo.
