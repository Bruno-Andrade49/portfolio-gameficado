# Vídeo de apresentação do portfólio

Data: 2026-10-21 · Status: roteiro aprovado pelo Bruno

## Intenção

Um vídeo para o LinkedIn que apresenta o portfólio de Bruno como projeto, para recrutadores e para a rede dele. Bruno está buscando trabalho, então quem assiste deve entender rápido quem ele é, por onde passou, o que constrói e como falar com ele. O jogo 3D entra no fim como surpresa, para o vídeo ser lembrado.

As animações seguem a lógica da aula "Framer animations overview" do Framer Academy: efeitos de texto (por letra ou palavra), entrada de camadas ao aparecer, revelação e transformação na rolagem. Devem ser fluidas, contidas e legíveis.

## Decidido pelo Bruno

- Publicação: LinkedIn, formato **horizontal 16:9**.
- Partes que o vídeo mostra: **abertura (hero), carreira, projetos e contato**.
- **Modo jogo 3D no final, como surpresa.**
- Roteiro (rascunho 1, aprovado com "perfeito"):
  1. **Abertura (0 a 6 s):** o nome surge letra por letra; o cargo sobe suave; o selo "Disponível para novas oportunidades" pisca; a foto desliza da direita.
  2. **Carreira (6 a 16 s):** a linha do tempo se desenha de cima para baixo; os cards da Single Software (com a promoção Júnior → Pleno) e da Impulse entram em sequência.
  3. **Projetos (16 a 28 s):** os cards entram em cascata; depois o vídeo passa por 3 projetos com zoom suave nas capas: Bruno Finanças, CliniqAI e BarberShop.
  4. **Contato (28 a 34 s):** "Vamos conversar?" surge palavra por palavra; os 4 canais (e-mail, WhatsApp, LinkedIn, GitHub) aparecem um após o outro.
  5. **Surpresa (34 a 40 s):** transição em pixels revela o modo jogo, com o personagem pulando entre fases; fecha com o logo BA e o link do portfólio.
- Identidade visual: a do site, no tema escuro (fundo #0f0d0e, vermelho #c8322b/#f0645a, Pixelify Sans nos títulos, Geist no texto, cards com borda de 2 px e sombra sólida).

## Decisões minhas (o Bruno pode mudar)

- **Como é feito:** uma página dedicada no projeto do Framer "Numerous Hours" (`/apresentacao`), fora da navegação e com `noIndex`, com cenas de tela cheia em 1920×1080 animadas por efeitos nativos do Framer (text effects, appear effects, scroll transforms). A página é publicada e gravada rolando sozinha com Playwright (captura de quadros via CDP, como nos vídeos anteriores); o trecho do jogo é gravado do site da Vercel; os trechos são unidos com ffmpeg num MP4.
- **Duração:** cerca de 40 s (aceita de 35 a 45 s).
- **Sem áudio** (LinkedIn toca sem som no feed) e **sem legendas extras**: o texto das cenas conta a história.
- **Fechamento:** logo BA (o mesmo da og-image) e o texto `portfolio-gameficado.vercel.app`.
- **Conteúdo:** os mesmos dados do site (`src/data`), incluindo a Single encerrada em out/2026 e o selo de disponível.
- **Saída:** `Downloads/Portfolio-Bruno-Andrade-apresentacao.mp4`, 1920×1080, 30 fps, H.264.

## Respostas da revisão

- **Contato (Bruno):** o vídeo mostra e-mail e telefone por extenso, como no site.
- **Publicação (minha decisão):** a página `/apresentacao` é criada no projeto do Framer e publicada em produção (`numerous-hours-091337.framer.app/apresentacao`) só para a gravação, com `noIndex` e fora da navegação. O projeto só contém a home criada por mim, então não há edição pendente de outra pessoa indo ao ar. Depois da gravação a página vira rascunho (`draft="true"`) e o site é republicado, tirando a URL do ar.
- **Base visual (resposta):** a home do Framer já tem hero, linha do tempo, cards de projeto e canais de contato construídos com os tokens e estilos de texto do projeto (Fundo, Superfície, Linha, Texto, Destaque; Display, Título de seção, Título de card etc.). As cenas reaproveitam esses tokens e estilos e podem duplicar nós da home (`DUPE`).
- **Imagens e fontes (resposta):** Pixelify Sans, Geist e Geist Mono já estão no projeto. Foto, capas e prints usam as mesmas URLs da home (servidas por `portfolio-gameficado.vercel.app`). A gravação só começa depois de todas as imagens carregadas.
- **Cena de projetos (minha decisão):** a cascata mostra os 6 projetos de front-end da vitrine (Bruno Finanças, CliniqAI, Conecta, BarberShop, DT Money, Portfólio v2), com nome e tags como nos cards do site. O passeio dá zoom nas capas de Bruno Finanças, CliniqAI e BarberShop, cada uma com o nome e uma linha de resumo.
- **Jogo (minha decisão):** gravado do site da Vercel com teclado roteirizado (Enter na tela de título, setas para andar), Chromium headless com SwiftShader, que já funcionou nos vídeos anteriores. A transição em pixels é feita no ffmpeg (dissolve de blocos, `xfade=pixelize`) entre o fim da cena de contato e o clipe do jogo. O fechamento com logo BA e link é uma cena final da página do Framer, unida depois do jogo.
- **Selo "Disponível" (minha decisão):** pulso lento de opacidade, sem piscar forte.
- **Captura (minha decisão):** quadros pelo CDP com timestamp real, montados em 30 fps no ffmpeg, como nos vídeos anteriores. A rolagem é programada por cena (rolar, esperar a animação terminar, segurar), e não contínua, para as animações não dependerem da taxa de quadros.

## Metas

- Animações fluidas, sem trancos, sem quadros em branco, sem imagens carregando no meio da cena.
- Texto sempre legível no tamanho do feed (títulos grandes, pouco texto por cena).
- Cada cena dura o suficiente para ler o que importa.

## Não-metas

- Não substitui nem altera a home do site no Framer ou na Vercel.
- Sem narração, música ou legendas.
- Não é versão vertical.

## Antimetas (falha mesmo funcionando)

- Parecer um gravador de tela comum, ou seja, uma rolagem de página sem coreografia.
- Animações exageradas que atrapalham a leitura (rotação, bounce forte, blur longo).
- Mostrar informação desatualizada (Single como emprego atual) ou projetos fora da vitrine.

## Restrições

- Framer manipulado só pela CLI `@framer/agent` (sessão 1 do projeto `qdFZQLXbmYqixCKG8bQS`), seguindo os guias do skill `framer`.
- A página `/apresentacao` não pode aparecer na navegação nem no Google.
- Bruno faz commits e push; nada é commitado por mim.
- Sem comentários de código fora de `src/data` e sem travessões em textos visíveis (regras do Bruno).

## Deixado para quem constrói

- Valores exatos de transição (springs/tweens), atrasos e stagger dentro do que a cena pede.
- Tipo exato da transição em pixels para o jogo (máscara, blocos ou mosaico), desde que curta e legível.
- Ritmo exato da rolagem automática e onde ancorar cada cena.
