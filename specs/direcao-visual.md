# BookWorm — Direção Visual

> Documento **vinculante** de identidade visual. Vale para toda tela, todo mockup e todo componente do produto.
> **A camada operacional dele é [`design-system.md`](design-system.md)**: onde este arquivo decide *por quê*, aquele decide *como* — tokens nomeados, componentes, estados, acessibilidade, movimento, navegação e a tradução para React Native. Onde os dois divergirem, manda este.
> Ponto de entrada das specs: [`00-overview.md`](00-overview.md). Este arquivo é o par estético do que [`glossario.md`](glossario.md) é para o vocabulário: uma referência transversal, não uma spec de módulo.

---

## 1. A decisão

**A estética "Papel" é o pilar de design do BookWorm.**

Três direções foram prototipadas na tela de leitura e comparadas em [`../mockups/comparativo.html`](../mockups/comparativo.html): **Papel**, **Instrumento** e **Noturno**. Papel e Noturno avançaram para uma segunda rodada, aplicada a 7 telas do MVP cada. **Papel venceu.**

| Direção | Estado |
|---|---|
| **Papel** | **Escolhida.** Pilar de design do produto |
| Noturno | Descartada como direção. Quatro telas dela são **herdadas** por Papel — ver §6 |
| Instrumento | Descartada na primeira rodada |

**Sobre Papel assenta-se a direção de interface _A Escrivaninha_**, escolhida em 17/11/2026 numa terceira rodada: a tela inicial é a mesa vista de cima, e cada função é um objeto pousado nela. Papel decide como as coisas parecem; a Escrivaninha decide como elas se organizam e como se navega. Ver §9.

### Por que Papel

A tese de Papel é *"o livro como objeto, não como aplicativo"*: o app é um conjunto de objetos de papelaria sobre uma mesa verde-escura — fichas de fichário, herbário, carimbos, etiquetas datilografadas, marginália a lápis.

Isso não é preferência de gosto; é o que casa com três princípios já vinculantes de [`00-overview.md`](00-overview.md) §2:

- **P3 — profundidade acima de velocidade.** Uma estética de papel e tipografia desacelera por construção. Ela não sabe parecer um painel de métricas em tempo real, e isso é uma vantagem.
- **P6 — estética é funcionalidade.** O objeto-livro é o que a persona valoriza (§2.3: "valoriza design, organização e a beleza do objeto-livro"). Papel é a tradução literal disso.
- **P7 — o alvo é quem parou de ler.** Papel não parece um app de produtividade. Para quem largou o livro por cansaço de tela, essa distância é o argumento.

### O custo assumido

O rodapé de [`../mockups/comparativo.html`](../mockups/comparativo.html) registra que **Papel exige produção visual real**, ao contrário de Instrumento, que era quase todo CSS. Isso é aceito conscientemente, e reforça `mvp.md` R-2: a arte e a camada de juice **são o produto, não o acabamento**.

---

## 2. A identidade é verde

**Decisão:** o verde é a cor de identidade do BookWorm. O oxblood (`#8e2f26`) usado nos mockups aprovados como acento — carimbos, botão primário, estado selecionado, marcador de "hoje" — **é substituído por verde**.

O motivo é de coerência semântica, não de estética isolada: a ofensiva é um **jardim**, a moeda são **Sementes**, a quebra de hábito é **dormência** e o acervo é um **herbário**. Toda a metáfora do produto é botânica. Um acento vermelho luta contra ela.

O `--mesa: #1e2320` — o pano verde-escuro que já era o fundo de tudo — deixa de ser um detalhe cenográfico e passa a ser **a base da identidade**.

### Substituição canônica

| Papel | De | Para | Nome |
|---|---|---|---|
| Acento primário | `--oxblood` `#8e2f26` | `--verde-tinta` **`#2f5d3a`** | verde-garrafa, tinta de carimbo |
| Todos os alfas do acento | `rgba(142,47,38,α)` | `rgba(47,93,58,α)` | mesmos α, troca mecânica |
| Carimbo, tom claro | `rgba(196,84,68,.72)` | `rgba(84,140,96,.72)` | |
| Carimbo, tom médio | `rgba(176,72,58,.55)` | `rgba(72,124,86,.55)` | |

`#2f5d3a` foi escolhido por **equivalência de peso óptico**, não por aparência isolada: sobre o papel `#f3ead9` ele rende contraste **6,4:1**, contra **6,8:1** do oxblood que substitui. Sobre papel, portanto, a troca não altera hierarquia, legibilidade nem acessibilidade de nenhuma tela existente.

### A exceção: o que toca a mesa

A troca é mecânica **enquanto o acento estiver sobre papel**. Não é, para o que fica sobre o `--mesa`.

Em luminância os dois acentos são equivalentes contra a mesa (oxblood 1,96:1, verde 2,09:1) — nenhum dos dois jamais serviu como texto ali. Mas o oxblood se separava do verde-escuro **por matiz**, e o verde não se separa. Elementos decorativos que apareciam contra a mesa por contraste de cor, e não de claro/escuro, somem na migração.

O caso concreto é a **fita de marcador** — hoje `linear-gradient(90deg, #6f231d, #9c352b 38%, #7d271f)`. Traduzida ao pé da letra para verde, ela se dissolve no pano da mesa.

Regra que decorre disso: **o verde-tinta vive sobre papel.** O que precisa se destacar contra a mesa usa `--ambar` (1,45:1 sobre papel, mas alto contra a mesa) ou um creme claro. A fita de marcador é o primeiro item a redesenhar, não a reconverter.

### O que NÃO vira verde

- **`--ambar` `#e6c15c`** permanece. Âmbar é o complementar do verde e lê como luz e mel; é o que impede a paleta de virar monocromática.
- **Os 4 pigmentos de grifo** — `--pig-ambar`, `--pig-oliva`, `--pig-tinta`, `--pig-carmim` — permanecem intactos, **inclusive o carmim rosado**. Eles não são cor de marca: são **ferramenta da leitora**, equivalentes a quatro marca-textos numa mesa. Reduzi-los à identidade da marca tiraria da pessoa a única escolha cromática que ela tem no produto.

Essa distinção é a regra: **verde é a marca; os pigmentos são da leitora.**

**A dormência é a única exceção de estado.** Desde a adoção da Escrivaninha (§9.5), o jardim em dormência sai do verde e vira **cianotipia**, o fotograma azul-da-prússia do herbário. A exceção vale só para esse estado e não autoriza azul em nenhuma outra superfície.

---

## 3. Tokens canônicos

Fonte: [`../mockups/leitor-papel.html`](../mockups/leitor-papel.html), com a substituição de §2 aplicada. Todo CSS escopado sob `.mk-papel`.

```css
/* tintas e papéis */
--tinta:        #241f19;
--tinta-70:     rgba(36,31,25,.72);
--tinta-50:     rgba(36,31,25,.52);
--tinta-32:     rgba(36,31,25,.34);
--tinta-16:     rgba(36,31,25,.16);
--papel:        #f3ead9;
--papel-fundo:  #efe3ce;
--grafite:      #6f6858;

/* acento — a identidade */
--verde-tinta:  #2f5d3a;     /* substitui --oxblood */
--ambar:        #e6c15c;
--mesa:         #1e2320;     /* pano da mesa: fundo de toda a página */

/* 4 pigmentos de grifo — ferramenta da leitora, não da marca */
--pig-ambar:  #e7c25e;
--pig-oliva:  #a8b07a;
--pig-tinta:  #93a9c0;
--pig-carmim: #d79aa2;

/* tipografia — as quatro vozes da marca (ver §3.1) */
--serif:    'Spectral', 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif;
--garamond: 'EB Garamond', 'Spectral', Garamond, Georgia, serif;
--mono:     'Courier Prime', 'Courier New', Courier, monospace;
--lapis:    'Caveat', 'Segoe Script', 'Bradley Hand', cursive;

/* faces oferecidas à leitora no painel — NÃO são vozes da marca (ver §3.3) */
--leit-sans:     'Public Sans', 'Segoe UI', Arial, sans-serif;
--leit-acessivel:'Atkinson Hyperlegible', Arial, sans-serif;
```

---

### 3.1 Sistema tipográfico: **Quatro Vozes**

Escolhido em 22/08/2026, após comparação de três sistemas aplicados às mesmas oito situações e ao mesmo texto-espécime. Os descartados ficam como histórico: [`tipografia-duas-vozes.html`](../mockups/tipografia-duas-vozes.html) (superfamília com eixo óptico + sans com versalete real) e [`tipografia-uma-voz.html`](../mockups/tipografia-uma-voz.html) (uma única superfamília faz tudo). A referência viva do sistema adotado é [`tipografia-quatro-vozes.html`](../mockups/tipografia-quatro-vozes.html).

**Cada função tem sua própria face:**

| Voz | Face | Domínio |
|---|---|---|
| Conteúdo e display | **Spectral** | corpo de leitura, títulos, números de celebração, dado tabular, microcopy |
| Citação e peça editorial | **EB Garamond** | citação compartilhável, carta editorial |
| Chrome | **Courier Prime** | rótulos, kickers, carimbos, etiquetas datilografadas |
| Manuscrito | **Caveat** | marginália, etiqueta de herbário, número a lápis |

Antes desta decisão as quatro faces eram **herdadas, não escolhidas** — apareceram no primeiro mockup do leitor e subiram a documento vinculante junto com a direção Papel, sem nunca terem sido postas contra alternativas. Agora foram, e venceram.

### 3.2 A escala — vinculante

Nenhum valor abaixo é sugestão. Mockup novo herda esta tabela; onde ela e um mockup antigo divergirem, **manda a tabela**.

| Uso | Voz | Corpo | Peso | Entrelinha | Tracking | Recursos |
|---|---|---|---|---|---|---|
| Corpo de leitura | Spectral | 16px | 400 | 27px | 0 | hifenização, justificado |
| Corpo, extremo pequeno | Spectral | 12px | 400 | 20px | 0 | idem |
| Corpo, extremo grande | Spectral | 20px | 400 | 34px | 0 | idem |
| Capitular | Spectral | 64px | 500 | display | 0 | — |
| Versalete de abertura | Spectral | 16px | 400 | 27px | .055em | `font-variant: small-caps` |
| Título de capítulo | Spectral | 27px | 300 itálico | 32px | .01em | itálico real |
| Número de celebração | Spectral | 96px | 600 | display | 0 | `tabular-nums` |
| Dado tabular | Spectral | 22px | 600 | 27px | 0 | `tabular-nums`, célula de largura fixa |
| Verbete de dicionário | Spectral | 26px | 600 | 32px | .01em | — |
| Microcopy (frase única) | Spectral | 17px | 300 itálico | 24px | 0 | itálico real |
| Citação compartilhável | EB Garamond | 23px | 400 itálico | 36px | 0 | itálico real |
| Citação, variante curta | EB Garamond | 19px | 400 itálico | 30px | 0 | itálico real |
| Carta editorial | EB Garamond | 17px | 400 itálico | 27px | 0 | itálico real; pauta = passo 27px |
| Kicker micro | Courier Prime | 7,5px | 400 | 12px | .20em | uppercase |
| Kicker padrão | Courier Prime | 8,5px | 700 | 13px | .26em | uppercase |
| Kicker de abertura / carimbo | Courier Prime | 10,5px | 700 | 16px | .34em | uppercase |
| Marginália | Caveat | 16px | 400 | 18px | 0 | `rotate(-3.5°)` |
| Etiqueta manuscrita | Caveat | 22px | 600 | 24px | .01em | `rotate(-1.6°)` |
| Manuscrito de destaque | Caveat | 34px | 600 | 36px | .01em | — |

**Entrelinha sempre em pixel inteiro**, nunca em múltiplo fracionário — exigência da regra 11 (§4.1): pauta e `line-height` precisam ser o mesmo número inteiro.

**O que esta tabela corrigiu.** A escala nunca havia sido formalizada e os mockups divergiam entre si:

- **Entrelinha do corpo:** 1.5 / 1.6 / 1.68 conforme o arquivo → **27px** fixos (o inteiro mais próximo de 16 × 1.68).
- **Corpo em Spectral:** 14 / 15 / 17 / 17,5px conforme o arquivo → **16px** único; 12 e 20px existem só como extremos do controle de corpo.
- **Kickers:** doze combinações de corpo e tracking (5,4 a 12px, .04 a .30em) → **três**. O piso real é 7,5px: abaixo disso o traço de Courier Prime perde a máquina de escrever e vira ruído — os 6,2px vistos em mockup foram **descartados, não arredondados**.
- **Carta editorial:** pauta de fichário de passo 20px, alheia ao texto → passo **27px**, a mesma entrelinha do corpo.

A faixa antiga de kickers declarada aqui — "7,5–9,5px com tracking .18–.38em" — fica **revogada** pelos três valores da tabela.

### 3.3 As faces oferecidas à leitora

`RN-02.16d` torna a família de fonte um dos controles obrigatórios do painel de leitura, mas nenhuma regra dizia **quais** famílias. O catálogo passa a ser fixado em `RN-02.16g` ([`02-biblioteca-e-leitor.md`](02-biblioteca-e-leitor.md)).

Estas faces são **decisão da leitora sobre o próprio texto, não vozes da marca** — não se usa `--leit-sans` nem `--leit-acessivel` em nenhuma superfície de produto fora do corpo da obra.

| Face | Corpo | Entrelinha | Papel no catálogo |
|---|---|---|---|
| **Spectral** | 16px | 27px | padrão |
| **EB Garamond** | 17px | 27px | old-style alternativa |
| **Public Sans** | 15,5px | 26px | sans — obrigatória |
| **Atkinson Hyperlegible** | 17px | 28px | alta legibilidade — obrigatória |
| **Courier Prime** | 13,5px | 24px | monoespaço |

### 3.4 Limites conhecidos do sistema

Registrados porque foram medidos, não supostos:

- **O chrome é uma voz só.** A prancha de rótulos do sistema adotado é inteiramente Courier Prime: as outras três vozes não aparecem onde deveriam contrastar. "Quatro vozes" descreve alternância **entre telas**, não contraste dentro de uma. É uma tese mais modesta do que o nome sugere, e depende de as situações nunca colidirem na mesma superfície.
- **O versalete de Spectral é sintético.** `font-variant: small-caps` sem face de versalete verdadeira. Aceito; se algum dia ficar visível demais, a saída é Spectral SC, não trocar a voz.
- **A citação isolada funciona; dentro da prosa, não.** Ver `Q-DV.10`.

---

## 4. Assinatura mecânica — regras vinculantes

Estas não são sugestões de estilo. São o que faz uma tela nova pertencer ao mesmo produto.

1. **Quase nenhum `border-radius`.** Onde houver, é irregular: `border-radius: 4px 7px 5px 8px / 6px 4px 7px 5px`.
2. **Rotações de imperfeição** em quase tudo — rótulos `-0.7°`, fita crepe `-2.4°`, plaqueta `-0.5°`, carimbo `-9°`, marginália `-3.5°`. Alternar sinais para não virar padrão.
3. **Grão de papel 7×7px** em toda superfície de papel: `radial-gradient(rgba(96,74,46,.075) .5px, transparent .6px)` com `background-size: 7px 7px`.
4. **Bordas sempre `1px solid rgba(124,98,58,.28–.45)`** — tinta marrom translúcida. **Nunca cinza, nunca preto.**
5. **Sombras marrom-quentes**, `rgba(48,32,16,.22–.34)`. **Nunca preto neutro.**
6. **Grifos** com `mix-blend-mode: multiply` e `box-decoration-break: clone`.
7. **Estado selecionado universal:** borda `rgba(47,93,58,.7)` (verde-tinta) + fundo âmbar 16%.
8. **Botão de papel:** relevo sólido de 2px, sem gradiente.
9. **Métrica é tipografia, nunca gráfico de biblioteca de charts.** Sem donuts, sem barras genéricas, sem sparklines de pacote. Réguas desenhadas, tabelas compostas como índice de livro, números grandes em Spectral. Ver `Q-DV.1`.
10. **Dormência é bonita.** `mvp.md` §9: *"uma dormência feia pune; uma dormência linda convida"*. O estado de ausência recebe o mesmo investimento de arte que o estado ativo.
11. **Pauta obriga grade.** Papel pautado só existe se o conteúdo assentar na pauta. Ou tudo orna, ou a folha perde as linhas e fica só com a textura. Ver §4.1 — **é a regra hoje mais violada do repositório.**

### 4.1 A pauta e a grade de base

Linha de pauta não é textura: é **grade**. No momento em que uma folha ganha linhas, ela promete que o conteúdo se apoia nelas — e o olho cobra essa promessa mesmo quando a pessoa não sabe nomear o que está errado. Texto que flutua meio milímetro acima da pauta, e depois um pouco mais na linha seguinte, lê como impressão desalinhada. É o defeito que mais rápido faz um objeto de papel parecer falso.

**A aritmética é simples e não admite aproximação:**

- O **passo da pauta** e o **`line-height`** do texto que corre sobre ela precisam ser o mesmo número inteiro de pixels — ou múltiplos inteiros um do outro. Passo 26px com entrelinha 26.88px acumula quase um pixel de deriva por linha, e some da pauta em vinte linhas.
- As **linhas de base** precisam cair sobre as linhas da pauta, não entre elas. Na página impressa o texto **assenta sobre** o traço; o ajuste é de `background-position-y`, não de tentativa e erro no `padding`.
- **`padding-top` e margens** de quem corre sobre a pauta precisam ser múltiplos do passo, sob pena de jogar todo o bloco fora do registro.

**Três saídas, e só três.** Diante de um elemento que não assenta na pauta:

| Saída | Quando | Como |
|---|---|---|
| **Alinhar** | o conteúdo é texto corrido de uma entrelinha só | passo = entrelinha, linhas de base sobre os traços |
| **Interromper** | o elemento é um objeto pousado na folha — carimbo, plaqueta, ficha, botão | ele é **opaco** e esconde a pauta por baixo, como um objeto real sobre uma página real. A pauta não atravessa o objeto |
| **Remover** | o conteúdo é heterogêneo — números grandes, chips, linhas de tamanhos diferentes | a folha fica só com o grão de papel 7×7px. **Esta é a saída padrão em caso de dúvida** |

A saída **interromper** é a que mais serve à tese de Papel: numa página de verdade, o que você apoia sobre ela tapa as linhas. Um carimbo com pauta atravessando por cima denuncia que nada ali é físico.

**O princípio generaliza.** Qualquer fundo de ritmo regular — pauta, quadriculado, hachura — entra em conflito com texto que não compartilhe esse ritmo. O grão de 7×7px está fora disso: é textura fina o bastante para não criar expectativa de alinhamento.

**Onde a regra está violada hoje** — as duas únicas superfícies pautadas do repositório, ambas fora de registro:

| Onde | Problema |
|---|---|
| `.p-ficha` em [`../mockups/leitor-papel.html`](../mockups/leitor-papel.html) | passo de 26px sem relação com as entrelinhas do conteúdo; a pauta atravessa a cabeça da ficha e os controles |
| `.mw-ficha-w` em [`../mockups/widgets-story.html`](../mockups/widgets-story.html) | passo de 20px contra números em Spectral 19px e um carimbo circular de 40px que corta duas linhas |

Correção em **AJ-9**.

---

## 5. Estado da prototipagem

| Peça | Arquivo | Cobre |
|---|---|---|
| Leitor, 4 estados | [`../mockups/leitor-papel.html`](../mockups/leitor-papel.html) | leitura · controles revelados · painel de tipografia e luz (`RN-02.16d`) · seleção e dicionário |
| 7 telas do MVP | [`../mockups/telas-papel.html`](../mockups/telas-papel.html) | jardim (ativo e dormência) · resumo de sessão + Ghost Reader · biblioteca · onboarding 1 e 2 · caderno de destaques · meu desempenho · fechamento semanal |
| Widgets de story | [`../mockups/widgets-story.html`](../mockups/widgets-story.html) | 13 widgets compartilháveis em quatro famílias: adesivos sobre foto, cards cheios 9:16, o dado como forma, citação. Seis materiais de papel e tinta |
| Sistema tipográfico | [`../mockups/tipografia-quatro-vozes.html`](../mockups/tipografia-quatro-vozes.html) | as 8 situações tipográficas do produto · a escala de §3.2 · o painel de faces da leitora · prova de estresse a 12 e 20pt |
| **Direção de interface — A Escrivaninha** | [`../mockups/ideacao/direcao-b-escrivaninha.html`](../mockups/ideacao/direcao-b-escrivaninha.html) | as 7 telas na direção adotada: leitura + painel · a mesa (inicial) · jardim vivo e em dormência · meu desempenho · importar · estante e gaveta · sessão finalizada. Ver §9 |
| Rodada de ideação, direções descartadas | [`../mockups/ideacao/direcao-a-caderno-de-campo.html`](../mockups/ideacao/direcao-a-caderno-de-campo.html) · [`../mockups/ideacao/direcao-c-edicao-impressa.html`](../mockups/ideacao/direcao-c-edicao-impressa.html) · vitrine [`../mockups/ideacao/index.html`](../mockups/ideacao/index.html) | as mesmas 7 telas nas direções A e C, e a folha comparativa — ver §9.1 e §9.6 |
| Referência descartada | [`../mockups/telas-noturno.html`](../mockups/telas-noturno.html) | fonte das 4 telas a herdar — ver §6 |
| Referências descartadas | [`../mockups/tipografia-duas-vozes.html`](../mockups/tipografia-duas-vozes.html) · [`../mockups/tipografia-uma-voz.html`](../mockups/tipografia-uma-voz.html) | os dois sistemas tipográficos perdedores — ver §3.1 |

**A referência viva mudou.** Desde a criação de [`design-system.md`](design-system.md), quem manda é o catálogo [`../mockups/design-system.html`](../mockups/design-system.html). As peças abaixo passam a ser **evidência histórica**, em débito declarado — `RN-DS.19`.

Os widgets de story já nascem com `--verde-tinta`. As demais peças ainda usam o oxblood: a migração (§2, **AJ-1**) é o primeiro item do backlog.

O mockup do sistema tipográfico é a única peça que já nasce com a escala de §3.2 aplicada. **Todas as demais precedem a escala e divergem dela** — ver **AJ-11**.

---

## 6. Backlog de ajustes

Decidido, ainda não executado. Cada item é uma correção nomeada para a próxima rodada de mockups.

| # | Ajuste | Onde | Origem |
|---|---|---|---|
| **AJ-1** | **Migrar o acento de oxblood para `--verde-tinta`.** Troca mecânica de `#8e2f26` e de todos os `rgba(142,47,38,α)`, mais os dois tons de carimbo. **Exceção:** o que aparece sobre o `--mesa` — a fita de marcador à frente — precisa ser **redesenhada**, não reconvertida | `leitor-papel.html`, `telas-papel.html` | §2 |
| **AJ-2** | **Exibir as estatísticas da leitura já na tela de vitória do onboarding** (passo 2), em vez de só a celebração. O objetivo é ensinar o vocabulário de métrica — tempo ativo, páginas canônicas, Leitura Consciente — no momento em que a pessoa acabou de vivê-lo | Onboarding passo 2 | `RN-01.5b`, `RN-01.5c` |
| **AJ-3** | **Repensar a seleção de obra no caderno de destaques.** O filtro atual é um trilho de abas por obra: funciona com 4 livros, quebra com 40. Precisa de um padrão que escale — busca, agrupamento, ou entrada pela obra em vez de filtro sobre a lista | Caderno de destaques | Ver `Q-DV.2` |
| **AJ-4** | **Herdar 4 telas de Noturno para Papel:** mapa de constância · celebração de marco · meta diária · notificação na tela de bloqueio. Traduzir a solução, não copiar a forma — ver a nota abaixo | Novas telas | §6.1 |
| **AJ-5** | **Desenhar o feed e o menu de navegação global.** Nenhum dos dois existe em mockup, e a navegação global não está especificada em módulo nenhum. Ver `Q-DV.3` e a ressalva de escopo abaixo | Novas telas | Pedido direto |
| ~~**AJ-6**~~ | **Concluído.** Primeira rodada de widgets de story, prototipada em [`../mockups/widgets-story.html`](../mockups/widgets-story.html) e revisada. Catálogo aprovado em `RN-08.33`; vereditos de desenho em §6.4 | `mockups/widgets-story.html` | Pedido direto |
| **AJ-7** | **Segunda rodada de widgets.** Três frentes: **(a)** redesenhar o traço da sessão, em card cheio e adesivo (`Q-DV.7`); **(b)** recompor jornada da obra, fechamento semanal e marco de ofensiva sob `RN-08.35`, com o repertório de §6.4 (`Q-DV.9`); **(c)** desenhar o resumo de sessão nas duas formas e a interface de escolha de destaque (`RN-08.6a`). Peças aprovadas sem ressalva não voltam à prancha | Nova rodada | §6.4 |
| **AJ-8** | **Encontrar a representação do progresso da obra.** O dado segue compartilhável (`RN-08.36`); a espessura do corte foi reprovada e não há substituto | Novo widget | `Q-DV.8` |
| **AJ-9** | **Pôr as superfícies pautadas em registro.** As duas que existem estão fora: `.p-ficha` (passo 26px) e `.mw-ficha-w` (passo 20px). Para cada uma, escolher entre alinhar, interromper ou remover — §4.1. Vale também como varredura preventiva: nenhuma superfície nova ganha pauta sem grade | `leitor-papel.html`, `widgets-story.html` | §4.1 |
| **AJ-10** | **Separar Biblioteca e Estante na tela de biblioteca.** O mockup mostra obras concluídas junto das em leitura; `RN-02.6a` agora manda a concluída para a Estante e deixa a Biblioteca só com o backlog. Some a aba de concluídos; a Estante precisa de tela própria, que ainda não existe em mockup nenhum | `telas-papel.html` | `RN-02.6a` |
| **AJ-11** | **Aplicar a escala de §3.2 aos mockups existentes.** Todos precedem a escala e divergem dela: corpo em Spectral a 14 / 15 / 17 / 17,5px onde a escala fixa 16px, entrelinhas em múltiplo fracionário onde a regra 11 exige pixel inteiro, e doze combinações de kicker onde a escala admite três — inclusive valores abaixo do piso de 7,5px, que não se arredondam, se descartam. Passa a valer também como varredura preventiva: mockup novo herda a tabela, não o arquivo vizinho | `leitor-papel.html`, `telas-papel.html`, `widgets-story.html` | §3.2 |
| **AJ-13** | **Migrar as três peças para o catálogo:** tokens de superfície (`--sup-*`), prefixo único `bw-`, escala tônica de espaçamento e as seis rotações nomeadas. Absorve e amplia `AJ-11`, que tratava só da tipografia. O levantamento mediu o tamanho da dívida: 51 sombras distintas, 49 valores de espaçamento, 54 rotações | `leitor-papel.html`, `telas-papel.html`, `widgets-story.html` | `design-system.md` §12 |
| **AJ-14** | **Verificar o Anexo A num app RN Android mínimo** e produzir o PNG 7×7 tileável do grão. Seis das treze linhas da tradução são hipótese, e é a pergunta de maior consequência do design system: quanto da assinatura sobrevive no Android | Novo | `Q-DS.5` |
| **AJ-12** | **Trocar as faces do painel de leitura pelo catálogo de `RN-02.16g`.** O painel do mockup oferece Spectral, Garamond e monoespaço — duas old-style quase equivalentes e uma curiosidade, sem sans e sem face de alta legibilidade. Entram Public Sans e Atkinson Hyperlegible | `leitor-papel.html` | `RN-02.16g` |
| **AJ-15** | **Levar a Escrivaninha ao catálogo `design-system.html`.** O catálogo ainda descreve a navegação por abas de fichário. Entram a mesa como tela inicial, a faixa de feltro de retorno, a sombra com fonte de luz (`RN-DV.7`), a luminária tingida pela temperatura (`RN-DV.6`), o marcador de sessão, a cianotipia como superfície de estado e a contagem a lápis. Sai `bw-abas-fichario`. Até lá, **para navegação e tela inicial, a referência é [`../mockups/ideacao/direcao-b-escrivaninha.html`](../mockups/ideacao/direcao-b-escrivaninha.html), não o catálogo** |

### 6.1 Nota sobre AJ-4 — traduzir, não copiar

As quatro telas de Noturno resolvem problemas reais, mas resolvem-nos **com luz**, que é o material daquela direção. Papel não tem luz; tem tinta, carimbo e relevo. A herança é do *problema resolvido*, não da forma:

| Tela | O que Noturno resolveu | Como Papel precisa resolver |
|---|---|---|
| Mapa de constância | Intensidade como brilho, evitando o heat map verde-vermelho de engenharia | Densidade de tinta ou pressão de carimbo — quanto mais constante, mais saturada a marca no papel |
| Celebração de marco | Raios de luz, numeral tomando a tela | Selo em relevo, lacre, gravura — o vocabulário de diploma e ex-libris |
| Meta diária | Folha que declara "grátis, sempre" de saída | Mesma promessa, em ficha de fichário |
| Notificação | Convite, nunca aviso de perda | Idem — o teste aqui é de copy, e o resultado de Noturno é reaproveitável quase inteiro |

### 6.2 Ressalva de escopo sobre AJ-5

O **feed de pílulas literárias é Fase 2** em [`mvp.md`](mvp.md) §6, e depende de autores publicando (`Q-05.3` registra que sem eles ele nasce vazio). Desenhá-lo agora é exploração de identidade visual e **não altera o corte do MVP** — o feed continua fora da primeira versão. Registrado aqui para que o mockup não seja lido depois como promessa de escopo.

O **menu de navegação**, ao contrário, é MVP e é uma **lacuna real da especificação**: nenhum módulo define a estrutura de navegação global do app. Ver `Q-DV.3`.

---

### 6.3 O que os widgets de story trouxeram para `08`

**Revisado.** As três pendências levantadas na prototipagem foram decididas — as duas primeiras resolvidas, a terceira sem resposta possível. As regras vivem em [`08-social-sharing.md`](08-social-sharing.md) §5.7; aqui fica o que muda no **desenho**.

**1. O adesivo sobre foto não existe na especificação.** Varredura em todo `specs/`: nenhuma regra menciona fundo transparente, sticker, overlay sobre foto do usuário, ou qualquer formato que não seja um retângulo cheio. `RN-08.23` exporta PNG 1080×1920, e ali "PNG" é formato de arquivo, não canal alfa. O formato colide com três regras vigentes:

| Regra | Colisão |
|---|---|
| `RN-08.13` | a marca é não removível — num adesivo ela precisa sobreviver sobre qualquer fundo, sem a superfície de papel que hoje a sustenta |
| `RN-08.9` | "um tema define paleta, tipografia, tratamento da capa, **textura de fundo** e estilo dos numerais" — num adesivo a textura de fundo deixa de existir |
| `RN-08.22` | as proporções são fixas (9:16, 1:1, 4:5); o adesivo tem dimensão livre |

**Resolvido:** `RN-08.22a` estabelece o adesivo como formato de primeira classe, com PNG de canal alfa e dimensão livre, e trata as três colisões uma a uma. A razão registrada é de comportamento: o card cheio substitui a foto da pessoa, o adesivo a acompanha — e quem posta quer mostrar o próprio momento. `Q-08.5` (integração com APIs de rede social) segue aberta e é o que separaria um sticker nativo de uma imagem entregue à folha de compartilhamento.

**2. `blocos_visiveis` e `RN-03.22b` discordavam.** A entidade `PreferenciasCard` tinha cinco chaves e nenhuma para **estilo de leitura**, que `RN-03.22b` manda caber no card. **Resolvido:** o modelo ganhou a chave `estilo`, mais o campo `destaque`, que sustenta a métrica de manchete escolhível de `RN-08.6a`.

**3. `Q-08.6` não tem como ser respondida com o material do repositório.** Ela pergunta se o exemplo visual de widget do rascunho é direção estética a seguir. O exemplo é uma referência de imagem quebrada — `![][image1]` em [`../BookWorm.md`](../BookWorm.md) L41 — e a imagem não está versionada. Ou o arquivo original aparece, ou a questão deveria ser aposentada em vez de seguir aberta indefinidamente.

### 6.4 Vereditos de desenho dos widgets

O catálogo do produto é `RN-08.33`. Aqui fica **o que o desenho precisa fazer** com cada peça na próxima rodada.

| Peça | Veredito de desenho |
|---|---|
| **Carimbo de sessão** | Mantém como está. Serve de referência de acabamento para as demais |
| **Ficha de empréstimo** | Mantém |
| **Número a lápis** | Mantém |
| **Citação grifada** | **Mantém sem alteração.** É a peça mais bem resolvida do conjunto e passa a ser a régua de qualidade do catálogo |
| **Mapa de constância** | Mantém |
| **Resumo de sessão** | **Peça nova em duas formas** — card cheio e adesivo, mesmo dado. O card cheio herda o Ex-líbris, redesenhado sob `RN-08.35` |
| **Traço da sessão** | **Redesenhar do zero.** A ideia está firmada (`RN-08.34`); a linha contínua está vetada. Precisa também de versão adesivo. Ver `Q-DV.7` |
| **Jornada da obra** · **Fechamento semanal** · **Marco de ofensiva** | **Recompor sob `RN-08.35`** — os três têm grandes áreas vazias. Ver a nota abaixo |

**Retiradas:** etiqueta datilografada (não se sustenta como algo postável), corte do livro (representação de progresso reprovada), retomada (compartilhar quebra de ofensiva não se sustentou — mas `RN-08.28` continua vigente e dizendo o contrário; ver `Q-08.9`).

#### O vazio dos cards cheios é um problema da direção, não das peças

Três das quatro peças de card cheio receberam a mesma crítica: espaço sem nada. Isso não é coincidência de execução — é consequência direta de duas regras da assinatura mecânica de §4.

A regra 9 — *"métrica é tipografia, nunca gráfico de biblioteca de charts"* — remove do desenho os elementos que normalmente preenchem um card de compartilhamento: anéis de progresso, barras, gráficos. E a tese de Papel privilegia a página de livro, cuja virtude é justamente a margem generosa. Uma página de livro é bela **na mão, em repouso**; um card de Story disputa atenção num feed em rolagem. **A mesma margem que dá elegância à página lê como rascunho no feed.**

`RN-08.35` transforma isso em requisito. O desenho precisa de um repertório de preenchimento que não seja gráfico nem ruído:

- **Ornamento tipográfico** — fleurões, filetes duplos, cercaduras, capitulares, colofão. É o vocabulário histórico do objeto-livro para ocupar página com dignidade, e está inteiramente disponível dentro do pilar.
- **A obra como matéria visual** — capa, lombada, corte, o próprio texto compondo fundo.
- **Densidade tipográfica deliberada** — corpo maior, entrelinha menor, texto como textura, no espírito de uma folha de rosto ou de um cartaz tipográfico do século XIX.

Isto é uma **exceção declarada à leitura literal da regra 9**: no ativo compartilhado, ocupar a superfície é função, não decoração. A regra continua valendo contra gráficos de pacote; ela não pode ser lida como licença para deixar metade do card vazio.

---

## 7. Questões em aberto

Prefixo novo, `Q-DV`, conforme a convenção de IDs de [`00-overview.md`](00-overview.md) §7.

| ID | Questão |
|---|---|
| `Q-DV.1` | **Como Papel mostra tendência ao longo do tempo sem virar dashboard?** Tipografia comunica um número isolado muito bem e resiste a mostrar séries. A régua de tiques usada em "Meu desempenho" é um compromisso, não uma solução. Isto afeta o módulo `03` inteiro |
| `Q-DV.2` | **Qual o padrão de seleção de obra que escala?** Vale para o caderno de destaques, a biblioteca e a estante — os três hoje assumem um acervo pequeno |
| ~~`Q-DV.3`~~ | **Resolvida, e revista em 17/11/2026.** A primeira resposta foi quatro destinos em **abas de fichário** na borda inferior ([`design-system.md`](design-system.md) §10). A forma foi substituída pela **mesa como navegação**, sem barra de abas — §9, `RN-DV.1` e `RN-DV.2`. Continuam valendo as restrições duras de §10 e `RN-DS.18` (o leitor é modo, não destino) |
| `Q-DV.4` | **A biblioteca escala sem arte de capa?** Noturno registrou o risco: composições tipográficas funcionam com 4 livros e viram papel de parede da marca com centenas. Papel resolveu tratando a capa como objeto físico, o que provavelmente escala melhor — mas não foi testado em volume |
| ~~`Q-DV.5`~~ | **Resolvida.** O adesivo sobre foto é formato de primeira classe — `RN-08.22a` |
| ~~`Q-DV.6`~~ | **Resolvida.** A manchete é **escolhida pelo usuário** — `RN-08.6a`. O lugar que estava vago não foi preenchido por decisão de design, e sim devolvido a quem posta |
| `Q-DV.7` | **Qual a forma do traço da sessão?** Representar a sessão como forma abstrata está firmado (`RN-08.34`); a linha contínua de mapa de rota está vetada, por importar vocabulário de esporte. É a peça de maior potencial do catálogo e a única sem solução visual. Espelha `Q-08.7` |
| `Q-DV.8` | **Como representar o progresso da obra?** A espessura do corte de páginas foi reprovada e o dado segue compartilhável (`RN-08.36`). Espelha `Q-08.8` |
| `Q-DV.9` | **Qual o repertório de preenchimento dos cards cheios?** §6.4 propõe ornamento tipográfico, a obra como matéria visual e densidade deliberada. Nenhum dos três foi testado — e é o que decide se Papel funciona num feed, não só na mão. A escala de §3.2 é a pré-condição do ornamento tipográfico, e agora existe |
| `Q-DV.10` | **Como a citação se distingue quando aparece dentro da prosa, e não isolada em card?** EB Garamond só ganha o lugar dela porque nunca disputa espaço com Spectral na mesma superfície. Onde as duas old-style precisam conviver de perto — uma citação em itálico dentro de um parágrafo que já é Garamond itálico, como na carta editorial — a diferença some, e o itálico deixa de sinalizar porque já marca fala e ênfase no corpo. É a peça mais frágil do sistema adotado (§3.4) e não tem solução visual proposta |
| `Q-DV.11` | **Onde fica o limite das etiquetas?** Sem etiqueta datilografada, a mesa da Escrivaninha vira quebra-cabeça. Com etiqueta em todo objeto (`RN-DV.10`), ela corre o risco de virar um menu disfarçado. A direção registrou o risco e não o resolveu |
| `Q-DV.12` | **Como a mesa cresce?** Em 390px, seis objetos já enchem a mesa. Uma sétima função (escrita, clubes, feed, todas pós-MVP) não tem onde pousar sem empilhar ou rolar, e mesa que rola deixa de ser mesa. Espelha `Q-DV.2` no nível da navegação |
| ~~`Q-DV.13`~~ | **Resolvida em 22/11/2026 pela barra de navegação (`RN-DV.11`).** A pergunta era: **a reentrada é barata o bastante?** Toda troca de função passa pela mesa: são dois toques onde a barra de abas pedia um. Foi exatamente o motivo pelo qual [`design-system.md`](design-system.md) §10 adiou a mesa como navegação. Precisa ser medido no MVP (tempo até abrir o livro a partir do ícone do app) antes de se dar por resolvido |
| `Q-DV.14` | **Qual a ordem de leitura da mesa para leitor de tela?** A navegação espacial vira uma lista de 7 botões. Funciona, mas a ordem precisa ser desenhada à parte da composição visual, e essa ordem não existe ainda |
| `Q-DV.15` | **Que objeto é o Caderno de destaques?** [`design-system.md`](design-system.md) §10 fazia do Caderno um destino de primeiro nível. A rodada de ideação não o incluiu, e a mesa da Escrivaninha não tem objeto para ele. O caderninho já é o Desempenho |
| `Q-DV.16` | **Qual o inventário fechado de adereços?** Luminária, elástico e lápis já estão no limite. Mais um adereço e a mesa vira skeuomorfismo de 2010. É preciso fechar a lista de objetos e adereços permitidos, como `mvp.md` §9 fez com o jardim |
| `Q-DV.17` | **O leitor roda no navegador?** `react-native-readium` foi escolhido para celular (`stack.md`). Antes da fase 3 é preciso verificar se ele atende o site ou se o site precisa de outro leitor. Posição, grifos e contagem de caracteres têm de bater entre os dois |
| `Q-DV.18` | **O site funciona sem internet?** A premissa de `00-overview.md` §4 é leitura offline, sem distinguir as superfícies. No navegador isso depende de guardar os livros no computador, que pode ser compartilhado |

---

## 8. Convergência promovida a regra

Os dois protótipos, produzidos sem contato entre si, chegaram independentemente à mesma conclusão sobre o estado de dormência: **o número da ofensiva vira memória, não contador vivo.**

- Papel: *"a marca de 23 dias fica guardada aqui"*, sob o rótulo `GUARDADOS`, ao lado de `RECORDE 41`.
- Noturno: *"sua sequência chegou a 23 dias"*.

Nenhum dos dois exibiu "23 dias" como se a ofensiva ainda estivesse de pé — e nenhum dos dois o descartou.

Isso expõe uma lacuna real da spec. `RN-04.14` define **dois** números na tela: *"ofensiva atual e melhor marca, nesta ordem"*. `RN-04.25` cuida da estética da dormência e `RN-04.27` do acervo histórico. Mas na dormência a ofensiva atual é **zero** e o recorde é **41** — e a sequência de 23 dias que acabou de terminar não é nenhum dos dois. Os dois protótipos inventaram, independentemente, um **terceiro número** que a especificação não prevê.

**Incorporado.** A convergência virou `RN-04.14a` em [`04-streaks-e-jardim.md`](04-streaks-e-jardim.md) §5.2, com critério de aceitação sob `GAM-09`, campos `contagem_encerrada` e `encerrada_em` na entidade `Ofensiva`, e o estado de Dormência da tela do jardim atualizado. Entrou no corte do MVP ([`mvp.md`](mvp.md) §4.3).

Fica o registro do caminho, porque ele é o argumento a favor de prototipar antes de especificar: **a regra não veio de uma revisão da spec, veio de duas implementações independentes tropeçando no mesmo buraco.** Nenhum dos dois agentes tinha instrução sobre o assunto; os dois se recusaram a escrever um "23" solto numa tela de ofensiva quebrada, porque a tela mentiria.

---

## 9. A direção de interface: **A Escrivaninha**

**Decidida em 17/11/2026.** Papel continua sendo o pilar estético (§1). A Escrivaninha é o **modelo de interface** que se assenta sobre ele: como as telas se organizam, como a leitora navega e que forma cada função assume. Onde esta seção diverge de outra deste documento ou de [`design-system.md`](design-system.md), **manda esta seção**.

### 9.1 A rodada que a escolheu

Três direções foram prototipadas em paralelo sobre as mesmas 7 telas e a mesma folha de dados. Cada designer era livre para quebrar tokens, vozes, escala e navegação, desde que justificasse a quebra. Os princípios de produto ficaram fixos.

| Direção | Arquivo | Estado |
|---|---|---|
| **B · A escrivaninha** | [`../mockups/ideacao/direcao-b-escrivaninha.html`](../mockups/ideacao/direcao-b-escrivaninha.html) | **Escolhida.** Referência da direção de interface |
| A · Caderno de campo | [`../mockups/ideacao/direcao-a-caderno-de-campo.html`](../mockups/ideacao/direcao-a-caderno-de-campo.html) | Descartada como direção. Ideias candidatas em §9.6 |
| C · Edição impressa | [`../mockups/ideacao/direcao-c-edicao-impressa.html`](../mockups/ideacao/direcao-c-edicao-impressa.html) | Descartada como direção. Ideias candidatas em §9.6 |

A vitrine com as três e a folha comparativa está em [`../mockups/ideacao/index.html`](../mockups/ideacao/index.html).

### 9.2 A tese

**A tela inicial é a mesa verde-escura vista de cima, e cada função do app é um objeto pousado sobre ela.** A leitora não escolhe um item de menu: ela pega um objeto. O estado dos objetos é a interface: o livro aberto marcado na p. 68, a muda no vaso, a pilha de lidos crescendo. A tese de §1 deixa de ser cenário e vira mecanismo. A mesa que era fundo passa a ser o lugar onde as coisas estão.

### 9.3 Regras

- `RN-DV.1` **A mesa é a tela inicial e o hub.** É a primeira coisa que se vê depois do login e o lugar para onde o item Mesa da barra e o voltar do sistema sempre levam. Desde 22/11/2026 deixou de ser o *único* caminho entre telas: a barra de navegação (`RN-DV.11`) liga as outras telas entre si. No site em tela de computador, a tela inicial é a Bancada (`RN-DV.28`).
- `RN-DV.2` **Não há seta de voltar.** Toda tela é uma folha erguida da mesa, que ocupa a tela inteira. Para voltar, toca-se **Mesa** na barra de navegação (`RN-DV.11`) ou usa-se o gesto de voltar do sistema, e a folha volta ao lugar. A faixa de feltro no alto da folha ("pousar na mesa") saiu em 25/11/2026: com a barra, ela era uma segunda saída para o mesmo lugar.
- `RN-DV.3` **Cada objeto é uma porta, e o objeto mostra o estado da função.** Um objeto sem estado visível (só um ícone que abre uma tela) não pertence à mesa.
- `RN-DV.4` **A mesa guarda só o que está em uso.** Um livro em leitura fica aberto na mesa. Os outros em leitura se alcançam deslizando o livro para os lados: os vizinhos aparecem fechados, pela metade, nas bordas da mesa, e marcadores acima do livro dizem quantos são e qual está aberto. Trocar o livro aberto não abre o leitor, e o menu do livro também traz "Próximo" e "Anterior" para quem não arrasta. O resto mora na biblioteca, e os concluídos sobem para a pilha. Uma mesa com 200 livros fica tão limpa quanto uma com 9.
- `RN-DV.5` **A sessão deixa um rastro físico.** Ao fim da sessão, a ficha do dia entra no livro como marcador e fica visível na mesa ("34 min · meta ✓ · hoje") até a virada do dia.
- `RN-DV.6` **A luz da leitora é a luz da mesa.** A temperatura de luz escolhida no painel do leitor (`RN-02.16a`) tinge a poça de luz da luminária na mesa. É o mesmo ajuste nos dois lugares.
- `RN-DV.7` **Toda sombra tem fonte.** A luminária fica no canto superior da mesa, e toda sombra de objeto cai para baixo e para a esquerda. Isso substitui a sombra sem direção de §4 e de `design-system.md` §4.3. O rebind por superfície (`RN-DS.6`) continua valendo.
- `RN-DV.8` **A composição da mesa é livre da escala tônica.** A posição dos objetos sobre o feltro é composição, não espaçamento. Dentro de cada folha erguida, `RN-DS.4` continua valendo sem exceção.
- `RN-DV.9` **O leitor continua sendo modo, não destino** (`RN-DS.18`). O livro se ergue da mesa, a leitura não tem chrome, e "Pousar na mesa" e "Encerrar sessão" só aparecem com os controles revelados.
- `RN-DV.10` **Cada objeto tem etiqueta datilografada.** A mesa sem rótulo vira quebra-cabeça (§9.7). A etiqueta é parte do objeto, como na papelaria real, e é ela que o leitor de tela anuncia.
- `RN-DV.11` **Fora da mesa, qualquer tela fica a um toque (decisão de 22/11/2026).** Uma barra de navegação fixa no rodapé, a **régua de feltro** (faixa do feltro da mesa, ícone de traço e nome datilografado; a tela atual em latão, com um filete por cima), leva a Mesa · Ler · Biblioteca · Jardim. Regras:
  - **Não aparece na mesa.** A mesa já é o índice; a barra só existe depois que a leitora entra em outra tela.
  - **No leitor, fica oculta por padrão** e só aparece junto do menu, quando a leitora toca no meio da página (`RN-02.13`, `RN-DV.9`).
  - **Trocar de tela pela barra substitui a tela atual**, sem empilhar: o voltar do sistema e o item Mesa levam sempre à mesa (`RN-DV.2`).
  - "Ler" continua o livro em leitura mais recente; sem livro em leitura, fica indisponível. Destino que ainda não existe (Jardim) aparece indisponível, "em breve". Desempenho e Ajustes, quando existirem, ficam na mesa, para a barra não passar de cinco itens.
  - **Importar não é item da barra (decisão de 24/11/2026).** A bandeja de entrada se abre pela mesa; lá dentro a barra aparece, sem nenhum item marcado.
  - Resolve `Q-DV.13`: a troca de função deixa de passar pela mesa. Protótipo: rodada "Navbar do BookWorm", estilo A.

### 9.4 O mapa objeto → tela

| Objeto na mesa | Tela | O que o objeto mostra em repouso |
|---|---|---|
| **O livro aberto** | Leitura | Título, capítulo, página corrente, e o marcador da sessão de hoje quando houver (`RN-DV.5`) |
| **O vaso / caixote** | Jardim | A muda no estágio atual e a contagem da ofensiva. Na dormência, a cena em cianotipia |
| **O caderninho** | Meu desempenho | A semana em curso ("semana 7/7") |
| **A gaveta do fichário** | Biblioteca | Contagem de lendo, em pausa e quero ler |
| **A pilha de lombadas** | Estante | O livro mais recente no topo e o total ("6 lidos"). A pilha só cresce |
| **A bandeja de entrada** | Importar EPUB/PDF | Vazia, ou com o arquivo que acabou de chegar |
| **A luminária** | — | A temperatura de luz da leitora (`RN-DV.6`). Não abre tela |

### 9.5 As telas

**Leitura e painel.** O painel abre pelos ícones do cabeçalho do leitor, que aparecem com o título ao tocar no meio da página: o sol abre a Luz, o "Aa" abre a Letra e a folha abre a Página. Ele desce de baixo do título, como uma persiana, até no máximo 62% da altura, e o texto real continua à vista embaixo, com cada ajuste aplicado na hora (`RN-02.16e`). Tocar de novo no mesmo ícone recolhe a persiana, e a barra de navegação continua no rodapé. Não há botão de texto para abrir o painel. Os 10 controles de `RN-02.16d` se dividem em **três instrumentos** pela pergunta que a leitora está fazendo: **Luz** ("está claro demais?": temperatura, brilho, tema), **Letra** ("a letra está boa?": as 5 faces de `RN-02.16g` em amostra, corpo, entrelinha) e **Página** ("como está a folha?": margens, alinhamento, âncora de posição, retorno sensorial). São no máximo 4 controles por vez, e a temperatura é o maior controle da Luz. Cada instrumento tem "↺ só esta parte", e há também "↺ tudo ao padrão". Além do inventário mínimo, cada instrumento tem uma segunda camada, "Mais ajustes", no pé da persiana, para o painel não virar cabine (`Q-02.8`): na Luz, temperatura que acompanha o horário (`RN-02.16c`, desligada por padrão), tema que segue o celular, imagens suavizadas nos temas escuros e o grão do papel nos temas claros; na Letra, peso da letra e espaço entre letras e entre palavras; na Página, espaço entre parágrafos (em meia linha ou uma linha da entrelinha, para não quebrar a pauta), recuo do parágrafo, rolagem contínua em vez de páginas e, para virar, o jeito de virar (deslizando ou de uma vez, e sempre de uma vez com o retorno sensorial em silêncio, `RN-02.17f`), o que fazem os toques nas bordas (voltam e avançam, só avançam ou nada fazem; o meio sempre abre os controles), os botões de volume virando a página, o som do papel (desligado por padrão, `RN-02.17b`) e manter a tela acesa. No alto da Luz ficam as predefinições: Dia e Noite, de fábrica, que só mexem na luz, e as que a leitora guardar com um nome. Abrir ou fechar dois dedos sobre a página muda o corpo da letra. É a resposta desta direção a `Q-02.8`.

**Jardim.** O caixote com a muda e um tufo de musgo por dia do acervo (87). Os cinco estágios de `RN-04.23` ficam visíveis em fichinhas, com o atual marcado "você". Fichas de recorde, acervo ("nunca diminui") e congelamentos (2 de 3). A frase-regra fica escrita na tela: *"O tamanho do jardim vem do acervo. A sequência decide só se ele está acordado."*

**Dormência em cianotipia.** A dormência não dessatura a paleta viva: ela troca de processo de impressão e vira o fotograma azul-da-prússia do herbário, com os mesmos 87 tufos. É a **única exceção autorizada à identidade verde** (§2), e vale só para o estado de dormência. As três direções da rodada chegaram a ela independentemente, sem contato entre si, que é o mesmo tipo de evidência de §8. A tela mostra `RN-04.14a` como *"hoje 0 · sua sequência chegou a 23 · recorde 41"*, com o acervo intacto.

**Meu desempenho.** O caderninho, com o período escolhido numa aba de índice (semana / mês), os números em tabela tipográfica e o mapa de constância de 16 semanas. Os estilos de leitura são contados **a lápis, em riscos de cinco**: é desenho, e é uma exceção pequena e declarada a "métrica é tipografia" (`P-11`). Nada de barra nem de donut. O rodapé diz: *"Neste caderno só aparecem os seus dias."*

**Importar.** A bandeja de entrada: "Pôr um livro na mesa". **O EPUB chega como livro; o PDF chega como fotocópia.** O que a fotocópia não faz (refluxo de letra, entrelinha, margem) fica escrito no próprio envelope, sem esconder nem pedir desculpa. O acervo de domínio público é a segunda origem, na mesma folha.

**Biblioteca e Estante.** São objetos distintos na mesa (gaveta e pilha), o que preserva `RN-02.6a` por construção. **Os concluídos recebem a arte:** lombadas empilhadas por mês, com o último que entrou em destaque ("3 sessões · 9 destaques") e a frase *"Daqui nada sai. A pilha só cresce."* A gaveta é uma lista funcional, agrupada em lendo, em pausa e quero ler.

**Sessão finalizada.** Abre pela celebração (`RN-04.10b`): a cena do carimbo da meta. Depois vem a ficha da sessão, com os números em tabela, a Leitura Consciente em faixa nomeada, o estilo e o Ghost Reader no pé. A ação final é **"guardar a ficha no livro"** (`RN-DV.5`), e "Rever a celebração" toca a cena de novo.

### 9.6 Ideias das outras direções — candidatas, não adotadas

A escolha da Escrivaninha não adota nada de A nem de C. As ideias abaixo foram as mais fortes da rodada e ficam registradas para decisão própria:

- **De A:** *"o medido é datilografado, o vivido é manuscrito"*. Todo número que vem do relógio sai em Courier Prime, e o que a leitora escreveu sai em Caveat. Nenhum número em letra manuscrita.
- **De A:** a fita marcadora que sempre volta ao dia de hoje.
- **De C:** a âncora de posição como **fólio**, com a página canônica no pé e o capítulo no cabeçalho corrido.
- **De C:** o painel como **colofão** legível, a frase "Esta página foi composta em Spectral, corpo 16 sobre 27…", em que cada termo abre o seu controle.

### 9.7 O que a Escrivaninha ainda não resolve

São os riscos registrados pela própria direção, mais o que §10 de `design-system.md` já tinha apontado quando adiou "a mesa como navegação". Ver `Q-DV.11` a `Q-DV.16` em §7.

### 9.8 A mesa no dobrável aberto (Galaxy Z Fold 8, "passaporte")

**Decisão de 15/12/2026, implementada no app no mesmo dia e conferida no emulador.** É o desenho do dobrável de tela interna 4:3. Falta o que depende de outras telas ou de aparelho: o Jardim e o Desempenho (ainda lugares reservados), o PDF em duas páginas e a conferência num aparelho de verdade. Medidas de referência, as do emulador: **1024 × 768 dp** aberto, **480 × 768 dp** fechado. Antes, a prancha de 390 × 836 encolhia até caber na altura e ocupava cerca de um terço da largura aberta. Protótipo navegável: [`fold8-passaporte.html`](../mockups/ideacao/fold8-passaporte.html), arranjo "Fileira embaixo". Os arranjos "Objetos nas laterais", "Duas metades" e "Mesa e folha", no mesmo arquivo, ficam só como comparação.

- `RN-DV.12` **Aberto, o livro da mesa fica sobre a dobra.** O livro em leitura fica grande no centro, reto, com a lombada na dobradiça. Jardim, Desempenho, Biblioteca e Importar ficam numa fileira embaixo dele, dois em cada metade, na mesma ordem do aparelho fechado e da meia tela. Ajustes fica no canto superior esquerdo e a luminária, no direito. É a mesma mesa do Fold 8 Ultra (`RN-DV.17`), com outras medidas. Regras:
  - **Trocar de livro** é arrastar o livro aberto para os lados ou tocar numa capa vizinha. As vizinhas aparecem fechadas e inteiras, na linha do livro: a anterior à esquerda, a próxima à direita. O livro aberto se fecha e vai para o lado, e a capa escolhida se abre na dobra. Os marcadores de fita dizem quantos são e qual está aberto (`RN-DV.4`).
  - **Tocar no livro abre o leitor em duas páginas**, com a lombada no mesmo lugar.
- `RN-DV.13` **Importar e Ajustes abrem em meia tela.** A folha entra pela metade direita. A mesa se junta na metade esquerda, no mesmo arranjo do aparelho fechado, e continua funcionando. Fecha-se no × ou tocando no feltro. Essas duas telas não têm barra de navegação, porque a mesa está à vista.
  - **Importar em repouso só convida a escolher um arquivo.** O livro recebido aparece depois da escolha, até a leitora decidir o que fazer com ele. Fechar a folha antes disso deixa o livro na biblioteca, e a tela reabre em repouso: nunca mostra o último livro importado.
  - **Ajustes é uma lista que rola, em grupos**, com a chave riscada que o app já usa (o quadrado que recebe um ×). Precisa aguentar crescer. A placa da mesa é a porta e mostra só as duas chaves da sessão, que se movem junto com a lista. Os grupos marcados "exemplo" no protótipo não são inventário decidido.
- `RN-DV.14` **As demais telas usam as duas metades**, cada uma uma folha de 2:3. Uma faixa de 24 dp no centro fica livre de texto e de toque; só o livro aberto mora nela.
  - **Leitor:** duas páginas, como um livro aberto (a escolha de uma página só está em `RN-DV.25`). O que se abre durante a leitura (ajustes de leitura, busca, sumário, grifos) pousa na página da direita, e a da esquerda continua visível. Dicionário, nota e tradução pousam na página oposta à palavra.
  - **Estante:** quatro capas por prateleira em cada metade, e o fichário abre na metade direita.
  - **Ficha do livro, fim da sessão, Jardim e Meu desempenho:** tela cheia, uma folha em cada metade, com a barra de navegação no rodapé.
- `RN-DV.15` **Quem decide o arranjo é a janela, não o modelo do aparelho.** Valem as duas metades quando a janela tem 840 dp *(a validar)* ou mais de largura e está deitada, ou quando o sistema informa uma dobra vertical no meio de uma janela quase quadrada (`RN-DV.17`): 800 dp ou mais de largura e altura até 1,25 vez a largura *(a validar)*. Com uma dobra horizontal no meio de uma janela em pé e estreita, vale `RN-DV.19`. Nos outros casos vale uma folha só, e a mesa usa o arranjo do aparelho fechado. Fechar ou abrir o aparelho mantém a mesma tela aberta e o livro no mesmo trecho: a primeira letra que a leitora via continua à vista, e desdobrar devolve a mesma página, quantas vezes for.
- `RN-DV.16` **Fechado, o passaporte tem composição própria.** A tela 10:16 é mais larga e mais baixa que a do celular comum. O livro usa quase toda a largura e os quatro objetos ficam numa fileira só, perto do polegar.

A tela interna quase quadrada do Fold 8 Ultra está em §9.9. O Galaxy Z Flip 8 está em §9.10. O iPhone Duo não entra nesta decisão.

### 9.9 A mesa no dobrável alto aberto (Galaxy Z Fold 8 Ultra)

**Decisão de 15/12/2026, implementada no app em 29/12/2026** e conferida no emulador de 864 × 864 dp. Em 30/12/2026, Importar, a estante e o fim da sessão foram ajustados ao protótipo; mesa, estante e Importar foram vistos também em 864 × 960 dp, com a dobra simulada no código. Falta conferir num aparelho de verdade. Aberta, a tela é quase quadrada e em pé, e cada metade tem a forma de um celular. Medidas de referência, estimadas da resolução da tela interna informada pela Samsung (2256 × 2504 px): **864 × 960 dp** aberto, **432 × 1008 dp** fechado *(a validar no aparelho)*. O emulador do projeto para este formato é um quadrado de 864 × 864 dp, mais baixo que a tela real. Protótipo navegável: [`fold8-ultra.html`](../mockups/ideacao/fold8-ultra.html), arranjo "Livro na dobra".

- `RN-DV.17` **Aberto, o livro fica sobre a dobra e os objetos, numa fileira embaixo.** O livro fica grande e reto, com a lombada na dobradiça, e as capas vizinhas aparecem nas bordas laterais. Jardim, Desempenho, Biblioteca e Importar ficam na fileira de baixo, dois em cada metade. Ajustes fica no canto superior esquerdo e a luminária, no direito. Trocar de livro e abrir o leitor funcionam como em `RN-DV.12`.
- `RN-DV.18` **As outras telas seguem `RN-DV.13` e `RN-DV.14`**, com estas diferenças: em meia tela, a metade esquerda mostra a mesa do celular inteira; o leitor tem duas páginas mais estreitas e mais altas; a estante tem três capas por prateleira em cada metade, com as tábuas quase até as bordas, a planta pequena ao pé e, ao lado da busca, "toda a estante · N livros". O fim da sessão são duas folhas da altura da tela: à esquerda, o livro, o tempo, as páginas e o trecho; à direita, a pergunta. Fechado, vale a composição do celular comum.

Em aberto: com o aparelho girado, a dobra fica na horizontal. O app mantém a mesa e o leitor em duas páginas, como na proposta *(a validar)*.

Também em aberto: trocar entre uma e duas páginas nos ajustes de leitura pode mudar o trecho à vista, contra `RN-DV.25`. O desvio é anterior a esta tela.

### 9.10 A mesa no dobrável vertical (Galaxy Z Flip 8)

**Decisão de 15/12/2026, implementada no app em 30/12/2026** e conferida no emulador de 360 × 879 dp, aberto e meio dobrado. Faltam o Jardim e o Desempenho, que ainda são lugares reservados, a tela externa e a conferência num aparelho de verdade. Aberto, o aparelho tem a forma de um celular comum, com a dobra na horizontal, no meio da altura. Medidas de referência, estimadas: **360 × 840 dp** aberto, **316 × 350 dp** na tela externa *(a validar no aparelho)*. Protótipo navegável: [`flip8.html`](../mockups/ideacao/flip8.html), arranjo "Livro embaixo". Os arranjos "Livro em cima" e "Bloco na dobra", no mesmo arquivo, ficam só como comparação.

- `RN-DV.19` **O livro fica na metade de baixo, e os objetos, na de cima.** O livro usa quase toda a largura, perto do polegar, e as capas vizinhas aparecem na borda de baixo, cortadas: a anterior à esquerda, a próxima à direita. Jardim e Desempenho ficam em cima, com Biblioteca e Importar logo abaixo deles. Ajustes fica no canto superior esquerdo e a luminária, no direito. Nenhum objeto cruza a dobra. O arranjo é o mesmo com o aparelho aberto ou meio dobrado. Trocar de livro funciona como em `RN-DV.12`, e o livro desce até a capa vizinha. A saudação não aparece, porque ficaria atrás da luminária; o leitor de tela continua a ouvi-la. Vale esta mesa com uma dobra horizontal no meio de uma janela em pé com menos de 600 dp de largura *(a validar)*.
- `RN-DV.20` **Importar e Ajustes ocupam a tela toda; o que abre durante a leitura, a metade de baixo.** Aberto, o aparelho tem o tamanho de um celular comum, e por isso Importar e Ajustes são iguais aos dele, com a barra de navegação, também meio dobrado (decisão de 30/12/2026, que substitui a meia tela do protótipo). Ajustes de leitura, busca, sumário e grifos abrem embaixo, com o texto visível em cima. Dicionário, nota e tradução pousam sem cobrir a palavra. No que abre embaixo, nenhum botão fica sobre a dobra. Com o teclado aberto não sobra metade de baixo: a busca e o comentário do fim da sessão usam a tela até ele fechar.
- `RN-DV.21` **Meio dobrado, o leitor se divide.** O texto fica na metade de cima. A de baixo tem botões grandes de voltar e virar, o tempo da sessão, Ajustes e Encerrar. Aberto, o leitor tem uma página só, e o texto passa pela dobra. Dobrar ou abrir mantém o ponto da leitura.
- `RN-DV.22` **Ficha do livro, fim da sessão, Jardim e Meu desempenho usam uma folha em cada metade**, uma em cima e outra embaixo. A estante tem três capas por prateleira, e nenhuma capa cruza a dobra com a estante em repouso; rolando, elas passam por ela.

Para depois: a tela externa, começando por um widget com o livro atual e os minutos do dia. O que a Samsung exige para ele aparecer ali está *(a validar)*. O leitor e o fim da sessão nessa tela, que estão no protótipo, dependem de a pessoa liberar o app nela.

### 9.11 Dobráveis de gerações anteriores

**Decisão de 15/12/2026, ainda não implementada.** Entram no plano junto com os modelos novos: do Galaxy Z Fold 2 ao Fold 7 e do Flip 3 ao Flip 7 FE. O primeiro Fold, de 2019, fica de fora por enquanto. Protótipo navegável: [`dobraveis-anteriores.html`](../mockups/ideacao/dobraveis-anteriores.html).

| Modelo | Aberto (dp) | Fechado (dp) |
|---|---|---|
| Fold 7 | 750 × 832 | 411 × 960 |
| Fold 6 | 707 × 823 | 369 × 905 |
| Fold 4 e 5 | 690 × 829 | 344 × 882 |
| Fold 2 e 3 | 674 × 841 | 317 × 864 |
| Flip 7 | 360 × 840 | fora desta decisão |
| Flip 3 a 6 e 7 FE | 360 × 880 | fora desta decisão |

Medidas estimadas da resolução e da densidade de fábrica *(a validar nos aparelhos)*.

- `RN-DV.23` **Os modelos anteriores usam as mesmas mesas.** Os Folds seguem `RN-DV.17` e `RN-DV.18`; os Flips, `RN-DV.19` a `RN-DV.22`. Não há composição por modelo. As duas metades lado a lado pedem pelo menos 330 dp *(a validar)* em cada uma; abaixo disso vale a mesa do celular.
- `RN-DV.24` **A mesa se recalcula pela medida da janela.**
  - Os objetos encolhem com a tela, mas nenhum fica menor que a área mínima de toque. As etiquetas não encolhem.
  - Com menos de 400 dp de largura, somem o "boa noite" e o número de livros na etiqueta da Biblioteca. Com menos de 360 dp, some também o número na do Jardim. Com o Fold aberto, o número de livros some abaixo de 800 dp. Valores *(a validar)*.
  - A altura que sobra vira espaço entre as fileiras, nunca objeto esticado.
  - No leitor em duas páginas, as margens diminuem antes da letra.
- `RN-DV.25` **No leitor do dobrável que abre na horizontal, a pessoa escolhe entre uma e duas páginas** *(a validar)*. Vale para a linha Fold, e para o iPhone Duo quando ele entrar no plano. A opção fica nos ajustes de leitura, é uma preferência como as de `RN-02.16` e só aparece com a tela aberta. O padrão proposto é duas páginas, para a lombada continuar na dobra.
  - **Com uma página**, o texto passa por cima da dobra, numa coluna de até 530 dp *(a validar)*, centralizada. Ajustes de leitura, busca, sumário e grifos abrem na metade de baixo, e o texto continua inteiro em cima. Dicionário, nota e tradução pousam sem cobrir a palavra.
  - Trocar a opção mantém o ponto da leitura.

### 9.12 Linha Motorola Razr

**Decisão de 15/12/2026, ainda não implementada.** Os Razr entram no plano com as mesas já decididas, sem composição própria. Não há protótipo específico.

| Modelo | Tela interna (px) | Mesa que usa |
|---|---|---|
| Razr 2026 | 1080 × 2640 | a do Flip (`RN-DV.19` a `RN-DV.22`) |
| Razr 60 Ultra e Razr Ultra 2026 | 1224 × 2992 | a do Flip (`RN-DV.19` a `RN-DV.22`) |
| Razr Fold | 2232 × 2484 | a do Fold 8 Ultra (`RN-DV.17` e `RN-DV.18`) |

Os dois primeiros têm a mesma proporção do Flip 3 ao 6 (2,44). O Razr Fold tem quase a mesma tela do Fold 8 Ultra, por dentro e por fora.

- `RN-DV.26` **O Razr usa as mesas do Flip e do Fold 8 Ultra.** Quem decide é a janela e a dobra (`RN-DV.15`), nunca a marca. A escolha entre uma e duas páginas (`RN-DV.25`) vale para o Razr Fold.
- `RN-DV.27` **A mesa do Flip acompanha a largura da janela.** O desenho de referência tem 360 dp. Numa janela mais larga, o livro e os objetos crescem na mesma proporção, e as etiquetas seguem `RN-DV.24`.

A validar num aparelho: a largura em dp com o tamanho de exibição de fábrica, se a dobra fica no meio da tela e se o sistema informa que o aparelho está meio dobrado.

Para depois: a tela externa, como no Flip. Nos modelos com tela externa grande, o sistema permite abrir quase qualquer app nela, com uma permissão por app, o que torna o leitor nessa tela mais viável que no Flip. O desenho precisa desviar das câmeras, que ficam em outra posição.

### 9.13 A versão de computador: **a Bancada**

**Decisão de 15/12/2026, ainda não implementada.** A versão de computador é um **site**, não um programa instalado, e continua na fase 3 (`mvp.md`). A página inicial é a Bancada. A mesa do celular, deitada, foi testada e recusada: os objetos ficam longe uns dos outros e sobra feltro. Protótipo navegável, em janelas de 1440 × 900 e 1120 × 720: [`desktop.html`](../mockups/ideacao/desktop.html), formato "Bancada". "Mesa", "Folha do dia" e "Estante", no mesmo arquivo, ficam só como comparação.

- `RN-DV.28` **No computador, a tela inicial é a Bancada.** É a exceção a `RN-DV.1`. São três faixas:
  - **Menu, à esquerda, sobre o feltro:** Início, Ler, Biblioteca, Jardim, Desempenho, Importar e Ajustes. Embaixo, "Lendo agora", com os livros em leitura e a página de cada um.
  - **Livro, no meio, sobre o papel:** o texto do livro escolhido, no ponto em que a leitura parou. Clicar no texto ou em "Ler em tela cheia" abre o leitor.
  - **Margem, à direita:** os grifos recentes, de qualquer livro, e as sessões, em duas abas. No pé, os minutos do dia e a meta.
- `RN-DV.29` **O texto da tela inicial é uma amostra** *(a validar)*. Ele não vira página, não inicia sessão, não conta tempo nem muda a posição salva. A leitura só conta no leitor.
- `RN-DV.30` **O menu lateral substitui a régua de feltro** (`RN-DV.11`) no computador. Fica em todas as telas, com a atual em latão, e some no leitor.
- `RN-DV.31` **As demais telas aproveitam a largura.**
  - **Leitor:** duas páginas, ou uma, à escolha da pessoa, com as notas na margem, ao lado do texto. Os ajustes de leitura abrem à direita e valem na hora.
  - **Biblioteca:** lista com busca e filtros.
  - **Importar e Ajustes:** uma folha que entra pela direita, com a tela inicial à vista. O comportamento é o de `RN-DV.13`. Importar também aceita um arquivo solto em qualquer ponto da janela.
  - **Jardim e Meu desempenho:** o desenho à esquerda, os números à direita.
- `RN-DV.32` **Tudo se alcança pelo teclado.** As setas para os lados trocam de livro na tela inicial. Esc fecha a folha aberta ou, sem folha, volta ao início. No leitor, as setas viram a página *(a validar, fora do protótipo)*.
- `RN-DV.33` **Na janela estreita, a Bancada se recolhe** *(a validar, sem protótipo)*. Primeiro some a margem, depois o menu vira só ícones. Na largura de um celular, o site usa a mesa do celular. Quem decide é a janela, nunca o aparelho (`RN-DV.15`).

A desenhar: a Bancada sem nenhum livro em leitura, que é o primeiro dia de uso, e a janela estreita. Em aberto: `Q-DV.17` e `Q-DV.18`.
