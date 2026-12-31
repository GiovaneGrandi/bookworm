# 03 — Sessões, Métricas e Leitura Consciente

## 1. Objetivo

Transformar o ato de ler em dado confiável. Este módulo define o que é uma sessão, como o tempo e o volume são medidos, como se calcula o indicador de **Leitura Consciente** (rascunho L98) e que garantias antifraude protegem métricas que geram moeda real (P4).

É a fonte única de verdade para números exibidos em qualquer lugar do produto: dashboards do leitor, cards de compartilhamento (`08`), ofensivas (`04`), Ghost Reader (`06`) e recompensas (`07`).

## 2. Escopo

**Dentro:** ciclo de vida da sessão, tempo ativo, página canônica, indicador de Leitura Consciente, antifraude, agregações e dashboards do leitor, telemetria.

**Fora:** interações que geram os eventos (destaque, anotação, dicionário) → [`02-biblioteca-e-leitor.md`](02-biblioteca-e-leitor.md). Regras de meta e ofensiva → [`04-streaks-e-jardim.md`](04-streaks-e-jardim.md). Comparação com o histórico → [`06-ghost-reader.md`](06-ghost-reader.md). Crédito de moedas → [`07-economia-moedas.md`](07-economia-moedas.md). Métricas na ótica do autor → [`09-autores-e-analytics.md`](09-autores-e-analytics.md). **Como cada uma destas métricas é apurada na prática** — sinais de sistema operacional, relógios, taxonomia de pausa, catálogo de eventos e quais métricas o produto coleta ou recusa → [`telemetria-e-instrumentacao.md`](telemetria-e-instrumentacao.md).

## 3. Personas

Leitor.

---

## 4. User stories

| ID | Story |
|---|---|
| `SES-01` | Como leitor, quero que, depois de eu iniciar a sessão, o app registre minha leitura sozinho — pausas, tempo ativo e páginas — para não precisar operar cronômetro. |
| `SES-02` | Como leitor, quero que pausas naturais (atender o telefone, dormir com o app aberto) não inflem meu tempo lido, para confiar nos meus números. |
| `SES-03` | Como leitor, quero ver ao fim da sessão quanto li, por quanto tempo e com que qualidade de atenção. |
| `SES-04` | Como leitor, quero um indicador que valorize leitura atenta e não velocidade, para não ser incentivado a correr pelo texto. |
| `SES-05` | Como leitor, quero ver meu histórico por dia, semana, mês e ano para acompanhar minha evolução. |
| `SES-06` | Como leitor, quero ver estatísticas por obra (tempo investido, ritmo, destaques) para entender minha relação com cada livro. |
| `SES-07` | Como leitor, quero que sessões feitas offline entrem corretamente no meu histórico ao reconectar. |
| `SES-08` | Como leitor, quero corrigir ou descartar uma sessão obviamente errada para meu histórico permanecer fiel. |
| `SES-09` | Como leitor, quero entender por que uma sessão não contou, quando isso acontecer. |
| `SES-10` | Como leitor que estuda um idioma, quero ver meu progresso em cada língua, separando o que li com e sem tutor, para saber se já estou largando o apoio. |
| `SES-10` | Como leitor, quero dizer quando começo a ler, para que abrir um livro só para consultar um trecho não vire uma sessão nas minhas métricas. |
| `SES-11` | Como leitor, quero deixar um comentário e dizer como foi a leitura ao fim da sessão, quando eu quiser, e poder desligar esse pedido. |
| `SES-13` | Como leitor que tem livros em papel ou presos em outro aplicativo, quero registrar no BookWorm o tempo que passo lendo neles, para meu hábito não ficar pela metade. *(proposta, `Q-03.6`)* |

---

## 5. Regras de negócio

### 5.1 Página canônica

- `RN-03.1` EPUB é texto refluível: não existe "página" objetiva. PDF, mesmo em layout fixo, segue a mesma unidade por decisão de paridade (`RN-02.1f`) — a métrica ignora a paginação nativa do arquivo. Toda métrica de volume é calculada em **caracteres** e apresentada em **páginas canônicas**.
- `RN-03.2` 1 página canônica = `PAGINA_CANONICA_CARACTERES` = **1.500 caracteres com espaços** (≈250 palavras), valor *(a validar)* e configurável no servidor.
- `RN-03.3` A conversão é global e imutável entre obras: o usuário compara os próprios números ao longo do tempo, e uma constante variável por obra tornaria a comparação sem sentido.
- `RN-03.4` A interface sempre rotula a unidade como "páginas" sem prometer equivalência com edição impressa. A tela de ajuda explica a convenção, e a meta em páginas (`04`) usa exatamente esta unidade.

### 5.2 Ciclo de vida da sessão

- `RN-03.5` Uma **sessão** só inicia quando o leitor toca em **Iniciar sessão**. Abrir a obra não inicia nada: o leitor abre na posição salva, com a virada de página travada, e o tempo parado antes do toque não existe para nenhuma métrica. A regra anterior (início automático na primeira evidência de leitura) foi revista em 13/12/2026: ela contava como sessão quem abria o livro só para consultar, e gerava pedidos de comentário (`RN-03.33`) para sessões que não existiram.
- `RN-03.5a` **Antes de iniciar, a obra pode ser consultada.** Sumário, busca, grifos, ficha do livro e painel de leitura funcionam; saltar para um capítulo, um achado ou um grifo leva a página até lá, mas **não** conta como leitura, **não** inicia a sessão e **não** move a posição salva (`RN-02.9`). Virar a página, para a frente ou para trás, só depois de iniciar.
- `RN-03.5b` Com a sessão em curso, o menu do leitor oferece **Encerrar sessão**. Encerrar fecha a sessão e **devolve o livro à mesa**. Com o comentário ligado (`RN-03.33a`), o cartão vem antes, e a volta à mesa acontece ao guardar ou ao pular; sem cartão, a volta é imediata (decisão de 15/12/2026; antes, o leitor ficava aberto e travado).
- `RN-03.5c` Abrir uma obra no modo **Checar** (`RN-02.1h`) nunca oferece Iniciar sessão: nada do que acontece ali é sessão.
- `RN-03.5d` **O início manual é uma escolha da leitora**, na chave *Iniciar a sessão à mão* dos Ajustes da mesa, ligada por padrão *(a validar)*. Desligada, o leitor abre destravado, sem botão, e a sessão começa sozinha na primeira evidência de leitura — avanço de posição ou 10 s de tela ativa com o texto renderizado, a regra anterior a 13/12/2026. Nesse modo não existe consulta separada (`RN-03.5a`): saltar pelo sumário já é evidência de leitura. Encerrar sessão (`RN-03.5b`) continua no menu e também leva à mesa; a próxima sessão abre quando a leitora voltar ao livro, na primeira evidência. A chave só vale para sessões novas: mudá-la com uma sessão em curso não a interrompe.
- `RN-03.6` A sessão encerra quando ocorrer o primeiro de: saída explícita do leitor; app em segundo plano por mais de `SESSAO_TIMEOUT_MINUTOS` (30 min, a validar); troca de obra (encerra uma e abre outra); ou virada do dia no fuso do usuário (encerra a sessão às 23:59:59 e abre nova, para que nenhuma sessão pertença a dois dias); ou o toque em Encerrar sessão (`RN-03.5b`). A virada do dia abre a sessão seguinte sem pedir novo toque, porque a leitura não parou; já o retorno depois de `SESSAO_TIMEOUT_MINUTOS` encontra o leitor travado e exige Iniciar sessão de novo.
- `RN-03.7` Sessão com tempo ativo abaixo de `SESSAO_MINIMA_SEGUNDOS` (60 s, a validar) é registrada como `curta`. Ela **conta para o progresso da meta diária** e **aparece no histórico**, mas não gera recompensa em moedas. Duas páginas na fila do mercado são a menor versão do hábito que o produto existe para construir — invisibilizá-las contraria o próprio objetivo.
  - **Piso suspenso nos testes (13/12/2026).** Até a calibragem de `Q-03.8`, o app usa `SESSAO_MINIMA_SEGUNDOS = 0`: toda sessão conta e abre o cartão (`RN-03.33b`). O mecanismo da sessão `curta` continua no código; voltar a ter piso é só mudar a constante. Pelo mesmo motivo, a espera de 10 s do início automático (`RN-03.5d`) também está zerada: com o início manual desligado, a sessão abre assim que o texto aparece.
- `RN-03.8` Leitura de amostra gratuita (`RN-02.2`) e leitura de pílulas no feed (`05`) geram sessões de tipo próprio (`amostra`, `pilula`). Ambas contam para estatísticas e para a meta diária, com regras distintas:
  - **Amostra** conta **integralmente**. É leitura de livro, com texto medido em caracteres como qualquer obra, e nada a distingue exceto o leitor ainda não a possuir.
  - **Pílula** conta com **teto diário** de `PILULA_TETO_META` (5 minutos de tempo ativo por dia, a validar). O teto existe porque o formato é curto e o feed é rolagem contínua; sem ele, a ofensiva poderia ser cumprida sem leitura longa, que é o comportamento-alvo do produto.
  - Nenhuma das duas gera recompensa em moedas (`RN-07` §5.2).
- `RN-03.8a` O volume de uma pílula é medido como o de qualquer texto: caracteres efetivamente exibidos e tempo ativo sobre eles. O feed reporta tempo por pílula (`RN-05` `InteracaoPilula.duracao_ms`), e só o tempo em pílulas **abertas e roladas até o fim** é contabilizado — rolagem rápida sem leitura não gera tempo ativo, pela mesma regra de inatividade de `RN-03.10`.

### 5.3 Tempo ativo

- `RN-03.9` **Tempo bruto** é a diferença entre início e fim da sessão. **Tempo ativo** é o tempo bruto menos os intervalos de inatividade.
- `RN-03.10` Um intervalo é inativo quando, por mais de `IDLE_TIMEOUT_SEGUNDOS` (90 s, a validar), não houve avanço de posição nem qualquer interação (toque, rolagem, virada de página, destaque, anotação, dicionário). O intervalo inativo é subtraído por completo, contado a partir da última interação.
- `RN-03.11` App em segundo plano, tela bloqueada ou dispositivo em espera pausam o tempo ativo imediatamente, sem aguardar o timeout.
- `RN-03.12` Toda métrica exibida ao usuário e toda recompensa usam **tempo ativo**. Tempo bruto existe apenas como dado interno de diagnóstico.
- `RN-03.12a` O cliente avalia o progresso contra a meta diária **continuamente durante a sessão**, não apenas no encerramento, para que o cumprimento seja detectado no instante em que ocorre (`RN-04.10a`). A avaliação local usa o tempo ativo e o volume acumulados no dispositivo somados ao já sincronizado do dia.
- `RN-03.13` Uma exceção deliberada: páginas com muito pouco texto (ilustração, epígrafe, folha de rosto) não geram alerta de inatividade indevido — o cálculo de idle considera apenas ausência de interação, nunca "leu devagar demais" (P3).

### 5.4 Reconciliação offline

- `RN-03.14` Sessões offline são gravadas localmente com timestamps do dispositivo e enviadas na reconexão. O servidor aceita sessões com até 7 dias de atraso (a validar).
- `RN-03.15` O servidor rejeita sessões com timestamp futuro (além de 5 min de tolerância de relógio) e sessões sobrepostas no tempo dentro da mesma conta — duas sessões não podem ocupar o mesmo intervalo, ainda que em dispositivos diferentes. Em sobreposição, prevalece a de maior tempo ativo; a outra é marcada `rejeitada_sobreposicao`.
- `RN-03.16` Sessão offline que atribua cumprimento de meta a um dia passado **recompõe** a ofensiva retroativamente (ver `RN-04.11`), desde que chegue dentro da janela de 7 dias.

### 5.5 Indicador de Leitura Consciente

O rascunho pede o indicador (L98) sem definir fórmula. A definição abaixo é proposta e integralmente *(a validar)*.

- `RN-03.17` O score é calculado por sessão, na escala 0–100. Há **dois caminhos independentes** para a profundidade, e qualquer um deles sozinho leva ao topo:

```
componente_tempo      = MR_PESO_TEMPO * (tempo_ativo / tempo_bruto)

densidade_esperada    = tempo_ativo_minutos / MR_INTERACAO_ESPERADA
via_interacao         = min(1, interacoes_qualitativas / max(1, densidade_esperada))
via_foco              = min(1, maior_bloco_continuo_s / MR_FOCO_ESPERADO)

componente_profundidade = MR_PESO_PROFUNDIDADE * max(via_interacao, via_foco)

leitura_consciente    = round(componente_tempo + componente_profundidade)
```

com `MR_PESO_TEMPO = 60`, `MR_PESO_PROFUNDIDADE = 40`, `MR_INTERACAO_ESPERADA = 10 minutos` e `MR_FOCO_ESPERADO = 20 minutos de bloco contínuo` (todos a validar).

- `RN-03.17a` O uso de `max` entre os dois caminhos é deliberado: **ficção imersiva lida sem uma única interrupção é tão profunda quanto estudo anotado.** Grifar é evidência de leitura ativa em não-ficção; em ficção, parar para grifar com frequência é sinal de quebra de fluxo, não de profundidade. Quem faz os dois chega ao topo com folga, mas nenhum dos dois é obrigatório.
- `RN-03.17b` `maior_bloco_continuo_s` é o maior intervalo da sessão sem inatividade (`RN-03.10`) — o mesmo dado já usado na baseline (`RN-06.1`).

- `RN-03.18` Interações qualitativas contáveis: destaque criado, anotação criada, consulta ao dicionário. Cada uma conta uma vez; um destaque com nota conta como duas (uma de cada tipo), conforme `RN-02.18`.
- `RN-03.19` Interações são contadas com teto de **1 por minuto de tempo ativo** para evitar que rajadas artificiais inflem o score.
- `RN-03.20` A velocidade de leitura **não entra** na fórmula, em nenhum sinal e com nenhum peso (P3). Ela existe apenas no Ghost Reader, como comparação privada do usuário com ele mesmo.
- `RN-03.21` Sessão sem nenhuma interação qualitativa **não** tem teto de score: ela alcança o topo pela via do foco contínuo (`RN-03.17`). O convite a grifar existe como sugestão ocasional, nunca como condição para pontuar bem.
- `RN-03.22` **O score não é exibido como nota de qualidade.** Em vez de classificar a leitura em melhor ou pior, a interface descreve o **estilo** do leitor naquela sessão, derivado de qual via predominou:

| Estilo | Quando | Como é apresentado |
|---|---|---|
| **Leitor Focado** | `via_foco` predomina — blocos longos, poucas interrupções | "Sessão de imersão: 34 minutos sem levantar os olhos" |
| **Leitor Metódico** | `via_interacao` predomina — muitos destaques, notas, consultas | "Sessão de estudo: 7 trechos marcados" |
| **Leitor Equilibrado** | as duas vias próximas (diferença ≤ 20%, a validar) | "Imersão com anotação" |

- `RN-03.22a` **Nenhum estilo é superior a outro**, e a interface nunca os ordena, pontua comparativamente ou sugere que o usuário deveria migrar de um para outro. São duas formas legítimas de ler, e dar visibilidade às duas é o objetivo (P3).
- `RN-03.22b` O estilo é calculado por sessão e agregado por período. O perfil predominante do usuário ao longo do tempo é informação de identidade — cabe no perfil (`01`) e nos cards de compartilhamento (`08`) —, nunca uma classificação imposta.
- `RN-03.22c` O número 0–100 permanece disponível no detalhamento da sessão para quem quiser, e continua alimentando o Ghost Reader (`06`) e os agregados do autor (`09`).

### 5.6 Antifraude

Métricas geram moeda com valor real (`07`), então precisam de barreira. Todas as verificações rodam **no servidor**; o cliente é tratado como não confiável.

- `RN-03.23` Uma sessão é `valida` quando cumpre todas as condições: tempo ativo ≥ 60 s (ou é `curta`, conforme `RN-03.7`); sem sobreposição temporal (`RN-03.15`); e caracteres percorridos compatíveis com o conteúdo real do intervalo de locators declarado.
- `RN-03.24` **Ler rápido é legítimo e continua valendo.** Ritmo alto não torna uma sessão suspeita: releitura, texto fácil, apêndice, lista de personagens e leitura dinâmica são leitura de verdade. Nenhum usuário perde ofensiva, progresso ou histórico por velocidade.
  - O antifraude atua apenas sobre a **impossibilidade física** (`RN-03.26`): volume que o tempo ativo não comporta, com ou sem baseline.
  - Uma sessão só é marcada `suspeita` quando o volume declarado excede o teto físico de `RN-03.26`, quando há sobreposição temporal (`RN-03.15`), ou quando o intervalo de locators não corresponde ao conteúdo real da obra.
  - Sessão `suspeita` **não gera moedas**, porque a moeda tem valor econômico e precisa de defesa. Mas **conta para a meta e para a ofensiva**, porque o hábito não deve ser punido por heurística. Ver `RN-04.10f`.
- `RN-03.25` A baseline (`06`) deixa de ser instrumento de antifraude e passa a servir **apenas** para a comparação pessoal do Ghost Reader. Nenhuma decisão de validade, recompensa ou ofensiva depende dela.
- `RN-03.26` **Teto físico de volume.** Avanço de posição sem tempo ativo correspondente — folhear o livro até o fim — não gera páginas lidas. O volume creditado é limitado a `RITMO_MAXIMO_FISICO` (2.500 caracteres por minuto de tempo ativo, a validar), que corresponde ao limite superior de leitura dinâmica humana com alguma compreensão. Acima disso não é leitura rápida, é rolagem.
- `RN-03.27` Teto diário de moedas por conta: `TETO_MOEDAS_DIARIO` (150, a validar). Ver `RN-07.8`.
- `RN-03.28` Toda sessão marcada `suspeita` ou `rejeitada` é auditável e o usuário pode contestar pelo suporte. O app **nunca** acusa o usuário de fraude na interface; a mensagem é neutra e explica o critério objetivo que não foi atendido (`SES-09`).
- `RN-03.29` O usuário pode descartar manualmente uma sessão do próprio histórico (`SES-08`). O descarte reverte moedas creditadas por ela e recalcula a ofensiva do dia; a operação é registrada em auditoria e é irreversível.

### 5.7 Agregações

- `RN-03.30` Agregados mantidos por usuário: dia, semana ISO, mês, ano e total; por obra; e por autor lido (insumo do gatilho de diversidade em `RN-07.5`).
- `RN-03.31` Cada agregado guarda: tempo ativo, páginas canônicas, sessões válidas, sessões curtas, interações qualitativas, maior bloco de foco, média de Leitura Consciente, **distribuição de estilo de leitura** (`RN-03.22`) e obras concluídas.
- `RN-03.32` Agregados são recalculáveis a partir do histórico bruto de sessões. Nenhum número exibido pode existir apenas como contador incremental sem lastro — caso contrário, correções (`RN-03.29`) tornam-se impossíveis.

### 5.8 Leitura em outro idioma

- `RN-03.33` Toda sessão em obra cujo idioma difere do idioma do app soma normalmente no tempo total, na ofensiva, no jardim e nas Sementes, com ou sem modo estudo (`RN-02.38`).
- `RN-03.34` Cada idioma ganha uma **trilha própria**: tempo ativo, obras e volume lido. O volume conta **só o texto original**; a tradução do tutor nunca soma volume. A trilha é tipografia (`P-11`), nunca gráfico.
- `RN-03.35` A trilha tem **dois ritmos: com tutor e sem tutor.** O ritmo sem tutor é o principal, porque é o sinal honesto de progresso no idioma. Conta como "com tutor" todo intervalo com o modo estudo ligado, visível ou dobrado. O ritmo de sessão em outro idioma **não entra** na média de ritmo geral nem na baseline do Ghost Reader (`RN-06.4`): ler com tutor é mais lento por natureza e distorceria os dois.
- `RN-03.36` **Registrar desde já, mostrar depois.** As telas da trilha chegam junto com as métricas da leitura comum, mas o idioma da obra e o tempo com tutor são registrados desde o primeiro dia do modo estudo (`RN-TEL.62`), para a trilha já nascer com histórico.
- `RN-03.37` **Páginas viradas (métrica futura).** Além das páginas canônicas (`RN-03.2`), que derivam de caracteres e valem em qualquer jeito de leitura, o produto vai contar **páginas viradas**: as páginas da paginação real do leitor que a leitora de fato virou. Essa métrica **só existe no jeito de virar páginas** (`RN-02.16h`): trechos lidos rolando não geram páginas viradas, e a métrica nunca estima o que teria sido virado. Para isso, cada intervalo de sessão registra, desde já, o jeito em que foi lido (virar ou rolar). A leitora é avisada no próprio ajuste (`RN-02.16h`).

### 5.8 Comentário ao fim da sessão

- `RN-03.33` Ao encerrar uma sessão por saída do leitor ou por Encerrar sessão, o app oferece um **cartão de comentário**: um campo de texto livre e uma escolha rápida de **como foi a leitura**, entre cinco palavras em carimbos — *absorto*, *tranquilo*, *disperso*, *cansado*, *emocionado* — de que se escolhe no máximo uma, e tocar de novo desmarca. As duas partes são opcionais e independentes, e o cartão tem sempre um caminho de **pular** sem resposta. Encerramento por timeout, troca de obra ou virada do dia não abre o cartão, porque o leitor não está ali para respondê-lo.
- `RN-03.33a` O pedido é **ligável e desligável** nos Ajustes da mesa, e vem ligado por padrão *(a validar)*. Desligado, nenhuma sessão abre o cartão; o comentário continua possível depois, pela aba Leituras da ficha do livro.
- `RN-03.33b` Sessão `curta` (`RN-03.7`) não abre o cartão: um comentário pedido depois de um minuto é atrito sem conteúdo.
- `RN-03.33c` A aba **Leituras** da ficha do livro lista **todas** as sessões encerradas daquela obra, da mais nova à mais antiga, cada uma com o dia, o tempo ativo e o trecho lido (página de início e de fim); o humor e o comentário aparecem quando houver. Sessão sem resposta no cartão também entra (decisão de 13/12/2026). O comentário e o humor pertencem à sessão. São dados da leitora: **não** entram em Leitura Consciente, antifraude, moeda nem ofensiva, e pular nunca custa nada.

### 5.9 Leitura acompanhada (proposta, fora do MVP)

> **Proposta registrada em 31/12/2026, ainda não decidida** (`Q-03.6`). Nada aqui está no app. Atende quem tem livros com DRM (`RN-02.1j`) ou em papel.

- `RN-03.42` **Um cronômetro para ler em outro lugar.** A pessoa escolhe o livro, inicia a sessão, lê no papel ou em outro aplicativo e volta para encerrar. O livro é uma obra **sem arquivo**, cadastrada com título e, se ela quiser, autor, capa e total de páginas.
- `RN-03.43` **O app não precisa ficar rodando.** Guarda a hora de início e calcula a diferença na volta (`RN-TEL.9`). Uma notificação fixa lembra que a sessão está aberta. O app não observa o que a pessoa faz nos outros aplicativos.
- `RN-03.44` **É um tipo de sessão próprio, `acompanhada`, com tempo declarado.** `RN-03.11` e `RN-03.12` continuam valendo para o leitor: o tempo declarado é guardado e rotulado à parte e nunca se passa por tempo ativo.
- `RN-03.45` **O que rende.** Entra no histórico e na estante, marcada como declarada. **Não** gera páginas canônicas, Leitura Consciente, moedas nem dado para o Ghost Reader. Recomendação ainda **não decidida**: contar para a ofensiva e o jardim, só pela meta em minutos (`Q-03.10`).
- `RN-03.46` **Cronômetro esquecido.** Depois de 60 min *(a validar)*, a notificação pergunta se a pessoa ainda está lendo. Sem resposta, a sessão fica aguardando, e ela confirma ou corrige a duração na volta, antes de valer.
- `RN-03.47` **Página em que parou, opcional.** Ao encerrar, ela pode informar a página ou a porcentagem. O início é onde parou na sessão anterior, e pode ser corrigido. Sem essa informação, a sessão registra só o tempo.
- `RN-03.48` **Ritmo e previsão.** Com início e fim, o app calcula o tempo por página, que vale **só dentro do mesmo livro**, porque a página depende da edição: não se mistura com a página canônica nem compara obras. Com porcentagem e total de páginas, a página é estimada; sem o total, o ritmo é por 1% do livro. Usa a mediana das últimas sessões, aparece a partir da terceira *(a validar)* e sempre como "cerca de". Serve para prever quanto falta e para estranhar uma duração fora do normal (`RN-03.46`). Ler mais rápido nunca é comemorado nem recompensado (P3).

---

## 6. Critérios de aceitação

**`SES-10` — Abrir não é ler**
```
Dado que abro um livro na posição em que parei
Quando tento virar a página sem ter tocado em Iniciar sessão
Então a página não muda e o botão Iniciar sessão se destaca
E se uso o sumário para ir a outro capítulo, a página vai até lá
Mas a posição salva continua onde estava e nenhuma sessão é criada
E ao tocar em Iniciar sessão, a virada se libera e o tempo começa a contar a partir desse toque
```

**`SES-11` — Comentário ao fim, opcional**
```
Dado que o comentário pós-sessão está ligado nos Ajustes da mesa
E que leio por 20 minutos
Quando toco em Encerrar sessão
Então aparece o cartão com o campo de comentário e a escolha de como foi a leitura
E se toco em Pular, nenhum comentário é salvo e nenhuma métrica muda
E se escrevo e escolho, os dois aparecem na aba Leituras da ficha, ligados a esta sessão
E ao guardar ou pular, o livro volta à mesa
E se o comentário estiver desligado, encerrar não abre cartão nenhum e o livro volta direto à mesa
```

**`SES-02` — Inatividade não infla tempo**
```
Dado que estou lendo e deixo o app aberto sem interagir por 20 minutos
Quando a sessão é encerrada
Então o tempo ativo exclui todo o intervalo a partir dos 90 segundos sem interação
E o tempo bruto registrado internamente permanece maior que o tempo ativo
E a tela de resumo mostra apenas o tempo ativo
```

**`RN-03.11` — Segundo plano pausa imediatamente**
```
Dado que estou em uma sessão ativa
Quando o app vai para segundo plano
Então o tempo ativo é pausado no mesmo instante, sem aguardar os 90 segundos
E ao retornar em menos de 30 minutos a mesma sessão continua
E ao retornar depois de 30 minutos uma nova sessão é iniciada
```

**`RN-03.6` — Virada do dia**
```
Dado que começo a ler às 23:40 no meu fuso e sigo até 00:20
Quando a meia-noite passa
Então a sessão é dividida em duas: uma encerrada às 23:59:59 e outra iniciada às 00:00:00
E cada parte conta para a ofensiva do seu próprio dia
```

**`SES-04` — Leitura Consciente não premia velocidade**
```
Dado que leio 30 minutos de tempo ativo sem nenhuma interação qualitativa
E mantenho um bloco contínuo de foco de 25 minutos
Quando a sessão encerra
Então meu score atinge o topo pela via do foco
E sou descrito como Leitor Focado, sem qualquer sugestão de que eu deveria grifar
E se eu ler os mesmos 30 minutos com 7 destaques e 2 consultas ao dicionário
Então meu score também atinge o topo, pela via da interação
E sou descrito como Leitor Metódico
E em nenhum dos casos minha velocidade de leitura influencia o score
E em nenhum dos casos um estilo é apresentado como melhor que o outro
```

**`RN-03.24` — Ler rápido não é punido**
```
Dado que releio um capítulo que já conheço em um terço do meu ritmo habitual de tempo
Quando a sessão é processada no servidor
Então ela é marcada como válida
E conta integralmente para a minha meta e para a minha ofensiva
E gera as moedas correspondentes
```

**`RN-03.7` — Sessão curta conta para a meta**
```
Dado que leio duas páginas por 40 segundos antes de dormir
Quando encerro a sessão
Então ela aparece no meu histórico marcada como curta
E o volume lido conta para o progresso da meta do dia
E nenhuma moeda é creditada por ela
```

**`RN-03.8` — Amostra e pílula na meta**
```
Dado que leio 12 minutos de amostra de uma obra e 9 minutos de pílulas no feed
Quando o dia é avaliado contra minha meta de 20 minutos
Então os 12 minutos de amostra contam integralmente
E apenas 5 dos 9 minutos de pílula contam, pelo teto diário
E minha meta é considerada cumprida com 17 minutos
E nenhuma moeda é creditada por amostra ou pílula
```

**`RN-03.19` — Teto de interações**
```
Dado que crio 20 destaques em 2 minutos de tempo ativo
Quando o score é calculado
Então apenas 2 interações são contabilizadas
```

**`RN-03.26` — Folhear não gera páginas**
```
Dado que abro uma obra e avanço 200 páginas canônicas em 90 segundos
Quando a sessão é processada no servidor
Então o volume creditado é limitado ao teto físico compatível com o tempo ativo
E a sessão é marcada como suspeita
E não gera moedas
E o volume creditado ainda assim conta para a minha meta e ofensiva
```

**`SES-07` — Sessão offline retroativa**
```
Dado que li offline ontem e cumpri minha meta diária
Quando o app reconecta hoje
Então a sessão de ontem entra no histórico com a data correta
E a ofensiva é recomposta como se não tivesse sido quebrada
E as moedas do dia de ontem são creditadas respeitando o teto daquele dia
```

**`SES-09` — Transparência sobre sessão não contada**
```
Dado que uma sessão minha foi marcada como suspeita
Quando abro o detalhe dessa sessão
Então vejo, em linguagem neutra, o critério objetivo não atendido
E vejo a opção de contestar pelo suporte
E em nenhum momento sou acusado de fraude
```

---

## 7. Telas e estados

| Tela | Conteúdo | Estados |
|---|---|---|
| **Abertura de sessão** | O leitor aberto na posição salva, com a virada travada e uma ficha datada pousada sobre o pé do texto, com o botão **Iniciar sessão** (`RN-03.5`). Com o início manual desligado (`RN-03.5d`), nada disso aparece. A provocação do Ghost Reader (`06`), quando houver, acompanha o botão; dispensável e desativável | Antes de iniciar (consulta, `RN-03.5a`), Em curso, Início automático (`RN-03.5d`), Checar (sem botão, `RN-03.5c`) |
| **Comentário de sessão** | Cartão ao encerrar: campo de texto livre, escolha rápida de como foi a leitura, Guardar e Pular (`RN-03.33`) | Vazio, Preenchido, Desligado nos Ajustes (não aparece) |
| **Resumo de sessão** | Tempo ativo, páginas canônicas, faixa de Leitura Consciente, destaques criados, progresso da obra, ações (compartilhar → `08`, continuar lendo). **Quando a meta do dia foi cumprida nesta sessão e a conquista ainda está pendente, o resumo abre pela celebração** (`RN-04.10b`) antes de mostrar os números | Carregando (processamento no servidor), Offline (mostra números locais com aviso "sincroniza depois"; a celebração da meta acontece normalmente, ver `04` §7) |
| **Meu desempenho** | Seletor dia/semana/mês/ano, tempo ativo, páginas, sessões, média de Leitura Consciente, gráfico de evolução | Vazio (primeira semana: mostra o que será desbloqueado), Carregando, Erro |
| **Estatísticas por obra** | Tempo investido, sessões, ritmo médio, destaques, progresso, previsão de conclusão | Vazio |
| **Histórico de sessões** | Lista cronológica com marcação de válida, curta ou suspeita, estilo de leitura de cada sessão, ação de descartar | Vazio, Erro |
| **Detalhe da sessão** | Métricas completas, motivo de não contagem quando aplicável, contestação | — |

**Offline:** sessões são registradas e exibidas localmente com marcação "aguardando sincronização"; a validação de servidor (e portanto a recompensa) só ocorre após a sincronização, e isso é dito ao usuário.

---

## 8. Dados

| Entidade | Campos principais | Propósito |
|---|---|---|
| `SessaoLeitura` | id, usuario_id, obra_id, idioma_obra, tipo (obra, amostra, pilula), iniciada_em, encerrada_em, tempo_bruto_s, tempo_ativo_s, tempo_com_tutor_s, maior_bloco_continuo_s, locator_inicio, locator_fim, caracteres_lidos, paginas_canonicas, interacoes_qualitativas, leitura_consciente, estilo_leitura (focado, metodico, equilibrado), status (valida, curta, suspeita, rejeitada_sobreposicao, descartada_pelo_usuario), motivo_status, conta_para_meta, dispositivo, origem (online, offline), sincronizada_em | Unidade central de medição. `conta_para_meta` é verdadeiro para `valida`, `curta` e `suspeita` (`RN-03.24`), falso apenas para sessões rejeitadas ou descartadas pelo usuário |
| `IntervaloInatividade` | sessao_id, inicio, fim | Auditoria do tempo ativo |
| `ComentarioSessao` | sessao_id, texto (opcional), humor (opcional), criado_em, editado_em | Aba Leituras da ficha (`RN-03.33c`); fora de qualquer métrica |
| `AgregadoDiario` | usuario_id, data, fuso, tempo_ativo_s, paginas_canonicas, sessoes_validas, interacoes, leitura_consciente_media, obras_concluidas, meta_cumprida | Base de ofensiva, heat map e dashboards |
| `AgregadoPorObra` | usuario_id, obra_id, tempo_ativo_s, sessoes, paginas_canonicas, ritmo_medio, destaques, iniciada_em, concluida_em | Estatística por livro |
| `AgregadoPorAutorLido` | usuario_id, autor_id, obras_lidas, primeira_leitura_em | Insumo do gatilho de diversidade (`07`) |
| `AgregadoPorIdioma` | usuario_id, idioma, tempo_ativo_s, tempo_com_tutor_s, obras, caracteres_originais, ritmo_com_tutor, ritmo_sem_tutor | Trilha por idioma (`RN-03.34`, `RN-03.35`) |

---

## 9. API (alto nível)

| Operação | Descrição |
|---|---|
| Abrir sessão | Registra início e devolve o contexto do Ghost Reader para a sobreposição de abertura |
| Enviar batimentos da sessão | Envio periódico de progresso e interações, tolerante a perda |
| Encerrar sessão | Fecha, valida no servidor e devolve resumo com status, score, recompensas geradas e se há celebração de meta pendente (`RN-04.10d`) |
| Enviar lote de sessões offline | Reconciliação em lote com resultado por sessão |
| Listar sessões | Histórico paginado com filtro por obra, período e status |
| Obter detalhe de sessão | Métricas completas e motivo de status |
| Descartar sessão | Descarte pelo usuário, com reversão de moedas e recálculo de ofensiva |
| Obter agregados | Dia, semana, mês, ano, total e por obra |

---

## 10. Métricas de sucesso

- Percentual de sessões classificadas `valida` (alvo ≥ 95%; muito abaixo indica regra calibrada errado, não usuários desonestos).
- Percentual de sessões `suspeita` (alvo < 2%).
- Média de Leitura Consciente da base e **distribuição de estilos de leitura** (`RN-03.22`) — um produto saudável mostra Focados e Metódicos em proporção relevante; a predominância esmagadora de um deles indica que a fórmula está enviesada.
- Percentual de sessões com ao menos uma interação qualitativa (métrica-chave de P3).
- Divergência entre tempo bruto e tempo ativo (valida a calibragem do idle).
- Volume de contestações de sessão por 1.000 sessões.

---

## 11. Questões em aberto

| ID | Questão |
|---|---|
| `Q-03.1` | 1.500 caracteres por página canônica é uma convenção defensável? Alternativa: derivar de palavras (250/página) ou permitir que o usuário escolha a régua. **Afeta todas as métricas.** |
| `Q-03.2` | Os pesos 60/40 e a expectativa de 1 interação a cada 10 min precisam de calibração com dados reais. Como será feita a calibração inicial — teste com usuários piloto? |
| `Q-03.3` | ✅ **Resolvida.** Os rótulos de qualidade foram substituídos pelos estilos Focado / Metódico / Equilibrado (`RN-03.22`), que descrevem em vez de julgar. Resta validar os nomes com usuários. |
| `Q-03.4` | O idle de 90 s é adequado para poesia e textos densos, em que parar longamente é leitura legítima? Considerar timeout maior para obras marcadas como poesia. |
| `Q-03.5` | Haverá detecção de leitura em voz alta ou leitura acompanhada (mais de uma pessoa)? Fora de escopo nesta versão. |
| `Q-03.7` | Quando a métrica de páginas viradas (`RN-03.37`) existir, como mostrar quem alterna entre virar páginas e rolar dentro da mesma obra, sem que o número pareça menor do que a leitura foi? |
| `Q-03.7` | ✅ **Resolvida (13/12/2026).** Cinco palavras de estado em carimbos, uma no máximo (`RN-03.33`). Palavras dizem mais que uma nota e não viram escala. |
| `Q-03.8` | Qual o piso de tempo para uma sessão contar como iniciada de fato (`RN-03.7`, hoje suspenso) e para uma página contar como lida? E quanto tempo de texto na tela basta como evidência no início automático (`RN-03.5d`, 10 s, hoje suspenso)? Hoje a página lida é só a diferença entre onde a sessão começou e onde parou, sem tempo mínimo por página. Definir com dados dos testes. |
| `Q-03.6` | O usuário poderá registrar leitura de livro físico manualmente? Isso ampliaria muito o público-alvo, mas abre um vetor de fraude que nenhuma regra deste módulo consegue fechar. **Caminho proposto em 31/12/2026:** a leitura acompanhada (§5.9), que cobre também livros com DRM em outros aplicativos. Por não render moedas, o incentivo à fraude quase some. Falta decidir se entra e quando. |
| `Q-03.10` | A leitura acompanhada (`RN-03.45`) conta para a ofensiva e o jardim? Recomendação: sim, só pela meta em minutos, porque o hábito é real e, sem moedas nem ranking, quem trapaceia só engana a si mesmo. |
