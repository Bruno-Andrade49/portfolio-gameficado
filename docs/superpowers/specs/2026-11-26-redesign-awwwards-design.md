# Redesign da home: estrutura e movimento

## Intenção
Quem abre o site deve ficar impressionado com a estrutura e a movimentação logo no primeiro segundo. Público: recrutadores e tech leads (o selo "Disponível" está ativo). O site é a prova do ofício de um dev front-end.

## Decisões do Bruno
- Partir do último commit. O redesign "Minimalist Craft" sem commit foi descartado (está guardado em `git stash` como `redesign-craft-descartado`).
- Regras do Emil Kowalski para tudo que é interação (botões, menu, hover, tema): ease-out `cubic-bezier(0.23,1,0.32,1)`, abaixo de 300ms, só transform/opacity, `:active` scale 0.97, hover só com `(hover:hover)`.
- Coreografia grande liberada no hero e nas transições de rolagem.
- `/jogo` intacto (tokens `--bg/--panel/--line`, `.pixel-btn`, `.pixel-box` preservados).

## Direção (minha leitura)
Tipografia cinética em uma única família de largura variável (Archivo, eixos `wght` + `wdth`) + Geist Mono para dados. Monocromático frio com um único acento vermelhão. Cantos retos em tudo; botões em pílula (regra documentada). Sem cursor customizado, sem eyebrows numerados, sem travessão.

Ferramentas: GSAP (ScrollTrigger, SplitText) + Lenis para rolagem suave; WebGL (three, já instalado) só no retrato do hero, carregado depois.

## Seções (IDs e ordem mantidos)
1. **Preloader** (1x por sessão): contador 0 a 100, nome subindo, cortina abrindo por clip-path.
2. **Hero `#inicio`**: nome gigante ocupando a largura; letras ganham largura/peso perto do ponteiro; retrato com shader de distorção que reage ao mouse e à velocidade da rolagem. Ao rolar, as letras se afastam e o retrato encolhe.
3. **Faixa de stack**: o único marquee da página, muda de direção com a rolagem.
4. **Experiência `#experiencia`**: cartões empilhados fixos (sticky stack), um por empresa + formação.
5. **Sobre `#sobre`**: texto que acende palavra por palavra com a rolagem, segunda foto com revelação, competências agrupadas.
6. **Projetos `#projetos`**: galeria horizontal fixa (scroll vertical vira pan horizontal) com imagens em parallax; TCC como confronto CSR × SSR.
7. **Back-end `#back-end`**: índice em linhas com preenchimento direcional no hover e detalhes que abrem.
8. **Contato `#contato`**: chamada gigante, e-mail com copiar, canais com botões magnéticos; rodapé.

## Acessibilidade e performance
`prefers-reduced-motion`: sem Lenis, sem pin, sem shader; tudo visível com fades. Mobile: pin horizontal vira lista vertical, sem efeitos de ponteiro. Grain só em pseudo-elemento fixo. Hero com `next/image preload`.
