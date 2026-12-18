# Retrospectiva Anual — Design

## Contexto

Em 2026 o sistema recebeu 963 chamados e registrou cerca de 970 resoluções. A
ideia é fechar o ano com uma retrospectiva no estilo "Wrapped" (Spotify) e
"Year in Review" (GitHub), para todos os usuários: quem abre chamado e quem
atende. Ela deve voltar sozinha todo fim de ano, sem precisar mexer no código.

## Objetivo

1. Cada pessoa vê a própria retrospectiva do ano, com o que abriu e/ou o que
   resolveu.
2. Todos veem uma retrospectiva geral: quem mais atendeu, mês com mais
   chamados e os responsáveis, recorde de atendimentos em um dia, semana com
   mais chamados e outros destaques.
3. Fecha com "Feliz {ano+1}! Que venham mais chamados".
4. Fica no ar de 15/12 a 20/01 e se repete todo ano automaticamente.

## Decisões (aprovadas)

| Tema | Decisão |
|---|---|
| Público | Todos os perfis. As seções pessoais aparecem conforme os dados da pessoa no ano, não conforme o perfil. |
| Rankings na geral | Com nome: pódio dos técnicos (resolvidos) **e** top 3 de quem mais abriu chamados. |
| Formato | Stories em tela cheia (barra de progresso, clique/setas, segurar pausa) + card-resumo final com o gráfico de contribuições. |
| Janela | Abre em 15/12 e fecha em 20/01 (inclusive). Em dezembro mostra o ano corrente (números vão até hoje); em janeiro mostra o ano anterior (fechado). |
| Aviso | Modal-convite uma vez por pessoa por ano (localStorage) + item no menu durante a janela. |
| Fora da janela | `/retrospectiva` redireciona ao dashboard. Super Admin pode ver qualquer ano com `?ano=AAAA`. |
| Armazenamento | Nada novo no banco. Cálculo na hora, com cache. |
| Dependências | Nenhuma nova (React, framer-motion, SVG próprio). |

## Definições

- **Aberto no ano**: `tb_chamados.dt_data_chamado` dentro do ano.
- **Resolvido (atendido) no ano**: chamado com registro `st_status = 9`
  (Resolvido) em `tb_historico_status_chamado` dentro do ano. Conta uma vez por
  chamado, pela **última** resolução do ano, creditada ao `id_usuario` desse
  registro (quem marcou Resolvido; em 949 de 971 casos é o responsável).
  Cancelado não conta como atendimento.
- **Tempo de resolução**: da abertura do chamado até essa última resolução, em
  horas corridas. Mostrado como **mediana** ("metade foi resolvida em até X"),
  não média: em 2026 a média dava 201 h e a mediana 22,7 h, porque poucos
  chamados parados meses puxam a média. A geral mostra também o % resolvido em
  até 24 h.
- **Semana**: segunda a domingo (ISO). A semana de uma data é a que contém essa
  data; semanas que cruzam o ano contam só os dias do ano.
- **Sequência**: maior número de dias úteis (seg–sex) seguidos com ao menos uma
  resolução. Fim de semana não quebra nem soma.
- **Ocultos**: ids em `config('retrospectiva.ocultar')` (hoje a conta genérica
  54) ficam fora dos rankings, mas os chamados deles entram nos totais.

## Conteúdo

### Pessoal

Parte "quem abre" (aparece se a pessoa abriu ≥ 1 chamado no ano):
- total aberto e posição ("você está no top X% de quem abre chamados");
- mês em que mais abriu, dia da semana e horário mais comuns;
- motivo campeão ("seu arqui-inimigo"), com o tipo;
- técnico que mais resolveu os seus chamados ("seu anjo da guarda da TI");
- tempo mediano até a resolução e o chamado resolvido mais rápido (#id, título, tempo);
- mensagens enviadas no chat dos chamados.

Parte "quem resolve" (aparece se a pessoa resolveu ≥ 1 chamado no ano):
- total resolvido e posição no ranking;
- recorde em um dia (data e quantidade), melhor semana e melhor mês;
- maior sequência de dias úteis resolvendo;
- tempo mediano de resolução;
- especialidade (motivo mais resolvido);
- quem mais pediu (solicitante mais frequente nos resolvidos) e empresa mais atendida;
- horário em que mais fecha chamados;
- mensagens enviadas no chat dos chamados e no chat da equipe.

Comum:
- persona do ano (regras em `RecordesRetrospectiva::persona()`):
  Madrugador(a) (pico antes das 9h), Coruja (pico a partir das 17h),
  Velocista (tempo mediano de resolução ≤ 24 h, com ≥ 10 resolvidos),
  Maratonista (sequência ≥ 10 dias úteis), Pilar da equipe (1º no ranking),
  Parceiro(a) fiel (quem abre, ≥ 20 chamados), Explorador(a) (≥ 5 motivos
  diferentes), e um padrão "Presença confirmada";
- gráfico de contribuições (um quadrado por dia; conta aberturas + resoluções da pessoa);
- sem atividade no ano: slide "Ano tranquilo por aqui 😌" e convite para a geral.

### Geral

- totais: abertos, resolvidos, % resolvidos, tempo mediano, % resolvido em até 24 h, mensagens no chat;
- pódio dos técnicos (top 3 com foto + restante da equipe);
- top 3 de quem mais abriu chamados (nome e foto);
- mês com mais chamados abertos + os 3 que mais resolveram chamados abertos naquele mês;
- dia com mais chamados resolvidos (data, quantidade, quem resolveu e quantos cada);
- semana com mais chamados abertos (período, quantidade, os 3 que mais resolveram nela);
- horário de pico e dia da semana mais movimentado;
- motivo, empresa e localização do ano;
- gráfico de contribuições do sistema (aberturas por dia);
- slide final: fogos, "Feliz {ano+1}! Que venham mais chamados 🚀".

## Arquitetura

**Config** — `config/retrospectiva.php`: `abre` (`['mes' => 12, 'dia' => 15]`),
`fecha` (`['mes' => 1, 'dia' => 20]`), `ocultar` (`[54]`), `cache_minutos`
(ano corrente) e `cache_minutos_fechado` (ano encerrado).

**Janela** — `app/Support/JanelaRetrospectiva.php`, sem acesso a banco:
- `anoExibido(Carbon $hoje): ?int` — ano se a janela está aberta, senão `null`;
- `aberta(Carbon $hoje): bool`;
- `anoFechado(int $ano, Carbon $hoje): bool` (define o tempo de cache).

**Recordes** — `app/Support/RecordesRetrospectiva.php`, funções puras sobre
séries `['Y-m-d' => n]`: `melhorDia()`, `melhorSemana()`, `melhorMes()`,
`maiorSequencia()`, `pico()` (chave de maior valor em qualquer mapa),
`percentilTop()`, `persona()`.

**Service** — `app/Services/RetrospectivaService.php`:
- `geral(int $ano): array` e `pessoal(int $idUsuario, int $ano): array`;
- consultas em query builder (MySQL), base comum: subconsulta das resoluções
  do ano (última por chamado);
- `Cache::remember("retrospectiva:{$ano}:geral" | ":usuario:{$id}", ...)`.

**Controller** — `RetrospectivaController@index`, rota `GET /retrospectiva`
(`retrospectiva.index`), grupo `auth` + `verified`. Renderiza
`Pages/Retrospectiva` com `ano`, `proximoAno`, `geral`, `pessoal`, `usuario`.

**Prop compartilhada** — `HandleInertiaRequests` passa
`retrospectiva: { aberta, ano }` (para menu e modal).

**Frontend**:
- `Pages/Retrospectiva.jsx` — página em tela cheia (sem o AppLayout), com a
  tela inicial (dois cards) e o player;
- `Components/retrospectiva/StoryPlayer.jsx` — barras de progresso,
  avanço automático (8 s), clique esquerda/direita, setas, espaço/segurar
  pausa, Esc fecha;
- `Components/retrospectiva/slidesPessoal.jsx` e `slidesGeral.jsx` — montam a
  lista de slides a partir dos dados (slides sem dado são omitidos);
- `Components/retrospectiva/ContagemAnimada.jsx`, `GraficoContribuicoes.jsx`,
  `Fogos.jsx` (canvas), `Avatar` com a foto em `/storage/{ds_foto}`;
- `Components/retrospectiva/ConviteRetrospectiva.jsx` — modal no AppLayout,
  chave `retrospectiva_vista_{ano}_{id_usuario}` no localStorage;
- item "Retrospectiva {ano}" (ícone Sparkles) no grupo "Principal" do menu,
  só com `retrospectiva.aberta`;
- `prefers-reduced-motion`: sem contagem animada, sem fogos, sem avanço automático.

## Testes

- `tests/Unit/JanelaRetrospectivaTest.php`: 14/12 fechada; 15/12 aberta (ano
  corrente); 31/12 aberta; 01/01 e 20/01 abertas (ano anterior); 21/01 e
  meio do ano fechadas; `anoFechado`.
- `tests/Unit/RecordesRetrospectivaTest.php`: melhor dia/semana/mês (incluindo
  empate → o primeiro), sequência atravessando fim de semana, série vazia,
  percentil e cada regra de persona.
- Conferência manual no navegador com os dados reais (somente leitura).

## Ajustes depois da primeira revisão

- Gráfico de quadradinhos em três faixas (jan–abr, mai–ago, set–dez): com as 53
  semanas numa linha só, cada quadrado ficava com ~6 px no card de celular.
- Música de fundo: trilha original sintetizada com a Web Audio API
  (`trilha.js` + `useTrilha.js`), 116 bpm, em loop. Liga ao abrir a
  retrospectiva (gesto do usuário), botão de som e tecla M, preferência em
  `localStorage` (`retrospectiva_musica`), suspende com a aba oculta.

## Fora do escopo

- Baixar/compartilhar o card como imagem.
- Guardar snapshot no banco.
- Notificação por WhatsApp/e-mail avisando da retrospectiva.
