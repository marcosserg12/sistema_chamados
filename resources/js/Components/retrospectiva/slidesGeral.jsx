import GraficoContribuicoes from "./GraficoContribuicoes";
import { BarrasMeses, Cartao, Destaque, Entrar, FUNDOS, ListaPessoas, Numero, Podio, Rotulo, SlideFinal, Texto, Titulo } from "./Slide";
import { DIAS_SEMANA, MESES, dataLonga, duracao, hora, plural, primeiroNome } from "./formato";

export function slidesGeral({ geral, ano, proximoAno, parcial, atualizadoEm, acoes }) {
  const t = geral.totais;
  const slides = [];
  const adicionar = (id, fundo, conteudo) => slides.push({ id, fundo, conteudo });

  adicionar("intro", FUNDOS.festa, <>
    <Rotulo>Retrospectiva geral</Rotulo>
    <Titulo className="text-6xl">{ano} no suporte</Titulo>
    <Texto>Tudo o que a gente abriu, atendeu e resolveu junto.</Texto>
    {parcial && <Texto atraso={0.6} className="mt-8 text-sm text-white/65">Números até {atualizadoEm}.</Texto>}
  </>);

  adicionar("totais", FUNDOS.azul, <>
    <Rotulo>Em {ano} foram abertos</Rotulo>
    <Numero valor={t.abertos} legenda="chamados" />
    <Texto><Destaque>{plural(t.solicitantes, "pessoa pediu", "pessoas pediram")}</Destaque> ajuda ao suporte, em {plural(t.dias_com_chamado, "dia", "dias")} diferentes.</Texto>
    <Texto atraso={0.55}><Destaque>{t.percentual_resolvidos}%</Destaque> deles já estão resolvidos. ✅</Texto>
  </>);

  if (geral.podio_tecnicos.length > 0) {
    const resto = geral.podio_tecnicos.slice(3);
    adicionar("podio", FUNDOS.ouro, <>
      <Rotulo>Quem mais resolveu chamados 🏆</Rotulo>
      <Titulo>O pódio de {ano}</Titulo>
      <Podio pessoas={geral.podio_tecnicos.slice(0, 3)} />
      {resto.length > 0 && (
        <Texto atraso={1.2} className="text-base">
          E ainda: {resto.map((p) => `${primeiroNome(p.nome)} (${p.total})`).join(", ")}.
        </Texto>
      )}
    </>);
  }

  if (geral.mes_campeao) {
    const { mes, total, responsaveis } = geral.mes_campeao;
    adicionar("mes", FUNDOS.roxo, <>
      <Rotulo>O mês mais agitado</Rotulo>
      <Titulo className="text-6xl capitalize">{MESES[mes - 1]}</Titulo>
      <Texto>{plural(total, "chamado aberto", "chamados abertos")}.</Texto>
      <BarrasMeses porMes={geral.por_mes} destaque={mes} />
      {responsaveis.length > 0 && <>
        <Texto atraso={0.8} className="mt-5 text-base font-semibold">Quem segurou as pontas:</Texto>
        <ListaPessoas pessoas={responsaveis} atraso={0.9} />
      </>}
    </>);
  }

  if (geral.semana_campea) {
    const { inicio, fim, total, responsaveis } = geral.semana_campea;
    adicionar("semana", FUNDOS.verde, <>
      <Rotulo>A semana mais puxada</Rotulo>
      <Titulo>{dataLonga(inicio)} a {dataLonga(fim)}</Titulo>
      <Numero valor={total} legenda="chamados abertos em uma semana" />
      {responsaveis.length > 0 && <>
        <Texto atraso={0.5} className="text-base font-semibold">Quem resolveu:</Texto>
        <ListaPessoas pessoas={responsaveis} atraso={0.6} />
      </>}
    </>);
  }

  if (geral.dia_recorde) {
    const { data, total, pessoas } = geral.dia_recorde;
    adicionar("dia", FUNDOS.rosa, <>
      <Rotulo>Recorde do ano 🔥</Rotulo>
      <Titulo>{dataLonga(data)}</Titulo>
      <Numero valor={total} legenda={total === 1 ? "chamado resolvido em um só dia" : "chamados resolvidos em um só dia"} />
      <ListaPessoas pessoas={pessoas.slice(0, 4)} atraso={0.5} />
    </>);
  }

  if (geral.hora_pico != null) {
    adicionar("pico", FUNDOS.laranja, <>
      <Rotulo>Horário de pico ⏰</Rotulo>
      <Titulo className="text-7xl">{hora(geral.hora_pico)}</Titulo>
      <Texto>
        foi o horário com mais chamados abertos
        {geral.dia_semana_pico && <>, e <Destaque>{DIAS_SEMANA[geral.dia_semana_pico]}</Destaque> foi o dia mais movimentado da semana</>}.
      </Texto>
      {geral.dia_semana_pico && (
        <Texto atraso={0.6} className="mt-6 text-base text-white/75">
          Dica para {proximoAno}: se puder escolher, evite {DIAS_SEMANA[geral.dia_semana_pico]} às {hora(geral.hora_pico)}. 😅
        </Texto>
      )}
    </>);
  }

  adicionar("destaques", FUNDOS.escuro, <>
    <Rotulo>Os campeões de {ano}</Rotulo>
    <div className="mt-5 space-y-3">
      {geral.motivo_do_ano && <Cartao atraso={0.2} titulo="Motivo do ano" valor={geral.motivo_do_ano.nome} detalhe={plural(geral.motivo_do_ano.total, "chamado", "chamados")} />}
      {geral.empresa_do_ano && <Cartao atraso={0.35} titulo="Empresa que mais abriu chamados" valor={geral.empresa_do_ano.nome} detalhe={plural(geral.empresa_do_ano.total, "chamado", "chamados")} />}
      {geral.localizacao_do_ano && <Cartao atraso={0.5} titulo="Localização campeã" valor={geral.localizacao_do_ano.nome} detalhe={plural(geral.localizacao_do_ano.total, "chamado", "chamados")} />}
      {t.tempo_mediano_horas != null && <Cartao atraso={0.65} titulo="Metade resolvida em até" valor={duracao(t.tempo_mediano_horas)} detalhe={`${t.percentual_em_24h}% em até 24h`} />}
      {t.mensagens_chat > 0 && <Cartao atraso={0.8} titulo="Mensagens no chat dos chamados" valor={t.mensagens_chat.toLocaleString("pt-BR")} />}
    </div>
  </>);

  if (geral.top_solicitantes.length > 0) {
    adicionar("solicitantes", FUNDOS.azul, <>
      <Rotulo>Quem mais acionou o suporte 📣</Rotulo>
      <Titulo>Obrigado pela confiança!</Titulo>
      <ListaPessoas pessoas={geral.top_solicitantes} atraso={0.4} />
    </>);
  }

  adicionar("quadradinhos", FUNDOS.escuro, <>
    <Rotulo>{ano} em quadradinhos</Rotulo>
    <Titulo>Todos os chamados do ano, dia a dia</Titulo>
    <Entrar atraso={0.3} className="mt-6"><GraficoContribuicoes serie={geral.contribuicoes} ano={ano} /></Entrar>
    <Texto atraso={0.5} className="text-sm text-white/65">Cada quadrado é um dia. Quanto mais verde, mais chamados abertos.</Texto>
  </>);

  adicionar("final", FUNDOS.festa, (
    <SlideFinal
      proximoAno={proximoAno}
      mensagem="Que venham mais chamados! 🚀"
      acoes={[
        { rotulo: "Ver minha retrospectiva", onClick: acoes.verPessoal, principal: true },
        { rotulo: "Ver de novo", onClick: acoes.reiniciar },
      ]}
    >
      <Texto atraso={0.95} className="text-base">
        Obrigado a todo mundo que abriu, atendeu, testou e resolveu chamados em {ano}. 💙
      </Texto>
    </SlideFinal>
  ));

  return slides;
}
