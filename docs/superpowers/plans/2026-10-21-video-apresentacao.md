# Vídeo de apresentação do portfólio — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gerar `Downloads/Portfolio-Bruno-Andrade-apresentacao.mp4` (1920×1080, 30 fps, ~40 s), com cenas animadas no Framer e o modo jogo da Vercel no fim.

**Architecture:** Uma página `/apresentacao` no projeto Framer "Numerous Hours" contém 6 cenas de tela cheia (1920×1080) com efeitos nativos do Framer (text effects, appear effects, scroll transforms). Um script Playwright grava essa página cena por cena e grava o jogo na Vercel; o ffmpeg une os trechos com uma transição em pixels. Depois a página volta a rascunho.

**Tech Stack:** Framer CLI `@framer/agent` (sessão `1`, projeto `qdFZQLXbmYqixCKG8bQS`), Playwright do projeto, `ffmpeg-static` em `scratchpad/video-tools`.

**Spec:** `docs/superpowers/specs/2026-10-21-video-apresentacao-design.md`

## Global Constraints

- Antes de qualquer chamada ao Framer: carregar o skill `framer`, ler `C:/Users/Bruno/.claude/skills/framer/projects/qdFZQLXbmYqixCKG8bQS/index.md` e os arquivos da linha "Anything" + "Pages / sections"; usar sempre `npx @framer/agent@latest exec -s 1`.
- Reaproveitar os tokens e estilos de texto existentes (ver `project-inventory.md` ou `framer.agent.getNodesOfTypes`); nada de cor literal nova, exceto o branco `#ffffff` sobre o vermelho.
- Tema escuro no vídeo: cada cena tem `fill` explícito com o token Fundo e o vídeo é gravado com `colorScheme: "dark"`.
- Textos em pt-BR, sem travessões, sem comentários de código fora de `src/data`.
- Nada de commit ou push (Bruno faz). Saídas temporárias só em `C:/Users/Bruno/AppData/Local/Temp/claude/c--Users-Bruno-Documents-Projetos-Pessoais-portfolio-journey/e9975dc5-7e8c-45fc-9d28-133f4fe3c686/scratchpad` (abaixo: `$SP`).
- Dados: `$SP/site-data.json` (gerado por `$SP/dump-data.mts`; regere antes de começar para pegar os dados atuais). Helpers DSL reutilizáveis: `$SP/framer-helpers.js` e `$SP/framer-run-tail.js` (padrão das etapas `build-*.js`).
- Página: `/apresentacao`, `metadata.noIndex="true"`, sem link na navegação. Contato mostra e-mail e telefone por extenso.

## Review Focus

- Imagem ainda carregando quando a cena aparece → a gravação espera todas as `img`/fundos carregados antes de começar (Task 3, verificação de quadros).
- Appear/text effects que disparam antes da rolagem chegar (cena já animada ao aparecer) → cada efeito usa `trigger="onInView"` com `replay="false"` e a cena só entra na viewport quando o script rola até ela (Task 3, folha de contato por cena).
- Tela branca/preta entre trechos → `blackdetect`/quadros médios sem quadro vazio > 0,2 s (Task 3).
- Página `/apresentacao` esquecida no ar → Task 4 confirma 404 depois.
- Jogo travado ou sem WebGL no headless → Task 3 verifica que o trecho do jogo tem movimento (diferença entre quadros) e o painel do jogo carregou.

---

### Task 1: Página `/apresentacao` com as cenas 1 e 2 (abertura e carreira)

**Files:**
- Create: `$SP/build-v1-page.js` (exec script no padrão `build-*.js`)

**Interfaces:**
- Produces: `state.v = { pageId, bp, scenes: { abertura, carreira, projetos?, passeio?, contato?, fechamento? } }` (ids canônicos dos frames de cena), página no caminho `/apresentacao`.

- [ ] **Step 1:** Criar `+WebPageNode` `name="Apresentação" path="/apresentacao"` com `metadata.noIndex="true"` e `metadata.title="Apresentação | Bruno Andrade"`; configurar o breakpoint primário (1920 px de largura, `layout="stack"` vertical, `gap="0px"`, `fill` = token Fundo, `height="auto"`, `overflow="clip"`). Sem layout template e sem cabeçalho.
- [ ] **Step 2: Cena 1, Abertura** (frame 1920×1080, `htmlTag="section"`, `elementId="abertura"`, `scrollTargetEnabled="true"`): sobretítulo "CAMPINA GRANDE, PB" + selo "Disponível para novas oportunidades" com ponto em pulso lento (`loopEffect.opacity` 0.25, mirror, ~1,2 s); nome em estilo Display maior (criar estilo "Display vídeo", 120 px, Pixelify, ligaduras off) com `textEffect.tokenization="character"`, `trigger="onInView"`, entrada de baixo (`y` 24px, opacidade 0), stagger curto; cargo (estilo Cargo) e headline (Mono médio) com `appearEffect` (opacity 0 → 1, y 20px, atraso 0,6 s); foto à direita (≈620×780, mesma imagem da home, `fillImagePositionX="78%"`) com `appearEffect.enter.x="80"` e opacidade 0, transição spring suave.
- [ ] **Step 3: Cena 2, Carreira** (1920×1080, `elementId="carreira"`): sobretítulo "CARREIRA" + título "Experiência profissional" (text effect por palavra); linha do tempo vertical com `styleTransformEffect`/appear que a faz crescer de cima para baixo (scaleY ou máscara, `transformOriginY="0%"`); card Single Software com os dois cargos (Júnior → Pleno em destaque, períodos "mai/2024 a mai/2025" e "mai/2025 a out/2026") e card Impulse ("nov/2022 a set/2023"), entrando em sequência (`appearEffect` com atrasos 0,4 s e 0,9 s, y 32px, opacidade 0). Texto curto: só cargo, período e 1 linha por card.
- [ ] **Step 4: Verificar** — `applyChanges` limpo (corrigir todos os erros e warnings relevantes); screenshot de cada cena via `readProject` `{type:"screenshot", id:<cena>}`; abrir com Read e conferir legibilidade, alinhamento e que nada transborda.

### Task 2: Cenas 3 a 6 (projetos, passeio, contato, fechamento)

**Files:**
- Create: `$SP/build-v2-scenes.js`

**Interfaces:**
- Consumes: `state.v` da Task 1.
- Produces: `state.v.scenes.projetos | passeio | contato | fechamento`.

- [ ] **Step 1: Cena 3, Projetos** (`elementId="projetos"`): título "Projetos" (text effect por palavra); grade 3×2 com os 6 cards de front-end da vitrine (capa, nome, tags), entrada em cascata (`appearEffect.enter.stagger` ou atrasos 0,1 s crescentes, y 40px, opacidade 0).
- [ ] **Step 2: Cena 4, Passeio** (altura 3×1080, `elementId="passeio"`): três blocos de tela cheia, um para cada projeto (Bruno Finanças, CliniqAI, BarberShop): capa grande (~1400 px de largura) com `styleTransformEffect.trigger="onScrollTarget"` ou `parallaxEffect` que dá zoom de 1.0 → 1.08 durante a rolagem, nome (Título de seção) e uma linha de resumo com appear.
- [ ] **Step 3: Cena 5, Contato** (`elementId="contato"`): "Vamos conversar?" com text effect por palavra; 4 cards (E-mail `brunoa71240@gmail.com`, WhatsApp `(83) 98212-1351`, LinkedIn `linkedin.com/in/brunoandrade-386b331b6`, GitHub `github.com/Bruno-Andrade49`) com ícone Phosphor e entrada em sequência.
- [ ] **Step 4: Cena 6, Fechamento** (`elementId="fechamento"`): logo BA (quadrado vermelho com "BA" em Pixelify branco, ~280 px, sombra sólida) com appear scale 0.85 → 1; abaixo `portfolio-gameficado.vercel.app` (Mono médio) com appear atrasado.
- [ ] **Step 5: Verificar** — diagnósticos limpos; screenshot de cada cena; publicar com `framer.agent.publish` (`preview` → `confirm_publish`) e confirmar `curl` 200 em `https://numerous-hours-091337.framer.app/apresentacao` e que o HTML tem `noindex`.

### Task 3: Gravação e montagem do vídeo

**Files:**
- Create: `$SP/video-tools/record-apresentacao.cjs`
- Output: `C:/Users/Bruno/Downloads/Portfolio-Bruno-Andrade-apresentacao.mp4`

**Interfaces:**
- Consumes: URL publicada da Task 2, ids `abertura|carreira|projetos|passeio|contato|fechamento`.
- Produces: o MP4 final e `$SP/video-tools/sheet-apresentacao.jpg`.

- [ ] **Step 1:** Script grava três trechos com captura CDP (padrão de `record.cjs`): (a) página Framer, viewport 1920×1080, `colorScheme: "dark"`, da abertura ao contato: para cada cena, rolar suave até o `#id` (≈1,2 s easing), segurar o tempo do roteiro (abertura 6 s, carreira 10 s, projetos 5 s, passeio 7 s rolando continuamente pelos 3 blocos, contato 6 s); (b) jogo na Vercel `/jogo`: `waitUntil: "load"` + 8 s, Enter, 3× ArrowRight com 1,4 s, ~6 s no total; (c) cena de fechamento, 3 s. Antes de gravar, esperar todas as imagens carregadas (`img.complete && naturalWidth>0` e fundos via `document.fonts.ready` + 1,5 s).
- [ ] **Step 2:** Montar com ffmpeg: cada trecho em 30 fps CFR → `xfade=transition=pixelize:duration=0.8` entre contato e jogo, `xfade=fade:duration=0.5` entre jogo e fechamento; saída H.264 `-crf 18 -preset slow -pix_fmt yuv420p -movflags +faststart`.
- [ ] **Step 3: Verificar** — `ffmpeg -i` mostra 1920x1080, 30 fps e duração entre 35 e 45 s; `blackdetect=d=0.2:pix_th=0.05` não acusa trecho preto fora do previsto; folha de contato (`fps=1/2.5,scale=480:-1,tile=4x4`) aberta com Read mostra: nome animando, selo, carreira com os dois cards, grade de projetos, os 3 zooms, contato com e-mail e telefone, transição em pixels, jogo com o personagem, fechamento BA. Refazer o que estiver quebrado.

### Task 4: Limpeza

- [ ] **Step 1:** Marcar a página `/apresentacao` como `draft="true"` e republicar (`preview` → `confirm_publish`).
- [ ] **Step 2: Verificar** — `curl` em `/apresentacao` não responde 200; a home continua 200 com o mesmo título.
