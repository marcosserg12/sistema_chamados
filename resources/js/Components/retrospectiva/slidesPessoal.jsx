import GraficoContribuicoes from "./GraficoContribuicoes";
import { FotoPessoa } from "./Pessoa";
import { BarrasMeses, Cartao, Destaque, Emoji, Entrar, FUNDOS, Numero, Rotulo, SlideFinal, Texto, Titulo } from "./Slide";
import { DIAS_SEMANA, MESES, dataCurta, dataLonga, duracao, hora, nomeCurto, periodoDoDia, plural, primeiroNome, resumir } from "./formato";

const MEDALHAS = { 1: "🥇", 2: "🥈", 3: "🥉" };
const MINIMO_PARA_DETALHAR = 3;

export function slidesPessoal({ pessoal, usuario, ano, proximoAno, parcial, atualizadoEm, acoes }) {
  const { abriu, resolveu, persona } = pessoal;
  const slides = [];
  const adicionar = (id, fundo, conteudo) => slides.push({ id, fundo, conteudo });

  // Quem mais resolve do que abre (a equipe técnica) vê o que abriu num slide só, depois dos resolvidos.
  const focoEmResolver = !!resolveu && (!abriu || resolveu.total >= abriu.total);
  const detalharAbertos = !!abriu && !focoEmResolver && abriu.total >= MINIMO_PARA_DETALHAR;
  // E vice-versa: quem mais abre do que resolve vê os resolvidos num slide só.
  const detalharResolvidos = focoEmResolver && resolveu.total >= MINIMO_PARA_DETALHAR;

  adicionar("intro", FUNDOS.intro, <>
    <Entrar><FotoPessoa pessoa={usuario} tamanho={88} /></Entrar>
    <Titulo className="mt-6 text-5xl">Oi, {primeiroNome(usuario.nome)}!{"\u00a0"}👋</Titulo>
    <Texto>Bora relembrar o seu {ano} no suporte?</Texto>
    {parcial && <Texto atraso={0.6} className="mt-8 text-sm text-white/65">Números até {atualizadoEm}. Até o fim do ano ainda dá para mudar alguma coisa.</Texto>}
  </>);

  if (!abriu && !resolveu) {
    adicionar("tranquilo", FUNDOS.verde, <>
      <Emoji>😌</Emoji>
      <Titulo className="mt-5">Ano tranquilo por aqui</Titulo>
      <Texto>Você não abriu nem resolveu chamados em {ano}. Sinal de que deu tudo certo, né?</Texto>
      <Texto atraso={0.6}>Mas a equipe trabalhou bastante: no fim, dá uma olhada na retrospectiva geral.</Texto>
    </>);
  }

  const slideAbriuTotal = () => adicionar("abriu-total", FUNDOS.azul, <>
    <Rotulo>Em {ano} você abriu</Rotulo>
    <Numero valor={abriu.total} legenda={abriu.total === 1 ? "chamado" : "chamados"} />
    {abriu.top_percentual <= 50 && (
      <Texto>Isso te coloca no <Destaque>top {abriu.top_percentual}%</Destaque> de quem mais acionou o suporte.</Texto>
    )}
    {abriu.resolvidos > 0 && (
      <Texto atraso={0.55}><Destaque>{plural(abriu.resolvidos, "chamado seu foi resolvido", "chamados seus foram resolvidos")}</Destaque> este ano. ✅</Texto>
    )}
  </>);

  if (abriu && !focoEmResolver) {
    slideAbriuTotal();
  }

  if (detalharAbertos) {
    if (abriu.mes_favorito) {
      adicionar("abriu-mes", FUNDOS.roxo, <>
        <Rotulo>Seu mês mais movimentado</Rotulo>
        <Titulo className="text-6xl capitalize">{MESES[abriu.mes_favorito.mes - 1]}</Titulo>
        <Texto>{plural(abriu.mes_favorito.total, "chamado aberto", "chamados abertos")} só nesse mês.</Texto>
        <BarrasMeses porMes={abriu.por_mes} destaque={abriu.mes_favorito.mes} />
      </>);
    }

    if (abriu.hora_favorita != null) {
      const periodo = periodoDoDia(abriu.hora_favorita);
      adicionar("abriu-habitos", FUNDOS.laranja, <>
        <Rotulo>Seus hábitos</Rotulo>
        <Titulo>Você é do time da {periodo.nome} {periodo.emoji}</Titulo>
        <Texto>
          Você costuma chamar a TI por volta das <Destaque>{hora(abriu.hora_favorita)}</Destaque>
          {abriu.dia_semana_favorito && <>, e o dia preferido é <Destaque>{DIAS_SEMANA[abriu.dia_semana_favorito]}</Destaque></>}.
        </Texto>
      </>);
    }

    if (abriu.motivo_campeao) {
      adicionar("abriu-motivo", FUNDOS.rosa, <>
        <Rotulo>Seu arqui-inimigo do ano 😤</Rotulo>
        <Titulo className="text-5xl">{abriu.motivo_campeao.nome}</Titulo>
        {abriu.motivo_campeao.categoria && <Texto atraso={0.25} className="text-base text-white/70">{abriu.motivo_campeao.categoria}</Texto>}
        <Texto atraso={0.45}>Apareceu em <Destaque>{plural(abriu.motivo_campeao.total, "chamado seu", "chamados seus")}</Destaque>.</Texto>
      </>);
    }

    if (abriu.anjo_da_guarda) {
      adicionar("abriu-anjo", FUNDOS.verde, <>
        <Rotulo>Seu anjo da guarda da TI 😇</Rotulo>
        <Entrar atraso={0.2} className="mt-6"><FotoPessoa pessoa={abriu.anjo_da_guarda} tamanho={120} /></Entrar>
        <Titulo atraso={0.4} className="mt-5">{nomeCurto(abriu.anjo_da_guarda.nome)}</Titulo>
        <Texto atraso={0.6}>
          Resolveu <Destaque>{plural(abriu.anjo_da_guarda.total, "chamado seu", "chamados seus")}</Destaque> este ano. Que tal mandar um obrigado? 💙
        </Texto>
      </>);
    }

    if (abriu.tempo_mediano_horas != null) {
      adicionar("abriu-tempo", FUNDOS.azul, <>
        <Rotulo>Tempo de espera</Rotulo>
        <Titulo>Metade dos seus chamados foi resolvida em até</Titulo>
        <Entrar atraso={0.3}><p className="my-4 font-display text-7xl font-black">{duracao(abriu.tempo_mediano_horas)}</p></Entrar>
        {abriu.mais_rapido && (
          <Texto atraso={0.5}>
            O mais rápido foi o <Destaque>#{abriu.mais_rapido.id}</Destaque> “{resumir(abriu.mais_rapido.titulo)}”, resolvido em <Destaque>{duracao(abriu.mais_rapido.horas)}</Destaque>. ⚡
          </Texto>
        )}
      </>);
    }
  }

  if (resolveu) {
    adicionar("resolveu-total", FUNDOS.verde, <>
      <Rotulo>Em {ano} você resolveu</Rotulo>
      <Numero valor={resolveu.total} legenda={resolveu.total === 1 ? "chamado" : "chamados"} />
      <Texto>Para <Destaque>{plural(resolveu.pessoas_atendidas, "pessoa", "pessoas diferentes")}</Destaque>, em {plural(resolveu.dias_ativos, "dia", "dias")} do ano.</Texto>
      {resolveu.posicao && (
        <Texto atraso={0.55}>
          {resolveu.posicao === 1
            ? "🥇 Ninguém resolveu mais chamados que você!"
            : `${MEDALHAS[resolveu.posicao] ?? "🏅"} ${resolveu.posicao}º lugar entre ${resolveu.total_equipe} pessoas que resolveram chamados.`}
        </Texto>
      )}
    </>);
  }

  if (detalharResolvidos) {
    if (resolveu.dia_recorde && resolveu.dia_recorde.total >= 2) {
      adicionar("resolveu-dia", FUNDOS.laranja, <>
        <Rotulo>Seu dia mais insano 🔥</Rotulo>
        <Titulo>{dataLonga(resolveu.dia_recorde.data)}</Titulo>
        <Numero valor={resolveu.dia_recorde.total} legenda="chamados resolvidos em um só dia" />
      </>);
    }

    if (resolveu.mes_campeao) {
      adicionar("resolveu-mes", FUNDOS.roxo, <>
        <Rotulo>Seu melhor mês</Rotulo>
        <Titulo className="text-6xl capitalize">{MESES[resolveu.mes_campeao.mes - 1]}</Titulo>
        <Texto>{plural(resolveu.mes_campeao.total, "chamado resolvido", "chamados resolvidos")}.</Texto>
        {resolveu.semana_campea && (
          <Texto atraso={0.5}>
            E a melhor semana foi de <Destaque>{dataCurta(resolveu.semana_campea.inicio)} a {dataCurta(resolveu.semana_campea.fim)}</Destaque>, com {plural(resolveu.semana_campea.total, "chamado", "chamados")}.
          </Texto>
        )}
        <BarrasMeses porMes={resolveu.por_mes} destaque={resolveu.mes_campeao.mes} />
      </>);
    }

    if (resolveu.sequencia?.dias >= 2) {
      adicionar("resolveu-sequencia", FUNDOS.azul, <>
        <Rotulo>Modo maratona 🏃</Rotulo>
        <Numero valor={resolveu.sequencia.dias} legenda="dias úteis seguidos resolvendo chamado" />
        <Texto>De {dataLonga(resolveu.sequencia.inicio)} a {dataLonga(resolveu.sequencia.fim)}, sem falhar um dia útil.</Texto>
      </>);
    }

    adicionar("resolveu-jeito", FUNDOS.rosa, <>
      <Rotulo>Seu jeito de resolver</Rotulo>
      <div className="mt-5 space-y-3">
        {resolveu.especialidade && (
          <Cartao atraso={0.2} titulo="Especialidade" valor={resolveu.especialidade.nome} detalhe={plural(resolveu.especialidade.total, "chamado", "chamados")} />
        )}
        {resolveu.quem_mais_pediu && (
          <Cartao atraso={0.35} titulo="Quem mais te chamou" pessoa={resolveu.quem_mais_pediu} valor={nomeCurto(resolveu.quem_mais_pediu.nome)} detalhe={plural(resolveu.quem_mais_pediu.total, "chamado", "chamados")} />
        )}
        {resolveu.empresa_mais_atendida && (
          <Cartao atraso={0.5} titulo="Empresa mais atendida" valor={resolveu.empresa_mais_atendida.nome} detalhe={plural(resolveu.empresa_mais_atendida.total, "chamado", "chamados")} />
        )}
        {resolveu.hora_que_mais_fecha != null && (
          <Cartao atraso={0.65} titulo="Horário em que mais fecha chamados" valor={hora(resolveu.hora_que_mais_fecha)} />
        )}
        {resolveu.tempo_mediano_horas != null && (
          <Cartao atraso={0.8} titulo="Metade resolvida em até" valor={duracao(resolveu.tempo_mediano_horas)} />
        )}
      </div>
    </>);
  }

  if (abriu && focoEmResolver) {
    slideAbriuTotal();
  }

  const mensagens = pessoal.mensagens_chat + pessoal.mensagens_equipe;
  if (mensagens > 0) {
    adicionar("chat", FUNDOS.azul, <>
      <Rotulo>Papo em dia 💬</Rotulo>
      <Numero valor={mensagens} legenda={mensagens === 1 ? "mensagem trocada no sistema" : "mensagens trocadas no sistema"} />
      {pessoal.mensagens_chat > 0 && <Texto><Destaque>{plural(pessoal.mensagens_chat, "mensagem", "mensagens")}</Destaque> no chat dos chamados.</Texto>}
      {pessoal.mensagens_equipe > 0 && <Texto atraso={0.5}><Destaque>{plural(pessoal.mensagens_equipe, "mensagem", "mensagens")}</Destaque> no chat da equipe técnica.</Texto>}
    </>);
  }

  const diasAtivos = Object.keys(pessoal.contribuicoes || {}).length;
  if (diasAtivos > 0) {
    adicionar("quadradinhos", FUNDOS.escuro, <>
      <Rotulo>Seu {ano} em quadradinhos</Rotulo>
      <Titulo>{plural(diasAtivos, "dia", "dias")} com atividade no suporte</Titulo>
      <Entrar atraso={0.3} className="mt-6"><GraficoContribuicoes serie={pessoal.contribuicoes} ano={ano} /></Entrar>
      <Texto atraso={0.5} className="text-sm text-white/65">Cada quadrado é um dia. Quanto mais verde, mais chamados você abriu ou resolveu.</Texto>
    </>);
  }

  if (persona) {
    adicionar("persona", FUNDOS.intro, <>
      <Rotulo>Sua persona de {ano} é...</Rotulo>
      <Emoji atraso={0.5} className="mt-6 text-8xl">{persona.emoji}</Emoji>
      <Titulo atraso={0.8} className="mt-4 text-5xl">{persona.titulo}</Titulo>
      <Texto atraso={1}>{persona.descricao}</Texto>
    </>);
  }

  adicionar("final", FUNDOS.festa, (
    <SlideFinal
      proximoAno={proximoAno}
      mensagem={resolveu ? "Que venham mais chamados! 🚀" : "Que venham mais chamados… resolvidos rapidinho! 🚀"}
      acoes={[
        { rotulo: "Ver a retrospectiva geral", onClick: acoes.verGeral, principal: true },
        { rotulo: "Ver de novo", onClick: acoes.reiniciar },
      ]}
    >
      <Entrar atraso={0.95} className="rounded-3xl bg-white/10 p-4 text-left backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <FotoPessoa pessoa={usuario} tamanho={44} />
          <div className="min-w-0">
            <p className="truncate font-bold">{nomeCurto(usuario.nome)}</p>
            {persona && <p className="text-sm text-white/75">{persona.emoji} {persona.titulo}</p>}
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-white/10 py-2">
            <p className="font-display text-2xl font-black tabular-nums">{abriu?.total ?? 0}</p>
            <p className="text-xs text-white/70">abertos</p>
          </div>
          <div className="rounded-xl bg-white/10 py-2">
            <p className="font-display text-2xl font-black tabular-nums">{resolveu?.total ?? 0}</p>
            <p className="text-xs text-white/70">resolvidos</p>
          </div>
        </div>
      </Entrar>
    </SlideFinal>
  ));

  return slides;
}
